// Regressões da auditoria geral (23/11/2026): sessão, origem, financeiro e tarefas.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import { createCoordenacao } from '../src/coordenacao.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-aud-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
  createUser(db, { email: 'cli@teste.com', role: 'client', password: 'senha-cliente-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body, origin = base) => {
    const headers = {}; if (origin) headers.Origin = origin;
    if (cookie) headers.Cookie = cookie;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
  };
  return { get: p => call('GET', p), post: (p, b = {}, o) => call('POST', p, b, o), cookie: () => cookie };
}
async function entrar(email, senha) { const a = agent(); assert.equal((await a.post('/api/login', { email, password: senha })).status, 200); return a; }

test('origem inválida ("null") é recusada com 403, não quebra o servidor', async () => {
  const a = agent();
  assert.equal((await a.post('/api/login', { email: 'x@x.com', password: 'y' }, 'null')).status, 403);
  assert.equal((await a.post('/api/login', { email: 'x@x.com', password: 'y' }, 'http://outro.site')).status, 403);
});

test('sessão vencida não vale e é apagada; logout encerra a sessão no servidor', async () => {
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/sessoes')).status, 200);
  db.prepare("UPDATE sessions SET expires_at = '2000-01-01T00:00:00.000Z'").run();
  assert.equal((await c.get('/api/sessoes')).status, 401);
  await entrar('cli@teste.com', 'senha-cliente-123'); // novo login limpa as vencidas
  assert.equal(db.prepare("SELECT COUNT(*) n FROM sessions WHERE expires_at < '2001'").get().n, 0);
  const d = await entrar('cli@teste.com', 'senha-cliente-123');
  await d.get('/sair');
  assert.equal((await d.get('/api/sessoes')).status, 401);
});

test('mesmo login: admin abre o painel admin; cliente é barrado nele', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await m.get('/api/painel-admin')).status, 200);
  assert.equal((await c.get('/api/painel-admin')).status, 403);
});

test('encerrar recorrência apaga só previsões futuras não pagas; o cliente vê o mesmo', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const cli = db.prepare("SELECT id FROM users WHERE email = 'cli@teste.com'").get().id;
  const hoje = new Date().toISOString().slice(0, 10);
  const inicio = new Date(Date.now() - 70 * 864e5).toISOString().slice(0, 10);
  assert.equal((await m.post('/api/financeiro/recorrencia', { cliente_id: cli, valor: '2000', dia_vencimento: 28, inicio, descricao: 'Mensalidade teste' })).status, 200);
  const rec = db.prepare('SELECT id FROM fin_recorrencias').get().id;
  const todas = db.prepare('SELECT * FROM fin_lancamentos WHERE recorrencia_id = ? ORDER BY vencimento').all(rec);
  assert.ok(todas.length >= 3, 'gera parcelas passadas, atual e do próximo mês');
  assert.ok(todas.every(l => l.valor === 200000 && !l.pago_em), 'previsão não é pagamento');
  const passada = todas.find(l => l.vencimento < hoje);
  assert.equal((await m.post('/api/financeiro/lancamento/' + passada.id, { action: 'pagar' })).status, 200);
  // gerar de novo não duplica
  await m.get('/api/financeiro');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_lancamentos WHERE recorrencia_id = ?').get(rec).n, todas.length);
  assert.equal((await m.post('/api/financeiro/encerrar-recorrencia/' + rec, {})).status, 200);
  const resto = db.prepare('SELECT * FROM fin_lancamentos WHERE recorrencia_id = ?').all(rec);
  assert.ok(resto.every(l => l.vencimento <= hoje || l.pago_em), 'nenhuma previsão futura em aberto');
  assert.ok(resto.some(l => l.id === passada.id && l.pago_em), 'pagamento registrado é preservado');
  await m.get('/api/financeiro');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_lancamentos WHERE recorrencia_id = ?').get(rec).n, resto.length, 'encerrada não volta a gerar');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  const meu = await c.get('/api/meu-financeiro');
  assert.equal(meu.status, 200);
  assert.equal(meu.data.items.length, resto.length);
});

test('tarefa idêntica ainda aberta não é criada de novo', () => {
  const coord = createCoordenacao(db);
  const a = coord.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'contrato_assinado', titulo: 'Conferir X', projetoId: 'p1' });
  const b = coord.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'contrato_assinado', titulo: 'Conferir X', projetoId: 'p1' });
  const c = coord.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'contrato_assinado', titulo: 'Conferir X', projetoId: 'p2' });
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('arquivos internos nunca são servidos (env, banco, código, prompts, contratos, travessia de pasta)', async () => {
  const a = agent();
  for (const p of ['/.env', '/.env.dev', '/data/ma-ry.db', '/ma-ry.db', '/server.js', '/package.json', '/src/db.js', '/prompts/nena.md', '/contratos/campos.md',
    '/assets/../server.js', '/assets/..%2fserver.js', '/assets/%2e%2e/%2e%2e/.env', '/assets/%E0%A4%A', '/assets/site.css.map', '/uploads/gallery/x', '/views/painel.html', '/.git/config', '/backup/painel.original.html']) {
    const r = await a.get(p);
    assert.ok([302, 400, 401, 403, 404].includes(r.status), p + ' → ' + r.status);
    assert.ok(typeof r.data !== 'string' || !/ANTHROPIC|SQLite format|import .* from|PRAGMA/.test(r.data), p + ' vazou conteúdo');
  }
});

test('estáticos: gzip, ETag e 304', async () => {
  const r1 = await fetch(base + '/assets/site.css', { headers: { 'Accept-Encoding': 'gzip' } });
  assert.equal(r1.status, 200);
  assert.equal(r1.headers.get('content-encoding'), 'gzip');
  const etag = r1.headers.get('etag'); assert.ok(etag);
  await r1.text();
  const r2 = await fetch(base + '/assets/site.css', { headers: { 'If-None-Match': etag } });
  assert.equal(r2.status, 304);
});

test('chaves e prompts internos não aparecem para visitante nem cliente', async () => {
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  for (const p of ['/', '/cliente', '/api/projects', '/api/sessoes']) {
    const r = await c.get(p);
    const txt = typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
    assert.ok(!/sk-ant-|GOOGLE_CLIENT_SECRET|INTEGRACOES_CHAVE|password_hash|token_hash/.test(txt), p);
  }
});

test('criar cliente em Meus projetos devolve o id do cliente e a ficha nasce para a administradora completar', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const r = await m.post('/api/projects', { title: 'Loja Nova', email: 'nova@teste.com', services: [0] });
  assert.equal(r.status, 200);
  assert.ok(r.data.clientId && /\/convite\//.test(r.data.inviteUrl));
  assert.equal((await m.post('/api/ficha?cliente=' + r.data.clientId, { tipo: 'pj', nome: 'Loja Nova LTDA', documento: '12.345.678/0001-90' })).status, 200);
  const f = await m.get('/api/ficha?cliente=' + r.data.clientId);
  assert.equal(f.data.ficha.nome, 'Loja Nova LTDA');
});
