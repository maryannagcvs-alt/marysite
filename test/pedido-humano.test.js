// No 3º pedido de atendimento humano na mesma conversa, a Mary recebe um push (uma vez só).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import { criarClienteOpenAI } from '../src/ia-openai.js';
import { PEDE_HUMANO } from '../src/assistentes.js';

let server, db, dataDir;
after(() => { server?.close(); db?.close(); if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true }); });

test('reconhece pedido de humano sem pegar conversa comum', () => {
  for (const t of ['quero falar com um humano', 'tem atendente?', 'quero falar com a Mary', 'chama a Mary por favor', 'cadê a Mary?']) assert.ok(PEDE_HUMANO.test(t), t);
  for (const t of ['quero um site', 'quanto custa?', 'tenho uma loja']) assert.ok(!PEDE_HUMANO.test(t), t);
});

test('push para a Mary só no terceiro pedido de humano', async () => {
  const enviados = [];
  const fetchImpl = async () => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: 'Posso te ajudar por aqui!' } }] }), { status: 200 });
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-humano-'));
  ({ server, db } = createApp({ dataDir, aiClient: criarClienteOpenAI({ apiKey: 'sk-teste', fetchImpl }), pushEnviar: async (sub, payload) => { enviados.push(JSON.parse(payload)); } }));
  await new Promise(r => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
  const login = await fetch(base + '/api/login', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'mary@teste.com', password: 'senha-da-mary-123' }) });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(base + '/api/push/assinar', { method: 'POST', headers: { Origin: base, Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ assinatura: { endpoint: 'https://push.exemplo.test/mary', keys: { p256dh: 'BOrx', auth: 'ax' } } }) })).status, 200);

  let conversationId = '';
  const falar = async message => { const d = await (await fetch(base + '/api/assistente/nena', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ message, conversationId }) })).json(); conversationId = d.conversationId; };
  const humanos = () => enviados.filter(e => /atendimento humano/i.test(JSON.stringify(e)));
  await falar('quero falar com um humano'); await falar('oi?'); await falar('tem atendente?');
  assert.equal(humanos().length, 0, 'dois pedidos ainda não avisam');
  await falar('quero falar com a Mary!');
  assert.equal(humanos().length, 1, 'terceiro pedido avisa');
  await falar('cadê a Mary?');
  assert.equal(humanos().length, 1, 'não repete o aviso');
});
