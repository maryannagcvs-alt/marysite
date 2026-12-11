// Regras dos projetos da Área do Cliente (briefing, contrato, tarefas, entregas, aprovações).
import { newId, now, audit } from './db.js';
import { fail } from './http.js';

const LANES = 4;
const REQUEST_STATES = ['Recebida', 'Em análise', 'Dentro do escopo', 'Requer orçamento', 'Em execução', 'Aguardando aprovação', 'Concluída'];
const DECISIONS = ['Ajuste solicitado', 'Aprovado', 'Destaque'];
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const date = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');

export function emptyProject(title, services, sample = false) {
  return {
    title, services, sample, submitted: false, answers: {}, palette: [], alignment: '', confirmed: false, feedback: '',
    tasks: [], contract: { summary: '', start: '', end: '', rules: [], checks: [] }, requests: [], mensagens: [], files: [], history: [],
  };
}

export function loadProject(db, id) {
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(String(id));
  if (!row) return null;
  return { row, data: JSON.parse(row.data) };
}

export function saveProject(db, id, data) {
  db.prepare('UPDATE projects SET data = ?, title = ? WHERE id = ?').run(JSON.stringify(data), data.title, id);
}

/** Admin vê tudo. Cliente só vê o próprio projeto (nunca a demonstração). */
export function canAccess(user, row) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return !row.sample && row.client_id === user.id;
}

export function requireProject(db, user, id) {
  const p = loadProject(db, id);
  if (!p || !canAccess(user, p.row)) fail(404, 'Projeto não encontrado.');
  return p;
}

/** Visão segura do projeto para quem está pedindo. */
export function projectView(p, user, extras = {}) {
  const d = structuredClone(p.data);
  const admin = user.role === 'admin';
  if (!admin) {
    // Entregas ainda não aprovadas internamente não aparecem para o cliente.
    d.files = d.files.filter(f => !f.delivery || !f.workflow || f.workflow.approvedAt);
  }
  if (!Array.isArray(d.mensagens)) d.mensagens = []; // projetos antigos: conversa começa vazia (nada é apagado)
  return { id: p.row.id, ...d, sample: Boolean(p.row.sample), ...extras };
}

/** Texto curto de uma mensagem para avisos e listas (texto, anexo, wink, sticker ou chamar atenção). */
export function previaMensagem(m) {
  if (m.texto) return m.texto;
  if (m.arquivo) return '📎 ' + m.arquivo.nome;
  if (m.sticker) return '🖼️ enviou um sticker';
  if (m.wink) return '😉 enviou um wink';
  if (m.nudge) return '📳 chamou sua atenção!';
  return '';
}

function log(d, actor, event) { d.history.push({ at: now(), actor, event }); }

