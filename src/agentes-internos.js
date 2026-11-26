// Ferramentas da Nana (secretária executiva) e da Mary (diretora criativa). Só para a administração.
import { loadProject, projectView } from './projects.js';
import { projectSummaryFor } from './assistentes.js';
import { SITUACOES, PRIORIDADES } from './coordenacao.js';

const clip = (v, max) => String(v ?? '').trim().slice(0, max);
const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, required, properties });
const tool = (name, description, properties, required) => ({ name, description, strict: true, input_schema: obj(properties, required) });
const stage = d => !d.submitted ? 'Briefing pendente' : !d.alignment ? 'Alinhamento a publicar' : !d.confirmed ? 'Alinhamento aguardando o cliente' : 'Em produção/entregas';

const TAREFA_TOOLS = (para) => [
  tool('listar_tarefas', 'Lista tarefas entre agentes.', { para: { type: 'string', enum: para }, situacao: { type: 'string', enum: ['abertas', ...SITUACOES, 'todas'] } }),
  tool('atualizar_tarefa', 'Atualiza a situação de uma tarefa sua e registra uma nota no histórico. Só diga que concluiu depois desta ferramenta confirmar.', { id: { type: 'string' }, situacao: { type: 'string', enum: SITUACOES }, nota: { type: 'string' } }),
];

export const NANA_TOOLS = [
  tool('resumo_operacional', 'Números reais da operação agora: atendimentos aguardando a fundadora, oportunidades novas, solicitações de clientes abertas, entregas aguardando etapa interna ou cliente, tarefas abertas por agente e próximas reuniões.', {}),
  ...TAREFA_TOOLS(['nana', 'mary', 'todas']),
  tool('criar_tarefa', 'Cria uma tarefa para você (Nana) ou para a Mary (criação, estratégia, conteúdo, identidade visual).', {
    para: { type: 'string', enum: ['nana', 'mary'] }, titulo: { type: 'string' }, descricao: { type: 'string' },
    prioridade: { type: 'string', enum: PRIORIDADES }, projeto_id: { type: 'string', description: 'Id do projeto relacionado ou vazio.' } }),
  tool('listar_projetos', 'Lista todos os projetos de clientes com etapa e pendências principais.', {}),
  tool('consultar_projeto', 'Detalhes de um projeto (visão da administração).', { projeto_id: { type: 'string' } }),
  tool('resumo_financeiro', 'Financeiro real: a receber, vencido, recebido no mês, despesas e resultado do mês. Só com lançamentos cadastrados.', {}),
  tool('listar_oportunidades', 'Oportunidades comerciais do CRM (contatos, etapa, próxima ação).', {}),
  tool('proximas_reunioes', 'Reuniões já marcadas na agenda pela Nena.', {}),
  tool('salvar_nota', 'Guarda uma nota operacional na sua memória (Nana).', { titulo: { type: 'string' }, conteudo: { type: 'string' } }),
  tool('consultar_notas', 'Procura nas suas notas operacionais (Nana).', { busca: { type: 'string' } }),
];
export const NANA_AGENDA_TOOLS = [tool('ver_horarios_livres', 'Horários livres reais na agenda da fundadora (dias úteis, 10h às 18h).', { a_partir_de: { type: 'string' } })];

export const MARY_TOOLS = [
  tool('consultar_biblioteca', 'Procura na biblioteca criativa da MA RY (regras de marca, quadros autorais, repertório, referências e correções autorizadas).', {
    busca: { type: 'string' }, tipo: { type: 'string', enum: ['', 'regra_de_marca', 'quadro_autoral', 'repertorio', 'referencia', 'correcao_autorizada'] } }),
  tool('salvar_na_biblioteca', 'Guarda um item na biblioteca criativa. Use só quando a fundadora pedir ou confirmar explicitamente (por exemplo, uma correção que ela autorizou você a aprender).', {
    tipo: { type: 'string', enum: ['regra_de_marca', 'quadro_autoral', 'repertorio', 'referencia', 'correcao_autorizada'] }, titulo: { type: 'string' }, conteudo: { type: 'string' } }),
  ...TAREFA_TOOLS(['mary']),
  tool('enviar_para_nana', 'Devolve algo para a Nana organizar (por exemplo, peça revisada pronta para aprovação da fundadora).', { titulo: { type: 'string' }, descricao: { type: 'string' }, prioridade: { type: 'string', enum: PRIORIDADES } }),
];

