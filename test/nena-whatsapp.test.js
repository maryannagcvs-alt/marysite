// A Nena atende pelo chat: não recebe nem envia número ou link de WhatsApp.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createApp } from '../server.js';
import { criarClienteOpenAI } from '../src/ia-openai.js';
import { semWhatsApp } from '../src/assistentes.js';

test('semWhatsApp tira telefone e link, mas mantém datas e horários', () => {
  assert.equal(semWhatsApp('Chama no (11) 94279-6857 ou https://wa.me/5511942796857 ok'), 'Chama no ou ok');
  assert.equal(semWhatsApp('Atendo de 10h às 18h, desde 21/11/2026.'), 'Atendo de 10h às 18h, desde 21/11/2026.');
});

let server, db, dataDir;
after(() => { server?.close(); db?.close(); if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true }); });

test('a Nena não lê o número e, se a IA escrever um, ele não chega ao visitante', async () => {
  let sistema = '';
  const fetchImpl = async (url, init) => { const c = JSON.parse(init.body); sistema = c.messages[0].content;
    return new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: 'Claro! Me conta o que você precisa. Ou chama no (11) 94279-6857.' } }] }), { status: 200 }); };
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-nena-wa-'));
  ({ server, db } = createApp({ dataDir, aiClient: criarClienteOpenAI({ apiKey: 'sk-teste', fetchImpl }) }));
  await new Promise(r => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port;
  const d = await (await fetch(base + '/api/assistente/nena', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Qual o WhatsApp?' }) })).json();
  assert.ok(sistema.includes('Nunca envie número de WhatsApp'), 'regra no prompt');
  assert.ok(!/94279|wa\.me/.test(sistema), 'número fora do que a Nena lê');
  const txt = d.entries.filter(e => e.from === 'nena').map(e => e.text).join(' ');
  assert.ok(txt.includes('Me conta o que você precisa'));
  assert.ok(!/94279/.test(txt), 'número não chega ao visitante');
});