export function applyAction(db, user, p, body) {
  const d = p.data;
  const admin = user.role === 'admin';
  const sample = Boolean(p.row.sample);
  const actor = admin ? 'MA RY' : 'Cliente';
  const canClient = !admin || sample; // ações de cliente (a admin pode testar na demonstração)
  const requireAdmin = () => { if (!admin) fail(403, 'Apenas a MA RY pode fazer esta alteração.'); };
  const requireClient = () => { if (!canClient) fail(403, 'Esta ação é do cliente.'); };
  const kind = String(body.kind || '');
  const events = [];

  switch (kind) {
    case 'brief': {
      requireClient();
      if (d.submitted) fail(409, 'O briefing já foi enviado.');
      const answers = {};
      for (const [key, value] of Object.entries(body.answers || {})) {
        if (key.length <= 120 && key !== 'intent' && key !== 'palette') answers[key] = str(value, 4000);
      }
      d.answers = answers;
      d.palette = (Array.isArray(body.palette) ? body.palette : []).filter(c => /^#[0-9a-f]{6}$/i.test(c)).slice(0, 24).map(c => c.toUpperCase());
      if (body.submit) { d.submitted = true; log(d, actor, 'Briefing enviado'); events.push({ type: 'briefing_enviado' }); } else log(d, actor, 'Rascunho do briefing salvo');
      break;
    }
    case 'alignment': {
      requireAdmin();
      d.alignment = str(body.text, 6000);
      if (!d.alignment) fail(400, 'Escreva o alinhamento.');
      d.confirmed = false; d.feedback = '';
      log(d, actor, 'Alinhamento publicado');
      events.push({ type: 'alinhamento' });
      break;
    }
    case 'confirm': {
      requireClient();
      if (!d.alignment) fail(409, 'Ainda não há alinhamento para confirmar.');
      if (body.confirm) { d.confirmed = true; d.feedback = ''; log(d, actor, 'Alinhamento confirmado'); events.push({ type: 'alinhamento_confirmado' }); }
      else { d.feedback = str(body.comment, 4000); if (!d.feedback) fail(400, 'Descreva a correção.'); log(d, actor, 'Correção do alinhamento solicitada'); }
      break;
    }
    case 'task': {
      requireAdmin();
      const title = str(body.title, 140); if (!title) fail(400, 'Informe o título.');
      const task = { id: newId(), title, note: str(body.note, 800), due: date(body.due), lane: 0 };
      if (['cliente', 'mary'].includes(body.responsavel)) task.responsavel = body.responsavel; // Academia MA RY mostra as do cliente
      d.tasks.push(task);
      log(d, actor, 'Tarefa criada: ' + title);
      break;
    }
    case 'task_responsavel': { // Academia MA RY: de quem é a tarefa (cliente, MA RY ou sem definição)
      requireAdmin();
      const task = d.tasks.find(t => t.id === body.id); if (!task) fail(404, 'Tarefa não encontrada.');
      if (['cliente', 'mary'].includes(body.responsavel)) task.responsavel = body.responsavel; else delete task.responsavel;
      break;
    }
    case 'task_feita': { // o cliente conclui uma tarefa que é dele (vai para a última coluna do quadro)
      requireClient();
      const task = d.tasks.find(t => t.id === body.id && t.responsavel === 'cliente'); if (!task) fail(404, 'Tarefa não encontrada.');
      if (task.lane === LANES - 1) fail(409, 'Esta tarefa já está concluída.');
      task.lane = LANES - 1; task.feitaEm = now();
      events.push({ type: 'tarefa_cliente_feita', name: task.title });
      log(d, actor, 'Tarefa concluída pelo cliente: ' + task.title);
      break;
    }
    case 'move': {
      requireAdmin();
      const task = d.tasks.find(t => t.id === body.id); if (!task) fail(404, 'Tarefa não encontrada.');
      const lane = Number(body.lane); if (!Number.isInteger(lane) || lane < 0 || lane >= LANES) fail(400, 'Coluna inválida.');
      task.lane = lane;
      break;
    }
    case 'contract_meta': {
      requireAdmin();
      d.contract.summary = str(body.summary, 3000); d.contract.start = date(body.start); d.contract.end = date(body.end);
      if (body.revisoes !== undefined) { const r = body.revisoes === '' || body.revisoes === null ? null : Number(body.revisoes); if (r !== null && (!Number.isInteger(r) || r < 0 || r > 20)) fail(400, 'Revisões por entrega: de 0 a 20.'); d.contract.revisoes = r; }
      if (!d.contract.start) fail(400, 'Informe o início do contrato.');
      log(d, actor, 'Contrato atualizado');
      break;
    }
    case 'contract_rule': {
      requireAdmin();
      const cadence = ['weekly', 'monthly', 'once'].includes(body.cadence) ? body.cadence : fail(400, 'Frequência inválida.');
      const quantity = Number(body.quantity), dueDay = Number(body.dueDay);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) fail(400, 'Quantidade inválida.');
      if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 28) fail(400, 'Dia inválido.');
      if (cadence === 'once' && !date(body.dueDate)) fail(400, 'Informe a data da entrega única.');
      const title = str(body.title, 140); if (!title) fail(400, 'Informe a entrega.');
      d.contract.rules.push({ id: newId(), title, cadence, quantity, dueDay, dueDate: date(body.dueDate), active: true });
      log(d, actor, 'Compromisso adicionado ao contrato: ' + title);
      break;
    }
    case 'contract_check': {
      requireAdmin();
      const rule = d.contract.rules.find(r => r.id === body.ruleId); if (!rule) fail(404, 'Compromisso não encontrado.');
      const slot = Number(body.slot); if (!Number.isInteger(slot) || slot < 1 || slot > rule.quantity) fail(400, 'Entrega inválida.');
      const period = str(body.period, 10);
      if (!/^(\d{4}-\d{2}(-\d{2})?|once)$/.test(period)) fail(400, 'Período inválido.');
      d.contract.checks = d.contract.checks.filter(c => !(c.ruleId === rule.id && c.period === period && c.slot === slot));
      if (body.done) d.contract.checks.push({ ruleId: rule.id, period, slot, doneAt: now() });
      log(d, actor, (body.done ? 'Entrega registrada: ' : 'Registro removido: ') + rule.title + ' ' + slot);
      break;
    }
    case 'request': {
      const title = str(body.title, 140), description = str(body.description, 3000);
      if (!title || !description) fail(400, 'Preencha o assunto e a descrição.');
      d.requests.push({ id: newId(), title, description, at: now(), status: 'Recebida', by: actor });
      events.push({ type: 'nova_solicitacao', title, description, viaNany: Boolean(body.viaNany) });
      log(d, actor, 'Solicitação enviada: ' + title);
      break;
    }
    case 'mensagem': {
      if (!Array.isArray(d.mensagens)) d.mensagens = [];
      const texto = str(body.texto, 4000);
      const arq = body.arquivo ? d.files.find(f => f.id === String(body.arquivo) && !f.delivery) : null;
      if (body.arquivo && !arq) fail(404, 'Anexo não encontrado.');
      // "Fale com a Mary" (mesma interface do chat da Nany): também aceita wink, sticker do Paint e chamar atenção
      const wink = body.wink ? str(body.wink, 64) : '';
      const sticker = /^[a-z0-9-]{1,40}$/.test(String(body.sticker || '')) ? String(body.sticker) : '';
      const nudge = body.nudge === true;
      if (!texto && !arq && !wink && !sticker && !nudge) fail(400, 'Escreva uma mensagem ou anexe um arquivo.');
      const de = admin ? 'mary' : 'cliente';
      if (nudge) { const ult = [...d.mensagens].reverse().find(x => x.de === de && x.nudge); if (ult && Date.now() - Date.parse(ult.at) < 20000) fail(429, 'Espere uns segundinhos para chamar atenção de novo.'); }
      const m = { id: newId(), de, autor: admin ? 'Mary' : user.email, texto, at: now(), lidaEm: null };
      if (arq) m.arquivo = { id: arq.id, nome: arq.name, tipo: arq.type };
      if (wink) m.wink = wink;
      if (sticker) m.sticker = sticker;
      if (nudge) m.nudge = true;
      d.mensagens.push(m);
      if (d.mensagens.length > 2000) d.mensagens.splice(0, d.mensagens.length - 2000);
      events.push({ type: 'nova_mensagem', de: m.de, texto: previaMensagem(m) });
      break;
    }
    case 'mensagens_lidas': {
      if (!Array.isArray(d.mensagens)) d.mensagens = [];
      const outro = admin ? 'cliente' : 'mary', quando = now();
      for (const m of d.mensagens) if (m.de === outro && !m.lidaEm) m.lidaEm = quando;
      saveProject(db, p.row.id, d);
      return events;
    }
    case 'request_status': {
      requireAdmin();
      const item = d.requests.find(r => r.id === body.id); if (!item) fail(404, 'Solicitação não encontrada.');
      if (!REQUEST_STATES.includes(body.status)) fail(400, 'Estado inválido.');
      item.status = body.status;
      events.push({ type: 'solicitacao_atualizada', title: item.title, status: item.status });
      log(d, actor, 'Solicitação "' + item.title + '" agora: ' + item.status);
      break;
    }
    case 'link': {
      const name = str(body.name, 180); let link;
      try { link = new URL(String(body.link)); } catch { fail(400, 'Link inválido.'); }
      if (!['http:', 'https:'].includes(link.protocol)) fail(400, 'Use um link http ou https.');
      if (!name) fail(400, 'Informe o nome do material.');
      d.files.push({ id: newId(), name, link: link.href, asset: link.href, type: 'link', category: 'support', at: now(), by: actor });
      log(d, actor, 'Link adicionado: ' + name);
      break;
    }
    case 'review': {
      requireClient();
      const file = d.files.find(f => f.id === body.file && f.delivery);
      if (!file) fail(404, 'Entrega não encontrada.');
      if (file.workflow && !file.workflow.approvedAt) fail(409, 'Esta entrega ainda não foi liberada.');
      if (file.status) fail(409, 'Esta entrega já recebeu uma decisão.');
      if (!DECISIONS.includes(body.decision)) fail(400, 'Decisão inválida.');
      const comment = str(body.comment, 4000);
      if (body.decision === 'Ajuste solicitado' && !comment) fail(400, 'Descreva o ajuste que você precisa.');
      // Revisões: cada nova versão de uma entrega consome uma revisão do contrato.
      const limite = Number.isInteger(d.contract.revisoes) ? d.contract.revisoes : null;
      const usadas = (file.version || 1) - 1;
      const extra = body.decision === 'Ajuste solicitado' && limite !== null && usadas >= limite;
      if (extra) file.extraRevision = true;
      file.status = body.decision; file.comment = comment; file.decidedAt = now(); file.decidedBy = user.email;
      events.push({ type: 'decisao_cliente', name: file.name, decision: body.decision, comment, extra });
      if (extra) log(d, 'Sistema', `Ajuste em "${file.name}" além das ${limite} revisões incluídas no contrato: fora do escopo, sujeito a orçamento.`);
      log(d, actor, `Decisão sobre "${file.name}" v${file.version || 1}: ${body.decision}`);
      break;
    }
    case 'delivery_link': {
      // entrega de site ou sistema: link + acesso de demonstração, no mesmo fluxo de aprovação das entregas em arquivo
      requireAdmin();
      const name = str(body.name, 180); let link;
      try { link = new URL(String(body.link)); } catch { fail(400, 'Link inválido.'); }
      if (!['http:', 'https:'].includes(link.protocol)) fail(400, 'Use um link http ou https.');
      if (!name) fail(400, 'Informe o nome da entrega.');
      const entry = { id: newId(), name, link: link.href, asset: link.href, type: 'link', at: now(), by: actor, delivery: true, workflow: {},
        material: /^(site|sistema)$/.test(String(body.material || '')) ? body.material : 'site',
        demo: { usuario: str(body.usuario, 160), senha: str(body.senha, 160), instrucoes: str(body.instrucoes, 2000) } };
      const previous = d.files.find(f => f.id === body.previous && f.delivery);
      if (previous) { entry.previous = previous.id; entry.version = (previous.version || 1) + 1; previous.superseded = true; } else entry.version = 1;
      d.files.push(entry);
      log(d, actor, 'Entrega publicada para revisão: ' + name);
      break;
    }
    case 'delivery_gate': {
      requireAdmin();
      const file = d.files.find(f => f.id === body.file && f.delivery && f.workflow); if (!file) fail(404, 'Entrega não encontrada.');
      const w = file.workflow;
      if (body.action === 'review' && !w.reviewedAt) w.reviewedAt = now();
      else if (body.action === 'approve' && w.reviewedAt && !w.approvedAt) { w.approvedAt = now(); events.push({ type: 'entrega_liberada', name: file.name }); }
      else if (body.action === 'authorize' && w.approvedAt && ['Aprovado', 'Destaque'].includes(file.status) && !w.publishAuthorizedAt) w.publishAuthorizedAt = now();
      else fail(409, 'Esta etapa não pode ser registrada agora.');
      log(d, actor, `Etapa interna "${body.action}" em "${file.name}"`);
      break;
    }
    default: fail(400, 'Ação desconhecida.');
  }
  saveProject(db, p.row.id, d);
  audit(db, user.id, 'projeto_' + kind, p.row.id);
  return events;
}

