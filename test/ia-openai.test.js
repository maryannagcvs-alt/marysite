// A chave da OpenAI faz Nena, Nany, Nana e Mary funcionarem com o mesmo formato de conversa e de ferramentas.
// Nada aqui chama a OpenAI de verdade: o fetch é simulado.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { paraOpenAI, deOpenAI, ferramentasParaOpenAI, criarClienteOpenAI } from '../src/ia-openai.js';
import { createApp } from '../server.js';

test('conversão: histórico com ferramenta vira o formato da OpenAI e a resposta volta no formato de sempre', () => {
  const msgs = paraOpenAI({
    system: [{ type: 'text', text: 'Você é a Nena.' }],
    messages: [
      { role: 'user', content: 'oi' },
      { role: 'assistant', content: [{ type: 'text', text: 'Vou chamar a Mary.' }, { type: 'tool_use', id: 'c1', name: 'transferir_para_mary', input: { motivo: 'x', resumo: 'y' } }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'c1', content: 'feito' }] },
    ],
  });
  assert.deepEqual(msgs.map(m => m.role), ['system', 'user', 'assistant', 'tool']);
  assert.equal(msgs[2].tool_calls[0].function.name, 'transferir_para_mary');
  assert.deepEqual(JSON.parse(msgs[2].tool_calls[0].function.arguments), { motivo: 'x', resumo: 'y' });
  assert.equal(msgs[3].tool_call_id, 'c1');

  const tools = ferramentasParaOpenAI([{ name: 'a', description: 'd', input_schema: { type: 'object', properties: {} }, strict: true }, { type: 'web_search' }]);
  assert.equal(tools.length, 1);
  assert.equal(tools[0].function.strict, undefined);

  const r = deOpenAI({ choices: [{ finish_reason: 'tool_calls', message: { content: null, tool_calls: [{ id: 'c2', function: { name: 'a', arguments: '{"k":1}' } }] } }] });
  assert.equal(r.stop_reason, 'tool_use');
  assert.deepEqual(r.content, [{ type: 'tool_use', id: 'c2', name: 'a', input: { k: 1 } }]);
  assert.equal(deOpenAI({ choices: [{ finish_reason: 'stop', message: { content: 'Olá!' } }] }).stop_reason, 'end_turn');
  assert.equal(deOpenAI({ choices: [{ finish_reason: 'stop', message: { refusal: 'não' } }] }).stop_reason, 'refusal');
});

test('sem chave não cria cliente; erro da OpenAI não expõe a chave', async () => {
  assert.equal(criarClienteOpenAI({ apiKey: '' }), null);
  const c = criarClienteOpenAI({ apiKey: 'sk-teste-secreta', fetchImpl: async () => new Response(JSON.stringify({ error: { message: 'Incorrect API key' } }), { status: 401 }) });
  await assert.rejects(c.messages.create({ messages: [{ role: 'user', content: 'oi' }] }), e => e.status === 401 && !e.message.includes('sk-teste-secreta'));
});

let server, db, dataDir;
after(() => { server?.close(); db?.close(); if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true }); });

test('Nena conversa pela OpenAI e usa ferramenta de verdade (transferir para a Mary)', async () => {
  const pedidos = [];
  const respostas = [
    { choices: [{ finish_reason: 'tool_calls', message: { content: null, tool_calls: [{ id: 'call_1', function: { name: 'transferir_para_mary', arguments: JSON.stringify({ motivo: 'orcamento', resumo: 'Quer orçamento de site.' }) } }] } }] },
    { choices: [{ finish_reason: 'stop', message: { content: 'Prontinho! Chamei a Mary para falar com você.' } }] },
  ];
  const fetchImpl = async (url, init) => { pedidos.push({ url, init, corpo: JSON.parse(init.body) }); return new Response(JSON.stringify(respostas.shift()), { status: 200 }); };
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-openai-'));
  ({ server, db } = createApp({ dataDir, aiClient: criarClienteOpenAI({ apiKey: 'sk-teste', modelo: 'modelo-teste', fetchImpl }) }));
  await new Promise(r => server.listen(0, r));
  const base = 'http://localhost:' + server.address().port;
  const res = await fetch(base + '/api/assistente/nena', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'Quero um orçamento de site' }) });
  const data = await res.json();
  assert.equal(res.status, 200, JSON.stringify(data));
  assert.equal(pedidos.length, 2, 'duas idas: a da ferramenta e a da resposta final');
  assert.equal(pedidos[0].url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(pedidos[0].init.headers.Authorization, 'Bearer sk-teste');
  assert.equal(pedidos[0].corpo.model, 'modelo-teste');
  assert.equal(pedidos[0].corpo.messages[0].role, 'system');
  assert.ok(pedidos[0].corpo.tools.some(t => t.function.name === 'transferir_para_mary'));
  const tool = pedidos[1].corpo.messages.find(m => m.role === 'tool');
  assert.equal(tool?.tool_call_id, 'call_1', 'o resultado da ferramenta volta para a OpenAI');
  assert.ok(data.entries.some(e => /Chamei a Mary/.test(e.text || e.texto || JSON.stringify(e))));
  assert.ok(['humano', 'aguardando_mary'].includes(data.status), 'a ferramenta mudou o atendimento de verdade: ' + data.status);
});

test('resposta escrita duas vezes pelo modelo aparece uma vez só; listas e parágrafos diferentes ficam', async () => {
  const { semRepetir, deOpenAI } = await import('../src/ia-openai.js');
  const casos = [
    ['Oi! Dá pra pensar numa solução sim — para um café, automação ou um agente de IA pode ajudar a responder dúvidas repetidas, organizar pedidos e até apoiar agendamentos, dependendo do fluxo. O que mais lota seu WhatsApp hoje: reservas, cardápio, pedidos ou perguntas frequentes?', 'Oi! Dá pra avaliar uma solução sim: automação ou um agente de IA pode ajudar a responder dúvidas frequentes e organizar pedidos ou reservas. O que mais lota seu WhatsApp hoje: reservas, cardápio, pedidos ou perguntas repetidas?'],
    ['Oi! Dá pra pensar numa solução, sim — dependendo do que mais lota seu WhatsApp, podemos avaliar automação de atendimento, agendamento ou uma vitrine digital para o café. O que mais toma seu tempo hoje: responder dúvidas repetidas, receber pedidos ou organizar reservas?', 'Oi! Dá pra avaliar uma solução, sim — como automação de atendimento, agendamento ou uma vitrine digital. O melhor caminho depende do que mais chega por lá. O que mais toma seu tempo: responder dúvidas repetidas, receber pedidos ou organizar reservas?'],
  ];
  for (const [a, b] of casos) assert.equal(semRepetir(a + '\n' + b), a);
  assert.equal(deOpenAI({ choices: [{ message: { content: casos[0].join('\n') }, finish_reason: 'stop' }] }).content[0].text, casos[0][0]);
  const bom = 'A Maryanna trabalha com social media desde 2022 e atende negócios locais em Uberaba.\n\nSobre valores, cada projeto recebe uma proposta personalizada depois de entender a sua necessidade.\n- Pacote de conteúdo mensal com calendário, roteiro e legendas para Instagram\n- Pacote de conteúdo mensal com calendário, roteiro e legendas para TikTok';
  assert.equal(semRepetir(bom), bom);
});
