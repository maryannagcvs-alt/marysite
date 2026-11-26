// Integração Asaas com um Asaas FALSO (nada sai para a internet, nenhum dinheiro de verdade).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir, cliId, lid, chamadas = [], statusFalso = 'PENDING';
const asaasFalso = async (url, opt) => {
  const u = new URL(url), corpo = opt.body ? JSON.parse(opt.body) : null;
  chamadas.push({ metodo: opt.method, caminho: u.pathname, corpo, chave: opt.headers.access_token, host: u.host });
  const json = (s, j) => ({ status: s, ok: s < 300, json: async () => j });
  if (u.pathname === '/v3/customers') return json(200, { id: 'cus_1', ...corpo });
  if (u.pathname === '/v3/payments' && opt.method === 'POST') return json(200, { id: 'pay_1', status: 'PENDING', invoiceUrl: 'https://sandbox.asaas.com/i/abc', bankSlipUrl: 'https://sandbox.asaas.com/b/pdf/abc', value: corpo.value });
  if (u.pathname.endsWith('/pixQrCode')) return json(200, { payload: '00020126PIXCOPIAECOLA', encodedImage: 'x' });
  if (u.pathname.endsWith('/identificationField')) return json(200, { identificationField: '23790.00000 00000.000000' });
  if (u.pathname === '/v3/payments/pay_1' && opt.method === 'GET') return json(200, { id: 'pay_1', status: statusFalso, value: 1500, netValue: 1498.01, billingType: 'PIX', clientPaymentDate: new Date().toISOString().slice(0, 10) });
  if (opt.method === 'DELETE') return json(200, { deleted: true, id: 'pay_1' });
  return json(404, { errors: [{ description: 'não encontrado' }] });
};

before(async () => {
  process.env.ASAAS_API_KEY = 'chave-de-teste'; process.env.ASAAS_WEBHOOK_TOKEN = 'token-webhook-teste'; delete process.env.ASAAS_AMBIENTE;
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-asaas-'));
  ({ server, db } = createApp({ dataDir, asaasFetch: asaasFalso }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
  cliId = createUser(db, { email: 'cli@teste.com', role: 'client', password: 'senha-cliente-123' }).id;
  createUser(db, { email: 'outra@teste.com', role: 'client', password: 'senha-outra-123' });
});
after(() => { delete process.env.ASAAS_API_KEY; delete process.env.ASAAS_WEBHOOK_TOKEN; server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body, headers = {}) => {
    const h = { Origin: base, ...headers }; if (cookie) h.Cookie = cookie; if (body) h['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers: h, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: (res.headers.get('content-type') || '').includes('json') ? await res.json() : await res.text() };
  };
  return { get: p => call('GET', p), post: (p, b = {}, h) => call('POST', p, b, h) };
}
async function entrar(e, s) { const a = agent(); assert.equal((await a.post('/api/login', { email: e, password: s })).status, 200); return a; }
const webhook = (corpo, token = 'token-webhook-teste') => fetch(base + '/api/asaas/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json', 'asaas-access-token': token }, body: JSON.stringify(corpo) });

test('gerar cobrança exige CPF/CNPJ, usa sandbox, não duplica e o cliente vê o link só dele', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.post('/api/os/asaas/cobrar', { lancamento_id: 'x' })).status, 403);
  await m.post('/api/financeiro/lancamento', { tipo: 'receber', cliente_id: cliId, descricao: 'Social media novembro', valor: '1500', vencimento: '2020-01-10' });
  lid = db.prepare("SELECT id FROM fin_lancamentos WHERE descricao = 'Social media novembro'").get().id;
  let r = await m.post('/api/os/asaas/cobrar', { lancamento_id: lid, tipo: 'UNDEFINED' });
  assert.equal(r.status, 400); assert.match(r.data.error, /CPF\/CNPJ/);
  db.prepare("INSERT INTO fichas (user_id, nome, documento, email, telefone, atualizado) VALUES (?, 'Pet Shop Teste LTDA', '12.345.678/0001-90', 'cli@teste.com', '(34) 99999-0000', ?)").run(cliId, new Date().toISOString());
  r = await m.post('/api/os/asaas/cobrar', { lancamento_id: lid, tipo: 'UNDEFINED' });
  assert.equal(r.status, 200); assert.equal(r.data.ambiente, 'sandbox');
  const pag = chamadas.find(x => x.caminho === '/v3/payments' && x.metodo === 'POST');
  assert.equal(chamadas[0].host, 'api-sandbox.asaas.com'); assert.equal(chamadas[0].chave, 'chave-de-teste');
  assert.equal(chamadas.find(x => x.caminho === '/v3/customers').corpo.cpfCnpj, '12345678000190');
  assert.equal(pag.corpo.value, 1500); assert.equal(pag.corpo.externalReference, lid);
  assert.equal(pag.corpo.dueDate, new Date().toISOString().slice(0, 10), 'vencimento no passado vira hoje');
  assert.equal((await m.post('/api/os/asaas/cobrar', { lancamento_id: lid })).status, 409, 'não duplica');
  const st = (await m.get('/api/os/asaas/status')).data;
  assert.equal(st.configurado, true); assert.equal(st.cobrancas[0].pix_payload, '00020126PIXCOPIAECOLA'); assert.ok(st.cobrancas[0].linha_digitavel);
  const meu = (await c.get('/api/arquivo')).data.pastas.find(x => x.id === '09').itens;
  assert.equal(meu.find(i => i.id === lid).pagar, 'https://sandbox.asaas.com/i/abc');
  assert.ok(JSON.stringify(meu).includes('https://sandbox.asaas.com/i/abc'));
  const outra = await entrar('outra@teste.com', 'senha-outra-123');
  assert.ok(!JSON.stringify((await outra.get('/api/arquivo')).data).includes('asaas.com'));
  assert.ok(!JSON.stringify(st).includes('chave-de-teste'), 'a chave nunca volta para o navegador');
});

