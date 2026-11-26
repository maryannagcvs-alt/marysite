// Auditoria de permissões: um cliente logado não pode ler nem escrever nas rotas administrativas,
// e não enxerga dados de outro cliente. (Ocultar menu não basta: o servidor precisa negar.)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-perm-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
  createUser(db, { email: 'cliente-a@teste.com', role: 'client', password: 'senha-cliente-a-123' });
  createUser(db, { email: 'cliente-b@teste.com', role: 'client', password: 'senha-cliente-b-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base };
    if (cookie) headers.Cookie = cookie;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function entrar(email, senha) { const a = agent(); const r = await a.post('/api/login', { email, password: senha }); assert.equal(r.status, 200); return a; }

const ADMIN_GET = ['/api/painel-admin', '/api/mensagens', '/api/crm', '/api/scraps-admin', '/api/atendimentos', '/api/tarefas', '/api/execucoes', '/api/biblioteca', '/api/conhecimento',
  '/api/gallery', '/api/music-admin', '/api/google', '/api/caderno-admin', '/api/financeiro', '/api/clientes', '/api/contratos', '/api/internos',
  '/api/empresa', '/api/winks/admin', '/api/moderacao']; // a lixeira e os acessos do cliente são dele (testados à parte)
const ADMIN_POST = [['/api/crm', {}], ['/api/scraps-admin/x', { action: 'approve' }], ['/api/financeiro', {}], ['/api/clientes', {}], ['/api/contratos', {}],
  ['/api/music-admin', {}], ['/api/conhecimento', {}], ['/api/tarefas', {}], ['/api/lixeira', { acao: 'esvaziar' }], ['/api/assistente/nana', { message: 'oi' }], ['/api/assistente/mary', { message: 'oi' }]];

test('cliente não acessa nenhuma rota administrativa (leitura)', async () => {
  const c = await entrar('cliente-a@teste.com', 'senha-cliente-a-123');
  for (const rota of ADMIN_GET) {
    const r = await c.get(rota);
    assert.ok([401, 403, 404].includes(r.status), `${rota} respondeu ${r.status} para cliente`);
  }
});

test('cliente não escreve em rota administrativa', async () => {
  const c = await entrar('cliente-a@teste.com', 'senha-cliente-a-123');
  for (const [rota, corpo] of ADMIN_POST) {
    const r = await c.post(rota, corpo);
    assert.ok([400, 401, 403, 404, 405].includes(r.status) && r.status !== 200, `${rota} respondeu ${r.status} para cliente`);
    assert.notEqual(r.status, 200, rota);
  }
});

test('visitante sem login também é barrado', async () => {
  const v = agent();
  for (const rota of ['/api/crm', '/api/financeiro', '/api/clientes', '/api/projects']) {
    const r = await v.get(rota);
    assert.ok([401, 403, 404].includes(r.status), `${rota} respondeu ${r.status} para visitante`);
  }
});

test('um cliente não vê o projeto de outro', async () => {
  const mary = await entrar('mary@teste.com', 'senha-da-mary-123');
  const novo = await mary.post('/api/projects', { title: 'Projeto do cliente B', email: 'cliente-b@teste.com' });
  assert.ok([200, 201].includes(novo.status), JSON.stringify(novo.data));
  const id = novo.data.id;
  const a = await entrar('cliente-a@teste.com', 'senha-cliente-a-123');
  const lista = await a.get('/api/projects');
  assert.equal(lista.status, 200);
  assert.ok(!JSON.stringify(lista.data).includes('Projeto do cliente B'), 'cliente A viu o projeto do cliente B na lista');
  const direto = await a.get('/api/project/' + id);
  assert.equal(direto.status, 404, 'cliente A abriu o projeto do cliente B pela URL');
  const b = await entrar('cliente-b@teste.com', 'senha-cliente-b-123');
  assert.equal((await b.get('/api/project/' + id)).status, 200);
});

test('rotas do próprio cliente (arquivo, acessos) ignoram ?cliente= de outra pessoa', async () => {
  const b = db.prepare("SELECT id FROM users WHERE email = 'cliente-b@teste.com'").get().id;
  const bAgent = await entrar('cliente-b@teste.com', 'senha-cliente-b-123');
  assert.equal((await bAgent.post('/api/acessos', { plataforma: 'Plataforma secreta do B' })).status, 200);
  const a = await entrar('cliente-a@teste.com', 'senha-cliente-a-123');
  const r = await a.get('/api/acessos?cliente=' + b);
  assert.equal(r.status, 200);
  assert.ok(!JSON.stringify(r.data).includes('Plataforma secreta do B'), 'cliente A viu os acessos do cliente B');
});

test('Meu Painel da administradora responde com widgets de dados reais', async () => {
  const mary = await entrar('mary@teste.com', 'senha-da-mary-123');
  const r = await mary.get('/api/painel-admin');
  assert.equal(r.status, 200);
  assert.ok(Array.isArray(r.data.widgets) && r.data.widgets.length >= 10);
  for (const w of r.data.widgets) assert.ok(w.abrir && (w.abrir.app || w.abrir.janela), 'widget sem destino: ' + w.id);
});

test('sair dos outros aparelhos encerra as outras sessões e mantém a atual', async () => {
  const celular = await entrar('cliente-a@teste.com', 'senha-cliente-a-123');
  const notebook = await entrar('cliente-a@teste.com', 'senha-cliente-a-123');
  const lista = await notebook.get('/api/sessoes');
  assert.equal(lista.status, 200);
  assert.ok(lista.data.items.length >= 2);
  assert.equal(lista.data.items.filter(s => s.atual).length, 1);
  assert.ok(!JSON.stringify(lista.data).includes('token'), 'não pode expor tokens');
  const r = await notebook.post('/api/sessoes/encerrar-outras');
  assert.equal(r.status, 200); assert.ok(r.data.encerradas >= 1);
  assert.equal((await notebook.get('/api/projects')).status, 200, 'o aparelho atual continua entrando');
  assert.equal((await celular.get('/api/projects')).status, 401, 'o outro aparelho foi desconectado');
});
