import test, { after } from 'node:test';
after(() => setTimeout(() => process.exit(), 200).unref());
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';

test('currículo: abre sem login, com todos os arquivos, e o PDF é entregue', async t => {
  const { server, db } = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'mary-cv-')) });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  t.after(() => { server.closeAllConnections?.(); server.close(); db.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const rota of ['/curriculo', '/curriculo?imprimir=1']) {
    const r = await fetch(base + rota), html = await r.text();
    assert.equal(r.status, 200);
    assert.match(html, /Maryanna Gonçalves/);
    assert.match(html, /noindex/);
    for (const u of new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1]))) {
      const a = await fetch(base + u, { method: 'HEAD' });
      assert.equal(a.status, 200, u);
    }
  }
  const pdf = await fetch(base + '/assets/curriculo/curriculo-ma-ry.pdf');
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
});

test('currículo: a Nena recebe o texto inteiro e sem telefone', async () => {
  const { textoCurriculo } = await import('../src/curriculo.js');
  const t = textoCurriculo();
  assert.ok(t.length < 5000, 'passou do limite da ferramenta ler_pagina_do_site: ' + t.length);
  assert.match(t, /Cientista do Marketing/);
  assert.doesNotMatch(t, /99729/);
});

test('Nena: modo de recrutamento separado do comercial, com registro da vaga', async t => {
  const { criarClienteOpenAI } = await import('../src/ia-openai.js');
  const { ehRecrutamento } = await import('../src/assistentes.js');
  for (const s of ['Temos uma vaga CLT para analista', 'sou recrutadora', 'vi o currículo da Maryanna']) assert.ok(ehRecrutamento(s), s);
  for (const s of ['quero um site', 'tem vaga na agenda sexta?', 'queria contratar vocês pro meu instagram']) assert.ok(!ehRecrutamento(s), s);
  const pedidos = []; let ferramenta = null;
  const fetchImpl = async (u, init) => {
    const c = JSON.parse(init.body); pedidos.push(c);
    const f = ferramenta; ferramenta = null;
    return new Response(JSON.stringify({ model: c.model, usage: {}, choices: [{ message: f ? { tool_calls: [{ id: 'x' + pedidos.length, function: { name: f[0], arguments: JSON.stringify(f[1]) } }] } : { content: 'Certo!' } }] }), { status: 200 });
  };
  const { server, db } = createApp({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'mary-rh-')), aiClient: criarClienteOpenAI({ apiKey: 'sk-teste', fetchImpl }) });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  t.after(() => { server.closeAllConnections?.(); server.close(); db.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const falar = async corpo => (await fetch(base + '/api/assistente/nena', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })).json();
  const nomes = p => p.tools.map(x => x.function.name);
  // site: conversa comum continua comercial
  await falar({ message: 'quero um site' });
  assert.ok(nomes(pedidos.at(-1)).includes('registrar_contato'));
  // currículo: já começa no modo de recrutamento e registra a vaga
  ferramenta = ['registrar_oportunidade', { nome: 'Ana', contato: 'ana@empresa.com', empresa: 'Empresa X', vaga: 'Analista de marketing', regime: 'CLT', resumo: 'Quer entrevista.' }];
  const d = await falar({ message: 'oi', pagina: 'curriculo' });
  assert.ok(nomes(pedidos.at(-1)).includes('registrar_oportunidade') && !nomes(pedidos.at(-1)).includes('registrar_contato'));
  assert.match(pedidos.at(-1).messages[0].content, /MODO DE RECRUTAMENTO/);
  assert.doesNotMatch(pedidos.at(-1).messages[0].content, /BASE DE CONHECIMENTO|99729/);
  const lead = JSON.parse(db.prepare('SELECT data FROM leads').get().data);
  assert.equal(lead.source, 'Nena · recrutamento'); assert.match(lead.notes, /Regime: CLT/);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM tarefas_agentes WHERE tipo = 'oportunidade_emprego'").get().n, 1);
  // quem queria um serviço volta para o atendimento comercial e fica nele
  ferramenta = ['mudar_para_comercial', {}];
  await falar({ message: 'na verdade quero um site', pagina: 'curriculo', conversationId: d.conversationId });
  assert.ok(nomes(pedidos.at(-1)).includes('registrar_contato'));
});
