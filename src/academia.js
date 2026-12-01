// Academia MA RY (The Mary City). Pergunta do lugar: "O que eu preciso fazer?" (tarefas e responsabilidades do cliente).
// Não tem banco próprio: junta o que já está pendente com o cliente em outros módulos, sem inventar nada:
// Cinema (aprovar), pedidos da MA RY e briefing da cidade, interpretações da Nany a confirmar, mensagens não lidas,
// alinhamento a confirmar, tarefas do quadro marcadas como "do cliente", documentos para responder/assinar e pagamentos em aberto.
import { requireProject } from './projects.js';
import { fail, sendJson } from './http.js';
import { bilheteria } from './cinema.js';

const LANE_FEITA = 3; // última coluna do quadro de tarefas (concluído)
const hoje = () => new Date().toISOString().slice(0, 10);
const real = v => (Number(v || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function consulta(db, sql, ...args) { try { return db.prepare(sql).all(...args); } catch { return []; } } // tabela ainda não criada neste banco

export function treinos(db, p, user, city, escola) {
  const d = p.data, clienteId = p.row.client_id, h = hoje();
  const grupos = [];
  const grupo = (id, nome, desc, itens) => { if (itens.length) grupos.push({ id, nome, desc, itens }); };

  // 1. Aprovar o que a MA RY produziu (Cinema)
  const pre = bilheteria(db, p, user).sessoes.find(s => s.id === 'pre_estreia').itens;
  grupo('aprovar', 'Aprovar materiais', 'A MA RY produziu e espera a sua decisão no Cinema', pre.map(it => ({
    id: 'cinema:' + it.id, titulo: it.titulo, detalhe: it.tipoNome + (it.plataforma ? ' · ' + it.plataforma : ''), prazo: '', acao: { tipo: 'cinema', rotulo: 'Ir ao Cinema' } })));

  // 2. Responder a MA RY: pedidos de complemento na cidade, interpretações da Nany e mensagens não lidas
  const s = city ? city.snapshot(p, user.role === 'admin') : null;
  const nomePredio = id => s?.buildings.find(b => b.id === id)?.name || 'cidade';
  const responder = [];
  for (const r of s?.requests || []) responder.push({ id: 'pedido:' + r.id, titulo: 'A MA RY pediu um complemento', detalhe: nomePredio(r.building) + ' · ' + r.message, prazo: '', acao: { tipo: 'cidade', building: r.building, question: r.questionId || '', rotulo: 'Responder' } });
  const propostas = (s?.insights || []).filter(i => i.kind === 'ia' && i.status === 'proposta').length;
  if (propostas) responder.push({ id: 'nany', titulo: `Confirmar ${propostas} interpretação(ões) da Nany`, detalhe: 'Só vira fato depois que você disser "É isso"', prazo: '', acao: { tipo: 'nany', rotulo: 'Ver com a Nany' } });
  const naoLidas = (Array.isArray(d.mensagens) ? d.mensagens : []).filter(m => m.de === 'mary' && !m.lidaEm).length;
  if (naoLidas) responder.push({ id: 'mensagens', titulo: `${naoLidas} mensagem(ns) da Mary sem ler`, detalhe: 'Fale com a Mary', prazo: '', acao: { tipo: 'janela', alvo: 'solicitacoes', rotulo: 'Abrir conversa' } });
  if (d.alignment && !d.confirmed) responder.push({ id: 'alinhamento', titulo: 'Confirmar o alinhamento do projeto', detalhe: d.feedback ? 'Você pediu correção; confira a nova versão' : 'A MA RY escreveu o alinhamento: confirme ou peça correção', prazo: '', acao: { tipo: 'projeto', rotulo: 'Abrir projeto' } });
  grupo('responder', 'Responder a MA RY', 'Coisas que só você pode dizer', responder);

  // 3. Briefing na cidade (próximo local e envio)
  const briefing = [];
  if (s && s.next) {
    const b = s.buildings.find(x => x.id === s.next), pb = s.progress.byBuilding[s.next] || {};
    briefing.push({ id: 'briefing:' + s.next, titulo: s.next === 'sede' ? 'Revisar e enviar o briefing na Sede MA RY' : 'Continuar o briefing: ' + b.name,
      detalhe: `${b.subtitle} · ${pb.done || 0} de ${pb.required || 0} respostas necessárias · briefing ${s.progress.percent}%`, prazo: '', acao: { tipo: 'cidade', building: s.next, rotulo: 'Ir até lá' } });
  }
  grupo('briefing', 'Briefing na cidade', 'Para a MA RY conhecer o seu negócio', briefing);

  // 4. Tarefas do quadro que a MA RY marcou como suas
  const tarefas = (d.tasks || []).filter(t => t.responsavel === 'cliente' && t.lane !== LANE_FEITA)
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'))
    .map(t => ({ id: 'tarefa:' + t.id, tarefa: t.id, titulo: t.title, detalhe: t.note || '', prazo: t.due || '', atrasada: Boolean(t.due && t.due < h), acao: { tipo: 'tarefa', rotulo: 'Marcar como feita' } }));
  grupo('tarefas', 'Tarefas do projeto', 'Combinadas com a MA RY no quadro de tarefas', tarefas);

  // 5. Documentos (Central Jurídica) e pagamentos em aberto, sempre do titular do projeto
  if (clienteId) {
    const docs = consulta(db, "SELECT id, titulo, tipo, estado FROM jur_documentos WHERE cliente_id = ? AND estado IN ('aguardando_aceite','assinatura_pendente') ORDER BY enviado_em", clienteId)
      .map(x => ({ id: 'doc:' + x.id, titulo: x.titulo, detalhe: x.estado === 'assinatura_pendente' ? 'Assinatura pendente (gov.br)' : 'Ler e responder', prazo: '', acao: { tipo: 'janela', alvo: 'documentos', rotulo: 'Abrir documentos' } }));
    grupo('documentos', 'Documentos', 'Para ler, responder ou assinar', docs);
    const contas = consulta(db, "SELECT id, descricao, valor, vencimento FROM fin_lancamentos WHERE tipo = 'receber' AND cliente_id = ? AND pago_em IS NULL ORDER BY vencimento", clienteId)
      .map(x => ({ id: 'pag:' + x.id, titulo: x.descricao, detalhe: real(x.valor), prazo: x.vencimento, atrasada: x.vencimento < h, acao: { tipo: 'janela', alvo: 'arquivo', rotulo: 'Ver no Meu Arquivo' } }));
    grupo('pagamentos', 'Pagamentos', 'Em aberto no financeiro', contas);
  }
  // 6. Escola: orientações e treinamentos publicados ainda não concluídos, feedbacks não vistos
  if (escola) grupo('escola', 'Escola MA RY', 'Como fazer: orientações, treinamentos e feedback', escola.pendencias(p, user));
  const total = grupos.reduce((n, g) => n + g.itens.length, 0);
  return { projeto: { id: p.row.id, titulo: d.title }, podeMarcar: user.role !== 'admin' && !p.row.sample, total, grupos };
}

export function createAcademia(db, { city, escola } = {}) {
  return {
    async handle(ctx) {
      const { req, res, user, url } = ctx;
      if (!url.pathname.startsWith('/api/academia/')) return false;
      if (!user) fail(401, 'Entre na Área do Cliente.');
      if (req.method !== 'GET') fail(405, 'Use a rota do projeto para marcar tarefas.');
      const p = requireProject(db, user, decodeURIComponent(url.pathname.slice('/api/academia/'.length).split('/')[0] || ''));
      sendJson(res, 200, treinos(db, p, user, city, escola));
      return true;
    },
  };
}