/** Executa uma ferramenta da Nana ou da Mary. `user` é sempre a administradora logada. */
export async function runInternalTool({ agente, name, input, db, coord, google, user, negocios }) {
  const json = v => ({ content: JSON.stringify(v) });
  if (agente === 'nana') {
    switch (name) {
      case 'resumo_operacional': {
        const projects = db.prepare('SELECT id, title, data FROM projects WHERE sample = 0').all().map(r => ({ id: r.id, title: r.title, d: JSON.parse(r.data) }));
        const leads = db.prepare('SELECT data FROM leads').all().map(r => JSON.parse(r.data));
        const at = db.prepare("SELECT status, COUNT(*) n FROM atendimentos WHERE assistant IN ('nena','nany') GROUP BY status").all();
        const tarefas = db.prepare("SELECT para, COUNT(*) n FROM tarefas_agentes WHERE situacao NOT IN ('concluida','cancelada') GROUP BY para").all();
        const reunioes = google ? google.upcoming().slice(0, 5).map(r => ({ inicio: r.inicio, nome: r.nome, assunto: r.assunto })) : [];
        return json({
          clientes_ativos: new Set(db.prepare('SELECT client_id FROM projects WHERE sample = 0 AND client_id IS NOT NULL').all().map(r => r.client_id)).size,
          atendimentos_por_situacao: Object.fromEntries(at.map(r => [r.status, r.n])),
          oportunidades_novas: leads.filter(l => l.stage === 'Novo').length,
          oportunidades_em_aberto: leads.filter(l => !['Fechado', 'Perdido'].includes(l.stage)).length,
          solicitacoes_abertas: projects.flatMap(p => p.d.requests.filter(r => r.status !== 'Concluída').map(r => ({ projeto: p.title, assunto: r.title, situacao: r.status }))),
          entregas_aguardando_etapa_interna: projects.flatMap(p => p.d.files.filter(f => f.delivery && f.workflow && !f.workflow.approvedAt && !f.superseded).map(f => ({ projeto: p.title, entrega: f.name }))),
          entregas_aguardando_cliente: projects.flatMap(p => p.d.files.filter(f => f.delivery && f.workflow?.approvedAt && !f.status && !f.superseded).map(f => ({ projeto: p.title, entrega: f.name }))),
          ajustes_pedidos_pelos_clientes: projects.flatMap(p => p.d.files.filter(f => f.status === 'Ajuste solicitado' && !p.d.files.some(n => n.previous === f.id)).map(f => ({ projeto: p.title, entrega: f.name, comentario: f.comment }))),
          tarefas_abertas_por_agente: Object.fromEntries(tarefas.map(r => [r.para, r.n])),
          proximas_reunioes: reunioes,
          financeiro: negocios ? negocios.resumoFinanceiro() : 'Financeiro indisponível.',
          ajustes_fora_do_escopo: projects.flatMap(p => p.d.files.filter(f => f.extraRevision && !p.d.files.some(n => n.previous === f.id)).map(f => ({ projeto: p.title, entrega: f.name }))),
        });
      }
      case 'criar_tarefa': {
        const projetoId = clip(input.projeto_id, 60) || null;
        if (projetoId && !loadProject(db, projetoId)) return { content: 'Projeto não encontrado.', is_error: true };
        const id = coord.criarTarefa({ de: 'nana', para: input.para, tipo: input.para === 'mary' ? 'criativa' : 'operacional', titulo: input.titulo, descricao: input.descricao, prioridade: input.prioridade, projetoId });
        return { content: `Tarefa criada para ${input.para === 'mary' ? 'a Mary' : 'a Nana'} (id ${id}).` };
      }
      case 'listar_projetos':
        return json(db.prepare('SELECT id, title, data, client_id FROM projects WHERE sample = 0 ORDER BY created_at DESC').all().map(r => { const d = JSON.parse(r.data); return { id: r.id, nome: r.title, etapa: stage(d), solicitacoes_abertas: d.requests.filter(x => x.status !== 'Concluída').length, tarefas: d.tasks.length }; }));
      case 'consultar_projeto': {
        const s = projectSummaryFor(db, { ...user, role: 'admin' }, input.projeto_id);
        if (!s) return { content: 'Projeto não encontrado.', is_error: true };
        const p = loadProject(db, input.projeto_id); const v = projectView(p, user);
        return json({ ...s, historico_recente: v.history.slice(-10) });
      }
      case 'resumo_financeiro': return json(negocios ? negocios.resumoFinanceiro() : { erro: 'indisponível' });
      case 'listar_oportunidades':
        return json(db.prepare('SELECT data FROM leads ORDER BY created_at DESC LIMIT 50').all().map(r => { const l = JSON.parse(r.data); return { nome: l.name, negocio: l.business, origem: l.source, etapa: l.stage, proxima_acao: l.nextAction, proximo_contato: l.nextDate }; }));
      case 'proximas_reunioes':
        return json(google ? google.upcoming().map(r => ({ inicio: r.inicio, nome: r.nome, contato: r.contato, assunto: r.assunto })) : []);
      case 'ver_horarios_livres':
        if (!google?.status().conectado) return { content: 'Google Agenda não conectado.', is_error: true };
        return json(await google.freeSlots({ desde: input.a_partir_de }));
      case 'salvar_nota': coord.lembrar('nana', { tipo: 'nota', titulo: input.titulo, conteudo: input.conteudo, origem: 'conversa com a fundadora' }); return { content: 'Nota guardada.' };
      case 'consultar_notas': return json(coord.consultarMemoria('nana', { busca: input.busca }));
    }
  }
  if (agente === 'mary') {
    switch (name) {
      case 'consultar_biblioteca': return json(coord.consultarMemoria('mary', { busca: input.busca, tipo: input.tipo }));
      case 'salvar_na_biblioteca': coord.lembrar('mary', { tipo: input.tipo, titulo: input.titulo, conteudo: input.conteudo, origem: 'autorizado pela fundadora no Estúdio' }); return { content: 'Guardado na biblioteca criativa.' };
      case 'enviar_para_nana': { const id = coord.criarTarefa({ de: 'mary', para: 'nana', tipo: 'retorno_criativo', titulo: input.titulo, descricao: input.descricao, prioridade: input.prioridade }); return { content: 'Enviado para a Nana (tarefa ' + id + ').' }; }
    }
  }
  if (name === 'listar_tarefas') {
    const para = agente === 'mary' ? 'mary' : (input.para || 'nana');
    return json(coord.listarTarefas({ para, situacao: input.situacao === 'todas' ? undefined : input.situacao || 'abertas' })
      .map(t => ({ id: t.id, de: t.de, para: t.para, titulo: t.titulo, descricao: t.descricao, prioridade: t.prioridade, situacao: t.situacao, criado: t.criado, ultimos_eventos: t.historico.slice(-3) })));
  }
  if (name === 'atualizar_tarefa') {
    const t = coord.tarefa(input.id);
    if (!t) return { content: 'Tarefa não encontrada.', is_error: true };
    // A Nana coordena: pode atualizar tarefas dela e da Mary. A Mary só as próprias.
    const por = agente === 'nana' && t.para === 'mary' ? 'nana_coordenacao' : agente;
    if (agente === 'mary' && t.para !== 'mary') return { content: 'Esta tarefa é de outro agente.', is_error: true };
    if (por === 'nana_coordenacao') coord.atualizarTarefa(t.id, { situacao: input.situacao, nota: '[Nana] ' + clip(input.nota, 900), por: 'fundadora' });
    else coord.atualizarTarefa(t.id, { situacao: input.situacao, nota: input.nota, por: agente });
    return { content: 'Tarefa atualizada.' };
  }
  return { content: 'Ferramenta indisponível para este agente.', is_error: true };
}
