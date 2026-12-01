// MA RY OS — Calendário editorial (Fase 3): ficha de cada conteúdo, fluxo de produção e contratado × planejado.
// Integração com o que já existe (sem segundo cadastro de entregas):
// - o conteúdo pode cumprir um compromisso do contrato do projeto (regra) e se ligar a uma entrega com aprovação;
// - a decisão do cliente é lida da entrega (silêncio não é aprovação); sem ela, só avança com aprovação externa registrada;
// - ao publicar, registra a entrega no contrato (o Insta em Movimento anda); ao voltar de publicado, desfaz.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';
import { loadProject, saveProject } from './projects.js';
import { questDoMes } from './quest.js';

export const ETAPAS = [
  ['ideia', 'Banco de ideias'], ['planejamento', 'Planejamento'], ['copy', 'Copy e roteiro'], ['arte', 'Criação visual'], ['revisao', 'Revisão interna da Mary'],
  ['aprovacao', 'Aprovação do cliente'], ['ajustes', 'Ajustes solicitados'], ['agendado', 'Agendado'], ['publicado', 'Publicado'], ['monitoramento', 'Monitoramento'], ['analisado', 'Desempenho analisado'], ['cancelado', 'Cancelado'],
];
const IDS = ETAPAS.map(e => e[0]);
const DEPOIS_DA_APROVACAO = ['agendado', 'publicado', 'monitoramento', 'analisado'];
const PUBLICADOS = ['publicado', 'monitoramento', 'analisado'];
export const FORMATOS = ['Post', 'Carrossel', 'Reels', 'Stories', 'Campanha', 'Vídeo', 'Outro'];
export const PLATAFORMAS = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'YouTube', 'Site/Blog', 'Outra'];
export const FUNIL = ['Descoberta', 'Consideração', 'Conversão', 'Retenção'];
const CAMPOS = { titulo: 160, titulo_cliente: 160, objetivo: 500, pilar: 120, roteiro: 8000, copy: 8000, legenda: 4000, cta: 300, hashtags: 1000, referencias: 2000, responsavel: 120, link_publicado: 500, aprovacao_externa: 300, metricas: 4000 };
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));

