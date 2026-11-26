import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-membros-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'cliente@mb.test', role: 'client', password: 'senha-do-cliente-123', name: 'Cliente' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base, 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body && JSON.stringify(body), redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, location: res.headers.get('location'), data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
const CAD = { nome: 'Fã do Orkut', email: 'fa@mb.test', senha: 'senha-de-membro-1', idade: true, aceite: true };

test('migração: banco antigo ganha o papel membro, com backup e sem perder nenhuma linha', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-migra-'));
  const antigo = new DatabaseSync(path.join(dir, 'ma-ry.db'));
  antigo.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('admin','client')), password_hash TEXT, created_at TEXT NOT NULL);
    CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
    INSERT INTO users VALUES ('u1','a@a.test','Ana','admin','h1','2026-01-01'),('u2','c@c.test','Cli','client','h2','2026-01-02');
    INSERT INTO sessions VALUES ('t1','u2','2099-01-01','2026-01-02');`);
  antigo.close();
  const app = createApp({ dataDir: dir });
  const d = app.db;
  assert.deepEqual(d.prepare('SELECT id, email, name, role, password_hash, created_at FROM users ORDER BY id').all().map(r => ({ ...r })),
    [{ id: 'u1', email: 'a@a.test', name: 'Ana', role: 'admin', password_hash: 'h1', created_at: '2026-01-01' },
     { id: 'u2', email: 'c@c.test', name: 'Cli', role: 'client', password_hash: 'h2', created_at: '2026-01-02' }]);
  assert.equal(d.prepare('SELECT COUNT(*) n FROM sessions').get().n, 1, 'sessões continuam ligadas');
  d.prepare("INSERT INTO users (id, email, role, created_at) VALUES ('u3','m@m.test','membro','2026-01-03')").run();
  assert.throws(() => d.prepare("INSERT INTO users (id, email, role, created_at) VALUES ('u4','x@x.test','hacker','2026')").run());
  const backups = fs.readdirSync(path.join(dir, 'backups'));
  assert.equal(backups.length, 1);
  const copia = new DatabaseSync(path.join(dir, 'backups', backups[0]));
  assert.equal(copia.prepare('SELECT COUNT(*) n FROM users').get().n, 2);
  copia.close(); app.server.close(); d.close();
  // rodar de novo não migra outra vez
  const app2 = createApp({ dataDir: dir });
  assert.equal(fs.readdirSync(path.join(dir, 'backups')).length, 1);
  app2.server.close(); app2.db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('cadastro de membro: validações, sessão e conquistas no servidor', async () => {
  const a = agent();
  assert.equal((await a.post('/api/membro/cadastro', { ...CAD, aceite: false })).status, 400);
  assert.equal((await a.post('/api/membro/cadastro', { ...CAD, senha: 'curta' })).status, 400);
  const r = await a.post('/api/membro/cadastro', CAD);
  assert.equal(r.status, 200);
  assert.equal(r.data.conta.papel, 'membro');
  assert.equal((await a.get('/api/membro/eu')).data.conta.nome, 'Fã do Orkut');
  const ev = await a.post('/api/conquistas/evento', { evento: 'arte_criada' });
  assert.deepEqual(ev.data.novas.map(q => q.id), ['primeira-arte']);
});

test('membro é visitante no que já existia: sem Área do Cliente, sem APIs de cliente ou admin', async () => {
  const a = agent();
  assert.equal((await a.post('/api/login', { email: CAD.email, password: CAD.senha })).status, 200);
  for (const p of ['/api/projects', '/api/testimonials', '/api/scraps-admin', '/api/lixeira']) {
    assert.equal((await a.get(p)).status, 401, p);
  }
  const anonimo = agent();
  assert.deepEqual((await a.get('/api/theme')).data, (await anonimo.get('/api/theme')).data, 'tema: mesma resposta de um visitante');
  const pag = await a.get('/cliente');
  assert.ok([302, 303].includes(pag.status));
  assert.equal(pag.location, '/?conta=1');
});

test('cliente continua igual e vê o próprio papel; membro pode excluir a própria conta', async () => {
  const c = agent();
  await c.post('/api/login', { email: 'cliente@mb.test', password: 'senha-do-cliente-123' });
  assert.equal((await c.get('/api/projects')).status, 200);
  assert.equal((await c.get('/api/membro/eu')).data.conta.papel, 'client');
  assert.equal((await c.post('/api/membro/excluir', { senha: 'senha-do-cliente-123' })).status, 403, 'cliente não se exclui por aqui');

  const m = agent();
  await m.post('/api/login', { email: CAD.email, password: CAD.senha });
  assert.equal((await m.post('/api/membro/excluir', { senha: 'errada-errada' })).status, 401);
  assert.equal((await m.post('/api/membro/excluir', { senha: CAD.senha })).status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users WHERE email = ?').get(CAD.email).n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM conquistas_obtidas").get().n, 0, 'conquistas apagadas junto');
  assert.equal((await m.get('/api/membro/eu')).data.conta, null);
});
