// Avisos no celular (Web Push): quem recebe mensagem no bate-papo é avisado; sem a IA, a conversa da Nany vai para a Mary.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir; const enviados = [];
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-avisos-'));
  ({ server, db } = createApp({ dataDir, pushEnviar: async (sub, payload) => { enviados.push({ endpoint: sub.endpoint, ...JSON.parse(payload) }); } }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@avisos.test', role: 'admin', password: 'senha-da-mary-123' });
  createUser(db, { email: 'cli@avisos.test', role: 'client', password: 'senha-do-cli-123', name: 'Loja da Ana' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base }; if (cookie) headers.Cookie = cookie;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
const sub = n => ({ endpoint: 'https://push.exemplo.test/' + n, keys: { p256dh: 'BOr' + n, auth: 'a' + n } });
const espera = () => new Promise(r => setTimeout(r, 150));

test('chave pública e assinatura só com login', async () => {
  assert.match((await agent().get('/api/push/chave')).data.chave, /^[A-Za-z0-9_-]{40,}$/);
  assert.equal((await agent().post('/api/push/assinar', { assinatura: sub('x') })).status, 401);
  assert.ok(fs.existsSync(path.join(dataDir, '.vapid.json')), 'chaves guardadas na pasta de dados');
});

test('criança manda mensagem para a Tia Mary: a Mary recebe o aviso', async () => {
  const mary = agent(); await mary.post('/api/login', { email: 'mary@avisos.test', password: 'senha-da-mary-123' });
  assert.equal((await mary.post('/api/push/assinar', { assinatura: sub('mary') })).status, 200);
  await mary.post('/api/criancas/admin/contas', { nome: 'Lia', usuario: 'lia', senha: 'flores12', nivel: 1 });
  const k = agent(); await k.post('/api/criancas/entrar', { usuario: 'lia', senha: 'flores12' });
  assert.equal((await k.post('/api/push/assinar', { assinatura: sub('lia') })).status, 200, 'a criança também pode ativar');
  enviados.length = 0;
  await k.post('/api/criancas/conversas/tia-mary', { texto: 'Oi tia!' }); await espera();
  assert.deepEqual(enviados.map(e => [e.endpoint, e.titulo, e.texto]), [['https://push.exemplo.test/mary', '💬 Lia', 'Oi tia!']]);
  enviados.length = 0;
  const lia = (await mary.get('/api/criancas/conversas')).data.contatos.find(c => c.nome === 'Lia');
  await mary.post('/api/criancas/conversas/' + lia.chave, { texto: 'Oi, Lia!' }); await espera();
  assert.deepEqual(enviados.map(e => [e.endpoint, e.titulo, e.url]), [['https://push.exemplo.test/lia', '💬 Tia Mary', '/criancas']]);
});

test('sem a IA, a conversa da Nany vai direto para a Mary e ela é avisada', async () => {
  const cli = agent(); await cli.post('/api/login', { email: 'cli@avisos.test', password: 'senha-do-cli-123' });
  enviados.length = 0;
  const r = await cli.post('/api/assistente/nany', { message: 'Preciso de ajuda com o meu projeto' });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.status, 'humano');
  assert.match(r.data.entries.at(-1).text || r.data.entries.at(-1).texto || JSON.stringify(r.data.entries.at(-1)), /Mary em pessoa/);
  await espera();
  assert.equal(enviados.length, 1); assert.equal(enviados[0].titulo, '💬 Loja da Ana');
});
