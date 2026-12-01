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

test('importação: recebe o pacote em partes, confere e aplica ao ligar', async () => {
  const { receberImportacao, aplicarImportacaoPendente } = await import('../src/importar.js');
  const { execFileSync } = await import('node:child_process');
  const http = await import('node:http');
  const destino = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-imp-'));
  const origem = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-pac-'));
  fs.mkdirSync(path.join(origem, 'uploads', 'music'), { recursive: true });
  fs.writeFileSync(path.join(origem, 'uploads', 'music', 'som.mp3'), 'som da mary');
  fs.writeFileSync(path.join(origem, 'ma-ry-20261201-1200.db'), 'banco');
  const pacote = path.join(os.tmpdir(), 'mary-pacote-' + Date.now() + '.tar.gz');
  execFileSync('tar', ['-czf', path.basename(pacote), '-C', origem, '.'], { cwd: os.tmpdir() });
  fs.writeFileSync(path.join(destino, 'ma-ry.db'), 'banco antigo');
  const token = 'x'.repeat(30);
  let reiniciou = false;
  const srv = http.createServer((req, res) => receberImportacao(req, res, new URL(req.url, 'http://l'), destino, { token, reiniciar: () => { reiniciou = true; } }).then(h => { if (!h) { res.writeHead(404); res.end(); } }));
  await new Promise(r => srv.listen(0, r));
  const url = 'http://localhost:' + srv.address().port + '/importar-dados';
  try {
    assert.equal((await fetch(url + '?parte=1&total=1', { method: 'PUT', body: 'x', headers: { Authorization: 'Bearer errado' } })).status, 403);
    const bytes = fs.readFileSync(pacote), meio = Math.floor(bytes.length / 2);
    const r1 = await fetch(url + '?parte=2&total=2', { method: 'PUT', body: bytes.subarray(meio), headers: { Authorization: 'Bearer ' + token } });
    assert.deepEqual((await r1.json()).faltam, [1]);
    const r2 = await fetch(url + '?parte=1&total=2', { method: 'PUT', body: bytes.subarray(0, meio), headers: { Authorization: 'Bearer ' + token } });
    assert.equal(r2.status, 200); assert.equal((await r2.json()).completo, true); assert.ok(reiniciou);
  } finally { srv.close(); }
  assert.equal(aplicarImportacaoPendente(destino, () => {}), true);
  assert.equal(fs.readFileSync(path.join(destino, 'ma-ry.db'), 'utf8'), 'banco');
  assert.equal(fs.readFileSync(path.join(destino, 'uploads', 'music', 'som.mp3'), 'utf8'), 'som da mary');
  const guarda = fs.readdirSync(destino).find(n => n.startsWith('antes-da-restauracao-'));
  assert.equal(fs.readFileSync(path.join(destino, guarda, 'ma-ry.db'), 'utf8'), 'banco antigo');
  assert.equal(aplicarImportacaoPendente(destino, () => {}), false);
  for (const p of [destino, origem, pacote]) fs.rmSync(p, { recursive: true, force: true });
});

test('importação desligada sem IMPORTAR_TOKEN', async () => {
  const r = await fetch(base + '/importar-dados?parte=1&total=1', { method: 'PUT', body: 'x' });
  assert.equal(r.status, 404);
});

test('limpeza das contas de teste: só os e-mails de teste, mantém a administradora', async () => {
  const { limparContasTeste } = await import('../src/limpeza-teste.js');
  const { createUser } = await import('../src/auth.js');
  const { newId, now } = await import('../src/db.js');
  const { emptyProject } = await import('../src/projects.js');
  createUser(db, { email: 'dona@site.test', role: 'admin', password: 'senha-da-dona-123' });
  const t = createUser(db, { email: 'cliente1@teste.local', role: 'client', password: 'senha-teste-1234' });
  createUser(db, { email: 'admin@teste.local', role: 'admin', password: 'senha-teste-1234' });
  createUser(db, { email: 'cliente-real@site.test', role: 'client', password: 'senha-real-1234' });
  db.prepare('INSERT INTO projects (id, title, client_id, sample, data, created_at) VALUES (?, ?, ?, 0, ?, ?)').run(newId(), 'Loja Teste 1', t.id, JSON.stringify(emptyProject('Loja Teste 1', [0])), now());
  assert.equal(limparContasTeste(db, dataDir, () => {}), 2);
  const emails = db.prepare('SELECT email FROM users').all().map(u => u.email);
  assert.ok(emails.includes('dona@site.test') && emails.includes('cliente-real@site.test'));
  assert.ok(!emails.includes('cliente1@teste.local') && !emails.includes('admin@teste.local'));
  assert.equal(db.prepare("SELECT COUNT(*) n FROM projects WHERE title = 'Loja Teste 1'").get().n, 0);
  assert.equal(limparContasTeste(db, dataDir, () => {}), 0);
});
