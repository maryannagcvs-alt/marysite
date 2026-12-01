// Preparação para o Railway: verificação de saúde e primeira administradora num banco novo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp, primeiraAdmin } from '../server.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-railway-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

test('/saude responde 200 sem login', async () => {
  const r = await fetch(base + '/saude');
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
});

test('primeiraAdmin cria a conta e o link só uma vez', () => {
  const log = console.log; console.log = () => {};
  try {
    assert.equal(primeiraAdmin(db, ''), null);
    const link = primeiraAdmin(db, 'Mary@Exemplo.com', 'https://site.up.railway.app/');
    assert.match(link, /^https:\/\/site\.up\.railway\.app\/convite\/[\w-]+$/);
    assert.equal(db.prepare("SELECT role FROM users WHERE email = 'mary@exemplo.com'").get().role, 'admin');
    assert.equal(primeiraAdmin(db, 'mary@exemplo.com', 'https://x'), null); // já existe admin: não mexe
  } finally { console.log = log; }
});
