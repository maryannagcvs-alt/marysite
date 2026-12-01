// MA RY OS — Resultados (Fase 5): métricas (§7.5), tráfego pago (§8) e relatórios.
// Só entra número informado ou importado (não há integração automática ainda): nada é estimado.
// Separa orgânico de pago, verba de mídia da taxa de gestão, e cruza leads da plataforma com os leads que o cliente confirmou.
// As leituras ("o que significa / o que fazer") são regras fixas e só aparecem com dados suficientes.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson, sendHtml } from './http.js';

export const METRICAS = [
  ['alcance', 'Alcance'], ['impressoes', 'Impressões'], ['visualizacoes', 'Visualizações'], ['retencao', 'Retenção média (%)'], ['curtidas', 'Curtidas'], ['comentarios', 'Comentários'],
  ['compartilhamentos', 'Compartilhamentos'], ['salvamentos', 'Salvamentos'], ['seguidores', 'Novos seguidores'], ['cliques', 'Cliques'], ['visitas_perfil', 'Visitas ao perfil'],
  ['leads', 'Leads (plataforma)'], ['leads_confirmados', 'Leads confirmados pelo cliente'], ['vendas', 'Vendas atribuídas'], ['conversoes', 'Conversões'], ['receita', 'Receita atribuída (R$)'], ['gasto', 'Investimento em mídia (R$)'],
];
const DINHEIRO = ['receita', 'gasto'];
const MK = METRICAS.map(m => m[0]);
export const PLATAFORMAS_ADS = ['Meta Ads', 'Google Ads', 'TikTok Ads', 'LinkedIn Ads', 'Outra'];
const STATUS_ADS = ['planejada', 'ativa', 'pausada', 'encerrada', 'rejeitada'];
// apelidos aceitos no cabeçalho do CSV (exportações costumam vir em português ou inglês)
const ALIAS = { data: 'data', date: 'data', dia: 'data', canal: 'canal', plataforma: 'canal', platform: 'canal', tipo: 'tipo', referencia: 'referencia', post: 'referencia', anuncio: 'referencia', ad: 'referencia', titulo: 'referencia',
  formato: 'formato', format: 'formato', tema: 'tema', pilar: 'pilar', campanha: 'campanha', campaign: 'campanha', horario: 'horario', hora: 'horario', objetivo: 'objetivo',
  reach: 'alcance', impressions: 'impressoes', views: 'visualizacoes', plays: 'visualizacoes', likes: 'curtidas', comments: 'comentarios', shares: 'compartilhamentos', saves: 'salvamentos', saved: 'salvamentos',
  follows: 'seguidores', clicks: 'cliques', link_clicks: 'cliques', profile_visits: 'visitas_perfil', leads: 'leads', results: 'leads', purchases: 'vendas', conversions: 'conversoes', revenue: 'receita', spend: 'gasto', amount_spent: 'gasto', valor_gasto: 'gasto', investimento: 'gasto' };
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const hoje = () => new Date().toISOString().slice(0, 10);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reais = c => ((Number(c) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const br = d => String(d || '').split('-').reverse().join('/');
const numero = (v, dinheiro) => {
  let s = String(v ?? '').trim().replace(/[R$%\s]/g, ''); if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = Number(s); if (!Number.isFinite(n) || n < 0) return undefined;
  return dinheiro ? Math.round(n * 100) : Math.round(n * 100) / 100;
};
const dataBr = v => { const s = String(v || '').trim(); if (isDate(s)) return s; const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
const div = (a, b) => (b ? a / b : null);

export function createResultadosOs(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_metricas (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL, canal TEXT NOT NULL DEFAULT 'Instagram', tipo TEXT NOT NULL DEFAULT 'organico',
      referencia TEXT NOT NULL DEFAULT '', conteudo_id TEXT, campanha_id TEXT, formato TEXT NOT NULL DEFAULT '', tema TEXT NOT NULL DEFAULT '', pilar TEXT NOT NULL DEFAULT '', objetivo TEXT NOT NULL DEFAULT '',
      horario TEXT NOT NULL DEFAULT '', valores TEXT NOT NULL DEFAULT '{}', origem TEXT NOT NULL DEFAULT 'manual', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_metricas_cliente ON os_metricas(cliente_id, data);
    CREATE TABLE IF NOT EXISTS os_relatorios_resultados (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, de TEXT NOT NULL, ate TEXT NOT NULL, titulo TEXT NOT NULL,
      comentario TEXT NOT NULL DEFAULT '', dados TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'rascunho', liberado_em TEXT, retirado_em TEXT, criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS os_campanhas_ads (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, plataforma TEXT NOT NULL, nome TEXT NOT NULL, objetivo TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'planejada',
      inicio TEXT, fim TEXT, verba INTEGER NOT NULL DEFAULT 0, meta_cpl INTEGER, publico TEXT NOT NULL DEFAULT '', rastreamento TEXT NOT NULL DEFAULT '', hipotese TEXT NOT NULL DEFAULT '', notas TEXT NOT NULL DEFAULT '',
      criado TEXT NOT NULL, atualizado TEXT NOT NULL);
  `);
  const nomes = () => new Map(db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) n FROM users WHERE role = 'client'").all().map(r => [r.id, r.n]));
  const cliente = v => { const c = str(v, 60); if (!c || !db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'client'").get(c)) fail(400, 'Escolha o cliente.'); return c; };
  const linha = r => r && { ...r, valores: JSON.parse(r.valores) };

  function valoresDe(b) {
    const v = {};
    for (const k of MK) { if (b[k] === undefined || b[k] === '') continue; const n = numero(b[k], DINHEIRO.includes(k)); if (n === undefined) fail(400, 'Valor inválido em ' + METRICAS.find(m => m[0] === k)[1] + '.'); if (n !== null) v[k] = n; }
    if (v.retencao > 100) fail(400, 'Retenção é uma porcentagem (0 a 100).');
    return v;
  }
  /** Dados do conteúdo do calendário (formato, pilar, objetivo, horário) preenchem o registro quando ele é vinculado. */
  function doConteudo(id) {
    const c = id && db.prepare('SELECT c.*, p.client_id FROM os_conteudos c JOIN projects p ON p.id = c.projeto_id WHERE c.id = ?').get(id);
    if (!c) return null; const d = JSON.parse(c.dados);
    return { cliente_id: c.client_id, formato: c.formato, pilar: d.pilar || '', objetivo: d.objetivo || '', horario: c.horario || '', referencia: d.titulo || '', canal: c.plataforma, data: c.publicado_em?.slice(0, 10) || c.data };
  }

  // ---------- análise ----------
  function somar(rs) { const t = Object.fromEntries(MK.map(k => [k, 0])); for (const r of rs) for (const k of MK) if (k !== 'retencao') t[k] += r.valores[k] || 0; const ret = rs.map(r => r.valores.retencao).filter(x => x != null); t.retencao = ret.length ? Math.round(ret.reduce((a, b) => a + b, 0) / ret.length * 10) / 10 : null; return t; }
  function indicadores(t) {
    const eng = t.curtidas + t.comentarios + t.compartilhamentos + t.salvamentos;
    return { engajamento: div(eng, t.alcance) === null ? null : Math.round(eng / t.alcance * 1000) / 10, ctr: t.impressoes ? Math.round(t.cliques / t.impressoes * 1000) / 10 : null,
      cpm: t.impressoes && t.gasto ? Math.round(t.gasto / t.impressoes * 1000) : null, cpc: t.cliques && t.gasto ? Math.round(t.gasto / t.cliques) : null, cpl: t.leads && t.gasto ? Math.round(t.gasto / t.leads) : null,
      cpl_confirmado: t.leads_confirmados && t.gasto ? Math.round(t.gasto / t.leads_confirmados) : null, cpa: t.conversoes && t.gasto ? Math.round(t.gasto / t.conversoes) : null, roas: t.gasto && t.receita ? Math.round(t.receita / t.gasto * 100) / 100 : null };
  }
  function grupos(rs, chave) {
    const m = new Map(); for (const r of rs) { const k = chave(r); if (!k) continue; (m.get(k) || m.set(k, []).get(k)).push(r); }
    return [...m].map(([nome, l]) => { const t = somar(l); return { nome, posts: l.length, alcance_medio: Math.round(t.alcance / l.length), engajamento: indicadores(t).engajamento, salvamentos_medios: Math.round(t.salvamentos / l.length * 10) / 10, leads: t.leads }; })
      .sort((a, b) => b.alcance_medio - a.alcance_medio);
  }
  const faixa = h => { const n = parseInt(String(h).slice(0, 2), 10); if (!Number.isInteger(n)) return ''; return n < 6 ? 'Madrugada (0–6h)' : n < 12 ? 'Manhã (6–12h)' : n < 18 ? 'Tarde (12–18h)' : 'Noite (18–24h)'; };

  /** Leituras com regra fixa. MIN registros por grupo para comparar; sem dados suficientes, diz que não dá para concluir. */
  function leituras(org, pago, ant, porFormato, porPilar, porHorario) {
    const L = [], MIN = 3;
    const fs = porFormato.filter(g => g.posts >= MIN);
    if (fs.length >= 2 && fs[fs.length - 1].alcance_medio > 0) { const a = fs[0], b = fs[fs.length - 1], x = a.alcance_medio / b.alcance_medio;
      if (x >= 1.3) L.push({ tipo: 'decisao', texto: `${a.nome} alcançou em média ${x.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}× mais que ${b.nome} (${a.posts} e ${b.posts} publicações).`, acao: `Dar mais espaço a ${a.nome} no próximo calendário e revisar o gancho de ${b.nome}.` }); }
    const ps = porPilar.filter(g => g.posts >= MIN && g.salvamentos_medios > 0).sort((a, b) => b.salvamentos_medios - a.salvamentos_medios);
    if (ps.length >= 2 && ps[0].salvamentos_medios >= 2 * ps[ps.length - 1].salvamentos_medios) L.push({ tipo: 'decisao', texto: `O pilar "${ps[0].nome}" é o mais salvo (${ps[0].salvamentos_medios.toLocaleString('pt-BR')} por publicação): o público guarda como referência.`, acao: 'Transformar esse pilar em série fixa ou material rico (guia, checklist) para captar leads.' });
    const hs = porHorario.filter(g => g.posts >= MIN);
    if (hs.length >= 2) L.push({ tipo: 'info', texto: `Melhor faixa de horário até agora: ${hs[0].nome} (alcance médio ${hs[0].alcance_medio.toLocaleString('pt-BR')}).`, acao: 'Testar concentrar as publicações principais nessa faixa por 4 semanas e comparar.' });
    const io = indicadores(org.totais), ip = indicadores(pago.totais);
    if (ant && ant.posts >= MIN && org.posts >= MIN) { const ia = indicadores(ant.totais); if (ia.engajamento && io.engajamento != null) { const d = (io.engajamento - ia.engajamento) / ia.engajamento;
      if (Math.abs(d) >= 0.2) L.push({ tipo: d > 0 ? 'positivo' : 'alerta', texto: `Engajamento orgânico ${d > 0 ? 'subiu' : 'caiu'} ${Math.abs(Math.round(d * 100))}% em relação ao período anterior (${ia.engajamento}% → ${io.engajamento}%).`, acao: d > 0 ? 'Registrar o que mudou (formato, tema, horário) para repetir.' : 'Rever ganchos e capas; checar se a frequência caiu.' }); } }
    const tp = pago.totais;
    if (tp.leads >= 5 && tp.leads_confirmados >= 0 && tp.leads_confirmados < tp.leads * 0.6 && (tp.leads_confirmados > 0 || pago.temConfirmados))
      L.push({ tipo: 'alerta', texto: `A plataforma contou ${tp.leads} leads, mas o cliente confirmou ${tp.leads_confirmados}.`, acao: 'Conferir o rastreamento (pixel/eventos/UTM) e a qualidade do público antes de aumentar a verba.' });
    if (ip.roas !== null) L.push({ tipo: ip.roas >= 1 ? 'positivo' : 'alerta', texto: `Cada R$ 1 investido em mídia trouxe R$ ${ip.roas.toLocaleString('pt-BR')} em receita atribuída.`, acao: ip.roas >= 1 ? 'Manter e testar escala gradual (até 20% por semana).' : 'Pausar o que não converte e revisar oferta e público.' });
    if (!L.length) L.push({ tipo: 'info', texto: 'Ainda não há dados suficientes para conclusões: são precisas pelo menos 3 publicações por grupo comparado.', acao: 'Registrar ou importar as métricas de cada publicação.' });
    return L;
  }

  function painel(f) {
    const n = nomes();
    const de = isDate(f.de) ? f.de : new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), ate = isDate(f.ate) ? f.ate : hoje();
    const where = 'data BETWEEN ? AND ?' + (f.cliente ? ' AND cliente_id = ?' : ''), args = [de, ate, ...(f.cliente ? [f.cliente] : [])];
    const rs = db.prepare(`SELECT * FROM os_metricas WHERE ${where} ORDER BY data DESC`).all(...args).map(linha);
    const dias = Math.max(1, Math.round((Date.parse(ate) - Date.parse(de)) / 864e5) + 1);
    const antDe = new Date(Date.parse(de) - dias * 864e5).toISOString().slice(0, 10), antAte = new Date(Date.parse(de) - 864e5).toISOString().slice(0, 10);
    const ant = db.prepare(`SELECT * FROM os_metricas WHERE ${where} AND tipo = 'organico'`).all(antDe, antAte, ...(f.cliente ? [f.cliente] : [])).map(linha);
    const org = rs.filter(r => r.tipo === 'organico'), pag = rs.filter(r => r.tipo === 'pago');
    const pack = l => ({ posts: l.length, totais: somar(l), temConfirmados: l.some(r => r.valores.leads_confirmados != null) });
    const O = pack(org), P = pack(pag);
    const porFormato = grupos(org, r => r.formato), porPilar = grupos(org, r => r.pilar), porTema = grupos(org, r => r.tema), porHorario = grupos(org, r => faixa(r.horario)), porCanal = grupos(rs, r => r.canal), porObjetivo = grupos(org, r => r.objetivo);
    const camps = db.prepare('SELECT * FROM os_campanhas_ads' + (f.cliente ? ' WHERE cliente_id = ?' : '') + ' ORDER BY COALESCE(inicio, criado) DESC').all(...(f.cliente ? [f.cliente] : [])).map(c => {
      const l = db.prepare('SELECT * FROM os_metricas WHERE campanha_id = ?').all(c.id).map(linha), t = somar(l), ind = indicadores(t), alertas = [];
      if (c.verba && t.gasto > c.verba) alertas.push(`gasto ${reais(t.gasto)} passou da verba ${reais(c.verba)}`);
      if (c.meta_cpl && ind.cpl && ind.cpl > c.meta_cpl * 1.2) alertas.push(`CPL ${reais(ind.cpl)} acima da meta ${reais(c.meta_cpl)}`);
      if (c.status === 'rejeitada') alertas.push('anúncio rejeitado pela plataforma');
      if (c.status === 'ativa' && c.fim && c.fim < hoje()) alertas.push('passou da data de fim e segue ativa');
      return { ...c, cliente: n.get(c.cliente_id) || '', registros: l.length, totais: t, indicadores: ind, alertas };
    });
    return { de, ate, cliente: f.cliente || '', anterior: { de: antDe, ate: antAte, posts: ant.length },
      organico: { ...O, indicadores: indicadores(O.totais) }, pago: { ...P, indicadores: indicadores(P.totais) },
      por: { formato: porFormato, pilar: porPilar, tema: porTema, horario: porHorario, canal: porCanal, objetivo: porObjetivo },
      leituras: leituras(O, P, pack(ant), porFormato, porPilar, porHorario), campanhas: camps,
      registros: rs.slice(0, 200).map(r => ({ ...r, cliente: n.get(r.cliente_id) || '' })),
      clientes: [...n].map(([id, nome]) => ({ id, nome })), metricas: METRICAS, plataformas_ads: PLATAFORMAS_ADS, status_ads: STATUS_ADS,
      conteudos: f.cliente ? db.prepare("SELECT c.id, c.data, c.formato, c.dados FROM os_conteudos c JOIN projects p ON p.id = c.projeto_id WHERE p.client_id = ? AND c.etapa IN ('publicado','monitoramento','analisado') ORDER BY c.data DESC LIMIT 60").all(f.cliente).map(c => ({ id: c.id, data: c.data, formato: c.formato, titulo: JSON.parse(c.dados).titulo || '' })) : [] };
  }

  // ---------- relatórios para o cliente (01/12/2026) ----------
  // Fotografia do período, só com o que é pertinente aos serviços contratados e só com métrica que de fato foi medida.
  // Nada interno: sem leituras automáticas (a não ser as escolhidas pela MA RY), sem notas, públicos, rastreamento ou hipóteses de campanha.
  function fotografia(cli, de, ate, leiturasEscolhidas = []) {
    const p = painel({ cliente: cli, de, ate });
    const servicos = new Set(db.prepare('SELECT data FROM projects WHERE client_id = ? AND sample = 0').all(cli).flatMap(r => { try { return JSON.parse(r.data).services || []; } catch { return []; } }));
    const medidas = tipo => { const s = new Set(); for (const r of p.registros.filter(x => x.tipo === tipo)) for (const k of Object.keys(r.valores)) s.add(k); return s; };
    const mo = medidas('organico'), mp = medidas('pago');
    const so = (t, keys) => Object.fromEntries(keys.filter(k => t.has(k)).map(k => [k, null]));
    const org = p.organico, pag = p.pago;
    const secaoOrg = (servicos.has(0) || org.posts) ? {
      publicacoes: org.posts,
      metricas: Object.fromEntries(Object.keys(so(mo, ['alcance', 'impressoes', 'visualizacoes', 'curtidas', 'comentarios', 'compartilhamentos', 'salvamentos', 'seguidores', 'visitas_perfil', 'cliques', 'leads'])).map(k => [k, org.totais[k]])),
      engajamento: mo.has('alcance') && ['curtidas', 'comentarios', 'compartilhamentos', 'salvamentos'].some(k => mo.has(k)) ? org.indicadores.engajamento : null,
      porFormato: p.por.formato.map(g => ({ nome: g.nome, posts: g.posts, alcance_medio: mo.has('alcance') ? g.alcance_medio : null })),
      porPilar: p.por.pilar.map(g => ({ nome: g.nome, posts: g.posts, alcance_medio: mo.has('alcance') ? g.alcance_medio : null })),
    } : null;
    const secaoPago = (servicos.has(2) || pag.posts) ? {
      registros: pag.posts,
      metricas: Object.fromEntries(Object.keys(so(mp, ['gasto', 'impressoes', 'cliques', 'leads', 'leads_confirmados', 'conversoes', 'vendas', 'receita'])).map(k => [k, pag.totais[k]])),
      indicadores: Object.fromEntries(Object.entries({ ctr: mp.has('cliques') && mp.has('impressoes') ? pag.indicadores.ctr : null, cpc: mp.has('cliques') && mp.has('gasto') ? pag.indicadores.cpc : null, cpl: mp.has('leads') && mp.has('gasto') ? pag.indicadores.cpl : null, roas: mp.has('receita') && mp.has('gasto') ? pag.indicadores.roas : null }).filter(([, v]) => v !== null)),
      campanhas: p.campanhas.filter(c => c.registros).map(c => ({ nome: c.nome, plataforma: c.plataforma })),
    } : null;
    return { de, ate, organico: secaoOrg, pago: secaoPago, leituras: leiturasEscolhidas.map(i => p.leituras[i]).filter(Boolean).map(l => ({ texto: l.texto, acao: l.acao })), semDados: !org.posts && !pag.posts };
  }
  function relatorioClienteHtml(r, nomeCliente) {
    const d = JSON.parse(r.dados), num = v => (v ?? 0).toLocaleString('pt-BR');
    const ROT = Object.fromEntries(METRICAS);
    const met = m => Object.entries(m).map(([k, v]) => `<div class="k"><small>${esc(ROT[k] || k)}</small><b>${DINHEIRO.includes(k) ? reais(v) : num(v)}</b></div>`).join('');
    const tab = (t, l) => l?.length ? `<h3>${t}</h3><table><tr><th></th><th>Publicações</th><th>Alcance médio</th></tr>${l.map(g => `<tr><td>${esc(g.nome)}</td><td>${g.posts}</td><td>${g.alcance_medio === null ? '—' : num(g.alcance_medio)}</td></tr>`).join('')}</table>` : '';
    return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(r.titulo)}</title>
<style>body{font:15px/1.5 Tahoma,Verdana,sans-serif;color:#4a0b35;max-width:860px;margin:0 auto;padding:24px}h1{color:#fb0790;margin:0}h2{border-bottom:3px solid #ffd1ea;padding-bottom:4px;margin-top:26px}.ks{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.k{border:2px solid #ffd1ea;border-radius:12px;padding:8px 10px}.k small{display:block;color:#8a5a72}.k b{font-size:1.25rem}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #f3c7a5;padding:5px;text-align:left}.l{border-left:5px solid #fb0790;background:#fff0f6;border-radius:6px;padding:6px 10px;margin:8px 0}@media print{.no-print{display:none}}</style>
<div class="no-print"><button onclick="print()">Salvar em PDF / imprimir</button></div><h1>${esc(r.titulo)}</h1><p><b>${esc(nomeCliente)}</b> · ${br(d.de)} a ${br(d.ate)}</p>
${r.comentario ? `<h2>Recado da MA RY</h2><p>${esc(r.comentario).replace(/\n/g, '<br>')}</p>` : ''}
${d.organico ? `<h2>Orgânico</h2><div class="ks"><div class="k"><small>Publicações</small><b>${d.organico.publicacoes}</b></div>${met(d.organico.metricas)}${d.organico.engajamento === null ? '' : `<div class="k"><small>Engajamento</small><b>${num(d.organico.engajamento)}%</b></div>`}</div>${tab('Por formato', d.organico.porFormato)}${tab('Por pilar', d.organico.porPilar)}` : ''}
${d.pago ? `<h2>Anúncios</h2><div class="ks">${met(d.pago.metricas)}${Object.entries(d.pago.indicadores).map(([k, v]) => `<div class="k"><small>${k.toUpperCase()}</small><b>${k === 'ctr' ? num(v) + '%' : k === 'roas' ? num(v) : reais(v)}</b></div>`).join('')}</div>${d.pago.campanhas.length ? `<p>Campanhas: ${esc(d.pago.campanhas.map(c => c.nome + ' (' + c.plataforma + ')').join(', '))}</p>` : ''}<p><small>Investimento em mídia é a verba paga às plataformas.</small></p>` : ''}
${d.leituras.length ? `<h2>O que os números mostram</h2>${d.leituras.map(l => `<div class="l"><b>${esc(l.texto)}</b><br>→ ${esc(l.acao)}</div>`).join('')}` : ''}
${d.semDados ? '<p>Sem números registrados neste período.</p>' : ''}<p><small>Números medidos nas plataformas e registrados pela MA RY. Métricas não medidas não aparecem.</small></p></html>`;
  }

  function salvar(b, atual) {
    const vinc = b.conteudo_id ? doConteudo(str(b.conteudo_id, 60)) || fail(400, 'Conteúdo do calendário não encontrado.') : null;
    const cli = vinc?.cliente_id || cliente(b.cliente_id ?? atual?.cliente_id);
    const data = dataBr(b.data) || vinc?.data || atual?.data; if (!isDate(data)) fail(400, 'Informe a data (dd/mm/aaaa).');
    if (data > hoje()) fail(400, 'Resultado não pode ter data futura.');
    const tipo = ['organico', 'pago'].includes(b.tipo) ? b.tipo : atual?.tipo || 'organico';
    const camp = str(b.campanha_id ?? atual?.campanha_id ?? '', 60) || null;
    if (camp && !db.prepare('SELECT 1 FROM os_campanhas_ads WHERE id = ? AND cliente_id = ?').get(camp, cli)) fail(400, 'Campanha não encontrada para este cliente.');
    if (camp && tipo !== 'pago') fail(400, 'Registro ligado a campanha de anúncio é pago.');
    const valores = { ...(atual?.valores || {}), ...valoresDe(b) };
    if (!Object.keys(valores).length) fail(400, 'Informe pelo menos uma métrica.');
    if (valores.leads_confirmados != null && valores.leads != null && valores.leads_confirmados > valores.leads * 5) fail(400, 'Leads confirmados muito acima dos leads da plataforma: confira os números.');
    const pega = k => str(b[k] ?? vinc?.[k] ?? atual?.[k] ?? '', 160);
    const v = [cli, data, pega('canal') || 'Instagram', tipo, pega('referencia'), vinc ? str(b.conteudo_id, 60) : atual?.conteudo_id ?? null, camp, pega('formato'), pega('tema'), pega('pilar'), pega('objetivo'), str(pega('horario'), 5), JSON.stringify(valores)];
    if (atual) { db.prepare('UPDATE os_metricas SET cliente_id=?, data=?, canal=?, tipo=?, referencia=?, conteudo_id=?, campanha_id=?, formato=?, tema=?, pilar=?, objetivo=?, horario=?, valores=?, atualizado=? WHERE id=?').run(...v, now(), atual.id); return atual.id; }
    const id = newId(); db.prepare('INSERT INTO os_metricas (cliente_id, data, canal, tipo, referencia, conteudo_id, campanha_id, formato, tema, pilar, objetivo, horario, valores, origem, criado, atualizado, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(...v, b.origem === 'importacao' ? 'importacao' : 'manual', now(), now(), id);
    return id;
  }

  /** CSV (vírgula ou ponto e vírgula) com cabeçalho. Prévia primeiro; só grava com confirmar. Não repete o mesmo cliente+data+canal+referência. */
  function importar(b) {
    const cli = cliente(b.cliente_id), texto = String(b.texto || '').slice(0, 500000);
    const linhas = texto.split(/\r?\n/).filter(l => l.trim()); if (linhas.length < 2) fail(400, 'Cole o CSV com o cabeçalho e pelo menos uma linha.');
    const sep = (linhas[0].match(/;/g) || []).length > (linhas[0].match(/,/g) || []).length ? ';' : ',';
    const parse = l => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(s => s.trim()); };
    const cab = parse(linhas[0]).map(h => { const k = norm(h); return MK.includes(k) ? k : ALIAS[k] || null; });
    if (!cab.includes('data')) fail(400, 'O cabeçalho precisa ter a coluna "data".');
    const ignoradas = parse(linhas[0]).filter((_, i) => !cab[i]);
    const ok = [], erros = [];
    for (let i = 1; i < linhas.length && i <= 2000; i++) {
      const c = parse(linhas[i]), o = { cliente_id: cli, tipo: b.tipo === 'pago' ? 'pago' : 'organico', origem: 'importacao' };
      cab.forEach((k, j) => { if (k && c[j] !== undefined && c[j] !== '') o[k] = c[j]; });
      if (o.tipo === 'organico' && o.gasto) o.tipo = 'pago';
      try {
        const d = dataBr(o.data); if (!d) throw Error('data inválida');
        if (db.prepare("SELECT 1 FROM os_metricas WHERE cliente_id = ? AND data = ? AND canal = ? AND referencia = ?").get(cli, d, str(o.canal || 'Instagram', 160), str(o.referencia || '', 160))) throw Error('já importado');
        valoresDe(o); o.data = d; ok.push(o);
      } catch (e) { erros.push({ linha: i + 1, erro: e.message }); }
    }
    if (b.confirmar) { let n = 0; for (const o of ok) { try { salvar(o, null); n++; } catch (e) { erros.push({ linha: '-', erro: e.message }); } } return { importados: n, erros }; }
    return { previa: ok.slice(0, 20), total: ok.length, erros: erros.slice(0, 50), ignoradas };
  }

  function relatorioHtml(p) {
    const cli = p.clientes.find(c => c.id === p.cliente)?.nome || 'Todos os clientes', t = p.organico.totais, io = p.organico.indicadores, tp = p.pago.totais, ip = p.pago.indicadores;
    const kpi = (n, v) => `<div class="k"><small>${esc(n)}</small><b>${v}</b></div>`, num = v => (v ?? 0).toLocaleString('pt-BR');
    const tab = (titulo, l) => l.length ? `<h3>${esc(titulo)}</h3><table><tr><th></th><th>Publicações</th><th>Alcance médio</th><th>Engajamento</th><th>Salvamentos/pub.</th></tr>${l.map(g => `<tr><td>${esc(g.nome)}</td><td>${g.posts}</td><td>${num(g.alcance_medio)}</td><td>${g.engajamento ?? '—'}%</td><td>${num(g.salvamentos_medios)}</td></tr>`).join('')}</table>` : '';
    return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Resultados · ${esc(cli)}</title>
<style>body{font:15px/1.5 Tahoma,Verdana,sans-serif;color:#4a0b35;max-width:900px;margin:0 auto;padding:24px}h1{color:#fb0790;margin:0}h2{border-bottom:3px solid #ffd1ea;padding-bottom:4px;margin-top:28px}.ks{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.k{border:2px solid #ffd1ea;border-radius:12px;padding:8px 10px}.k small{display:block;color:#8a5a72}.k b{font-size:1.3rem}table{width:100%;border-collapse:collapse;margin:8px 0}td,th{border-bottom:1px solid #f3c7a5;padding:5px;text-align:left}.l{border-left:5px solid #fb0790;padding:6px 10px;margin:8px 0;background:#fff0f6;border-radius:6px}.l.alerta{border-color:#e0661b;background:#fff4e8}.l.positivo{border-color:#2f8f4a;background:#eefaf1}.no-print{margin-bottom:16px}@media print{.no-print{display:none}}</style>
<div class="no-print"><button onclick="print()">Salvar em PDF / imprimir</button></div><h1>Relatório de resultados</h1><p><b>${esc(cli)}</b> · ${br(p.de)} a ${br(p.ate)}</p>
<h2>Orgânico</h2><div class="ks">${kpi('Publicações', p.organico.posts)}${kpi('Alcance', num(t.alcance))}${kpi('Impressões', num(t.impressoes))}${kpi('Engajamento', io.engajamento == null ? '—' : io.engajamento + '%')}${kpi('Salvamentos', num(t.salvamentos))}${kpi('Compartilhamentos', num(t.compartilhamentos))}${kpi('Novos seguidores', num(t.seguidores))}${kpi('Visitas ao perfil', num(t.visitas_perfil))}</div>
${tab('Por formato', p.por.formato)}${tab('Por pilar', p.por.pilar)}${tab('Por horário', p.por.horario)}
<h2>Tráfego pago</h2>${p.pago.posts ? `<div class="ks">${kpi('Investimento em mídia', reais(tp.gasto))}${kpi('CPM', ip.cpm == null ? '—' : reais(ip.cpm))}${kpi('CPC', ip.cpc == null ? '—' : reais(ip.cpc))}${kpi('CTR', ip.ctr == null ? '—' : ip.ctr + '%')}${kpi('Leads (plataforma)', num(tp.leads))}${kpi('Leads confirmados', p.pago.temConfirmados ? num(tp.leads_confirmados) : '—')}${kpi('CPL', ip.cpl == null ? '—' : reais(ip.cpl))}${kpi('ROAS', ip.roas == null ? '—' : ip.roas.toLocaleString('pt-BR'))}</div><p><small>Investimento em mídia é a verba paga às plataformas, separada da taxa de gestão da MA RY.</small></p>` : '<p>Sem anúncios no período.</p>'}
<h2>O que os números dizem e o que fazer</h2>${p.leituras.map(l => `<div class="l ${l.tipo}"><b>${esc(l.texto)}</b><br>→ ${esc(l.acao)}</div>`).join('')}
<p><small>Números informados ou importados pela MA RY a partir das plataformas. Gerado em ${br(hoje())}.</small></p></html>`;
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user, url } = ctx;
    if (!['resultados', 'metrica', 'campanha-ads', 'relatorio-resultados', 'relatorio-cliente'].includes(rota)) return false;
    const ok = d => sendJson(res, 200, d), post = req.method === 'POST', q = k => str(url.searchParams.get(k), 60);
    if (rota === 'resultados' && !id && !post) return ok(painel({ cliente: q('cliente'), de: q('de'), ate: q('ate') }));
    if (rota === 'resultados' && id === 'importar' && post) { const r = importar(await readBody(req, 600 * 1024)); if (r.importados !== undefined) audit(db, user.id, 'resultados_importados', String(r.importados)); return ok(r); }
    if (rota === 'relatorio-resultados' && !post) { sendHtml(res, 200, relatorioHtml(painel({ cliente: q('cliente'), de: q('de'), ate: q('ate') }))); return; }
    if (rota === 'relatorio-cliente') { // revisão e liberação administrativa
      if (!id && !post) { const cli = q('cliente'); return ok({ relatorios: db.prepare('SELECT id, cliente_id, de, ate, titulo, status, liberado_em, retirado_em, criado FROM os_relatorios_resultados' + (cli ? ' WHERE cliente_id = ?' : '') + ' ORDER BY criado DESC LIMIT 100').all(...(cli ? [cli] : [])) }); }
      if (!id && post) {
        const b = await readBody(req); const cli = cliente(b.cliente_id);
        const de = isDate(b.de) ? b.de : fail(400, 'Informe o período.'), ate = isDate(b.ate) ? b.ate : fail(400, 'Informe o período.');
        if (ate < de) fail(400, 'Período inválido.');
        const leit = Array.isArray(b.leituras) ? b.leituras.map(Number).filter(Number.isInteger) : [];
        const nid = newId(), at = now();
        db.prepare('INSERT INTO os_relatorios_resultados (id, cliente_id, de, ate, titulo, comentario, dados, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?)').run(nid, cli, de, ate, str(b.titulo, 160) || 'Resultados de ' + br(de) + ' a ' + br(ate), str(b.comentario, 3000), JSON.stringify(fotografia(cli, de, ate, leit)), at, at);
        return ok({ ok: true, id: nid });
      }
      const r = db.prepare('SELECT * FROM os_relatorios_resultados WHERE id = ?').get(id) || fail(404, 'Relatório não encontrado.');
      if (!post && sub === 'ver') { sendHtml(res, 200, relatorioClienteHtml(r, nomes().get(r.cliente_id) || '')); return; }
      if (!post) return ok({ ...r, dados: JSON.parse(r.dados) });
      const b = await readBody(req);
      if (sub === 'liberar') {
        if (r.status === 'liberado') fail(409, 'Já liberado.');
        db.prepare("UPDATE os_relatorios_resultados SET status = 'liberado', liberado_em = ?, retirado_em = NULL, atualizado = ? WHERE id = ?").run(now(), now(), r.id);
        try { db.prepare('INSERT INTO notificacoes (id, user_id, titulo, texto, janela, criado) VALUES (?,?,?,?,?,?)').run(newId(), r.cliente_id, 'Novo relatório de resultados', r.titulo, 'meus-resultados', now()); } catch {}
        audit(db, user.id, 'relatorio_resultados_liberado', r.id); return ok({ ok: true });
      }
      if (sub === 'retirar') { db.prepare("UPDATE os_relatorios_resultados SET status = 'retirado', retirado_em = ?, atualizado = ? WHERE id = ?").run(now(), now(), r.id); audit(db, user.id, 'relatorio_resultados_retirado', r.id); return ok({ ok: true }); }
      if (!sub) { // revisão: só em rascunho; pode atualizar os números
        if (r.status !== 'rascunho') fail(409, 'Relatório liberado não muda. Retire e gere outro.');
        const leit = Array.isArray(b.leituras) ? b.leituras.map(Number).filter(Number.isInteger) : null;
        db.prepare('UPDATE os_relatorios_resultados SET titulo = ?, comentario = ?, dados = ?, atualizado = ? WHERE id = ?').run(str(b.titulo ?? r.titulo, 160) || r.titulo, str(b.comentario ?? r.comentario, 3000), b.atualizar || leit ? JSON.stringify((() => { const f = fotografia(r.cliente_id, r.de, r.ate, leit || []); if (!leit) f.leituras = JSON.parse(r.dados).leituras; return f; })()) : r.dados, now(), r.id);
        return ok({ ok: true });
      }
    }
    if (rota === 'metrica' && post) {
      const atual = id ? linha(db.prepare('SELECT * FROM os_metricas WHERE id = ?').get(id)) || fail(404, 'Registro não encontrado.') : null;
      if (atual && sub === 'excluir') { db.prepare('DELETE FROM os_metricas WHERE id = ?').run(atual.id); audit(db, user.id, 'metrica_excluida', atual.id); return ok({ ok: true }); }
      return ok({ ok: true, id: salvar(await readBody(req), atual) });
    }
    if (rota === 'campanha-ads' && post) {
      const b = await readBody(req);
      const atual = id ? db.prepare('SELECT * FROM os_campanhas_ads WHERE id = ?').get(id) || fail(404, 'Campanha não encontrada.') : null;
      const nome = str(b.nome ?? atual?.nome, 160); if (!nome) fail(400, 'Dê um nome à campanha.');
      const plat = b.plataforma ?? atual?.plataforma; if (!PLATAFORMAS_ADS.includes(plat)) fail(400, 'Escolha a plataforma.');
      const status = b.status ?? atual?.status ?? 'planejada'; if (!STATUS_ADS.includes(status)) fail(400, 'Status inválido.');
      const dt = k => { const v = b[k] !== undefined ? (dataBr(b[k]) || (b[k] ? fail(400, 'Data inválida.') : null)) : atual?.[k] ?? null; return v; };
      const inicio = dt('inicio'), fim = dt('fim'); if (inicio && fim && fim < inicio) fail(400, 'O fim é antes do início.');
      const money = k => b[k] !== undefined ? (numero(b[k], true) ?? 0) : atual?.[k] ?? 0;
      if ([money('verba'), b.meta_cpl !== undefined ? numero(b.meta_cpl, true) : 0].includes(undefined)) fail(400, 'Valor inválido.');
      const v = [cliente(b.cliente_id ?? atual?.cliente_id), plat, nome, str(b.objetivo ?? atual?.objetivo, 300), status, inicio, fim, money('verba'), b.meta_cpl !== undefined ? numero(b.meta_cpl, true) : atual?.meta_cpl ?? null,
        str(b.publico ?? atual?.publico, 2000), str(b.rastreamento ?? atual?.rastreamento, 1000), str(b.hipotese ?? atual?.hipotese, 2000), str(b.notas ?? atual?.notas, 4000)];
      if (atual) { db.prepare('UPDATE os_campanhas_ads SET cliente_id=?, plataforma=?, nome=?, objetivo=?, status=?, inicio=?, fim=?, verba=?, meta_cpl=?, publico=?, rastreamento=?, hipotese=?, notas=?, atualizado=? WHERE id=?').run(...v, now(), atual.id); return ok({ ok: true, id: atual.id }); }
      const nid = newId(); db.prepare('INSERT INTO os_campanhas_ads (cliente_id, plataforma, nome, objetivo, status, inicio, fim, verba, meta_cpl, publico, rastreamento, hipotese, notas, criado, atualizado, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(...v, now(), now(), nid);
      return ok({ ok: true, id: nid });
    }
    fail(404, 'Endereço não encontrado.');
  }
  /** Área do cliente: só os relatórios liberados dele, nunca rascunhos nem dados de outros. */
  async function handleCliente(ctx) {
    const { req, res, user, url } = ctx;
    const m = /^\/api\/meus-resultados(?:\/([\w-]+)(?:\/(pdf))?)?$/.exec(url.pathname); if (!m) return false;
    if (!user) fail(401, 'Entre na Área do Cliente.');
    if (req.method !== 'GET') fail(405, 'Só leitura.');
    if (!m[1]) { const l = db.prepare("SELECT id, titulo, de, ate, liberado_em FROM os_relatorios_resultados WHERE cliente_id = ? AND status = 'liberado' ORDER BY ate DESC").all(user.id); sendJson(res, 200, { relatorios: l }); return true; }
    const r = db.prepare("SELECT * FROM os_relatorios_resultados WHERE id = ? AND cliente_id = ? AND status = 'liberado'").get(m[1], user.id) || fail(404, 'Relatório não encontrado.');
    if (m[2]) { sendHtml(res, 200, relatorioClienteHtml(r, user.name || user.email)); return true; }
    const dd = JSON.parse(r.dados), usadas = new Set([...Object.keys(dd.organico?.metricas || {}), ...Object.keys(dd.pago?.metricas || {})]);
    sendJson(res, 200, { id: r.id, titulo: r.titulo, comentario: r.comentario, liberado_em: r.liberado_em, ...dd, rotulos: Object.fromEntries(METRICAS.filter(([k]) => usadas.has(k))), dinheiro: DINHEIRO.filter(k => usadas.has(k)) }); return true;
  }
  return { handle, handleCliente };
}
