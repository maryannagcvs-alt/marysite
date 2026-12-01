// MA RY OS — Central de Atendimento (Fase 3).
// Caixa de entrada que SÓ LÊ o que já existe (mensagens dos projetos, solicitações formais, conversas da Nena/Nany):
// a resposta continua nos programas de sempre. Daqui, cada item vira chamado com SLA, e o chamado pode virar
// tarefa da Nana ou oportunidade no CRM, para nenhuma solicitação ficar perdida no chat.
// Também: satisfação (CSAT por chamado e NPS por cliente, registrados pela MA RY) e comunicados aos clientes.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';

export const TIPOS = { suporte: 'Suporte', alteracao: 'Alteração/revisão', duvida: 'Dúvida', reclamacao: 'Reclamação', financeiro: 'Financeiro', comercial: 'Oportunidade comercial', feedback: 'Feedback' };
export const STATUS = { aberto: 'Aberto', andamento: 'Em andamento', aguardando: 'Aguardando cliente', resolvido: 'Resolvido', fechado: 'Fechado' };
export const PRIORIDADES = { urgente: [4, 24], alta: [8, 48], normal: [24, 72], baixa: [48, 168] }; // horas: [primeira resposta, resolução]
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const horas = (a, b) => (Date.parse(b) - Date.parse(a)) / 36e5;

