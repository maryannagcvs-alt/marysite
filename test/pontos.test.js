// Pontos MA RY dos joguinhos: só ficam guardados com conta, com limite por partida e por dia.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-pts-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'cli@teste.com', role: 'client', password: 'senha-do-cliente-1' });
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base }; if (cookie) headers.Cookie = cookie;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}

test('sem conta os pontos não são guardados', async () => {
  const v = agent();
  assert.equal((await v.post('/api/pontos', { jogo: 'stop', pontos: 50 })).status, 401);
  assert.equal((await v.get('/api/pontos')).data.conta, false);
});

test('com conta acumula, com limite por partida e por dia, e jogo desconhecido é recusado', async () => {
  const c = agent(); assert.equal((await c.post('/api/login', { email: 'cli@teste.com', password: 'senha-do-cliente-1' })).status, 200);
  assert.equal((await c.post('/api/pontos', { jogo: 'xyz', pontos: 10 })).status, 400);
  const r1 = await c.post('/api/pontos', { jogo: 'forca', pontos: 9999 });
  assert.equal(r1.data.ganhou, 40, 'limite por partida da forca');
  for (let i = 0; i < 6; i++) await c.post('/api/pontos', { jogo: 'forca', pontos: 40 });
  const g = await c.get('/api/pontos');
  assert.equal(g.data.saldo, 200, 'limite por dia da forca');
  const fim = await c.post('/api/pontos', { jogo: 'forca', pontos: 40 });
  assert.equal(fim.data.ganhou, 0); assert.equal(fim.data.limiteDoDia, true);
  assert.equal((await c.get('/api/pontos/admin')).status, 403, 'só a Mary vê o ranking de pontos');
  const m = agent(); await m.post('/api/login', { email: 'mary@teste.com', password: 'senha-da-mary-123' });
  const adm = await m.get('/api/pontos/admin');
  assert.equal(adm.status, 200); assert.equal(adm.data.items[0].s, 200);
});
