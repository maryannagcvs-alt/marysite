import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

const queue = [], calls = [];
const fakeAI = { beta: { messages: { create: async p => { calls.push(structuredClone(p)); return queue.shift() ?? { stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }] }; } } } };
const text = t => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] });
const use = (name, input) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'tu_' + Math.random().toString(36).slice(2), name, input }] });
const lastToolResult = () => calls.at(-1).messages.at(-1).content[0];

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-agentes-'));
  // Banco "antigo": tabela de atendimentos que só aceitava Nena e Nany (testa a migração).
  const old = new DatabaseSync(path.join(dataDir, 'ma-ry.db'));
  old.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL DEFAULT '', role TEXT NOT NULL CHECK (role IN ('admin','client')), password_hash TEXT, created_at TEXT NOT NULL);
    CREATE TABLE atendimentos (id TEXT PRIMARY KEY, assistant TEXT NOT NULL CHECK (assistant IN ('nena','nany')), user_id TEXT REFERENCES users(id) ON DELETE CASCADE, visitor_hash TEXT,
      status TEXT NOT NULL DEFAULT 'ia', responsavel TEXT NOT NULL DEFAULT 'Nena', transcript TEXT NOT NULL DEFAULT '[]', api_messages TEXT NOT NULL DEFAULT '[]',
      user_turns INTEGER NOT NULL DEFAULT 0, unread_admin INTEGER NOT NULL DEFAULT 0, lead_id TEXT, motivo TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    INSERT INTO atendimentos (id, assistant, created_at, updated_at) VALUES ('00000000-0000-4000-8000-000000000001', 'nena', '2026-11-20', '2026-11-20');`);
  old.close();
  ({ server, db } = createApp({ dataDir, aiClient: fakeAI }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@agentes.test', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base, 'Content-Type': 'application/json' }; if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body && JSON.stringify(body), redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function admin() { const a = agent(); await a.post('/api/login', { email: 'mary@agentes.test', password: 'senha-da-mary-123' }); return a; }
async function client(adm, email) {
  const r = await adm.post('/api/projects', { title: 'Projeto ' + email, email, services: [0] });
  const c = agent(); await c.post('/api/convite', { token: r.data.inviteUrl.split('/convite/')[1], password: 'senha-cliente-123' });
  return { c, projectId: r.data.id };
}

test('migração: o banco antigo passa a aceitar os quatro agentes sem perder conversas', () => {
  assert.ok(db.prepare("SELECT 1 FROM atendimentos WHERE id = '00000000-0000-4000-8000-000000000001'").get());
  assert.match(db.prepare("SELECT sql FROM sqlite_master WHERE name = 'atendimentos'").get().sql, /'nana','mary'/);
});

test('Nana e Mary: só a fundadora usa; visitantes e clientes são bloqueados', async () => {
  const adm = await admin();
  const { c } = await client(adm, 'cli@agentes.test');
  assert.equal((await agent().post('/api/assistente/nana', { message: 'oi' })).status, 401);
  assert.equal((await c.post('/api/assistente/nana', { message: 'oi' })).status, 403);
  assert.equal((await c.post('/api/assistente/mary', { message: 'oi' })).status, 403);
  for (const p of ['/api/tarefas', '/api/execucoes', '/api/biblioteca']) assert.equal((await c.get(p)).status, 403, p);
  queue.push(text('Bom dia, fundadora!'));
  const r = await adm.post('/api/assistente/nana', { message: 'bom dia' });
  assert.equal(r.data.entries.at(-1).from, 'nana');
  // As conversas internas não aparecem na central de atendimentos ao público.
  assert.ok(!(await adm.get('/api/atendimentos')).data.items.some(i => i.id === r.data.conversationId));
});

test('cada agente recebe só as próprias ferramentas', async () => {
  const adm = await admin();
  const { c } = await client(adm, 'ferr@agentes.test');
  const names = () => calls.at(-1).tools.map(t => t.name);
  queue.push(text('oi')); await agent().post('/api/assistente/nena', { message: 'oi' });
  assert.ok(!names().some(n => ['resumo_operacional', 'consultar_projeto', 'salvar_na_biblioteca'].includes(n)));
  queue.push(text('oi')); await c.post('/api/assistente/nany', { message: 'oi' });
  assert.ok(!names().some(n => ['resumo_operacional', 'listar_projetos', 'salvar_na_biblioteca', 'criar_tarefa'].includes(n)));
  queue.push(text('oi')); await adm.post('/api/assistente/mary', { message: 'oi' });
  assert.ok(names().includes('consultar_biblioteca') && !names().includes('listar_projetos'));
  queue.push(text('oi')); await adm.post('/api/assistente/nana', { message: 'oi' });
  assert.ok(names().includes('resumo_operacional') && !names().includes('salvar_na_biblioteca'));
});

test('passagem de tarefas: Nena e Nany → Nana → Mary, com histórico e registro de execução', async () => {
  const adm = await admin();
  const { c, projectId } = await client(adm, 'fluxo@agentes.test');
  // Nena registra oportunidade → tarefa para a Nana.
  queue.push(use('registrar_contato', { nome: 'Lia', contato: 'lia@x.com', servico_interesse: 'Social', necessidade: 'Instagram', preferencia_horario: '', qualificacao: 'Interesse inicial', resumo: 'ok' }), text('Registrado!'));
  await agent().post('/api/assistente/nena', { message: 'Sou a Lia, lia@x.com' });
  // Nany registra solicitação → tarefa para a Nana.
  queue.push(use('registrar_solicitacao', { projeto_id: projectId, assunto: 'Post de Natal', descricao: 'Quero um post de Natal' }), text('Registrei.'));
  await c.post('/api/assistente/nany', { message: 'registra um post de natal, pode registrar' });
  let tarefas = (await adm.get('/api/tarefas?para=nana')).data.items;
  assert.ok(tarefas.some(t => t.de === 'nena' && t.tipo === 'oportunidade'));
  assert.ok(tarefas.some(t => t.de === 'nany' && t.projeto_id === projectId));

  // Nana lê o resumo real e cria tarefa criativa para a Mary.
  queue.push(use('resumo_operacional', {}), use('criar_tarefa', { para: 'mary', titulo: 'Post de Natal para ' + projectId, descricao: 'Criar conceito', prioridade: 'alta', projeto_id: projectId }), text('Feito.'));
  await adm.post('/api/assistente/nana', { message: 'organiza aí' });
  const resumo = JSON.parse(calls.at(-2).messages.at(-1).content[0].content);
  assert.equal(resumo.solicitacoes_abertas.length >= 1, true);
  assert.equal(typeof resumo.financeiro.a_receber_pendente, 'number');
  const paraMary = (await adm.get('/api/tarefas?para=mary')).data.items;
  assert.equal(paraMary[0].de, 'nana');

  // Mary vê só as próprias tarefas e não mexe nas da Nana.
  const daNana = tarefas.find(t => t.para === 'nana');
  queue.push(use('atualizar_tarefa', { id: daNana.id, situacao: 'concluida', nota: 'x' }), text('Não posso.'));
  await adm.post('/api/assistente/mary', { message: 'conclui aquela' });
  assert.equal(lastToolResult().is_error, true);
  queue.push(use('atualizar_tarefa', { id: paraMary[0].id, situacao: 'concluida', nota: 'Conceito pronto' }), text('Concluí.'));
  await adm.post('/api/assistente/mary', { message: 'terminei' });
  const t = (await adm.get('/api/tarefas?situacao=concluida')).data.items.find(x => x.id === paraMary[0].id);
  assert.equal(t.historico.at(-1).por, 'mary');
  // Registro de execuções.
  const log = (await adm.get('/api/execucoes')).data.items;
  assert.ok(log.some(e => e.agente === 'mary' && e.ferramenta === 'atualizar_tarefa' && e.ok === 0));
  assert.ok(log.some(e => e.agente === 'nena' && e.ferramenta === 'registrar_contato' && e.ok === 1));
});

test('memória separada: a biblioteca da Mary não aparece para a Nana', async () => {
  const adm = await admin();
  queue.push(use('salvar_na_biblioteca', { tipo: 'regra_de_marca', titulo: 'Nunca usar "arrasou"', conteudo: 'Palavra proibida: arrasou' }), text('Guardado.'));
  await adm.post('/api/assistente/mary', { message: 'pode guardar essa correção' });
  assert.ok((await adm.get('/api/biblioteca')).data.items.some(i => i.titulo.includes('arrasou')));
  queue.push(use('consultar_notas', { busca: 'arrasou' }), text('Nada.'));
  await adm.post('/api/assistente/nana', { message: 'procura arrasou' });
  assert.deepEqual(JSON.parse(lastToolResult().content), []);
});
