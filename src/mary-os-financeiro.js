// MA RY OS — Departamento Financeiro (Fase 2): por cima do financeiro que já existe (fin_lancamentos/fin_recorrencias).
// Acrescenta: pagamentos parciais, permutas (separadas do dinheiro), centro de custos, fluxo de caixa realizado × previsto,
// inadimplência, horas por cliente e rentabilidade. Nada é simulado como recebido: só entra o que foi registrado.
// Quando os pagamentos parciais quitam o lançamento, ele também fica "pago" no financeiro antigo (as telas antigas continuam certas).
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';

export const CENTROS = ['Social media', 'SaaS', 'Sites', 'Automação e IA', 'Marketing da MA RY', 'Infraestrutura', 'Ferramentas e assinaturas', 'Operação', 'Impostos', 'Outros'];
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const cents = v => { const n = Math.round(Number(String(v ?? '').replace(/\./g, '').replace(',', '.')) * 100); return Number.isFinite(n) && n >= 0 ? n : 0; };
const hoje = () => new Date().toISOString().slice(0, 10);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const somaMes = (mes, n) => { const [a, m] = mes.split('-').map(Number); const d = new Date(Date.UTC(a, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };

export function createFinanceiroOs(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_pagamentos (
      id TEXT PRIMARY KEY, lancamento_id TEXT NOT NULL, valor INTEGER NOT NULL, data TEXT NOT NULL, tipo TEXT NOT NULL CHECK (tipo IN ('dinheiro','permuta')),
      forma TEXT NOT NULL DEFAULT '', nota TEXT NOT NULL DEFAULT '', por TEXT, criado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_pagamentos_lanc ON os_pagamentos(lancamento_id);
    CREATE TABLE IF NOT EXISTS os_lanc_meta (lancamento_id TEXT PRIMARY KEY, centro TEXT NOT NULL DEFAULT '', fornecedor TEXT NOT NULL DEFAULT '', cliente_id TEXT, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS os_horas (id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, mes TEXT NOT NULL, horas REAL NOT NULL, nota TEXT NOT NULL DEFAULT '', criado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_horas_cliente ON os_horas(cliente_id, mes);
  `);
  const tem = () => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='fin_lancamentos'").get());
  const config = (k, d = '0') => { try { return db.prepare('SELECT valor FROM os_config WHERE chave = ?').get(k)?.valor ?? d; } catch { return d; } };

  /** Lançamentos com o que já foi pago (dinheiro e permuta separados) e o que falta. */
  function lancamentos() {
    if (!tem()) return [];
    const pags = new Map();
    for (const p of db.prepare('SELECT * FROM os_pagamentos ORDER BY data').all()) (pags.get(p.lancamento_id) || pags.set(p.lancamento_id, []).get(p.lancamento_id)).push(p);
    const meta = new Map(db.prepare('SELECT * FROM os_lanc_meta').all().map(m => [m.lancamento_id, m]));
    return db.prepare(`SELECT l.*, COALESCE(NULLIF(u.name,''), u.email) AS cliente FROM fin_lancamentos l LEFT JOIN users u ON u.id = l.cliente_id ORDER BY l.vencimento`).all().map(l => {
      const ps = pags.get(l.id) || [];
      // lançamento pago pela tela antiga, sem parciais: vale o valor inteiro na data do pagamento
      const pagamentos = ps.length ? ps : l.pago_em ? [{ id: null, valor: l.valor, data: l.pago_em.slice(0, 10), tipo: 'dinheiro', forma: l.forma, legado: true }] : [];
      const dinheiro = pagamentos.filter(p => p.tipo === 'dinheiro').reduce((s, p) => s + p.valor, 0), permuta = pagamentos.filter(p => p.tipo === 'permuta').reduce((s, p) => s + p.valor, 0);
      const falta = Math.max(0, l.valor - dinheiro - permuta), m = meta.get(l.id) || {};
      return { id: l.id, tipo: l.tipo, descricao: l.descricao, cliente: l.cliente || '', cliente_id: l.cliente_id || m.cliente_id || null, valor: l.valor, vencimento: l.vencimento, recorrente: Boolean(l.recorrencia_id),
        pagamentos, dinheiro, permuta, falta, situacao: falta === 0 ? 'quitado' : dinheiro + permuta > 0 ? 'parcial' : l.vencimento < hoje() ? 'vencido' : 'em aberto',
        diasAtraso: falta && l.vencimento < hoje() ? Math.round((Date.parse(hoje()) - Date.parse(l.vencimento)) / 864e5) : 0, centro: m.centro || '', fornecedor: m.fornecedor || '' };
    });
  }

  function painel(mes) {
    const ls = lancamentos(), rec = ls.filter(l => l.tipo === 'receber'), desp = ls.filter(l => l.tipo === 'despesa');
    const noMes = (pags, tipo) => pags.filter(p => p.data.slice(0, 7) === mes && (!tipo || p.tipo === tipo)).reduce((s, p) => s + p.valor, 0);
    // fluxo de caixa: 6 meses para trás (realizado) e 6 para frente (previsto pelo que falta pagar/receber)
    const fluxo = [];
    let saldo = 0;
    for (let i = -6; i <= 6; i++) {
      const m = somaMes(hoje().slice(0, 7), i);
      const entradas = rec.reduce((s, l) => s + l.pagamentos.filter(p => p.data.slice(0, 7) === m && p.tipo === 'dinheiro').reduce((a, p) => a + p.valor, 0), 0);
      const saidas = desp.reduce((s, l) => s + l.pagamentos.filter(p => p.data.slice(0, 7) === m && p.tipo === 'dinheiro').reduce((a, p) => a + p.valor, 0), 0);
      const aReceber = rec.filter(l => l.falta && l.vencimento.slice(0, 7) === m).reduce((s, l) => s + l.falta, 0);
      const aPagar = desp.filter(l => l.falta && l.vencimento.slice(0, 7) === m).reduce((s, l) => s + l.falta, 0);
      const permutas = rec.reduce((s, l) => s + l.pagamentos.filter(p => p.data.slice(0, 7) === m && p.tipo === 'permuta').reduce((a, p) => a + p.valor, 0), 0);
      saldo += entradas - saidas;
      fluxo.push({ mes: m, entradas, saidas, permutas, aReceber, aPagar, saldoRealizado: saldo, futuro: m > hoje().slice(0, 7) });
    }
    let proj = fluxo.find(f => !f.futuro && f.mes === hoje().slice(0, 7))?.saldoRealizado || 0;
    for (const f of fluxo) if (f.mes >= hoje().slice(0, 7)) { proj += f.aReceber - f.aPagar; f.saldoProjetado = proj; }
    const contratadoMes = rec.filter(l => l.vencimento.slice(0, 7) === mes).reduce((s, l) => s + l.valor, 0);
    const vencidos = rec.filter(l => l.falta && l.vencimento < hoje());
    const porCliente = new Map();
    for (const l of vencidos) { const c = porCliente.get(l.cliente_id) || { cliente: l.cliente, cliente_id: l.cliente_id, total: 0, itens: 0, maiorAtraso: 0 }; c.total += l.falta; c.itens++; c.maiorAtraso = Math.max(c.maiorAtraso, l.diasAtraso); porCliente.set(l.cliente_id, c); }
    const porCentro = {};
    for (const l of desp) { const v = noMes(l.pagamentos, 'dinheiro') + (l.falta && l.vencimento.slice(0, 7) === mes ? l.falta : 0); if (v) porCentro[l.centro || 'Sem centro'] = (porCentro[l.centro || 'Sem centro'] || 0) + v; }
    return {
      mes, centros: CENTROS, custoHora: Number(config('custo_hora', '0')) || 0,
      resumo: {
        contratadoMes, recebidoDinheiro: rec.reduce((s, l) => s + noMes(l.pagamentos, 'dinheiro'), 0), recebidoPermuta: rec.reduce((s, l) => s + noMes(l.pagamentos, 'permuta'), 0),
        pagoMes: desp.reduce((s, l) => s + noMes(l.pagamentos, 'dinheiro'), 0), aPagarMes: desp.filter(l => l.falta && l.vencimento.slice(0, 7) === mes).reduce((s, l) => s + l.falta, 0),
        inadimplente: vencidos.reduce((s, l) => s + l.falta, 0), parciais: rec.filter(l => l.situacao === 'parcial').length,
        recorrenteMensal: (() => { try { return db.prepare("SELECT COALESCE(SUM(valor),0) s FROM fin_recorrencias WHERE ativo = 1 AND (fim IS NULL OR fim >= ?)").get(hoje()).s; } catch { return 0; } })(),
      },
      fluxo, inadimplencia: [...porCliente.values()].sort((a, b) => b.total - a.total), porCentro,
      lancamentos: ls.filter(l => l.vencimento.slice(0, 7) === mes || (l.falta && l.vencimento < mes + '-01')).reverse(),
      rentabilidade: rentabilidade(ls, mes),
    };
  }

  /** Rentabilidade do mês por cliente: recebido (dinheiro + permuta) − custos alocados − horas × custo da hora. */
  function rentabilidade(ls, mes) {
    const custoHora = Number(config('custo_hora', '0')) || 0;
    const clientes = db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) nome FROM users WHERE role = 'client'").all();
    const horas = new Map(db.prepare('SELECT cliente_id, SUM(horas) h FROM os_horas WHERE mes = ? GROUP BY cliente_id').all(mes).map(r => [r.cliente_id, r.h]));
    return clientes.map(c => {
      const receita = ls.filter(l => l.tipo === 'receber' && l.cliente_id === c.id).reduce((s, l) => s + l.pagamentos.filter(p => p.data.slice(0, 7) === mes).reduce((a, p) => a + p.valor, 0), 0);
      const custos = ls.filter(l => l.tipo === 'despesa' && l.cliente_id === c.id).reduce((s, l) => s + l.pagamentos.filter(p => p.data.slice(0, 7) === mes && p.tipo === 'dinheiro').reduce((a, p) => a + p.valor, 0), 0);
      const h = horas.get(c.id) || 0, custoHoras = Math.round(h * custoHora), resultado = receita - custos - custoHoras;
      return { cliente_id: c.id, cliente: c.nome, receita, custos, horas: h, custoHoras, resultado, margem: receita ? Math.round(resultado / receita * 1000) / 10 : null,
        alerta: receita && resultado / receita < 0.2 ? 'margem abaixo de 20%' : !receita && (h || custos) ? 'trabalho sem receita no mês' : '' };
    }).filter(r => r.receita || r.custos || r.horas).sort((a, b) => (a.margem ?? -999) - (b.margem ?? -999));
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user, url } = ctx;
    const ok = d => sendJson(res, 200, d);
    const post = req.method === 'POST';
    if (rota === 'financeiro' && !post) return ok(painel(/^\d{4}-\d{2}$/.test(url.searchParams.get('mes') || '') ? url.searchParams.get('mes') : hoje().slice(0, 7)));
    if (!post || !['pagamento', 'lancamento-meta', 'horas', 'despesa', 'custo-hora'].includes(rota)) return false;
    const b = await readBody(req);
    if (rota === 'pagamento' && id && sub === 'remover') {
      const p = db.prepare('SELECT * FROM os_pagamentos WHERE id = ?').get(id) || fail(404, 'Pagamento não encontrado.');
      db.prepare('DELETE FROM os_pagamentos WHERE id = ?').run(id);
      db.prepare('UPDATE fin_lancamentos SET pago_em = NULL WHERE id = ?').run(p.lancamento_id); // deixou de estar quitado
      audit(db, user.id, 'os_pagamento_removido', p.lancamento_id + ' ' + p.valor); return ok({ ok: true });
    }
    if (rota === 'pagamento') {
      const l = lancamentos().find(x => x.id === String(b.lancamento_id || '')) || fail(404, 'Lançamento não encontrado.');
      const valor = cents(b.valor); if (!valor) fail(400, 'Informe o valor recebido.');
      if (valor > l.falta) fail(400, 'O valor passa do que falta (' + (l.falta / 100).toFixed(2).replace('.', ',') + ').');
      const tipo = b.tipo === 'permuta' ? 'permuta' : 'dinheiro';
      if (tipo === 'permuta' && l.tipo !== 'receber') fail(400, 'Permuta só em contas a receber.');
      if (tipo === 'permuta' && !str(b.nota, 500)) fail(400, 'Descreva o que foi recebido em permuta.');
      const data = isDate(b.data) ? b.data : hoje();
      if (data > hoje()) fail(400, 'Pagamento não pode ter data futura: registre só o que já entrou.');
      // pagamento antigo (marcado inteiro pela tela antiga) vira registro explícito antes de somar parciais
      if (!db.prepare('SELECT 1 FROM os_pagamentos WHERE lancamento_id = ?').get(l.id) && l.pagamentos.some(p => p.legado)) fail(409, 'Este lançamento já está quitado.');
      db.prepare('INSERT INTO os_pagamentos (id, lancamento_id, valor, data, tipo, forma, nota, por, criado) VALUES (?,?,?,?,?,?,?,?,?)').run(newId(), l.id, valor, data, tipo, str(b.forma, 40), str(b.nota, 500), user.email, now());
      if (valor === l.falta) db.prepare('UPDATE fin_lancamentos SET pago_em = ?, forma = ? WHERE id = ?').run(data, tipo === 'permuta' ? 'permuta' : str(b.forma, 40) || 'parcelas', l.id);
      audit(db, user.id, 'os_pagamento_' + tipo, l.id + ' ' + valor); return ok({ ok: true, quitado: valor === l.falta });
    }
    if (rota === 'lancamento-meta' && id) {
      if (!db.prepare('SELECT 1 FROM fin_lancamentos WHERE id = ?').get(id)) fail(404, 'Lançamento não encontrado.');
      if (b.centro && !CENTROS.includes(b.centro)) fail(400, 'Centro de custo inválido.');
      const cli = b.cliente_id ? db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id))?.id || fail(400, 'Cliente inválido.') : null;
      db.prepare('INSERT INTO os_lanc_meta (lancamento_id, centro, fornecedor, cliente_id, atualizado) VALUES (?,?,?,?,?) ON CONFLICT(lancamento_id) DO UPDATE SET centro=excluded.centro, fornecedor=excluded.fornecedor, cliente_id=excluded.cliente_id, atualizado=excluded.atualizado')
        .run(id, b.centro || '', str(b.fornecedor, 140), cli, now());
      return ok({ ok: true });
    }
    if (rota === 'despesa') {
      if (!isDate(b.vencimento)) fail(400, 'Informe o vencimento.');
      const desc = str(b.descricao, 160); if (!desc) fail(400, 'Descreva a despesa.');
      const valor = cents(b.valor); if (!valor) fail(400, 'Informe o valor.');
      if (b.centro && !CENTROS.includes(b.centro)) fail(400, 'Centro de custo inválido.');
      const cli = b.cliente_id ? db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id))?.id || fail(400, 'Cliente inválido.') : null;
      const lid = newId();
      db.prepare("INSERT INTO fin_lancamentos (id, tipo, cliente_id, descricao, valor, vencimento, criado) VALUES (?, 'despesa', NULL, ?, ?, ?, ?)").run(lid, desc, valor, b.vencimento, now());
      db.prepare('INSERT INTO os_lanc_meta (lancamento_id, centro, fornecedor, cliente_id, atualizado) VALUES (?,?,?,?,?)').run(lid, b.centro || '', str(b.fornecedor, 140), cli, now());
      audit(db, user.id, 'os_despesa_criada', desc); return ok({ id: lid });
    }
    if (rota === 'horas') {
      const cli = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id || ''))?.id || fail(400, 'Escolha o cliente.');
      const mes = /^\d{4}-\d{2}$/.test(b.mes || '') ? b.mes : hoje().slice(0, 7), h = Number(String(b.horas || '').replace(',', '.'));
      if (!(h > 0 && h <= 744)) fail(400, 'Horas inválidas.');
      db.prepare('INSERT INTO os_horas (id, cliente_id, mes, horas, nota, criado) VALUES (?,?,?,?,?,?)').run(newId(), cli, mes, h, str(b.nota, 300), now());
      return ok({ ok: true });
    }
    if (rota === 'custo-hora') {
      db.prepare("INSERT INTO os_config (chave, valor, atualizado) VALUES ('custo_hora', ?, ?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, atualizado=excluded.atualizado").run(String(cents(b.custo_hora)), now());
      return ok({ ok: true });
    }
    return false;
  }
  return { handle, painel };
}