test('webhook: recusa sem token, registra o pagamento uma vez só, taxa vira despesa e o financeiro fecha', async () => {
  assert.equal((await webhook({ id: 'evt_x', event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1' } }, 'errado')).status, 401);
  const semOrigem = await webhook({ id: 'evt_0', event: 'PAYMENT_OVERDUE', payment: { id: 'pay_1', status: 'OVERDUE' } });
  assert.equal(semOrigem.status, 200, 'o webhook não precisa do cabeçalho Origin');
  const evento = { id: 'evt_1', event: 'PAYMENT_RECEIVED', payment: { id: 'pay_1', status: 'RECEIVED', value: 1500, netValue: 1498.01, billingType: 'PIX', clientPaymentDate: new Date().toISOString().slice(0, 10) } };
  assert.equal((await webhook(evento)).status, 200);
  assert.equal((await (await webhook(evento)).json()).repetido, true);
  const pags = db.prepare('SELECT * FROM os_pagamentos WHERE lancamento_id = ?').all(lid);
  assert.equal(pags.length, 1); assert.equal(pags[0].valor, 150000);
  assert.ok(db.prepare('SELECT pago_em FROM fin_lancamentos WHERE id = ?').get(lid).pago_em, 'quitado no financeiro');
  const taxa = db.prepare("SELECT * FROM fin_lancamentos WHERE descricao LIKE 'Taxa Asaas%'").get();
  assert.equal(taxa.valor, 199); assert.equal(taxa.tipo, 'despesa'); assert.ok(taxa.pago_em);
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.ok(!JSON.stringify((await c.get('/api/arquivo')).data).includes('asaas.com/i/abc'), 'link some depois de pago');
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  assert.equal((await m.post('/api/os/asaas/' + lid + '/cancelar', {})).status, 409, 'paga não cancela');
  // conferir manualmente depois do webhook não registra de novo
  statusFalso = 'RECEIVED';
  await m.post('/api/os/asaas/' + lid + '/conferir', {});
  assert.equal(db.prepare('SELECT COUNT(*) n FROM os_pagamentos WHERE lancamento_id = ?').get(lid).n, 1);
});

test('conferir status registra quando o webhook não chegou; cancelar só antes de pagar', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  await m.post('/api/financeiro/lancamento', { tipo: 'receber', cliente_id: cliId, descricao: 'Site', valor: '1500', vencimento: '2099-01-10' });
  const l2 = db.prepare("SELECT id FROM fin_lancamentos WHERE descricao = 'Site'").get().id;
  db.prepare("UPDATE asaas_cobrancas SET asaas_id = 'pay_velho' WHERE lancamento_id = ?").run(lid); // libera o id falso para a nova cobrança
  await m.post('/api/os/asaas/cobrar', { lancamento_id: l2, tipo: 'BOLETO' });
  statusFalso = 'PENDING';
  assert.equal((await m.post('/api/os/asaas/' + l2 + '/conferir', {})).data.pagamentoRegistrado, false);
  statusFalso = 'RECEIVED';
  assert.equal((await m.post('/api/os/asaas/' + l2 + '/conferir', {})).data.pagamentoRegistrado, true);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM os_pagamentos WHERE lancamento_id = ?').get(l2).n, 1);
  delete process.env.ASAAS_API_KEY;
  const sem = await m.post('/api/os/asaas/cobrar', { lancamento_id: 'qualquer' });
  assert.ok([404, 503].includes(sem.status));
  process.env.ASAAS_API_KEY = 'chave-de-teste';
});