export function createCalendario(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_conteudos (
      id TEXT PRIMARY KEY, projeto_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, regra_id TEXT, arquivo_id TEXT,
      data TEXT, horario TEXT NOT NULL DEFAULT '', formato TEXT NOT NULL, plataforma TEXT NOT NULL DEFAULT 'Instagram', funil TEXT NOT NULL DEFAULT '', etapa TEXT NOT NULL DEFAULT 'ideia',
      dados TEXT NOT NULL DEFAULT '{}', check_period TEXT, check_slot INTEGER, publicado_em TEXT, historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_conteudos_data ON os_conteudos(data);
    CREATE INDEX IF NOT EXISTS os_conteudos_projeto ON os_conteudos(projeto_id);
  `);
  // migração (01/12/2026): separa o título do cliente; só copia nos conteúdos que não vieram de ação estratégica
  for (const r of db.prepare("SELECT id, dados FROM os_conteudos WHERE dados NOT LIKE '%titulo_cliente%'").all()) { const d = JSON.parse(r.dados || '{}'); if (d.origem_acao) continue; d.titulo_cliente = d.titulo || ''; db.prepare('UPDATE os_conteudos SET dados = ? WHERE id = ?').run(JSON.stringify(d), r.id); }
  const projeto = id => { const p = loadProject(db, String(id || '')); if (!p) fail(404, 'Projeto não encontrado.'); return p; };
  const linha = r => r && { ...r, dados: JSON.parse(r.dados), historico: JSON.parse(r.historico) };
  const conteudo = id => linha(db.prepare('SELECT * FROM os_conteudos WHERE id = ?').get(String(id || ''))) || fail(404, 'Conteúdo não encontrado.');

  /** Decisão do cliente lida da entrega ligada (nunca presumida). */
  function aprovacao(c, p) {
    const f = c.arquivo_id ? (p.data.files || []).find(x => x.id === c.arquivo_id && x.delivery) : null;
    if (f) return { fonte: 'entrega', arquivo: f.name, cliente: ['Aprovado', 'Destaque'].includes(f.status) ? 'aprovado' : f.status === 'Ajuste solicitado' ? 'ajuste' : f.workflow && !f.workflow.approvedAt ? 'revisao_interna' : 'aguardando', substituida: Boolean(f.superseded) };
    if (c.dados.aprovacao_externa) return { fonte: 'externa', cliente: 'aprovado', nota: c.dados.aprovacao_externa };
    return { fonte: null, cliente: 'sem_registro' };
  }

  /** Registra (ou desfaz) a entrega no contrato do projeto: é o que move o Insta em Movimento. */
  function registrarNoContrato(c, p, publicar, actor) {
    if (!c.regra_id) return {};
    const d = p.data, rule = (d.contract?.rules || []).find(r => r.id === c.regra_id);
    if (!rule) return {};
    d.contract.checks ||= [];
    if (!publicar) {
      if (!c.check_period) return {};
      d.contract.checks = d.contract.checks.filter(k => !(k.ruleId === rule.id && k.period === c.check_period && k.slot === c.check_slot && k.conteudoId === c.id));
      d.history.push({ at: now(), actor, event: 'Registro removido (conteúdo voltou de publicado): ' + rule.title });
      saveProject(db, p.row.id, d); return { check_period: null, check_slot: null };
    }
    if (c.check_period) return {};
    const mes = (c.data || now().slice(0, 10)).slice(0, 7);
    const livre = questDoMes(d, mes).missoes.filter(m => m.id.startsWith(rule.id + ':') && !m.concluida).sort((a, b) => a.prazo.localeCompare(b.prazo))
      .find(m => !c.data || m.prazo >= c.data) || questDoMes(d, mes).missoes.find(m => m.id.startsWith(rule.id + ':') && !m.concluida);
    if (!livre) return { aviso: 'Todas as entregas desse compromisso no mês já estão registradas: este conteúdo é extra e não foi contado de novo.' };
    d.contract.checks.push({ ruleId: rule.id, period: livre.periodo, slot: livre.numero, doneAt: now(), conteudoId: c.id });
    d.history.push({ at: now(), actor, event: 'Entrega registrada pelo calendário: ' + rule.title + ' ' + livre.numero });
    saveProject(db, p.row.id, d);
    return { check_period: livre.periodo, check_slot: livre.numero };
  }

  function calendario(mes, filtro) {
    const projetos = db.prepare(`SELECT p.id, p.title, p.data, u.name, u.email FROM projects p LEFT JOIN users u ON u.id = p.client_id WHERE p.sample = 0 ORDER BY p.title`).all().map(r => {
      const d = JSON.parse(r.data);
      return { id: r.id, titulo: r.title, cliente: r.name || r.email || '', regras: (d.contract?.rules || []).filter(x => x.active !== false).map(x => ({ id: x.id, titulo: x.title, cadencia: x.cadence, quantidade: x.quantity })), d };
    });
    const ini = mes + '-01', fim = mes + '-31';
    let itens = db.prepare('SELECT * FROM os_conteudos WHERE (data BETWEEN ? AND ?) OR (data IS NULL AND etapa = \'ideia\') ORDER BY data, horario').all(ini, fim).map(linha);
    if (filtro.projeto) itens = itens.filter(c => c.projeto_id === filtro.projeto);
    if (filtro.formato) itens = itens.filter(c => c.formato === filtro.formato);
    const porProj = new Map(projetos.map(p => [p.id, p]));
    // contratado × planejado × aprovado × publicado × registrado, por projeto (conteúdo produzido, aprovado e publicado são contados separado)
    const cumprimento = projetos.filter(p => !filtro.projeto || p.id === filtro.projeto).map(p => {
      const q = questDoMes(p.d, mes).missoes, doMes = itens.filter(c => c.projeto_id === p.id && c.data && c.etapa !== 'cancelado');
      const aprov = doMes.filter(c => aprovacao(c, { data: p.d }).cliente === 'aprovado').length;
      return { projeto: p.titulo, projetoId: p.id, cliente: p.cliente, contratado: q.length, registrado: q.filter(m => m.concluida).length, planejado: doMes.length, aprovado: aprov,
        publicado: doMes.filter(c => PUBLICADOS.includes(c.etapa)).length, falta: Math.max(0, q.length - doMes.filter(c => c.regra_id).length) };
    }).filter(x => x.contratado || x.planejado);
    return {
      mes, etapas: ETAPAS, formatos: FORMATOS, plataformas: PLATAFORMAS, funil: FUNIL,
      projetos: projetos.map(({ id, titulo, cliente, regras, d }) => ({ id, titulo, cliente, regras, entregas: (d.files || []).filter(f => f.delivery && !f.superseded).map(f => ({ id: f.id, nome: f.name, status: f.status || '' })) })),
      itens: itens.map(c => { const p = porProj.get(c.projeto_id); return { id: c.id, titulo: c.dados.titulo || '(sem título)', data: c.data, horario: c.horario, formato: c.formato, plataforma: c.plataforma, etapa: c.etapa,
        projeto: p?.titulo || '', projetoId: c.projeto_id, cliente: p?.cliente || '', contaContrato: Boolean(c.regra_id), aprovacao: p ? aprovacao(c, { data: p.d }).cliente : 'sem_registro' }; }),
      cumprimento,
    };
  }

  async function handle(ctx, rota, id) {
    const { req, res, user, url } = ctx;
    const ok = d => sendJson(res, 200, d);
    const post = req.method === 'POST';
    if (rota === 'calendario' && !post) {
      const mes = /^\d{4}-\d{2}$/.test(url.searchParams.get('mes') || '') ? url.searchParams.get('mes') : now().slice(0, 7);
      return ok(calendario(mes, { projeto: url.searchParams.get('projeto') || '', formato: url.searchParams.get('formato') || '' }));
    }
    if (rota !== 'conteudo') return false;
    if (id && !post) { const c = conteudo(id), p = projeto(c.projeto_id); return ok({ ...c, aprovacao: aprovacao(c, p), etapas: ETAPAS }); }
    if (!post) return false;
    const b = await readBody(req);
    const atual = id ? conteudo(id) : null;
    const p = projeto(atual ? atual.projeto_id : b.projeto_id);
    const regras = p.data.contract?.rules || [], entregas = (p.data.files || []).filter(f => f.delivery);
    const c = atual ? { ...atual } : { id: newId(), projeto_id: p.row.id, etapa: 'ideia', dados: {}, historico: [], criado: now(), formato: 'Post', plataforma: 'Instagram', funil: '', horario: '', data: null, regra_id: null, arquivo_id: null };
    const mudou = [];
    for (const [k, max] of Object.entries(CAMPOS)) if (b[k] !== undefined) { const v = str(b[k], max); if ((c.dados[k] || '') !== v) { c.dados[k] = v; mudou.push(k); } }
    if (b.data !== undefined) c.data = isDate(b.data) ? b.data : null;
    if (b.horario !== undefined) c.horario = /^\d{2}:\d{2}$/.test(b.horario) ? b.horario : '';
    if (b.formato !== undefined) c.formato = FORMATOS.includes(b.formato) ? b.formato : fail(400, 'Formato inválido.');
    if (b.plataforma !== undefined) c.plataforma = PLATAFORMAS.includes(b.plataforma) ? b.plataforma : fail(400, 'Plataforma inválida.');
    if (b.funil !== undefined) c.funil = FUNIL.includes(b.funil) ? b.funil : '';
    if (b.regra_id !== undefined) { if (b.regra_id && !regras.some(r => r.id === b.regra_id)) fail(400, 'Compromisso do contrato inválido.'); if (c.check_period && b.regra_id !== c.regra_id) fail(409, 'Volte o conteúdo de publicado antes de trocar o compromisso.'); c.regra_id = b.regra_id || null; }
    if (b.arquivo_id !== undefined) { if (b.arquivo_id && !entregas.some(f => f.id === b.arquivo_id)) fail(400, 'Entrega inválida.'); c.arquivo_id = b.arquivo_id || null; }
    if (!c.dados.titulo) fail(400, 'Dê um título ao conteúdo.');
    // título que o cliente vê (Cinema): separado do título interno. Conteúdo novo do calendário nasce com o mesmo título; o que vem de ação estratégica, não.
    if (!atual && b.titulo_cliente === undefined && !c.dados.origem_acao) c.dados.titulo_cliente = c.dados.titulo;
    let aviso = '';
    if (b.etapa !== undefined && b.etapa !== c.etapa) {
      if (!IDS.includes(b.etapa)) fail(400, 'Etapa inválida.');
      const ap = aprovacao(c, p);
      if (DEPOIS_DA_APROVACAO.includes(b.etapa) && ap.cliente !== 'aprovado') fail(400, 'Sem aprovação do cliente registrada: ligue a entrega aprovada ou registre a aprovação externa (quando e como o cliente aprovou). Silêncio não é aprovação.');
      if (b.etapa !== 'ideia' && b.etapa !== 'cancelado' && !c.data) fail(400, 'Defina a data antes de tirar do banco de ideias.');
      const eraPublicado = PUBLICADOS.includes(c.etapa), seraPublicado = PUBLICADOS.includes(b.etapa);
      if (seraPublicado && !eraPublicado) { const r = registrarNoContrato(c, p, true, user.email); aviso = r.aviso || ''; delete r.aviso; Object.assign(c, r); c.publicado_em = now(); }
      if (!seraPublicado && eraPublicado) { Object.assign(c, registrarNoContrato(c, p, false, user.email)); c.publicado_em = null; }
      c.historico.push({ em: now(), por: user.email, evento: 'Etapa: ' + ETAPAS.find(e => e[0] === b.etapa)[1] });
      c.etapa = b.etapa;
    }
    if (mudou.length) c.historico.push({ em: now(), por: user.email, evento: 'Editado: ' + mudou.join(', ') });
    if (!atual) c.historico.push({ em: now(), por: user.email, evento: 'Conteúdo criado' });
    const v = [c.regra_id, c.arquivo_id, c.data, c.horario, c.formato, c.plataforma, c.funil, c.etapa, JSON.stringify(c.dados), c.check_period ?? null, c.check_slot ?? null, c.publicado_em ?? null, JSON.stringify(c.historico.slice(-200)), now()];
    if (atual) db.prepare('UPDATE os_conteudos SET regra_id=?, arquivo_id=?, data=?, horario=?, formato=?, plataforma=?, funil=?, etapa=?, dados=?, check_period=?, check_slot=?, publicado_em=?, historico=?, atualizado=? WHERE id=?').run(...v, c.id);
    else db.prepare('INSERT INTO os_conteudos (regra_id, arquivo_id, data, horario, formato, plataforma, funil, etapa, dados, check_period, check_slot, publicado_em, historico, atualizado, id, projeto_id, criado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(...v, c.id, c.projeto_id, c.criado);
    audit(db, user.id, atual ? 'os_conteudo_editado' : 'os_conteudo_criado', c.id);
    return ok({ id: c.id, aviso });
  }
  return { handle };
}
