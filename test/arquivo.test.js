import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import { porExtenso } from '../src/arquivo.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-arquivo-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@arq.test', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base }; if (cookie) headers.Cookie = cookie;
    let payload = body; if (body && !(body instanceof FormData)) { payload = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
    const res = await fetch(base + p, { method, headers, body: payload, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function admin() { const a = agent(); await a.post('/api/login', { email: 'mary@arq.test', password: 'senha-da-mary-123' }); return a; }
async function client(adm, email) {
  const r = await adm.post('/api/projects', { title: 'Projeto ' + email, email, services: [0] });
  const c = agent(); await c.post('/api/convite', { token: r.data.inviteUrl.split('/convite/')[1], password: 'senha-cliente-123' });
  const id = db.prepare('SELECT id FROM users WHERE email = ?').get(email).id;
  return { c, projectId: r.data.id, id };
}
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');

test('valor por extenso', () => {
  assert.equal(porExtenso(151800), 'mil quinhentos e dezoito reais');
  assert.equal(porExtenso(200000), 'dois mil reais');
  assert.equal(porExtenso(1), 'um centavo');
  assert.equal(porExtenso(100050), 'mil reais e cinquenta centavos');
});

test('contrato: gera do modelo, bloqueia envio com campos faltando, cliente assina e devolve', async () => {
  const adm = await admin();
  const { c, id } = await client(adm, 'contrato@arq.test');
  // Sem ficha e sem dados da MA RY: campos ficam [PREENCHER] e o envio é bloqueado.
  const g1 = await adm.post('/api/contratos/gerar', { cliente_id: id, modelo: 'social-media', valor: '1.518,00', dia_vencimento: 10, inicio: '2026-12-01', prazo_meses: 6, escopo: '12 posts por mês' });
  assert.ok(g1.data.faltando.length > 0);
  assert.equal((await adm.post(`/api/contratos/${g1.data.id}/enviar`)).status, 409);
  // O cliente não vê contrato em elaboração.
  assert.ok(!(await c.get('/api/arquivo')).data.pastas.find(p => p.id === '02').itens.length);
  // Preenche os dados e gera de novo.
  await adm.post('/api/empresa', { tipo: 'pj', nome: 'MA RY Criatividade LTDA', documento: '12.345.678/0001-90', endereco: 'Rua Rosa, 10', cidade: 'São Paulo', uf: 'SP', cep: '01000-000', email: 'contato@mary.test' });
  await adm.post(`/api/ficha?cliente=${id}`, { tipo: 'pj', nome: 'Loja Bonita LTDA', documento: '98.765.432/0001-10', endereco: 'Av. Brasil, 200', cidade: 'Campinas', uf: 'SP', cep: '13000-000', email: 'loja@bonita.test', telefone: '19 99999-0000', representante: 'Ana Souza', representante_cpf: '123.456.789-00' });
  const g2 = await adm.post('/api/contratos/gerar', { cliente_id: id, modelo: 'social-media', valor: '1.518,00', dia_vencimento: 10, inicio: '2026-12-01', prazo_meses: 6, escopo: '12 posts por mês\nPlanejamento mensal', forma_pagamento: 'Pix', foro: 'São Paulo/SP' });
  assert.deepEqual(g2.data.faltando, []);
  const html = db.prepare('SELECT conteudo_html FROM documentos WHERE id = ?').get(g2.data.id).conteudo_html;
  assert.match(html, /Loja Bonita LTDA/); assert.match(html, /mil quinhentos e dezoito reais/); assert.match(html, /neste ato representada por Ana Souza/);
  assert.equal((await adm.post(`/api/contratos/${g2.data.id}/enviar`)).status, 200);
  // Cliente vê, imprime e devolve assinado (somente PDF).
  const imp = await c.get(`/api/documentos/${g2.data.id}/imprimir`);
  assert.equal(imp.status, 200); assert.match(imp.data, /Salvar em PDF/);
  const pend = (await c.get('/api/pendencias')).data.items;
  assert.ok(pend.some(p => p.titulo.startsWith('Assinar no gov.br')));
  const fake = new FormData(); fake.set('arquivo', new Blob(['nao sou pdf']), 'x.pdf');
  assert.equal((await c.post(`/api/documentos/${g2.data.id}/assinado`, fake)).status, 400);
  const real = new FormData(); real.set('arquivo', new Blob([PDF], { type: 'application/pdf' }), 'contrato-assinado.pdf');
  assert.equal((await c.post(`/api/documentos/${g2.data.id}/assinado`, real)).status, 200);
  assert.equal(db.prepare('SELECT estado FROM documentos WHERE id = ?').get(g2.data.id).estado, 'assinado_cliente');
  assert.ok((await adm.get('/api/tarefas?para=nana')).data.items.some(t => t.tipo === 'contrato_assinado'));
  // Depois de enviado o contrato, o cliente não altera nome nem documento da ficha.
  await c.post('/api/ficha', { nome: 'Outro Nome', telefone: '19 98888-0000' });
  const f = (await c.get('/api/ficha')).data.ficha;
  assert.equal(f.nome, 'Loja Bonita LTDA'); assert.equal(f.telefone, '19 98888-0000');
});

test('isolamento: um cliente não vê arquivo, contrato nem acessos de outro; internos só para a MA RY', async () => {
  const adm = await admin();
  const a = await client(adm, 'iso-a@arq.test');
  const b = await client(adm, 'iso-b@arq.test');
  await adm.post(`/api/ficha?cliente=${a.id}`, { tipo: 'pf', nome: 'Cliente A', documento: '111.222.333-44', endereco: 'Rua A', cidade: 'X', email: 'a@a.test' });
  await a.c.post('/api/acessos', { plataforma: 'Instagram / Meta Business Suite', identificador: '@clientea', estado: 'aguardando_autorizacao' });
  // B pedindo dados de A pelo parâmetro "cliente" é ignorado: recebe os próprios.
  const fichaB = (await b.c.get(`/api/ficha?cliente=${a.id}`)).data.ficha;
  assert.notEqual(fichaB?.nome, 'Cliente A');
  assert.deepEqual((await b.c.get(`/api/acessos?cliente=${a.id}`)).data.items, []);
  const g = await adm.post('/api/contratos/gerar', { cliente_id: a.id, modelo: 'solucoes', valor: 5000, escopo: 'Site institucional' });
  assert.equal((await b.c.get(`/api/documentos/${g.data.id}/imprimir`)).status, 404);
  // Senhas e tokens não entram em Contas e Integrações; cliente não marca "conectado".
  assert.equal((await a.c.post('/api/acessos', { plataforma: 'Instagram', senha: '123' })).status, 400);
  assert.equal((await a.c.post('/api/acessos', { plataforma: 'Canva', estado: 'conectado' })).status, 403);
  // Documentos internos.
  assert.equal((await a.c.get('/api/internos')).status, 403);
  assert.equal((await adm.post('/api/internos', { tipo: 'custos_margem', cliente_id: a.id, titulo: 'Margem', conteudo: '40%' })).status, 200);
  assert.ok(!JSON.stringify((await a.c.get('/api/arquivo')).data).includes('Margem'));
  // Cliente desativado não entra.
  await adm.post(`/api/clientes/${b.id}/ativo`, { ativo: false });
  assert.equal((await agent().post('/api/login', { email: 'iso-b@arq.test', password: 'senha-cliente-123' })).status, 403);
});
