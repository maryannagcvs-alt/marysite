// Entrega de site/sistema: link + acesso de demonstração, no mesmo fluxo de aprovação das entregas em arquivo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-entrega-link-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base }; if (cookie) headers.Cookie = cookie; if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: (res.headers.get('content-type') || '').includes('json') ? await res.json() : await res.text() };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function entrar(email, senha) { const a = agent(); assert.equal((await a.post('/api/login', { email, password: senha })).status, 200); return a; }

test('Mary entrega o site com link e usuário demo; o cliente só vê depois da aprovação interna e decide', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const proj = await m.post('/api/projects', { title: 'Site da Loja', email: 'loja@teste.com', services: [0] });
  db.prepare('UPDATE users SET password_hash = (SELECT password_hash FROM users WHERE email = ?) WHERE email = ?').run('mary@teste.com', 'loja@teste.com');
  const id = proj.data.id;

  assert.equal((await m.post('/api/project/' + id, { kind: 'delivery_link', name: 'Site v1', link: 'javascript:alert(1)' })).status, 400, 'só http/https');
  const r = await m.post('/api/project/' + id, { kind: 'delivery_link', name: 'Site v1', material: 'site', link: 'https://demo.exemplo.com', usuario: 'cliente.demo', senha: 'demo-123', instrucoes: 'Teste o carrinho.' });
  assert.equal(r.status, 200);

  const c = await entrar('loja@teste.com', 'senha-da-mary-123');
  assert.equal((await c.post('/api/project/' + id, { kind: 'delivery_link', name: 'x', link: 'https://a.com' })).status, 403, 'cliente não publica entrega');
  let v = await c.get('/api/project/' + id);
  assert.ok(!v.data.files.some(f => f.demo), 'antes da aprovação interna o cliente não vê');

  const e = (await m.get('/api/project/' + id)).data.files.find(f => f.demo);
  assert.equal(e.demo.usuario, 'cliente.demo');
  await m.post('/api/project/' + id, { kind: 'delivery_gate', file: e.id, action: 'review' });
  await m.post('/api/project/' + id, { kind: 'delivery_gate', file: e.id, action: 'approve' });

  v = await c.get('/api/project/' + id);
  const vis = v.data.files.find(f => f.demo);
  assert.equal(vis.asset, 'https://demo.exemplo.com/');
  assert.deepEqual(vis.demo, { usuario: 'cliente.demo', senha: 'demo-123', instrucoes: 'Teste o carrinho.' });
});
