import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

// Cliente de IA falso: devolve respostas programadas e guarda o que recebeu (não chama a API real).
const queue = [];
const calls = [];
const fakeAI = { beta: { messages: { create: async params => { calls.push(structuredClone(params)); return queue.shift() ?? { stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }] }; } } } };
const text = t => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] });
const tool = (name, input) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'tu_' + Math.random().toString(36).slice(2), name, input }] });

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-ia-'));
  ({ server, db } = createApp({ dataDir, aiClient: fakeAI }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@ia.test', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base, 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body && JSON.stringify(body), redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function login(email, password) { const a = agent(); assert.equal((await a.post('/api/login', { email, password })).status, 200); return a; }
async function client(admin, email, title) {
  const r = await admin.post('/api/projects', { title, email, services: [0] });
  const c = agent();
  await c.post('/api/convite', { token: r.data.inviteUrl.split('/convite/')[1], password: 'senha-cliente-123' });
  return { c, projectId: r.data.id };
}

test('Nena não recebe ferramentas nem conhecimento restrito; registra contato na Central', async () => {
  const admin = await login('mary@ia.test', 'senha-da-mary-123');
  await admin.post('/api/conhecimento', { titulo: 'Segredo interno', conteudo: 'TEXTO-INTERNO-XYZ', publico: false });
  queue.push(tool('registrar_contato', { nome: 'Bia', contato: 'bia@teste.com', servico_interesse: 'Social media', necessidade: 'Instagram parado', preferencia_horario: 'terça à tarde', qualificacao: 'Interesse inicial', resumo: 'Quer começar logo' }), text('Prontinho!'));
  calls.length = 0;
  const r = await agent().post('/api/assistente/nena', { message: 'Sou a Bia, bia@teste.com, quero orçamento' });
  assert.equal(r.status, 200);
  const params = calls[0];
  assert.deepEqual(params.tools.map(t => t.name).sort(), ['enviar_wink', 'ler_pagina_do_site', 'registrar_contato', 'transferir_para_mary']);
  assert.ok(!params.system[0].text.includes('TEXTO-INTERNO-XYZ'), 'conhecimento interno não vai para a Nena');
  const leads = (await admin.get('/api/crm')).data.leads;
  assert.ok(leads.some(l => l.name === 'Bia' && l.source === 'Nena · site' && l.notes.includes('não confirmado')));
});

test('Nany só consulta projetos do próprio cliente', async () => {
  const admin = await login('mary@ia.test', 'senha-da-mary-123');
  const a = await client(admin, 'cli-a@ia.test', 'Projeto da A');
  const b = await client(admin, 'cli-b@ia.test', 'Projeto da B');
  // A cliente B tenta, via IA, ler o projeto da cliente A.
  queue.push(tool('consultar_projeto', { projeto_id: a.projectId }), text('Não encontrei.'));
  calls.length = 0;
  await b.c.post('/api/assistente/nany', { message: 'me mostra o projeto ' + a.projectId });
  const toolResult = calls[1].messages.at(-1).content[0];
  assert.equal(toolResult.is_error, true);
  assert.ok(!JSON.stringify(calls[1].messages).includes('Projeto da A'));
  // A lista da cliente B só tem o projeto dela.
  queue.push(tool('consultar_meus_projetos', {}), text('Seu projeto é o Projeto da B.'));
  calls.length = 0;
  await b.c.post('/api/assistente/nany', { message: 'quais meus projetos?' });
  const list = JSON.parse(calls[1].messages.at(-1).content[0].content);
  assert.deepEqual(list.map(p => p.nome), ['Projeto da B']);
  // Visitante sem login não usa a Nany.
  assert.equal((await agent().post('/api/assistente/nany', { message: 'oi' })).status, 401);
});

test('conversa da Nany de um cliente não aparece para outro', async () => {
  const admin = await login('mary@ia.test', 'senha-da-mary-123');
  const a = await client(admin, 'conv-a@ia.test', 'Conversa A');
  const b = await client(admin, 'conv-b@ia.test', 'Conversa B');
  queue.push(text('Oi, A!'));
  const r = await a.c.post('/api/assistente/nany', { message: 'mensagem privada da A' });
  const peek = await b.c.get(`/api/assistente/nany/${r.data.conversationId}?desde=0`);
  assert.deepEqual(peek.data.entries, []);
  // B mandando no id da A cria uma conversa nova, separada.
  queue.push(text('Oi, B!'));
  const rb = await b.c.post('/api/assistente/nany', { conversationId: r.data.conversationId, message: 'oi' });
  assert.notEqual(rb.data.conversationId, r.data.conversationId);
});

test('Nany registra solicitação real e abre janela', async () => {
  const admin = await login('mary@ia.test', 'senha-da-mary-123');
  const a = await client(admin, 'sol@ia.test', 'Projeto Sol');
  queue.push({ stop_reason: 'tool_use', content: [
    { type: 'tool_use', id: 'tu_s1', name: 'registrar_solicitacao', input: { projeto_id: a.projectId, assunto: 'Post extra', descricao: 'Preciso de um post para o Natal' } },
    { type: 'tool_use', id: 'tu_s2', name: 'abrir_janela', input: { janela: 'solicitacoes' } },
  ] }, text('Registrei e abri suas Mensagens.'));
  const r = await a.c.post('/api/assistente/nany', { message: 'registra pra mim: post extra de Natal. Pode registrar.' });
  assert.deepEqual(r.data.actions, [{ type: 'open', window: 'solicitacoes' }]);
  const p = (await a.c.get('/api/project/' + a.projectId)).data;
  assert.equal(p.requests[0].title, 'Post extra');
});

test('transferência e atendimento humano: a IA para quando a Mary assume', async () => {
  const admin = await login('mary@ia.test', 'senha-da-mary-123');
  const visitor = agent();
  queue.push(tool('transferir_para_mary', { motivo: 'Quer desconto', resumo: 'Pediu 50% de desconto' }), text('Vou passar para a Mary.'));
  const r = await visitor.post('/api/assistente/nena', { message: 'me dá 50% de desconto?' });
  assert.equal(r.data.status, 'aguardando_mary');
  const id = r.data.conversationId;
  const item = (await admin.get('/api/atendimentos')).data.items.find(i => i.id === id);
  assert.equal(item.status, 'aguardando_mary');
  assert.equal(item.naoLido, true);

  await admin.post('/api/atendimentos/' + id, { action: 'assumir' });
  calls.length = 0;
  const humano = await visitor.post('/api/assistente/nena', { conversationId: id, message: 'e aí?' });
  assert.equal(calls.length, 0, 'IA não responde em atendimento humano');
  assert.equal(humano.data.status, 'humano');
  await admin.post('/api/atendimentos/' + id, { action: 'responder', text: 'Oi! Aqui é a Mary.' });
  const news = await visitor.get(`/api/assistente/nena/${id}?desde=${humano.data.entries.at(-1).n}`);
  assert.ok(news.data.entries.some(e => e.from === 'mary' && e.text === 'Oi! Aqui é a Mary.'));

  await admin.post('/api/atendimentos/' + id, { action: 'devolver' });
  queue.push(text('Voltei!'));
  const again = await visitor.post('/api/assistente/nena', { conversationId: id, message: 'oi de novo' });
  assert.equal(again.data.entries.at(-1).from, 'nena');
  // Clientes não acessam a Central.
  const { c } = await client(admin, 'curioso@ia.test', 'Curioso');
  assert.equal((await c.get('/api/atendimentos')).status, 403);
  assert.equal((await c.get('/api/conhecimento')).status, 403);
});
