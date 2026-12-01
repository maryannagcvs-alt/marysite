// Escola MA RY e Copiadora MA RY (The Mary City), 01/12/2026.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
const S = 'senha-escola-123';
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'escola-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@escola.local', role: 'admin', password: S });
  createUser(db, { email: 'ana@escola.local', name: 'Ana', role: 'client', password: S });
  createUser(db, { email: 'bia@escola.local', name: 'Bia', role: 'client', password: S });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });
function agente() {
  let cookie = '';
  const call = async (method, p, body) => {
    const form = body instanceof FormData;
    const headers = { Origin: base }; if (cookie) headers.Cookie = cookie; if (body && !form) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: form ? body : body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: (res.headers.get('content-type') || '').includes('json') ? await res.json() : await res.text() };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
const entrar = async e => { const a = agente(); assert.equal((await a.post('/api/login', { email: e, password: S })).status, 200); return a; };
const arquivo = (nome, tipo = 'image/png') => new Blob([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')], { type: tipo });
const projeto = pid => JSON.parse(db.prepare('SELECT data FROM projects WHERE id = ?').get(pid).data);

test('Escola: rascunho invisível, passos e conclusão pelo cliente, envio para revisão, feedback individual, treinamento geral e Academia', async () => {
  const m = await entrar('mary@escola.local'), a = await entrar('ana@escola.local'), b = await entrar('bia@escola.local');
  const { id: pa } = (await m.post('/api/projects', { title: 'Social Ana', email: 'ana@escola.local', services: [0] })).data;
  const { id: pb } = (await m.post('/api/projects', { title: 'Social Bia', email: 'bia@escola.local', services: [0] })).data;
  await m.post('/api/escola/' + pa, { kind: 'salvar', tipo: 'orientacao', titulo: 'Como gravar stories', texto: 'Luz natural', passos: 'Limpar a câmera\nGravar na vertical' });
  assert.equal((await a.get('/api/escola/' + pa)).data.itens.length, 0, 'rascunho não aparece');
  const it = (await m.get('/api/escola/' + pa)).data.itens[0];
  await m.post('/api/escola/' + pa, { kind: 'salvar', id: it.id, tipo: 'orientacao', titulo: it.titulo, texto: 'Luz natural', passos: 'Limpar a câmera\nGravar na vertical', publicado: true });
  let s = (await a.get('/api/escola/' + pa)).data;
  assert.equal(s.itens.length, 1); assert.equal(s.progresso.total, 1);
  assert.ok((await a.get('/api/academia/' + pa)).data.grupos.some(g => g.id === 'escola'), 'aparece na Academia');
  assert.equal((await a.post('/api/escola/' + pa, { kind: 'concluir', item: it.id })).status, 409, 'precisa dos passos');
  await a.post('/api/escola/' + pa, { kind: 'passo', item: it.id, indice: 0, feito: true });
  await a.post('/api/escola/' + pa, { kind: 'passo', item: it.id, indice: 1, feito: true });
  assert.equal((await m.post('/api/escola/' + pa, { kind: 'passo', item: it.id, indice: 0, feito: false })).status, 403, 'admin não marca pelo cliente');
  assert.equal((await a.post('/api/escola/' + pa, { kind: 'concluir', item: it.id })).status, 200);
  s = (await a.get('/api/escola/' + pa)).data; assert.equal(s.progresso.concluidos, 1);
  assert.equal(((await a.get('/api/academia/' + pa)).data.grupos.find(g => g.id === 'escola')), undefined, 'concluído sai da Academia');
  assert.equal((await a.post('/api/escola/' + pa, { kind: 'salvar', tipo: 'orientacao', titulo: 'x' })).status, 403, 'cliente não escreve');
  assert.equal((await b.get('/api/escola/' + pa)).status, 404, 'outra cliente não entra');
  // envio do cliente para revisão e feedback individual
  const fd = new FormData(); fd.set('revisao', '1'); fd.set('file', arquivo(), 'story.png');
  assert.equal((await a.post('/api/upload/' + pa, fd)).status, 200);
  s = (await m.get('/api/escola/' + pa)).data; assert.equal(s.envios.length, 1); assert.equal(s.envios[0].feedback, false);
  await m.post('/api/escola/' + pa, { kind: 'salvar', tipo: 'feedback', titulo: 'Seu story', texto: 'Ótima luz; corte os 2 primeiros segundos', arquivo_id: s.envios[0].id, publicado: true });
  s = (await a.get('/api/escola/' + pa)).data;
  assert.equal(s.envios[0].feedback, true); assert.equal(s.itens.find(i => i.tipo === 'feedback').arquivo.nome, 'story.png');
  await a.post('/api/escola/' + pa, { kind: 'visto', item: s.itens.find(i => i.tipo === 'feedback').id });
  // treinamento geral aparece para todos os clientes
  await m.post('/api/escola/' + pa, { kind: 'salvar', tipo: 'treinamento', titulo: 'Reels em 5 passos', geral: true, publicado: true });
  assert.ok((await b.get('/api/escola/' + pb)).data.itens.some(i => i.titulo === 'Reels em 5 passos' && i.geral));
  assert.equal((await b.get('/api/escola/' + pb)).data.itens.some(i => i.titulo === 'Como gravar stories'), false, 'orientação é individual');
});

test('Copiadora: só o que foi aprovado/liberado, título público, artes aprovadas, materiais da MA RY e isolamento', async () => {
  const m = await entrar('mary@escola.local'), a = await entrar('ana@escola.local'), b = await entrar('bia@escola.local');
  const pid = db.prepare("SELECT id FROM projects WHERE title = 'Social Ana'").get().id;
  const ok = (await m.post('/api/os/conteudo', { projeto_id: pid, titulo: 'Interno: reforçar venda', titulo_cliente: 'Dica de segunda', formato: 'Carrossel', data: '2099-01-05', legenda: 'Bom dia! ☀️', hashtags: '#cafe', aprovacao_externa: 'Aprovou por WhatsApp' })).data;
  await m.post('/api/os/conteudo/' + ok.id, { etapa: 'agendado' });
  const nao = (await m.post('/api/os/conteudo', { projeto_id: pid, titulo: 'Ainda em arte', formato: 'Post', legenda: 'NAO-APROVADA' })).data;
  await m.post('/api/os/conteudo/' + nao.id, { etapa: 'arte' });
  // entrega aprovada pelo cliente e outra sem decisão
  const up = async nome => { const fd = new FormData(); fd.set('delivery', '1'); fd.set('file', arquivo(), nome); await m.post('/api/upload/' + pid, fd); const f = projeto(pid).files.at(-1); await m.post('/api/project/' + pid, { kind: 'delivery_gate', file: f.id, action: 'review' }); await m.post('/api/project/' + pid, { kind: 'delivery_gate', file: f.id, action: 'approve' }); return f.id; };
  const f1 = await up('arte-aprovada.png'); await up('arte-pendente.png');
  await a.post('/api/project/' + pid, { kind: 'review', file: f1, decision: 'Aprovado' });
  const sup = new FormData(); sup.set('file', arquivo(), 'logo-oficial.png'); await m.post('/api/upload/' + pid, sup);
  const c = (await a.get('/api/copiadora/' + pid)).data;
  const txt = JSON.stringify(c);
  assert.ok(c.itens.some(i => i.tipo === 'legenda' && i.texto === 'Bom dia! ☀️' && i.titulo === 'Dica de segunda' && /#cafe/.test(i.extras)));
  assert.ok(c.itens.some(i => i.tipo === 'arte' && i.arquivo.nome === 'arte-aprovada.png'));
  assert.ok(c.itens.some(i => i.tipo === 'material' && i.titulo === 'logo-oficial.png'));
  for (const s of ['NAO-APROVADA', 'arte-pendente', 'Interno: reforçar', 'story.png', 'WhatsApp']) assert.equal(txt.includes(s), false, 'não deveria aparecer: ' + s);
  assert.equal((await b.get('/api/copiadora/' + pid)).status, 404);
  assert.equal((await a.post('/api/copiadora/' + pid, {})).status, 405, 'só leitura');
});