/** Registra um arquivo enviado (material do cliente ou entrega da MA RY). */
export function addProjectFile(db, user, p, upload, fields) {
  const d = p.data; const admin = user.role === 'admin';
  const delivery = fields.delivery === '1';
  if (delivery && !admin) fail(403, 'Apenas a MA RY publica entregas.');
  const entry = { id: upload.id, name: upload.name, type: upload.type, size: upload.size, at: now(), by: admin ? 'MA RY' : 'Cliente' };
  if (delivery) {
    entry.delivery = true; entry.workflow = {};
    const previous = d.files.find(f => f.id === fields.previous && f.delivery);
    if (previous) { entry.previous = previous.id; entry.version = (previous.version || 1) + 1; previous.superseded = true; }
    else entry.version = 1;
    // tipo de material (opcional) para o Cinema MA RY: reels, carrossel, stories, feed, legenda, campanha, identidade, site, grafico
    if (/^(reels|carrossel|stories|feed|legenda|campanha|identidade|site|grafico)$/.test(String(fields.material || ''))) entry.material = fields.material;
    else if (previous?.material) entry.material = previous.material;
  } else { entry.category = fields.category === 'logo' ? 'logo' : 'support'; if (!admin && fields.revisao === '1') entry.revisao = true; } // revisao: material do cliente para a Escola avaliar
  d.files.push(entry);
  log(d, entry.by, (delivery ? 'Entrega publicada para revisão: ' : 'Arquivo enviado: ') + entry.name);
  saveProject(db, p.row.id, d);
  audit(db, user.id, delivery ? 'entrega_publicada' : 'arquivo_enviado', p.row.id);
}

/** O cliente só baixa arquivos visíveis para ele. */
export function findVisibleFile(p, user, fileId) {
  const file = p.data.files.find(f => f.id === fileId && !f.link);
  if (!file) return null;
  if (user.role !== 'admin' && file.delivery && file.workflow && !file.workflow.approvedAt) return null;
  return file;
}

export function sampleProject() {
  const d = emptyProject('Projeto de demonstração', [0], true);
  d.alignment = 'Exemplo de alinhamento: este projeto serve apenas para você ver como o cliente navega. Nenhum dado aqui é real.';
  d.tasks = [
    { id: newId(), title: 'Exemplo · Planejar conteúdos', note: '', due: '', lane: 1 },
    { id: newId(), title: 'Exemplo · Receber briefing', note: '', due: '', lane: 3 },
  ];
  d.history.push({ at: now(), actor: 'MA RY', event: 'Projeto de demonstração criado' });
  return d;
}
