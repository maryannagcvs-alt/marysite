// Nena econômica: prompt compacto, janela de 6 mensagens + memória resumida, modelo superior só quando precisa,
// e registro de tokens/custo. A OpenAI é simulada.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import { criarClienteOpenAI, custoUSD } from '../src/ia-openai.js';
import { recorteJanela, precisaEscalar } from '../src/assistentes.js';

test('janela começa numa fala da pessoa e nunca separa ferramenta do resultado', () => {
  const m = [
    { role: 'user', content: 'a' }, { role: 'assistant', content: 'b' },
    { role: 'user', content: 'c' }, { role: 'assistant', content: [{ type: 'tool_use', id: 't', name: 'x', input: {} }] },
    { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: 'ok' }] }, { role: 'assistant', content: 'd' },
    { role: 'user', content: 'e' }, { role: 'assistant', content: 'f' }, { role: 'user', content: 'g' },
  ];
  const j = recorteJanela(m, 8);
  assert.equal(j[0].role, 'user'); assert.equal(typeof j[0].content, 'string');
  assert.ok(j.length <= 7 && j.at(-1).content === 'g');
  assert.ok(!j.some((x, i) => Array.isArray(x.content) && x.content[0]?.type === 'tool_result' && j[i - 1]?.content?.[0]?.type !== 'tool_use'));
});

test('escalonamento só em conversa complexa; custo calculado pela tabela', () => {
  assert.equal(precisaEscalar('oi, quanto custa um site?'), false);
  assert.equal(precisaEscalar('achei caro, tem desconto?'), true);
  assert.equal(custoUSD('gpt-5-mini-2025-08-07', 1_000_000, 0, 0), 0.25);
  assert.equal(custoUSD('modelo-desconhecido', 10, 0, 10), null);
});

let server, db, dataDir;
after(() => { server?.close(); db?.close(); if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true }); });

test('conversa longa: manda só a janela + memória, escala no "desconto" e registra custo', async () => {
  const pedidos = [];
  const fetchImpl = async (url, init) => {
    const c = JSON.parse(init.body); pedidos.push(c);
    const resumo = !c.tools;
    return new Response(JSON.stringify({ model: c.model, usage: { prompt_tokens: 1000, completion_tokens: 40, prompt_tokens_details: { cached_tokens: 800 } },
      choices: [{ finish_reason: 'stop', message: { content: resumo ? 'Pessoa: Ana; loja de roupas; quer Instagram.' : 'Entendi! Me conta mais?' } }] }), { status: 200 });
  };
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-nena-eco-'));
  ({ server, db } = createApp({ dataDir, aiClient: criarClienteOpenAI({ apiKey: 'sk-teste', modelo: 'gpt-5-mini', fetchImpl }) }));
  await new Promise(r => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port;
  let conversationId = '';
  const falar = async message => { const d = await (await fetch(base + '/api/assistente/nena', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ message, conversationId }) })).json(); conversationId = d.conversationId; return d; };
  for (const t of ['oi', 'tenho uma loja de roupas', 'quero crescer no Instagram', 'posto pouco', 'não tenho tempo', 'quanto custa?']) await falar(t);
  const conversas = pedidos.filter(p => p.tools);
  const primeiro = conversas[0];
  assert.ok(primeiro.messages[0].content.length < 12000, 'prompt compacto: ' + primeiro.messages[0].content.length);
  assert.ok(!/TEXTO DAS PÁGINAS PÚBLICAS/.test(primeiro.messages[0].content), 'páginas só sob demanda');
  assert.ok(primeiro.tools.some(t => t.function.name === 'ler_pagina_do_site'));
  assert.equal(primeiro.reasoning_effort, 'minimal');
  assert.equal(primeiro.max_completion_tokens, 700);
  const ultimo = conversas.at(-1);
  assert.ok(ultimo.messages.filter(m => m.role !== 'system').length <= 7, 'só a janela vai para a IA');
  assert.ok(pedidos.some(p => !p.tools && /atualiza a memória/.test(p.messages[0].content)), 'fez o resumo');
  assert.ok(ultimo.messages.some(m => m.role === 'system' && /MEMÓRIA DESTA CONVERSA[\s\S]*Ana/.test(m.content)), 'memória entra no contexto');
  assert.equal(ultimo.model, 'gpt-5-mini');
  await falar('achei caro, tem desconto?');
  assert.equal(pedidos.at(-1).model, 'gpt-6.1-terra', 'objeção vai para o modelo superior');
  assert.equal(pedidos.at(-1).reasoning_effort, 'none');

  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
  const login = await fetch(base + '/api/login', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'mary@teste.com', password: 'senha-da-mary-123' }) });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const c = await (await fetch(base + '/api/ia-custos', { headers: { Cookie: cookie } })).json();
  const nena = c.porAgente.find(x => x.agente === 'nena');
  assert.equal(nena.chamadas, pedidos.length);
  assert.equal(nena.cache, 800 * pedidos.length);
  assert.ok(nena.custo_usd > 0 && nena.custo_por_atendimento_usd > 0);
  assert.equal((await fetch(base + '/api/ia-custos')).status, 401, 'visitante não vê custos');
});
