// MA RY OS — Departamento Comercial (Fase 2): funil, qualificação, propostas com versões e indicadores.
// Usa os mesmos leads do CRM (tabela `leads`, JSON): os campos novos ficam dentro do lead e o CRM antigo os preserva.
// Proposta aceita NÃO vira contrato sozinha: inicia o fluxo (lead em Fechado + tarefa para a Nana gerar o contrato).
import { newId, now, audit } from './db.js';
import { fail, readBody, sendHtml } from './http.js';

export const ETAPAS = ['Novo', 'Qualificado', 'Contato iniciado', 'Reunião', 'Proposta', 'Fechado', 'Perdido'];
export const MOTIVOS_PERDA = ['Preço', 'Prazo', 'Concorrência', 'Sem retorno', 'Sem orçamento', 'Fora do perfil', 'Adiou a decisão', 'Outro'];
const NIVEIS = ['', 'sim', 'parcial', 'não'];
const QUALI = { orcamento: 'Orçamento', necessidade: 'Necessidade', urgencia: 'Urgência', decisao: 'Poder de decisão' };
const STATUS = ['rascunho', 'enviada', 'negociacao', 'aceita', 'recusada'];
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const cents = v => { const n = Math.round(Number(String(v ?? '').replace(/\./g, '').replace(',', '.')) * 100); return Number.isFinite(n) && n >= 0 ? n : 0; };
const hoje = () => new Date().toISOString().slice(0, 10);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reais = c => ((Number(c) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Pontuação simples de qualificação (0–100): sim = 25, parcial = 12. Só conta o que foi preenchido pela MA RY ou pela Nena. */
export const pontuar = q => Object.keys(QUALI).reduce((s, k) => s + (q?.[k]?.nivel === 'sim' ? 25 : q?.[k]?.nivel === 'parcial' ? 12 : 0), 0);

export function createComercial(db, { coord } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_propostas (
      id TEXT PRIMARY KEY, lead_id TEXT, titulo TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'rascunho', versao INTEGER NOT NULL DEFAULT 1,
      validade TEXT, itens TEXT NOT NULL DEFAULT '[]', desconto INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL DEFAULT 0, recorrente INTEGER NOT NULL DEFAULT 0,
      condicoes TEXT NOT NULL DEFAULT '', observacoes TEXT NOT NULL DEFAULT '', enviada_em TEXT, decidida_em TEXT, motivo TEXT NOT NULL DEFAULT '',
      criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_propostas_lead ON os_propostas(lead_id);
    CREATE TABLE IF NOT EXISTS os_propostas_versoes (id INTEGER PRIMARY KEY AUTOINCREMENT, proposta_id TEXT NOT NULL REFERENCES os_propostas(id) ON DELETE CASCADE, versao INTEGER NOT NULL, dados TEXT NOT NULL, por TEXT, em TEXT NOT NULL);
  `);
  const leads = () => db.prepare('SELECT data, created_at FROM leads').all().map(r => { try { return { ...JSON.parse(r.data), criadoEm: r.created_at }; } catch { return null; } }).filter(Boolean);
  const lead = id => { const r = db.prepare('SELECT data, created_at FROM leads WHERE id = ?').get(String(id || '')); if (!r) fail(404, 'Lead não encontrado.'); return { ...JSON.parse(r.data), criadoEm: r.created_at }; };
  /** Vínculo permanente lead → cliente (01/12/2026). Só liga quando o contato é exatamente o e-mail de UM cliente; o resto fica sem vínculo (ligar à mão). */
  function vincularLeads() {
    const clientes = db.prepare("SELECT id, lower(trim(email)) e FROM users WHERE role = 'client'").all();
    let n = 0;
    for (const r of db.prepare('SELECT id, data FROM leads').all()) {
      let l; try { l = JSON.parse(r.data); } catch { continue; }
      if (l.cliente_id || l.vinculo_manual) continue; // já ligado, ou desligado de propósito pela fundadora
      const c = String(l.contact || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+$/.test(c)) continue;
      const achados = clientes.filter(x => x.e === c); if (achados.length !== 1) continue;
      l.cliente_id = achados[0].id; l.history = [...(l.history || []), { at: now(), event: 'Vinculado ao cadastro do cliente (e-mail igual ao contato)' }];
      db.prepare('UPDATE leads SET data = ? WHERE id = ?').run(JSON.stringify(l), r.id); n++;
    }
    return n;
  }
  vincularLeads();
  const salvarLead = l => { const { criadoEm, ...d } = l; db.prepare('UPDATE leads SET data = ? WHERE id = ?').run(JSON.stringify(d), l.id); };
  const vencida = p => p.status === 'enviada' || p.status === 'negociacao' ? Boolean(p.validade && p.validade < hoje()) : false;
  const prop = r => r && { ...r, itens: JSON.parse(r.itens), expirada: vencida(r) };
  const proposta = id => prop(db.prepare('SELECT * FROM os_propostas WHERE id = ?').get(String(id || ''))) || fail(404, 'Proposta não encontrada.');
  const totalDe = (itens, desconto) => Math.max(0, itens.reduce((s, i) => s + i.valor * i.qtd, 0) - desconto);

  function itensDe(lista) {
    if (!Array.isArray(lista) || !lista.length) fail(400, 'Inclua pelo menos um item na proposta.');
    return lista.slice(0, 40).map(i => {
      const sv = i.servico_id ? db.prepare('SELECT nome, modalidade FROM os_servicos WHERE id = ?').get(String(i.servico_id)) : null;
      const nome = str(i.nome, 160) || sv?.nome; if (!nome) fail(400, 'Cada item precisa de um nome.');
      const qtd = Math.max(1, Math.min(999, parseInt(i.qtd, 10) || 1));
      return { servico_id: sv ? String(i.servico_id) : null, nome, modalidade: str(i.modalidade, 40) || sv?.modalidade || '', descricao: str(i.descricao, 1000), qtd, valor: cents(i.valor), recorrente: i.recorrente === true || i.recorrente === '1' };
    });
  }

  function funil() {
    const props = db.prepare('SELECT * FROM os_propostas').all().map(prop);
    const porLead = new Map();
    for (const p of props) if (p.lead_id) (porLead.get(p.lead_id) || porLead.set(p.lead_id, []).get(p.lead_id)).push(p);
    const ls = leads().map(l => {
      const ps = porLead.get(l.id) || [];
      const aberta = ps.filter(p => ['enviada', 'negociacao', 'rascunho'].includes(p.status) && !p.expirada).sort((a, b) => b.atualizado.localeCompare(a.atualizado))[0];
      return { id: l.id, nome: l.name, empresa: l.business, contato: l.contact, origem: l.source, etapa: ETAPAS.includes(l.stage) ? l.stage : 'Novo', proximaData: l.nextDate || '', proximaAcao: l.nextAction || '',
        valorEstimado: l.valorEstimado || 0, pontuacao: pontuar(l.qualificacao), propostas: ps.length, propostaAberta: aberta ? { id: aberta.id, total: aberta.total, status: aberta.status } : null,
        atrasado: Boolean(l.nextDate && l.nextDate < hoje() && !['Fechado', 'Perdido'].includes(l.stage)), motivoPerda: l.motivoPerda || '', criadoEm: l.criadoEm };
    });
    const clientes = db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) nome FROM users WHERE role = 'client' ORDER BY nome").all();
    return { etapas: ETAPAS, motivos: MOTIVOS_PERDA, qualificacao: QUALI, leads: ls, indicadores: indicadores(ls, props), clientes, semVinculo: ls.filter(l => !l.cliente_id && ['Fechado'].includes(l.stage)).length };
  }

  function indicadores(ls, props) {
    const fechados = ls.filter(l => l.etapa === 'Fechado').length, perdidos = ls.filter(l => l.etapa === 'Perdido').length;
    const aceitas = props.filter(p => p.status === 'aceita');
    const abertas = props.filter(p => ['enviada', 'negociacao'].includes(p.status) && !p.expirada);
    const ciclos = aceitas.map(p => { const l = ls.find(x => x.id === p.lead_id); return l && p.decidida_em ? (Date.parse(p.decidida_em) - Date.parse(l.criadoEm)) / 864e5 : null; }).filter(n => n !== null && n >= 0);
    const motivos = {}; for (const l of ls) if (l.etapa === 'Perdido') motivos[l.motivoPerda || 'Não informado'] = (motivos[l.motivoPerda || 'Não informado'] || 0) + 1;
    return {
      leads: ls.length, emAberto: ls.filter(l => !['Fechado', 'Perdido'].includes(l.etapa)).length, fechados, perdidos,
      conversao: fechados + perdidos ? Math.round(fechados / (fechados + perdidos) * 100) : null,
      receitaPotencial: abertas.reduce((s, p) => s + p.total, 0), propostasAbertas: abertas.length,
      ticketMedio: aceitas.length ? Math.round(aceitas.reduce((s, p) => s + p.total, 0) / aceitas.length) : null,
      cicloMedioDias: ciclos.length ? Math.round(ciclos.reduce((a, b) => a + b, 0) / ciclos.length) : null,
      expiradas: props.filter(p => p.expirada).length, motivosPerda: motivos,
    };
  }

  function propostaHtml(p, l) {
    const linhas = p.itens.map(i => `<tr><td><b>${esc(i.nome)}</b>${i.modalidade ? ` <small>· ${esc(i.modalidade)}${i.recorrente ? ' (mensal)' : ''}</small>` : ''}${i.descricao ? `<br><small>${esc(i.descricao)}</small>` : ''}</td><td>${i.qtd}</td><td>${reais(i.valor)}</td><td>${reais(i.valor * i.qtd)}</td></tr>`).join('');
    return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.titulo)}</title>
<style>body{font-family:Trebuchet MS,Verdana,sans-serif;color:#551144;max-width:760px;margin:2rem auto;padding:0 1rem}h1{color:#fb0790;margin-bottom:.2rem}table{width:100%;border-collapse:collapse;margin:1rem 0}td,th{padding:.5rem;border-bottom:1px solid #f3dcc8;text-align:left}th{background:#ffe0ea}small{color:#8a5a72}.tot{text-align:right;font-size:1.2rem}.marca{font-weight:800;color:#fb0790;letter-spacing:.05em}@media print{button{display:none}}</style>
<p class="marca">MA RY · Criatividade, Caos & Soluções</p><h1>${esc(p.titulo)}</h1><p>Para: <b>${esc(l?.name || '')}</b>${l?.business ? ' · ' + esc(l.business) : ''}<br><small>Versão ${p.versao} · ${p.validade ? 'válida até ' + p.validade.split('-').reverse().join('/') : 'sem data de validade'}</small></p>
<table><thead><tr><th>Item</th><th>Qtd.</th><th>Valor</th><th>Subtotal</th></tr></thead><tbody>${linhas}</tbody></table>
${p.desconto ? `<p class="tot">Desconto: − ${reais(p.desconto)}</p>` : ''}<p class="tot"><b>Total: ${reais(p.total)}</b>${p.recorrente ? `<br><small>inclui ${reais(p.recorrente)} por mês recorrente</small>` : ''}</p>
${p.condicoes ? `<h3>Condições</h3><p>${esc(p.condicoes).replace(/\n/g, '<br>')}</p>` : ''}<p><small>Proposta comercial, não é contrato. A contratação acontece por contrato assinado pelas duas partes.</small></p>
<button onclick="print()">Imprimir ou salvar em PDF</button><p><small>© MA RY — Todos os direitos reservados.</small></p></html>`;
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user } = ctx;
    const ok = d => { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(d)); };
    const post = req.method === 'POST';
    if (rota === 'comercial' && !post) { vincularLeads(); return ok(funil()); }
    if (rota === 'lead' && !id && post) {
      const b = await readBody(req);
      const nome = str(b.nome, 140); if (!nome) fail(400, 'Informe o nome do contato.');
      const contato = str(b.contato, 254);
      if (contato && leads().some(l => (l.contact || '').toLowerCase() === contato.toLowerCase() && !['Fechado', 'Perdido'].includes(l.stage))) fail(409, 'Já existe uma negociação aberta com esse contato.');
      const l = { id: newId(), name: nome, business: str(b.empresa, 140), source: str(b.origem, 140), contact: contato, evidence: '', notes: str(b.notas, 3000), nextAction: '', meeting: '', proposal: '', nextDate: '', stage: 'Novo',
        history: [{ at: now(), event: 'Lead cadastrado na Central' }], valorEstimado: cents(b.valorEstimado), qualificacao: {}, cliente_id: null };
      if (b.cliente_id) { if (!db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id))) fail(400, 'Cliente não encontrado.'); l.cliente_id = String(b.cliente_id); }
      db.prepare('INSERT INTO leads (id, data, created_at) VALUES (?, ?, ?)').run(l.id, JSON.stringify(l), now());
      audit(db, user.id, 'os_lead_criado', l.id); return ok({ id: l.id });
    }
    if (rota === 'lead' && id && !post) {
      const l = lead(id);
      return ok({ lead: l, pontuacao: pontuar(l.qualificacao), propostas: db.prepare('SELECT * FROM os_propostas WHERE lead_id = ? ORDER BY criado DESC').all(id).map(prop) });
    }
    if (rota === 'lead' && id && post) {
      const l = lead(id), b = await readBody(req);
      if (b.etapa !== undefined) {
        if (!ETAPAS.includes(b.etapa)) fail(400, 'Etapa inválida.');
        if (b.etapa === 'Perdido' && !MOTIVOS_PERDA.includes(b.motivoPerda)) fail(400, 'Informe o motivo da perda.');
        if (b.etapa !== l.stage) l.history = [...(l.history || []), { at: now(), event: 'Etapa: ' + b.etapa + (b.etapa === 'Perdido' ? ' (' + b.motivoPerda + ')' : '') }];
        l.stage = b.etapa; l.motivoPerda = b.etapa === 'Perdido' ? b.motivoPerda : '';
      }
      if (b.qualificacao) {
        l.qualificacao = {};
        for (const k of Object.keys(QUALI)) { const q = b.qualificacao[k] || {}; if (NIVEIS.includes(q.nivel) && (q.nivel || q.nota)) l.qualificacao[k] = { nivel: q.nivel, nota: str(q.nota, 500), em: now(), por: user.email }; }
        l.history = [...(l.history || []), { at: now(), event: 'Qualificação atualizada (' + pontuar(l.qualificacao) + '/100)' }];
      }
      if (b.cliente_id !== undefined) { // ligar/desligar o cliente (empresa) da negociação, com histórico
        const cid = str(b.cliente_id, 60) || null;
        const u = cid ? db.prepare("SELECT COALESCE(NULLIF(name,''), email) n FROM users WHERE id = ? AND role = 'client'").get(cid) || fail(400, 'Cliente não encontrado.') : null;
        if ((l.cliente_id || null) !== cid) l.history = [...(l.history || []), { at: now(), event: cid ? 'Vinculado ao cliente ' + u.n : 'Vínculo com cliente removido' }];
        l.cliente_id = cid; l.vinculo_manual = true;
      }
      if (b.valorEstimado !== undefined) l.valorEstimado = cents(b.valorEstimado);
      if (b.proximaAcao !== undefined) l.nextAction = str(b.proximaAcao, 500);
      if (b.proximaData !== undefined) l.nextDate = isDate(b.proximaData) ? b.proximaData : '';
      salvarLead(l); audit(db, user.id, 'os_lead_atualizado', id); return ok({ ok: true });
    }
    if (rota === 'proposta' && !id && post) {
      const b = await readBody(req); const l = lead(b.lead_id);
      const itens = itensDe(b.itens), desconto = cents(b.desconto);
      const pid = newId(), t = now();
      db.prepare('INSERT INTO os_propostas (id, lead_id, titulo, validade, itens, desconto, total, recorrente, condicoes, observacoes, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(pid, l.id, str(b.titulo, 160) || 'Proposta para ' + (l.business || l.name), isDate(b.validade) ? b.validade : null, JSON.stringify(itens), desconto, totalDe(itens, desconto),
          itens.filter(i => i.recorrente).reduce((s, i) => s + i.valor * i.qtd, 0), str(b.condicoes, 4000), str(b.observacoes, 4000), t, t);
      audit(db, user.id, 'os_proposta_criada', pid); return ok({ id: pid });
    }
    if (rota === 'proposta' && id && sub === 'ver' && !post) { const p = proposta(id); sendHtml(res, 200, propostaHtml(p, p.lead_id ? lead(p.lead_id) : null)); return; }
    if (rota === 'proposta' && id && !sub && !post) return ok({ ...proposta(id), versoes: db.prepare('SELECT versao, dados, por, em FROM os_propostas_versoes WHERE proposta_id = ? ORDER BY versao DESC').all(id).map(v => ({ ...v, dados: JSON.parse(v.dados) })) });
    if (rota === 'proposta' && id && post) {
      const p = proposta(id), b = await readBody(req);
      if (['aceita', 'recusada'].includes(p.status)) fail(409, 'Proposta já decidida: crie uma nova versão como outra proposta.');
      if (b.acao === 'editar') {
        const itens = itensDe(b.itens), desconto = cents(b.desconto);
        const enviada = p.status !== 'rascunho';
        if (enviada) db.prepare('INSERT INTO os_propostas_versoes (proposta_id, versao, dados, por, em) VALUES (?,?,?,?,?)').run(id, p.versao, JSON.stringify({ titulo: p.titulo, itens: p.itens, desconto: p.desconto, total: p.total, validade: p.validade, condicoes: p.condicoes }), user.email, now());
        db.prepare('UPDATE os_propostas SET titulo=?, validade=?, itens=?, desconto=?, total=?, recorrente=?, condicoes=?, observacoes=?, versao=?, status=?, atualizado=? WHERE id=?')
          .run(str(b.titulo, 160) || p.titulo, isDate(b.validade) ? b.validade : null, JSON.stringify(itens), desconto, totalDe(itens, desconto), itens.filter(i => i.recorrente).reduce((s, i) => s + i.valor * i.qtd, 0),
            str(b.condicoes, 4000), str(b.observacoes, 4000), enviada ? p.versao + 1 : p.versao, enviada ? 'negociacao' : 'rascunho', now(), id);
        audit(db, user.id, 'os_proposta_editada', id); return ok({ ok: true });
      }
      const l = p.lead_id ? lead(p.lead_id) : null;
      if (b.acao === 'enviada') {
        if (p.expirada || (p.validade && p.validade < hoje())) fail(400, 'A validade já passou: ajuste a data antes de marcar como enviada.');
        db.prepare("UPDATE os_propostas SET status = CASE WHEN status = 'rascunho' THEN 'enviada' ELSE status END, enviada_em = COALESCE(enviada_em, ?), atualizado = ? WHERE id = ?").run(now(), now(), id);
        if (l && ['Novo', 'Qualificado', 'Contato iniciado', 'Reunião'].includes(l.stage)) { l.stage = 'Proposta'; l.history = [...(l.history || []), { at: now(), event: 'Etapa: Proposta (proposta marcada como enviada)' }]; salvarLead(l); }
        audit(db, user.id, 'os_proposta_enviada', id); return ok({ ok: true });
      }
      if (b.acao === 'aceita' || b.acao === 'recusada') {
        if (p.status === 'rascunho') fail(400, 'Marque a proposta como enviada antes de registrar a decisão do cliente.');
        if (b.acao === 'recusada' && !MOTIVOS_PERDA.includes(b.motivo)) fail(400, 'Informe o motivo.');
        db.prepare('UPDATE os_propostas SET status = ?, decidida_em = ?, motivo = ?, atualizado = ? WHERE id = ?').run(b.acao, now(), b.acao === 'recusada' ? b.motivo : '', now(), id);
        if (l && b.acao === 'aceita') {
          l.stage = 'Fechado'; l.motivoPerda = ''; l.history = [...(l.history || []), { at: now(), event: 'Proposta aceita (' + reais(p.total) + '): iniciar contratação' }]; salvarLead(l);
          coord?.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'proposta_aceita', prioridade: 'alta', leadId: l.id, titulo: 'Proposta aceita: preparar contrato de ' + (l.business || l.name),
            descricao: `${p.titulo} · ${reais(p.total)}${p.recorrente ? ' (' + reais(p.recorrente) + '/mês)' : ''}. Cadastrar cliente e projeto, gerar o contrato do modelo certo e enviar para assinatura. Nada foi cobrado nem assinado ainda.` });
        }
        if (l && b.acao === 'recusada') { l.history = [...(l.history || []), { at: now(), event: 'Proposta recusada (' + b.motivo + ')' }]; salvarLead(l); }
        audit(db, user.id, 'os_proposta_' + b.acao, id); return ok({ ok: true });
      }
      fail(400, 'Ação inválida.');
    }
    return false;
  }
  return { handle, funil };
}
