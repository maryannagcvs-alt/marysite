import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-caderno-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@cad.test', role: 'admin', password: 'senha-da-mary-123', name: 'Mary' });
  createUser(db, { email: 'cli@cad.test', role: 'client', password: 'senha-do-cliente-123', name: 'Loja da Cli' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base };
    if (!(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body instanceof FormData ? body : body && JSON.stringify(body) });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
const fd = (respostas, extra = {}) => { const f = new FormData(); f.set('respostas', JSON.stringify(respostas)); for (const [k, v] of Object.entries(extra)) f.set(k, v); return f; };

test('visitante entrega o caderno; só a administradora lê', async () => {
  const v = agent();
  assert.equal((await v.post('/api/caderno', fd({ nome: 'Ana', cor: 'rosa' }))).status, 400, 'precisa de pelo menos 3 respostas');
  assert.equal((await v.post('/api/caderno', fd({ nome: 'Ana', cor: 'rosa', comida: 'pizza', inventada: 'x' }))).status, 200);
  assert.equal((await v.get('/api/caderno-admin')).status, 403);
  const cli = agent(); await cli.post('/api/login', { email: 'cli@cad.test', password: 'senha-do-cliente-123' });
  assert.equal((await cli.get('/api/caderno-admin')).status, 403, 'cliente não lê cadernos dos outros');
  const mary = agent(); await mary.post('/api/login', { email: 'mary@cad.test', password: 'senha-da-mary-123' });
  const lista = (await mary.get('/api/caderno-admin')).data.itens;
  assert.equal(lista.length, 1);
  assert.deepEqual(lista[0].respostas, { nome: 'Ana', cor: 'rosa', comida: 'pizza' }, 'perguntas desconhecidas são ignoradas');
  assert.equal(lista[0].lido, false);
  await mary.post('/api/caderno-admin', { acao: 'lido', id: lista[0].id });
  assert.equal((await mary.get('/api/caderno-admin')).data.itens[0].lido, true);
});

test('cliente tem um caderno próprio e edita quando quiser', async () => {
  const cli = agent(); await cli.post('/api/login', { email: 'cli@cad.test', password: 'senha-do-cliente-123' });
  assert.deepEqual((await cli.get('/api/caderno/meu')).data.respostas, {});
  await cli.post('/api/caderno/meu', fd({ chamar: 'Cli', musica: 'Bubbly' }));
  await cli.post('/api/caderno/meu', fd({ chamar: 'Clizinha', musica: 'Bubbly', canal: 'WhatsApp' }));
  assert.equal((await cli.get('/api/caderno/meu')).data.respostas.chamar, 'Clizinha');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM cadernos WHERE tipo = 'cliente'").get().n, 1, 'um caderno só por cliente');
  assert.equal((await agent().get('/api/caderno/meu')).status, 403, 'visitante não tem caderno de cliente');
});
