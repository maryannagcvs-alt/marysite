import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-lixeira-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@lixo.test', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base };
    if (!(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body instanceof FormData ? body : body && JSON.stringify(body), redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function admin() { const a = agent(); assert.equal((await a.post('/api/login', { email: 'mary@lixo.test', password: 'senha-da-mary-123' })).status, 200); return a; }

test('apagar manda para a Lixeira; dá para restaurar e apagar de vez (com o arquivo)', async () => {
  const a = await admin();
  const GIF = Buffer.from('474946383961010001000000002c00000000010001000002024401003b', 'hex');
  const fd = new FormData(); fd.set('nome', 'Teste'); fd.set('licenca', 'minha'); fd.set('autorizado', 'sim'); fd.set('arquivo', new Blob([GIF]), 't.gif');
  const { id } = (await a.post('/api/winks-admin', fd)).data;
  const upload = db.prepare('SELECT upload_id FROM winks WHERE id = ?').get(id).upload_id;

  assert.equal((await a.post(`/api/winks-admin/${id}/excluir`, {})).status, 200);
  assert.equal(db.prepare('SELECT 1 FROM winks WHERE id = ?').get(id), undefined, 'some da lista');
  let lixo = (await a.get('/api/lixeira')).data.itens;
  const item = lixo.find(i => i.titulo === 'Wink: Teste');
  assert.ok(item, 'aparece na Lixeira');
  assert.ok(db.prepare('SELECT 1 FROM uploads WHERE id = ?').get(upload), 'o arquivo continua guardado');

  assert.equal((await a.post(`/api/lixeira/${item.id}/restaurar`, {})).status, 200);
  assert.ok(db.prepare('SELECT 1 FROM winks WHERE id = ?').get(id), 'voltou para o lugar');

  await a.post(`/api/winks-admin/${id}/excluir`, {});
  const item2 = (await a.get('/api/lixeira')).data.itens.find(i => i.titulo === 'Wink: Teste');
  assert.equal((await a.post(`/api/lixeira/${item2.id}/apagar`, {})).status, 200);
  assert.equal(db.prepare('SELECT 1 FROM uploads WHERE id = ?').get(upload), undefined, 'apagar de vez remove o arquivo');
  assert.ok(!(await a.get('/api/lixeira')).data.itens.some(i => i.titulo === 'Wink: Teste'));
});

test('winks originais também vão para a Lixeira e não voltam sozinhos', async () => {
  const a = await admin();
  const oi = db.prepare("SELECT id FROM winks WHERE nativo = 'oi'").get();
  await a.post(`/api/winks-admin/${oi.id}/excluir`, {});
  assert.equal(db.prepare("SELECT 1 FROM winks WHERE nativo = 'oi'").get(), undefined);
  assert.ok((await a.get('/api/lixeira')).data.itens.some(i => i.titulo === 'Wink: Oiii!'));
});

test('scrap apagado vai para a Lixeira; visitante e cliente não veem a Lixeira da MA RY', async () => {
  const a = await admin();
  await agent().post('/api/scraps', { name: 'Ana', message: 'Recado para apagar' });
  const s = (await a.get('/api/scraps-admin')).data.items.find(x => x.name === 'Ana');
  await a.post('/api/scraps-admin/' + s.id, { action: 'delete' });
  assert.ok((await a.get('/api/lixeira')).data.itens.some(i => i.titulo === 'Scrap de Ana'));
  assert.equal((await agent().get('/api/lixeira')).status, 401);

  const r = await a.post('/api/projects', { title: 'Loja Lixo', email: 'cli@lixo.test', services: [0] });
  const c = agent();
  await c.post('/api/convite', { token: r.data.inviteUrl.split('/convite/')[1], password: 'senha-cliente-123' });
  const doCliente = (await c.get('/api/lixeira')).data.itens;
  assert.ok(!doCliente.some(i => i.titulo === 'Scrap de Ana'), 'cliente não vê o que a MA RY apagou');
  const qualquer = (await a.get('/api/lixeira')).data.itens[0];
  assert.equal((await c.post(`/api/lixeira/${qualquer.id}/restaurar`, {})).status, 404);
  assert.equal((await c.post('/api/lixeira/esvaziar', {})).status, 200);
  assert.ok((await a.get('/api/lixeira')).data.itens.length > 0, 'esvaziar do cliente não mexe na Lixeira da MA RY');
});
