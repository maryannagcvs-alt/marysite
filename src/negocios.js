// Financeiro, documentos/contratos e notificações do MA RY OS.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson, sendFile } from './http.js';
import { saveUpload, uploadPath, deleteUpload, MB } from './storage.js';
import { loadProject } from './projects.js';

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const DOC_TYPES = ['contrato', 'proposta', 'briefing', 'documento', 'relatorio', 'outro'];
const DOC_VIS = ['privado', 'consulta', 'confirmacao'];

/** Valor em reais (texto "1.518,00" ou número) para centavos. */
export function toCents(v) {
  if (typeof v === 'number') return Math.round(v * 100);
  const s = String(v ?? '').trim().replace(/[R$\s]/g, '');
  const normalized = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0 || n > 10_000_000) fail(400, 'Valor inválido.');
  return Math.round(n * 100);
}

export function createNegocios({ db, dataDir, coord }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS fin_recorrencias (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id), projeto_id TEXT, descricao TEXT NOT NULL, valor INTEGER NOT NULL,
      dia_vencimento INTEGER NOT NULL, inicio TEXT NOT NULL, fim TEXT, ativo INTEGER NOT NULL DEFAULT 1, criado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS fin_lancamentos (
      id TEXT PRIMARY KEY, tipo TEXT NOT NULL CHECK (tipo IN ('receber','despesa')), cliente_id TEXT REFERENCES users(id), projeto_id TEXT,
      descricao TEXT NOT NULL, valor INTEGER NOT NULL, vencimento TEXT NOT NULL, pago_em TEXT, forma TEXT NOT NULL DEFAULT '',
      comprovante_id TEXT, recorrencia_id TEXT, competencia TEXT, criado TEXT NOT NULL,
      UNIQUE (recorrencia_id, competencia));
    CREATE TABLE IF NOT EXISTS documentos (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id), projeto_id TEXT, tipo TEXT NOT NULL, titulo TEXT NOT NULL,
      visibilidade TEXT NOT NULL, versao INTEGER NOT NULL DEFAULT 1, anterior_id TEXT, upload_id TEXT NOT NULL,
      enviado_em TEXT NOT NULL, visualizado_em TEXT, confirmado_em TEXT, substituido INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS notificacoes (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, titulo TEXT NOT NULL, texto TEXT NOT NULL DEFAULT '',
      janela TEXT NOT NULL DEFAULT '', projeto_id TEXT, lida INTEGER NOT NULL DEFAULT 0, criado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS notificacoes_user ON notificacoes(user_id, lida);
    CREATE INDEX IF NOT EXISTS documentos_cliente ON documentos(cliente_id);
    CREATE INDEX IF NOT EXISTS fin_lancamentos_cliente ON fin_lancamentos(cliente_id, vencimento);
  `);

  const admins = () => db.prepare("SELECT id FROM users WHERE role = 'admin'").all().map(r => r.id);
  function notify(userId, { titulo, texto = '', janela = '', projetoId = null }) {
    if (!userId) return;
    // Evita repetir a mesma notificação não lida.
    if (db.prepare('SELECT 1 FROM notificacoes WHERE user_id = ? AND titulo = ? AND lida = 0 AND IFNULL(projeto_id, \'\') = IFNULL(?, \'\')').get(userId, titulo, projetoId)) return;
    db.prepare('INSERT INTO notificacoes (id, user_id, titulo, texto, janela, projeto_id, criado) VALUES (?,?,?,?,?,?,?)').run(newId(), userId, str(titulo, 160), str(texto, 500), janela, projetoId, now());
  }
  const notifyAdmins = n => admins().forEach(id => notify(id, n));

  // ---------- Financeiro ----------
  /** Gera as parcelas mensais das recorrências até o próximo mês (idempotente). */
  function generate() {
    const t = today(), [y, m] = t.split('-').map(Number);
    const limit = new Date(Date.UTC(y, m, 1)); // primeiro dia do mês seguinte
    for (const r of db.prepare('SELECT * FROM fin_recorrencias WHERE ativo = 1').all()) {
      let [cy, cm] = r.inicio.split('-').map(Number);
      for (let guard = 0; guard < 240; guard++) {
        const comp = `${cy}-${String(cm).padStart(2, '0')}`;
        const first = new Date(Date.UTC(cy, cm - 1, 1));
        if (first > limit || (r.fim && comp > r.fim.slice(0, 7))) break;
        const venc = `${comp}-${String(r.dia_vencimento).padStart(2, '0')}`;
        if (venc >= r.inicio) db.prepare('INSERT OR IGNORE INTO fin_lancamentos (id, tipo, cliente_id, projeto_id, descricao, valor, vencimento, recorrencia_id, competencia, criado) VALUES (?,?,?,?,?,?,?,?,?,?)')
          .run(newId(), 'receber', r.cliente_id, r.projeto_id, r.descricao + ' · ' + comp.split('-').reverse().join('/'), r.valor, venc, r.id, comp, now());
        cm++; if (cm > 12) { cm = 1; cy++; }
      }
    }
  }
  const status = l => l.pago_em ? 'pago' : l.vencimento < today() ? 'vencido' : 'pendente';
  const view = l => ({ ...l, situacao: status(l), valor_reais: (l.valor / 100).toFixed(2) });

  function resumoFinanceiro() {
    generate();
    const all = db.prepare('SELECT * FROM fin_lancamentos').all();
    const mes = today().slice(0, 7);
    const sum = arr => arr.reduce((s, l) => s + l.valor, 0) / 100;
    const receber = all.filter(l => l.tipo === 'receber');
    const recebidoMes = receber.filter(l => l.pago_em && l.pago_em.slice(0, 7) === mes);
    const despesasMes = all.filter(l => l.tipo === 'despesa' && (l.pago_em ? l.pago_em.slice(0, 7) === mes : l.vencimento.slice(0, 7) === mes));
    return {
      a_receber_pendente: sum(receber.filter(l => status(l) === 'pendente')),
      vencido: sum(receber.filter(l => status(l) === 'vencido')),
      vencidos: receber.filter(l => status(l) === 'vencido').length,
      recebido_no_mes: sum(recebidoMes),
      despesas_do_mes: sum(despesasMes),
      resultado_do_mes: sum(recebidoMes) - sum(despesasMes.filter(l => l.pago_em)),
      contratos_recorrentes_ativos: db.prepare('SELECT COUNT(*) n FROM fin_recorrencias WHERE ativo = 1').get().n,
      observacao: 'Valores em reais, calculados só com os lançamentos cadastrados. Não há cobrança automática.',
    };
  }

  // ---------- Eventos dos projetos → notificações e tarefas ----------
  function onProjectEvents(p, user, events = []) {
    const clientId = p.row.client_id, title = p.data.title, pid = p.row.id;
    for (const e of events) {
      if (e.type === 'entrega_liberada') notify(clientId, { titulo: 'Nova entrega para aprovar', texto: `${e.name} · ${title}`, janela: 'aprovacoes', projetoId: pid });
      if (e.type === 'alinhamento') notify(clientId, { titulo: 'Alinhamento publicado', texto: title, janela: 'overview', projetoId: pid });
      if (e.type === 'solicitacao_atualizada') notify(clientId, { titulo: 'Solicitação atualizada: ' + e.status, texto: `${e.title} · ${title}`, janela: 'solicitacoes', projetoId: pid });
      if (e.type === 'decisao_cliente') {
        notifyAdmins({ titulo: `${e.decision} · ${e.name}`, texto: title + (e.comment ? ': ' + e.comment : ''), janela: 'projects', projetoId: pid });
        if (e.decision === 'Ajuste solicitado') coord?.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'ajuste_cliente', titulo: `Ajuste pedido em "${e.name}" · ${title}`, descricao: e.comment + (e.extra ? '\n\nATENÇÃO: o limite de revisões do contrato já foi usado. Este ajuste está fora do escopo contratado.' : ''), prioridade: 'alta', projetoId: pid, clienteId: clientId });
      }
      if (e.type === 'nova_solicitacao' && user.role !== 'admin') {
        notifyAdmins({ titulo: 'Nova solicitação de cliente', texto: `${e.title} · ${title}`, janela: 'projects', projetoId: pid });
        if (!e.viaNany) coord?.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'solicitacao_cliente', titulo: e.title + ' · ' + title, descricao: e.description, projetoId: pid, clienteId: clientId });
      }
      if (e.type === 'nova_mensagem') {
        const previa = e.texto.length > 90 ? e.texto.slice(0, 90) + '…' : e.texto;
        if (e.de === 'mary') notify(clientId, { titulo: 'Nova mensagem da Mary', texto: previa, janela: 'solicitacoes', projetoId: pid });
        else notifyAdmins({ titulo: 'Nova mensagem de cliente', texto: title + ': ' + previa, janela: 'mensagens', projetoId: pid });
      }
      if (e.type === 'briefing_enviado') notifyAdmins({ titulo: 'Briefing enviado', texto: title, janela: 'projects', projetoId: pid });
      if (e.type === 'tarefa_cliente_feita') notifyAdmins({ titulo: 'Tarefa concluída pelo cliente', texto: `${e.name} · ${title}`, janela: 'projects', projetoId: pid });
      if (e.type === 'alinhamento_confirmado') notifyAdmins({ titulo: 'Alinhamento confirmado pelo cliente', texto: title, janela: 'projects', projetoId: pid });
    }
  }

  // ---------- Rotas ----------
  async function handle(ctx, route, id, sub) {
    const { req, res, user, url, method } = ctx;
    const ok = data => sendJson(res, 200, data);
    const needUser = () => { if (!user) fail(401, 'Sua sessão terminou. Entre novamente.'); };
    const needAdmin = () => { needUser(); if (user.role !== 'admin') fail(403, 'Acesso restrito à MA RY.'); };
    const body = () => readBody(req);

    if (route === 'financeiro') {
      needAdmin(); generate();
      if (method === 'GET' && !id) {
        const lanc = db.prepare(`SELECT l.*, u.email, u.name FROM fin_lancamentos l LEFT JOIN users u ON u.id = l.cliente_id ORDER BY l.vencimento DESC LIMIT 300`).all().map(view);
        const rec = db.prepare('SELECT r.*, u.email, u.name FROM fin_recorrencias r JOIN users u ON u.id = r.cliente_id ORDER BY r.criado DESC').all();
        const clientes = db.prepare("SELECT id, email, name FROM users WHERE role = 'client' ORDER BY email").all();
        return ok({ resumo: resumoFinanceiro(), lancamentos: lanc, recorrencias: rec, clientes });
      }
      if (id === 'recorrencia' && method === 'POST') {
        const b = await body();
        const cliente = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id || '')); if (!cliente) fail(400, 'Escolha o cliente.');
        const dia = Number(b.dia_vencimento); if (!Number.isInteger(dia) || dia < 1 || dia > 28) fail(400, 'Dia de vencimento entre 1 e 28.');
        if (!isDate(b.inicio)) fail(400, 'Informe a data de início.');
        const desc = str(b.descricao, 160) || 'Mensalidade';
        db.prepare('INSERT INTO fin_recorrencias (id, cliente_id, projeto_id, descricao, valor, dia_vencimento, inicio, fim, criado) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(newId(), cliente.id, str(b.projeto_id, 60) || null, desc, toCents(b.valor), dia, b.inicio, isDate(b.fim) ? b.fim : null, now());
        audit(db, user.id, 'financeiro_recorrencia_criada', desc); generate();
        return ok({ ok: true });
      }
      if (id === 'recorrencia' && sub && method === 'POST') { /* reservado */ }
      if (id === 'encerrar-recorrencia' && sub && method === 'POST') { db.prepare('UPDATE fin_recorrencias SET ativo = 0, fim = COALESCE(fim, ?) WHERE id = ?').run(today(), sub); db.prepare('DELETE FROM fin_lancamentos WHERE recorrencia_id = ? AND pago_em IS NULL AND vencimento > ?').run(sub, today()); /* previsões futuras deixam de existir; pagas e vencidas ficam */ audit(db, user.id, 'financeiro_recorrencia_encerrada', sub); return ok({ ok: true }); }
      if (id === 'lancamento' && method === 'POST' && !sub) {
        const b = await body();
        const tipo = b.tipo === 'despesa' ? 'despesa' : 'receber';
        if (!isDate(b.vencimento)) fail(400, 'Informe o vencimento.');
        const cliente = tipo === 'receber' ? db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id || '')) : null;
        if (tipo === 'receber' && !cliente) fail(400, 'Escolha o cliente.');
        const desc = str(b.descricao, 160); if (!desc) fail(400, 'Descreva o lançamento.');
        db.prepare('INSERT INTO fin_lancamentos (id, tipo, cliente_id, descricao, valor, vencimento, criado) VALUES (?,?,?,?,?,?,?)').run(newId(), tipo, cliente?.id || null, desc, toCents(b.valor), b.vencimento, now());
        audit(db, user.id, 'financeiro_lancamento_criado', desc);
        return ok({ ok: true });
      }
      if (id === 'lancamento' && sub && method === 'POST') {
        const l = db.prepare('SELECT * FROM fin_lancamentos WHERE id = ?').get(sub); if (!l) fail(404, 'Lançamento não encontrado.');
        const b = await readBody(req, 11 * MB);
        const f = b.multipart ? b.fields : b;
        if (f.action === 'pagar') {
          const pago = isDate(f.pago_em) ? f.pago_em : today();
          let comprovante = l.comprovante_id;
          if (b.multipart && b.files.comprovante?.data?.length) comprovante = saveUpload(db, dataDir, { kind: 'comprovante', owner: l.id, file: b.files.comprovante, allowed: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'], maxBytes: 10 * MB }).id;
          db.prepare('UPDATE fin_lancamentos SET pago_em = ?, forma = ?, comprovante_id = ? WHERE id = ?').run(pago, str(f.forma, 40), comprovante, l.id);
          if (l.cliente_id) notify(l.cliente_id, { titulo: 'Pagamento registrado', texto: l.descricao, janela: 'financeiro' });
        } else if (f.action === 'desfazer') db.prepare('UPDATE fin_lancamentos SET pago_em = NULL WHERE id = ?').run(l.id);
        else if (f.action === 'excluir') ctx.lixeira.mover({ tipo: 'lancamento', titulo: r => r.descricao || 'Lançamento', detalhe: 'R$ ' + ((l.valor || 0) / 100).toFixed(2).replace('.', ','), tabela: 'fin_lancamentos', id: l.id, por: user.id });
        else fail(400, 'Ação inválida.');
        audit(db, user.id, 'financeiro_' + f.action, l.id);
        return ok({ ok: true });
      }
    }
    if (route === 'meu-financeiro') {
      needUser(); generate();
      const items = db.prepare("SELECT id, descricao, valor, vencimento, pago_em, forma, comprovante_id FROM fin_lancamentos WHERE tipo = 'receber' AND cliente_id = ? ORDER BY vencimento DESC LIMIT 60").all(user.id).map(view);
      return ok({ items });
    }
    if (route === 'comprovante' && id) {
      needUser();
      const l = db.prepare('SELECT * FROM fin_lancamentos WHERE id = ?').get(id);
      if (!l || !l.comprovante_id || (user.role !== 'admin' && l.cliente_id !== user.id)) fail(404, 'Comprovante não encontrado.');
      const row = db.prepare('SELECT * FROM uploads WHERE id = ?').get(l.comprovante_id);
      return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
    }

    // ---------- Documentos e contratos ----------
    if (route === 'documentos') {
      needUser();
      if (method === 'GET' && !id) {
        if (user.role === 'admin') return ok({ items: db.prepare('SELECT d.*, u.email, u.name FROM documentos d JOIN users u ON u.id = d.cliente_id ORDER BY d.enviado_em DESC LIMIT 300').all(), clientes: db.prepare("SELECT id, email, name FROM users WHERE role = 'client' ORDER BY email").all(), projetos: db.prepare('SELECT id, title, client_id FROM projects WHERE sample = 0').all() });
        const projeto = url.searchParams.get('projeto');
        return ok({ items: db.prepare(`SELECT id, projeto_id, tipo, titulo, visibilidade, versao, enviado_em, visualizado_em, confirmado_em FROM documentos WHERE cliente_id = ? AND visibilidade != 'privado' AND substituido = 0 ${projeto ? 'AND projeto_id = ?' : ''} ORDER BY enviado_em DESC`).all(...(projeto ? [user.id, projeto] : [user.id])) });
      }
      if (method === 'POST' && !id) {
        needAdmin();
        const b = await readBody(req, 21 * MB);
        if (!b.multipart) fail(400, 'Envie o arquivo.');
        const f = b.fields;
        const cliente = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(f.cliente_id || '')); if (!cliente) fail(400, 'Escolha o cliente.');
        const projeto = f.projeto_id ? loadProject(db, f.projeto_id) : null;
        if (f.projeto_id && (!projeto || projeto.row.client_id !== cliente.id)) fail(400, 'Projeto não pertence a este cliente.');
        if (!DOC_TYPES.includes(f.tipo)) fail(400, 'Tipo inválido.');
        if (!DOC_VIS.includes(f.visibilidade)) fail(400, 'Visibilidade inválida.');
        const titulo = str(f.titulo, 160); if (!titulo) fail(400, 'Informe o título.');
        const anterior = f.anterior_id ? db.prepare('SELECT * FROM documentos WHERE id = ? AND cliente_id = ?').get(f.anterior_id, cliente.id) : null;
        const up = saveUpload(db, dataDir, { kind: 'documento', owner: cliente.id, file: b.files.arquivo, maxBytes: 20 * MB });
        const docId = newId();
        const pasta = /^(0[1-9]|1[01])$/.test(String(f.pasta || '')) ? f.pasta : (f.tipo === 'relatorio' ? '08' : f.tipo === 'briefing' ? '03' : '02');
        const estado = ['em_revisao', 'aprovado', 'final'].includes(f.estado) ? f.estado : 'final';
        db.prepare('INSERT INTO documentos (id, cliente_id, projeto_id, tipo, titulo, visibilidade, versao, anterior_id, upload_id, enviado_em, pasta, estado, chave) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(docId, cliente.id, projeto?.row.id || null, f.tipo, titulo, f.visibilidade, anterior ? anterior.versao + 1 : 1, anterior?.id || null, up.id, now(), pasta, estado, String(f.chave || '').replace(/[^a-z_]/g, '').slice(0, 40));
        if (anterior) db.prepare('UPDATE documentos SET substituido = 1 WHERE id = ?').run(anterior.id);
        if (f.visibilidade !== 'privado') notify(cliente.id, { titulo: (f.tipo === 'contrato' ? 'Novo contrato' : 'Novo documento') + ': ' + titulo, texto: f.visibilidade === 'confirmacao' ? 'Abra e confirme o recebimento.' : '', janela: f.tipo === 'contrato' ? 'contrato' : 'documentos', projetoId: projeto?.row.id || null });
        audit(db, user.id, 'documento_enviado', docId);
        return ok({ id: docId });
      }
      const doc = db.prepare('SELECT * FROM documentos WHERE id = ?').get(String(id));
      const mine = doc && (user.role === 'admin' || (doc.cliente_id === user.id && doc.visibilidade !== 'privado'));
      if (!mine) fail(404, 'Documento não encontrado.');
      if (sub === 'arquivo') {
        if (user.role !== 'admin' && !doc.visualizado_em) { db.prepare('UPDATE documentos SET visualizado_em = ? WHERE id = ?').run(now(), doc.id); audit(db, user.id, 'documento_visualizado', doc.id); }
        const row = db.prepare('SELECT * FROM uploads WHERE id = ?').get(doc.upload_id);
        return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
      }
      if (sub === 'confirmar' && method === 'POST') {
        if (user.role === 'admin' || doc.cliente_id !== user.id) fail(403, 'Só o cliente confirma o recebimento.');
        if (doc.visibilidade !== 'confirmacao') fail(400, 'Este documento não pede confirmação.');
        if (!doc.confirmado_em) {
          db.prepare('UPDATE documentos SET confirmado_em = ?, visualizado_em = COALESCE(visualizado_em, ?) WHERE id = ?').run(now(), now(), doc.id);
          audit(db, user.id, 'documento_recebimento_confirmado', doc.id);
          notifyAdmins({ titulo: 'Recebimento confirmado: ' + doc.titulo, texto: user.email, janela: 'documentos-admin' });
        }
        return ok({ ok: true });
      }
      if (sub === 'excluir' && method === 'POST') { needAdmin(); ctx.lixeira.mover({ tipo: 'documento', titulo: r => r.titulo || r.nome || 'Documento', tabela: 'documentos', id: doc.id, por: user.id }); audit(db, user.id, 'documento_excluido', doc.id); return ok({ ok: true }); }
    }

    // ---------- Notificações ----------
    if (route === 'notificacoes') {
      needUser();
      if (method === 'GET') return ok({ items: db.prepare('SELECT * FROM notificacoes WHERE user_id = ? ORDER BY lida, criado DESC LIMIT 40').all(user.id), naoLidas: db.prepare('SELECT COUNT(*) n FROM notificacoes WHERE user_id = ? AND lida = 0').get(user.id).n });
      if (id === 'todas') db.prepare('UPDATE notificacoes SET lida = 1 WHERE user_id = ?').run(user.id);
      else db.prepare('UPDATE notificacoes SET lida = 1 WHERE id = ? AND user_id = ?').run(String(id), user.id);
      return ok({ ok: true });
    }
    return false;
  }

  return { handle, onProjectEvents, notify, notifyAdmins, resumoFinanceiro, gerarRecorrencias: generate };
}
