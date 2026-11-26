// Integração com o Asaas: gera boleto e Pix para as cobranças do financeiro e recebe a confirmação de pagamento.
// Segredos só por variável de ambiente (nunca no banco, nunca no navegador):
//   ASAAS_API_KEY        chave da API (sandbox e produção têm chaves diferentes)
//   ASAAS_AMBIENTE       'sandbox' (padrão) ou 'producao'
//   ASAAS_WEBHOOK_TOKEN  token que o Asaas envia no cabeçalho asaas-access-token (não use a chave da API)
// Pagamento só entra quando o Asaas avisa (webhook) ou quando a MA RY manda conferir o status: gerar cobrança não é receber.
// A taxa do Asaas (value − netValue) vira despesa paga, para o caixa bater com o que cai na conta.
import crypto from 'node:crypto';
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';

const URLS = { sandbox: 'https://api-sandbox.asaas.com/v3', producao: 'https://api.asaas.com/v3' };
const PAGO = ['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH'];
const TIPOS = ['PIX', 'BOLETO', 'UNDEFINED'];
const hoje = () => new Date().toISOString().slice(0, 10);
const soDigitos = v => String(v || '').replace(/\D/g, '');

export function createAsaas(db, { fetchImpl = globalThis.fetch } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS asaas_clientes (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, customer_id TEXT NOT NULL, ambiente TEXT NOT NULL, criado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS asaas_cobrancas (
      lancamento_id TEXT PRIMARY KEY, asaas_id TEXT NOT NULL UNIQUE, ambiente TEXT NOT NULL, tipo TEXT NOT NULL, valor INTEGER NOT NULL, vencimento TEXT NOT NULL, status TEXT NOT NULL,
      invoice_url TEXT, boleto_url TEXT, pix_payload TEXT, linha_digitavel TEXT, pagamento_registrado INTEGER NOT NULL DEFAULT 0, criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS asaas_eventos (id TEXT PRIMARY KEY, evento TEXT NOT NULL, asaas_id TEXT, recebido TEXT NOT NULL);
  `);
  const cfg = () => ({ chave: process.env.ASAAS_API_KEY || '', ambiente: process.env.ASAAS_AMBIENTE === 'producao' ? 'producao' : 'sandbox', webhook: process.env.ASAAS_WEBHOOK_TOKEN || '' });

  async function chamar(metodo, caminho, corpo) {
    const { chave, ambiente } = cfg();
    if (!chave) fail(503, 'Asaas não configurado: falta a variável ASAAS_API_KEY no servidor.');
    let r;
    try {
      r = await fetchImpl(URLS[ambiente] + caminho, { method: metodo, headers: { access_token: chave, 'Content-Type': 'application/json', 'User-Agent': 'ma-ry-site' }, body: corpo ? JSON.stringify(corpo) : undefined });
    } catch { fail(502, 'Não foi possível falar com o Asaas agora. Tente de novo.'); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) fail(502, 'O Asaas recusou a chave da API (confira ASAAS_API_KEY e o ambiente).');
    if (!r.ok) fail(400, 'Asaas: ' + (j.errors?.map(e => e.description).join(' ') || 'erro ' + r.status));
    return j;
  }

  /** Registra o pagamento confirmado pelo Asaas (uma vez só) no financeiro da Central. */
  function registrarPagamento(c, p) {
    if (c.pagamento_registrado) return false;
    const l = db.prepare('SELECT * FROM fin_lancamentos WHERE id = ?').get(c.lancamento_id);
    if (!l) return false;
    const valor = Math.round(Number(p.value) * 100) || c.valor, liquido = Math.round(Number(p.netValue) * 100) || valor;
    const data = String(p.clientPaymentDate || p.paymentDate || p.confirmedDate || hoje()).slice(0, 10);
    const jaPago = db.prepare('SELECT COALESCE(SUM(valor),0) s FROM os_pagamentos WHERE lancamento_id = ?').get(l.id).s;
    const lancar = Math.min(valor, Math.max(0, l.valor - jaPago));
    db.exec('BEGIN IMMEDIATE');
    try {
      if (lancar > 0) {
        db.prepare("INSERT INTO os_pagamentos (id, lancamento_id, valor, data, tipo, forma, nota, por, criado) VALUES (?,?,?,?, 'dinheiro', ?, ?, 'Asaas', ?)")
          .run(newId(), l.id, lancar, data, 'Asaas ' + (p.billingType || c.tipo), 'Cobrança ' + c.asaas_id + (valor !== liquido ? ` · líquido R$ ${(liquido / 100).toFixed(2).replace('.', ',')}` : ''), now());
        if (jaPago + lancar >= l.valor) db.prepare('UPDATE fin_lancamentos SET pago_em = ?, forma = ? WHERE id = ?').run(data, 'Asaas ' + (p.billingType || c.tipo), l.id);
      }
      if (valor > liquido) { // a taxa do Asaas vira despesa paga no mesmo dia
        const did = newId();
        db.prepare("INSERT INTO fin_lancamentos (id, tipo, cliente_id, descricao, valor, vencimento, pago_em, forma, criado) VALUES (?, 'despesa', NULL, ?, ?, ?, ?, 'Asaas', ?)").run(did, 'Taxa Asaas · ' + l.descricao, valor - liquido, data, data, now());
        db.prepare("INSERT INTO os_lanc_meta (lancamento_id, centro, fornecedor, cliente_id, atualizado) VALUES (?, 'Ferramentas e assinaturas', 'Asaas', ?, ?)").run(did, l.cliente_id, now());
        db.prepare("INSERT INTO os_pagamentos (id, lancamento_id, valor, data, tipo, forma, nota, por, criado) VALUES (?,?,?,?, 'dinheiro', 'Asaas', 'Taxa descontada pelo Asaas', 'Asaas', ?)").run(newId(), did, valor - liquido, data, now());
      }
      db.prepare('UPDATE asaas_cobrancas SET pagamento_registrado = 1, status = ?, atualizado = ? WHERE lancamento_id = ?').run(p.status || 'RECEIVED', now(), c.lancamento_id);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    if (l.cliente_id) try { db.prepare('INSERT INTO notificacoes (id, user_id, titulo, texto, janela, criado) VALUES (?,?,?,?,?,?)').run(newId(), l.cliente_id, 'Pagamento confirmado', l.descricao, 'arquivo', now()); } catch {}
    audit(db, null, 'asaas_pagamento', c.lancamento_id + ' ' + valor);
    return true;
  }

  function aplicarStatus(c, p) {
    if (PAGO.includes(p.status)) return registrarPagamento(c, p);
    db.prepare('UPDATE asaas_cobrancas SET status = ?, atualizado = ? WHERE lancamento_id = ?').run(p.status || c.status, now(), c.lancamento_id);
    return false;
  }

  /** Rotas da administradora (já passaram pela checagem de admin da Central). */
  async function handleAdmin(ctx, rota, id, sub) {
    if (rota !== 'asaas') return false;
    const { req, res, user } = ctx, ok = d => sendJson(res, 200, d), post = req.method === 'POST';
    if (id === 'status' && !post) { const { chave, ambiente, webhook } = cfg(); return ok({ configurado: Boolean(chave), ambiente, webhookConfigurado: Boolean(webhook), cobrancas: db.prepare('SELECT * FROM asaas_cobrancas ORDER BY criado DESC LIMIT 200').all() }); }
    if (!post) return false;
    const b = await readBody(req);
    if (id === 'cobrar') {
      const l = db.prepare("SELECT * FROM fin_lancamentos WHERE id = ? AND tipo = 'receber'").get(String(b.lancamento_id || '')) || fail(404, 'Cobrança não encontrada.');
      if (!l.cliente_id) fail(400, 'Esta cobrança não tem cliente.');
      if (l.pago_em) fail(409, 'Esta cobrança já está paga.');
      const existente = db.prepare('SELECT * FROM asaas_cobrancas WHERE lancamento_id = ?').get(l.id);
      if (existente && existente.status !== 'DELETED') fail(409, 'Já existe boleto/Pix gerado para esta cobrança. Cancele antes de gerar outro.');
      const jaPago = db.prepare('SELECT COALESCE(SUM(valor),0) s FROM os_pagamentos WHERE lancamento_id = ?').get(l.id).s, falta = l.valor - jaPago;
      if (falta < 500) fail(400, 'O Asaas não aceita cobranças abaixo de R$ 5,00.');
      const tipo = TIPOS.includes(b.tipo) ? b.tipo : 'UNDEFINED';
      const u = db.prepare('SELECT email, name FROM users WHERE id = ?').get(l.cliente_id);
      const ficha = db.prepare('SELECT * FROM fichas WHERE user_id = ?').get(l.cliente_id) || {};
      const doc = soDigitos(ficha.documento);
      if (![11, 14].includes(doc.length)) fail(400, 'Complete o CPF/CNPJ do cliente na ficha (Clientes/contratos): o Asaas exige.');
      const { ambiente } = cfg();
      let cust = db.prepare('SELECT customer_id FROM asaas_clientes WHERE user_id = ? AND ambiente = ?').get(l.cliente_id, ambiente)?.customer_id;
      if (!cust) {
        const c = await chamar('POST', '/customers', { name: ficha.nome || u.name || u.email, cpfCnpj: doc, email: ficha.email_faturamento || ficha.email || u.email, mobilePhone: soDigitos(ficha.telefone) || undefined, postalCode: soDigitos(ficha.cep) || undefined, externalReference: l.cliente_id });
        cust = c.id;
        db.prepare('INSERT OR REPLACE INTO asaas_clientes (user_id, customer_id, ambiente, criado) VALUES (?,?,?,?)').run(l.cliente_id, cust, ambiente, now());
      }
      const venc = l.vencimento < hoje() ? hoje() : l.vencimento; // não emite boleto com vencimento no passado
      const p = await chamar('POST', '/payments', { customer: cust, billingType: tipo, value: falta / 100, dueDate: venc, description: String(l.descricao).slice(0, 500), externalReference: l.id });
      let pix = null, linha = null;
      if (tipo !== 'BOLETO') try { pix = (await chamar('GET', `/payments/${p.id}/pixQrCode`)).payload || null; } catch {}
      if (tipo !== 'PIX') try { linha = (await chamar('GET', `/payments/${p.id}/identificationField`)).identificationField || null; } catch {}
      db.prepare('INSERT OR REPLACE INTO asaas_cobrancas (lancamento_id, asaas_id, ambiente, tipo, valor, vencimento, status, invoice_url, boleto_url, pix_payload, linha_digitavel, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(l.id, p.id, ambiente, tipo, falta, venc, p.status || 'PENDING', p.invoiceUrl || null, p.bankSlipUrl || null, pix, linha, now(), now());
      audit(db, user.id, 'asaas_cobranca_gerada', l.id + ' ' + p.id + ' ' + ambiente);
      return ok({ ok: true, invoiceUrl: p.invoiceUrl || null, ambiente });
    }
    const c = db.prepare('SELECT * FROM asaas_cobrancas WHERE lancamento_id = ?').get(String(id || '')) || fail(404, 'Nenhum boleto/Pix gerado para esta cobrança.');
    if (sub === 'conferir') { const p = await chamar('GET', `/payments/${c.asaas_id}`); const pago = aplicarStatus(c, p); return ok({ status: p.status, pagamentoRegistrado: pago || Boolean(c.pagamento_registrado) }); }
    if (sub === 'cancelar') {
      if (c.pagamento_registrado) fail(409, 'Já foi paga: cancelar não devolve dinheiro. Estorno é feito no painel do Asaas.');
      await chamar('DELETE', `/payments/${c.asaas_id}`);
      db.prepare("UPDATE asaas_cobrancas SET status = 'DELETED', atualizado = ? WHERE lancamento_id = ?").run(now(), c.lancamento_id);
      audit(db, user.id, 'asaas_cobranca_cancelada', c.lancamento_id); return ok({ ok: true });
    }
    return false;
  }

  /** Webhook público do Asaas: só aceita com o token configurado; idempotente pelo id do evento. */
  async function handleWebhook(ctx) {
    const { req, res, url } = ctx;
    if (url.pathname !== '/api/asaas/webhook') return false;
    if (req.method !== 'POST') fail(405, 'Método não permitido.');
    const { webhook } = cfg();
    if (!webhook) fail(503, 'Webhook do Asaas não configurado.');
    const recebido = Buffer.from(String(req.headers['asaas-access-token'] || '')), esperado = Buffer.from(webhook);
    if (recebido.length !== esperado.length || !crypto.timingSafeEqual(recebido, esperado)) fail(401, 'Token inválido.');
    const b = await readBody(req);
    const evento = String(b.event || ''), p = b.payment || {}, eid = String(b.id || `${evento}:${p.id}:${p.status}`);
    if (db.prepare('SELECT 1 FROM asaas_eventos WHERE id = ?').get(eid)) return sendJson(res, 200, { ok: true, repetido: true });
    const c = p.id ? db.prepare('SELECT * FROM asaas_cobrancas WHERE asaas_id = ?').get(String(p.id)) : null;
    if (c) {
      if (evento === 'PAYMENT_DELETED') db.prepare("UPDATE asaas_cobrancas SET status = 'DELETED', atualizado = ? WHERE lancamento_id = ?").run(now(), c.lancamento_id);
      else if (['PAYMENT_REFUNDED', 'PAYMENT_PARTIALLY_REFUNDED', 'PAYMENT_CHARGEBACK_REQUESTED'].includes(evento)) {
        db.prepare('UPDATE asaas_cobrancas SET status = ?, atualizado = ? WHERE lancamento_id = ?').run(p.status || evento, now(), c.lancamento_id);
        try { for (const a of db.prepare("SELECT id FROM users WHERE role = 'admin'").all()) db.prepare('INSERT INTO notificacoes (id, user_id, titulo, texto, janela, criado) VALUES (?,?,?,?,?,?)').run(newId(), a.id, 'Asaas: estorno ou contestação', 'Confira o lançamento e remova o pagamento na Central se o dinheiro voltou.', 'financeiro', now()); } catch {}
      } else aplicarStatus(c, p);
    }
    db.prepare('INSERT INTO asaas_eventos (id, evento, asaas_id, recebido) VALUES (?,?,?,?)').run(eid, evento.slice(0, 60), p.id ? String(p.id) : null, now());
    return sendJson(res, 200, { ok: true });
  }

  /** Para a Área do Cliente: link de pagamento ainda válido de uma cobrança dele. */
  const linkPagamento = lancamentoId => db.prepare("SELECT invoice_url FROM asaas_cobrancas WHERE lancamento_id = ? AND status NOT IN ('DELETED','RECEIVED','CONFIRMED','RECEIVED_IN_CASH','REFUNDED') AND pagamento_registrado = 0").get(lancamentoId)?.invoice_url || null;

  return { handleAdmin, handleWebhook, linkPagamento };
}
