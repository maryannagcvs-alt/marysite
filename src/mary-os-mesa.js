// MA RY OS — Minha Mesa (01/12/2026): a rotina administrativa num lugar só.
// Só LÊ: cada item aponta para o registro original (departamento + identificador) e é resolvido lá. Nada é copiado.
// Só trabalho da MA RY: tarefas do cliente ficam na Academia do cliente e nunca entram aqui como tarefa dela.
// `mesa(db)` é a função que a Nana poderá consultar no futuro (ferramenta de leitura), sem mudar o código das agentes agora.
const J = v => { try { return JSON.parse(v); } catch { return null; } };
const tem = (db, t) => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t));
const q = (db, sql, ...a) => { try { return db.prepare(sql).all(...a); } catch { return []; } };
const hoje = () => new Date().toISOString().slice(0, 10);
const emDias = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const reais = c => ((Number(c) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const br = d => String(d || '').slice(0, 10).split('-').reverse().join('/');

export const GRUPOS_MESA = [
  ['tarefas', 'Tarefas e prazos'], ['aprovacoes', 'Aprovações internas'], ['revisoes', 'Revisões pedidas'], ['comercial', 'Retornos comerciais'],
  ['solicitacoes', 'Solicitações e chamados'], ['reunioes', 'Reuniões'], ['financeiro', 'Pendências financeiras'], ['tecnico', 'Incidentes técnicos'], ['decisoes', 'Decisões estratégicas'],
];

export function mesa(db) {
  const h = hoje(), d3 = emDias(3), d7 = emDias(7), itens = [];
  const add = (grupo, titulo, detalhe, ir, { prazo = null, alerta = false } = {}) => itens.push({ grupo, titulo, detalhe, prazo, atrasado: Boolean(prazo && prazo < h), alerta, ir });
  const nomes = new Map(q(db, "SELECT id, COALESCE(NULLIF(name,''), email) n FROM users WHERE role = 'client'").map(r => [r.id, r.n]));
  const projetos = q(db, 'SELECT id, title, client_id, data FROM projects WHERE sample = 0').map(r => ({ ...r, d: J(r.data) || {} }));

  // tarefas internas (Projetos e tarefas) e tarefas do quadro que a MA RY assumiu
  for (const t of q(db, "SELECT id, titulo, prazo, prioridade, cliente_id FROM os_tarefas WHERE coluna != 'concluido' AND (prazo IS NULL OR prazo <= ?) ORDER BY COALESCE(prazo,'9999')", d7))
    add('tarefas', t.titulo, [nomes.get(t.cliente_id), t.prioridade !== 'normal' ? t.prioridade : ''].filter(Boolean).join(' · '), { dep: 'projetos', tarefa: t.id }, { prazo: t.prazo, alerta: ['alta', 'urgente'].includes(t.prioridade) });
  for (const p of projetos) for (const t of (p.d.tasks || []).filter(t => t.responsavel === 'mary' && t.lane !== 3 && t.due && t.due <= d7))
    add('tarefas', t.title, 'quadro do projeto ' + p.title, { janela: 'projects', projeto: p.id }, { prazo: t.due });
  for (const c of q(db, "SELECT c.id, c.data, c.formato, c.dados, c.projeto_id FROM os_conteudos c WHERE c.etapa IN ('ideia','planejamento','copy','arte','revisao','aprovacao','ajustes') AND c.data IS NOT NULL AND c.data <= ?", d3)) {
    const p = projetos.find(x => x.id === c.projeto_id); add('tarefas', (J(c.dados)?.titulo || c.formato) + ' (conteúdo)', 'publicação prevista · ' + (p?.title || ''), { dep: 'calendario', conteudo: c.id }, { prazo: c.data, alerta: true });
  }
  // aprovações internas: entregas aguardando revisão/liberação da MA RY e criativos em revisão
  for (const p of projetos) for (const f of (p.d.files || []).filter(f => f.delivery && !f.superseded && f.workflow && !f.workflow.approvedAt))
    add('aprovacoes', f.name, (f.workflow.reviewedAt ? 'revisada, falta liberar' : 'falta revisar') + ' · ' + p.title, { janela: 'projects', projeto: p.id });
  for (const c of q(db, "SELECT id, titulo, tipo FROM os_criativos WHERE status = 'revisao'")) add('aprovacoes', c.titulo, 'Estúdio criativo · ' + c.tipo, { dep: 'estudio', criativo: c.id });
  for (const r of q(db, "SELECT id, titulo, cliente_id FROM os_relatorios_resultados WHERE status = 'rascunho'")) add('aprovacoes', r.titulo, 'relatório para ' + (nomes.get(r.cliente_id) || ''), { dep: 'resultados', aba: 'cliente' });
  // revisões pedidas pelo cliente e materiais enviados à Escola sem feedback
  for (const p of projetos) {
    for (const f of (p.d.files || []).filter(f => f.delivery && !f.superseded && f.status === 'Ajuste solicitado' && !(p.d.files || []).some(n => n.previous === f.id)))
      add('revisoes', f.name, `${p.title}: ${f.comment || 'ajuste solicitado'}${f.extraRevision ? ' · fora do escopo' : ''}`, { janela: 'projects', projeto: p.id }, { alerta: Boolean(f.extraRevision) });
    for (const f of (p.d.files || []).filter(f => f.revisao)) {
      const comFeedback = tem(db, 'escola_itens') && db.prepare("SELECT 1 FROM escola_itens WHERE arquivo_id = ? AND tipo = 'feedback' AND publicado = 1").get(f.id);
      if (!comFeedback) add('revisoes', f.name, 'Escola · material para revisar · ' + p.title, { janela: 'projects', projeto: p.id });
    }
  }
  // retornos comerciais: próxima ação vencida, propostas enviadas perto do fim da validade
  for (const r of q(db, 'SELECT data FROM leads')) {
    const l = J(r.data); if (!l || ['Fechado', 'Perdido'].includes(l.stage)) continue;
    if (l.nextDate && l.nextDate <= d3) add('comercial', l.name + (l.nextAction ? ': ' + l.nextAction : ''), l.stage, { dep: 'comercial', lead: l.id }, { prazo: l.nextDate });
    else if (!l.nextDate && l.stage === 'Novo') add('comercial', l.name, 'lead novo sem próxima ação', { dep: 'comercial', lead: l.id });
  }
  for (const p of q(db, "SELECT id, titulo, validade, lead_id FROM os_propostas WHERE status IN ('enviada','negociacao') AND validade IS NOT NULL AND validade <= ?", d7))
    add('comercial', 'Proposta: ' + p.titulo, 'validade ' + br(p.validade), { dep: 'comercial', lead: p.lead_id, proposta: p.id }, { prazo: p.validade });
  // solicitações dos clientes e chamados abertos
  for (const p of projetos) for (const s of (p.d.requests || []).filter(s => s.status !== 'Concluída'))
    add('solicitacoes', s.title, p.title + ' · ' + s.status, { dep: 'atendimento' });
  for (const t of q(db, "SELECT id, numero, titulo, prioridade, cliente_id FROM os_tickets WHERE status IN ('aberto','andamento','aguardando')"))
    add('solicitacoes', `Chamado #${t.numero}: ${t.titulo}`, nomes.get(t.cliente_id) || '', { dep: 'atendimento', chamado: t.id }, { alerta: ['alta', 'urgente'].includes(t.prioridade) });
  // reuniões dos próximos 7 dias
  for (const r of q(db, "SELECT id, inicio, nome, assunto FROM reunioes WHERE status = 'agendada' AND substr(inicio,1,10) BETWEEN ? AND ? ORDER BY inicio", h, d7))
    add('reunioes', r.assunto || 'Reunião', r.nome + ' · ' + new Date(r.inicio).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }), { janela: 'agenda' }, { prazo: r.inicio.slice(0, 10) });
  // financeiro: recebíveis vencidos e contas a pagar dos próximos 7 dias
  for (const l of q(db, "SELECT id, descricao, valor, vencimento, cliente_id FROM fin_lancamentos WHERE tipo = 'receber' AND pago_em IS NULL AND vencimento < ? ORDER BY vencimento", h))
    add('financeiro', l.descricao, `${reais(l.valor)} · ${nomes.get(l.cliente_id) || ''} · vencido`, { dep: 'financeiro', lancamento: l.id }, { prazo: l.vencimento, alerta: true });
  for (const l of q(db, "SELECT id, descricao, valor, vencimento FROM fin_lancamentos WHERE tipo = 'despesa' AND pago_em IS NULL AND vencimento <= ? ORDER BY vencimento", d7))
    add('financeiro', l.descricao, reais(l.valor) + ' a pagar', { dep: 'financeiro', lancamento: l.id }, { prazo: l.vencimento });
  // técnico: incidentes, bugs críticos, automações pedindo intervenção, sites fora do ar
  for (const i of q(db, "SELECT i.id, i.titulo, i.tipo, i.produto_id, p.nome FROM os_dev_itens i JOIN os_produtos p ON p.id = i.produto_id WHERE i.situacao IN ('aberto','andamento') AND (i.tipo = 'incidente' OR i.severidade = 'critica')"))
    add('tecnico', i.titulo, `${i.tipo === 'incidente' ? 'Incidente' : 'Bug crítico'} · ${i.nome}`, { dep: 'desenvolvimento', produto: i.produto_id }, { alerta: true });
  for (const e of q(db, 'SELECT e.automacao_id, e.mensagem, a.nome FROM os_automacao_execucoes e JOIN os_automacoes a ON a.id = e.automacao_id WHERE e.intervencao = 1 AND e.resolvida_em IS NULL'))
    add('tecnico', 'Automação: ' + e.nome, e.mensagem || 'falhou', { dep: 'automacoes', automacao: e.automacao_id }, { alerta: true });
  for (const s of q(db, "SELECT id, nome, monitor FROM os_sites WHERE situacao IN ('mantido','entregue')")) { const m = J(s.monitor) || {}; if (m.em && !m.ok) add('tecnico', 'Site fora do ar: ' + s.nome, 'última verificação ' + br(m.em), { dep: 'desenvolvimento', site: s.id }, { alerta: true }); }
  // decisões estratégicas aguardando você
  for (const a of q(db, "SELECT id, titulo, status, adiada_ate, prioridade FROM os_acoes WHERE status = 'proposta' OR (status = 'adiada' AND adiada_ate <= ?)", h))
    add('decisoes', a.titulo, a.status === 'adiada' ? 'voltou da espera' : 'aguardando decisão', { dep: 'acoes', acao: a.id }, { alerta: ['alta', 'urgente'].includes(a.prioridade) });

  const ordem = i => (i.atrasado ? 0 : i.alerta ? 1 : 2);
  itens.sort((a, b) => ordem(a) - ordem(b) || String(a.prazo || '9999').localeCompare(String(b.prazo || '9999')));
  const grupos = GRUPOS_MESA.map(([id, nome]) => ({ id, nome, itens: itens.filter(i => i.grupo === id) }));
  return { hoje: h, total: itens.length, atrasados: itens.filter(i => i.atrasado).length, grupos };
}