export function createAtendimentoOs(db, { coord } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_tickets (
      id TEXT PRIMARY KEY, numero INTEGER NOT NULL, cliente_id TEXT REFERENCES users(id) ON DELETE SET NULL, projeto_id TEXT, origem TEXT NOT NULL, origem_ref TEXT,
      tipo TEXT NOT NULL, titulo TEXT NOT NULL, descricao TEXT NOT NULL DEFAULT '', prioridade TEXT NOT NULL DEFAULT 'normal', status TEXT NOT NULL DEFAULT 'aberto',
      primeira_resposta_em TEXT, resolvido_em TEXT, csat INTEGER, encaminhado TEXT NOT NULL DEFAULT '[]', historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE UNIQUE INDEX IF NOT EXISTS os_tickets_origem ON os_tickets(origem, origem_ref) WHERE origem_ref IS NOT NULL;
    CREATE INDEX IF NOT EXISTS os_tickets_status ON os_tickets(status);
    CREATE TABLE IF NOT EXISTS os_nps (id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, nota INTEGER NOT NULL, comentario TEXT NOT NULL DEFAULT '', por TEXT, em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS os_comunicados (id TEXT PRIMARY KEY, titulo TEXT NOT NULL, texto TEXT NOT NULL, destino TEXT NOT NULL, enviados INTEGER NOT NULL, por TEXT, em TEXT NOT NULL);
  `);
  const tem = t => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t));
  const linha = r => r && { ...r, encaminhado: JSON.parse(r.encaminhado), historico: JSON.parse(r.historico) };
  const ticket = id => linha(db.prepare('SELECT * FROM os_tickets WHERE id = ?').get(String(id || ''))) || fail(404, 'Chamado não encontrado.');
  const nomeCliente = id => id ? db.prepare("SELECT COALESCE(NULLIF(name,''), email) n FROM users WHERE id = ?").get(id)?.n || '' : '';

  function sla(t) {
    const [resp, resol] = PRIORIDADES[t.prioridade] || PRIORIDADES.normal, agora = now();
    const prazoResp = new Date(Date.parse(t.criado) + resp * 36e5).toISOString(), prazoResol = new Date(Date.parse(t.criado) + resol * 36e5).toISOString();
    const fim = ['resolvido', 'fechado'].includes(t.status);
    return { prazoResposta: prazoResp, prazoResolucao: prazoResol,
      respostaAtrasada: t.primeira_resposta_em ? t.primeira_resposta_em > prazoResp : !fim && agora > prazoResp,
      resolucaoAtrasada: t.resolvido_em ? t.resolvido_em > prazoResol : !fim && agora > prazoResol };
  }

  /** Itens que chegaram por outros canais e ainda não viraram chamado (nada aqui é gravado). */
  function caixa() {
    const ja = new Set(db.prepare("SELECT origem || ':' || origem_ref k FROM os_tickets WHERE origem_ref IS NOT NULL").all().map(r => r.k));
    const itens = [];
    for (const r of db.prepare('SELECT id, title, client_id, data FROM projects WHERE sample = 0').all()) {
      let d = {}; try { d = JSON.parse(r.data); } catch {}
      for (const m of (d.mensagens || []).filter(m => m.de === 'cliente').slice(-30)) if (m.id && !ja.has('mensagem:' + m.id))
        itens.push({ origem: 'mensagem', ref: m.id, projetoId: r.id, projeto: r.title, clienteId: r.client_id, cliente: nomeCliente(r.client_id), texto: m.texto || (m.arquivo ? '📎 ' + m.arquivo.nome : ''), em: m.at, naoLida: !m.lidaEm, abrir: { app: 'mensagens' } });
      for (const q of (d.requests || []).filter(q => q.status !== 'Concluída')) if (q.id && !ja.has('solicitacao:' + q.id))
        itens.push({ origem: 'solicitacao', ref: q.id, projetoId: r.id, projeto: r.title, clienteId: r.client_id, cliente: nomeCliente(r.client_id), texto: (q.title || '') + (q.description ? ' · ' + q.description : ''), em: q.at, naoLida: q.status === 'Recebida', abrir: { janela: 'projects' } });
    }
    if (tem('atendimentos')) for (const a of db.prepare("SELECT id, assistant, user_id, transcript, unread_admin, updated_at, motivo FROM atendimentos WHERE assistant IN ('nena','nany') ORDER BY updated_at DESC LIMIT 60").all()) {
      if (ja.has('ia:' + a.id)) continue;
      let t = []; try { t = JSON.parse(a.transcript); } catch {}
      const ult = [...t].reverse().find(x => (x.role || x.de) !== 'assistant') || t[t.length - 1] || {};
      itens.push({ origem: 'ia', ref: a.id, agente: a.assistant === 'nena' ? 'Nena' : 'Nany', clienteId: a.user_id, cliente: nomeCliente(a.user_id) || 'Visitante do site', texto: str(a.motivo || ult.text || ult.content || ult.texto || '', 300), em: a.updated_at, naoLida: a.unread_admin > 0, abrir: { janela: 'atendimentos' } });
    }
    return itens.sort((a, b) => String(b.em || '').localeCompare(String(a.em || ''))).slice(0, 150);
  }

  function painel() {
    const ts = db.prepare('SELECT * FROM os_tickets ORDER BY criado DESC LIMIT 500').all().map(linha).map(t => ({ ...t, cliente: nomeCliente(t.cliente_id), sla: sla(t) }));
    const abertos = ts.filter(t => !['resolvido', 'fechado'].includes(t.status));
    const resp = ts.filter(t => t.primeira_resposta_em).map(t => horas(t.criado, t.primeira_resposta_em));
    const csat = ts.filter(t => t.csat), nps = db.prepare('SELECT nota FROM os_nps').all().map(r => r.nota);
    const risco = {};
    for (const t of ts.filter(t => t.tipo === 'reclamacao' && Date.parse(t.criado) > Date.now() - 90 * 864e5)) if (t.cliente_id) risco[t.cliente_id] = (risco[t.cliente_id] || 0) + 1;
    for (const n of db.prepare('SELECT cliente_id, nota FROM os_nps WHERE em > ?').all(new Date(Date.now() - 180 * 864e5).toISOString())) if (n.nota <= 6) risco[n.cliente_id] = (risco[n.cliente_id] || 0) + 1;
    return {
      tipos: TIPOS, status: STATUS, prioridades: Object.keys(PRIORIDADES), caixa: caixa(), tickets: ts,
      indicadores: {
        abertos: abertos.length, atrasados: abertos.filter(t => t.sla.respostaAtrasada || t.sla.resolucaoAtrasada).length,
        tempoMedioResposta: resp.length ? Math.round(resp.reduce((a, b) => a + b, 0) / resp.length * 10) / 10 : null,
        dentroDoSla: ts.filter(t => t.status !== 'aberto' || t.primeira_resposta_em).length ? Math.round(ts.filter(t => t.primeira_resposta_em && !sla(t).respostaAtrasada).length / Math.max(1, ts.filter(t => t.primeira_resposta_em).length) * 100) : null,
        csat: csat.length ? Math.round(csat.filter(t => t.csat >= 4).length / csat.length * 100) : null, csatRespostas: csat.length,
        nps: nps.length ? Math.round((nps.filter(n => n >= 9).length - nps.filter(n => n <= 6).length) / nps.length * 100) : null, npsRespostas: nps.length,
      },
      risco: Object.entries(risco).map(([id, n]) => ({ cliente_id: id, cliente: nomeCliente(id), sinais: n })).sort((a, b) => b.sinais - a.sinais),
      comunicados: db.prepare('SELECT * FROM os_comunicados ORDER BY em DESC LIMIT 20').all(),
    };
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user } = ctx;
    const ok = d => sendJson(res, 200, d);
    const post = req.method === 'POST';
    if (rota === 'atendimento' && !post) return ok(painel());
    if (rota === 'chamado' && id && !post) { const t = ticket(id); return ok({ ...t, cliente: nomeCliente(t.cliente_id), sla: sla(t) }); }
    if (!post || !['chamado', 'nps', 'comunicado'].includes(rota)) return false;
    const b = await readBody(req);
    if (rota === 'chamado' && !id) {
      let cliente = b.cliente_id ? db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id))?.id || fail(400, 'Cliente inválido.') : null;
      const origem = ['mensagem', 'solicitacao', 'ia', 'manual'].includes(b.origem) ? b.origem : 'manual', ref = origem === 'manual' ? null : str(b.origem_ref, 80);
      if (origem !== 'manual') {
        const it = caixa().find(i => i.origem === origem && i.ref === ref) || fail(409, 'Esse item já virou chamado ou não existe mais.');
        cliente = cliente || it.clienteId || null; b.projeto_id = b.projeto_id || it.projetoId; b.descricao = b.descricao || it.texto;
      }
      if (!TIPOS[b.tipo]) fail(400, 'Escolha o tipo.');
      const titulo = str(b.titulo, 160); if (!titulo) fail(400, 'Dê um título ao chamado.');
      const numero = (db.prepare('SELECT MAX(numero) n FROM os_tickets').get().n || 0) + 1, t = now();
      const tid = newId();
      db.prepare('INSERT INTO os_tickets (id, numero, cliente_id, projeto_id, origem, origem_ref, tipo, titulo, descricao, prioridade, historico, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(tid, numero, cliente, str(b.projeto_id, 80) || null, origem, ref, b.tipo, titulo, str(b.descricao, 4000), PRIORIDADES[b.prioridade] ? b.prioridade : 'normal', JSON.stringify([{ em: t, por: user.email, evento: 'Chamado aberto (' + origem + ')' }]), t, t);
      audit(db, user.id, 'os_chamado_aberto', String(numero)); return ok({ id: tid, numero });
    }
    if (rota === 'chamado' && id) {
      const t = ticket(id), h = [...t.historico], agora = now();
      if (b.acao === 'tarefa') {
        if (t.encaminhado.some(e => e.para === 'tarefa')) fail(409, 'Já virou tarefa.');
        const tarefa = coord?.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'chamado', prioridade: t.prioridade === 'urgente' ? 'urgente' : t.prioridade === 'alta' ? 'alta' : 'normal', projetoId: t.projeto_id, clienteId: t.cliente_id,
          titulo: `Chamado #${t.numero}: ${t.titulo}`, descricao: t.descricao }) || fail(500, 'Tarefas indisponíveis.');
        t.encaminhado.push({ para: 'tarefa', ref: tarefa, em: agora }); h.push({ em: agora, por: user.email, evento: 'Virou tarefa da Nana' });
      } else if (b.acao === 'oportunidade') {
        if (t.encaminhado.some(e => e.para === 'crm')) fail(409, 'Já está no CRM.');
        const u = t.cliente_id ? db.prepare('SELECT email, name FROM users WHERE id = ?').get(t.cliente_id) : null;
        const lead = { id: newId(), cliente_id: t.cliente_id || null, name: u?.name || u?.email || 'Cliente do chamado #' + t.numero, business: '', source: 'Chamado #' + t.numero, contact: u?.email || '', evidence: t.descricao.slice(0, 1200), notes: t.titulo, nextAction: '', meeting: '', proposal: '', nextDate: '', stage: 'Novo', history: [{ at: agora, event: 'Criado a partir do chamado #' + t.numero }], valorEstimado: 0, qualificacao: {} };
        db.prepare('INSERT INTO leads (id, data, created_at) VALUES (?, ?, ?)').run(lead.id, JSON.stringify(lead), agora);
        t.encaminhado.push({ para: 'crm', ref: lead.id, em: agora }); h.push({ em: agora, por: user.email, evento: 'Virou oportunidade no CRM' });
      } else if (b.acao === 'csat') {
        const n = Number(b.nota); if (!['resolvido', 'fechado'].includes(t.status)) fail(400, 'A satisfação é registrada depois de resolver.');
        if (!(Number.isInteger(n) && n >= 1 && n <= 5)) fail(400, 'Nota de 1 a 5.');
        t.csat = n; h.push({ em: agora, por: user.email, evento: 'Satisfação registrada: ' + n + '/5' + (str(b.comentario, 300) ? ' · ' + str(b.comentario, 300) : '') });
      } else {
        if (b.status !== undefined && b.status !== t.status) {
          if (!STATUS[b.status]) fail(400, 'Status inválido.');
          if (!t.primeira_resposta_em && b.status !== 'aberto') t.primeira_resposta_em = agora;
          t.resolvido_em = ['resolvido', 'fechado'].includes(b.status) ? t.resolvido_em || agora : null;
          h.push({ em: agora, por: user.email, evento: 'Status: ' + STATUS[b.status] }); t.status = b.status;
        }
        if (b.respondido && !t.primeira_resposta_em) { t.primeira_resposta_em = agora; h.push({ em: agora, por: user.email, evento: 'Primeira resposta dada ao cliente' }); }
        if (b.prioridade !== undefined && PRIORIDADES[b.prioridade] && b.prioridade !== t.prioridade) { h.push({ em: agora, por: user.email, evento: 'Prioridade: ' + b.prioridade }); t.prioridade = b.prioridade; }
        if (b.tipo !== undefined && TIPOS[b.tipo] && b.tipo !== t.tipo) { h.push({ em: agora, por: user.email, evento: 'Tipo: ' + TIPOS[b.tipo] }); t.tipo = b.tipo; }
        if (str(b.nota, 2000)) h.push({ em: agora, por: user.email, evento: 'Nota: ' + str(b.nota, 2000) });
      }
      db.prepare('UPDATE os_tickets SET tipo=?, prioridade=?, status=?, primeira_resposta_em=?, resolvido_em=?, csat=?, encaminhado=?, historico=?, atualizado=? WHERE id=?')
        .run(t.tipo, t.prioridade, t.status, t.primeira_resposta_em, t.resolvido_em, t.csat, JSON.stringify(t.encaminhado), JSON.stringify(h.slice(-200)), agora, t.id);
      audit(db, user.id, 'os_chamado_' + (b.acao || 'editado'), String(t.numero)); return ok({ ok: true });
    }
    if (rota === 'nps') {
      const cli = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id || ''))?.id || fail(400, 'Escolha o cliente.');
      const n = Number(b.nota); if (!(Number.isInteger(n) && n >= 0 && n <= 10)) fail(400, 'Nota de 0 a 10.');
      db.prepare('INSERT INTO os_nps (id, cliente_id, nota, comentario, por, em) VALUES (?,?,?,?,?,?)').run(newId(), cli, n, str(b.comentario, 1000), user.email, now());
      return ok({ ok: true });
    }
    if (rota === 'comunicado') {
      const titulo = str(b.titulo, 160), texto = str(b.texto, 500); if (!titulo || !texto) fail(400, 'Escreva o título e o texto.');
      const alvo = b.destino === 'todos' ? db.prepare("SELECT u.id FROM users u WHERE u.role = 'client'" + (tem('fichas') ? ' AND COALESCE((SELECT ativo FROM fichas f WHERE f.user_id = u.id), 1) = 1' : '')).all().map(r => r.id)
        : [db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.destino || ''))?.id || fail(400, 'Escolha o destino.')];
      if (!alvo.length) fail(400, 'Nenhum cliente ativo para receber.');
      if (!b.confirmado) return ok({ previa: true, destinatarios: alvo.length });
      const ins = db.prepare('INSERT INTO notificacoes (id, user_id, titulo, texto, janela, criado) VALUES (?,?,?,?,?,?)');
      for (const uid of alvo) ins.run(newId(), uid, titulo, texto, '', now());
      db.prepare('INSERT INTO os_comunicados (id, titulo, texto, destino, enviados, por, em) VALUES (?,?,?,?,?,?,?)').run(newId(), titulo, texto, b.destino === 'todos' ? 'todos' : nomeCliente(alvo[0]), alvo.length, user.email, now());
      audit(db, user.id, 'os_comunicado', titulo + ' → ' + alvo.length); return ok({ enviados: alvo.length });
    }
    return false;
  }
  return { handle, painel };
}
