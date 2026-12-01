// Escola MA RY (The Mary City). Pergunta do lugar: "Como eu devo fazer?"
// Orientações personalizadas e feedback individual (por projeto), treinamentos (de um projeto ou para todos os clientes),
// revisão de stories e vídeos enviados pelo cliente (o envio usa a rota de arquivos do projeto, marcado "para revisão")
// e acompanhamento do progresso (passos marcados pelo cliente). A MA RY escreve e publica; o cliente só vê o que foi publicado.
import { newId, now } from './db.js';
import { fail, readBody, sendJson } from './http.js';
import { requireProject, projectView } from './projects.js';

const TIPOS = ['orientacao', 'treinamento', 'feedback'];
const str = (v, max) => String(v ?? '').trim().slice(0, max);

export function createEscola(db, { notifyAdmins } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS escola_itens (
      id TEXT PRIMARY KEY, projeto_id TEXT REFERENCES projects(id) ON DELETE CASCADE, tipo TEXT NOT NULL, titulo TEXT NOT NULL, texto TEXT NOT NULL DEFAULT '',
      link TEXT NOT NULL DEFAULT '', passos TEXT NOT NULL DEFAULT '[]', arquivo_id TEXT, publicado INTEGER NOT NULL DEFAULT 0, publicado_em TEXT, criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS escola_itens_projeto ON escola_itens(projeto_id);
    CREATE TABLE IF NOT EXISTS escola_progresso (item_id TEXT NOT NULL REFERENCES escola_itens(id) ON DELETE CASCADE, projeto_id TEXT NOT NULL, passos TEXT NOT NULL DEFAULT '[]',
      visto_em TEXT, concluido_em TEXT, PRIMARY KEY (item_id, projeto_id));
  `);
  const prog = (item, pid) => db.prepare('SELECT * FROM escola_progresso WHERE item_id = ? AND projeto_id = ?').get(item, pid);
  const salvarProg = (item, pid, campos) => {
    const p = prog(item, pid) || { passos: '[]', visto_em: null, concluido_em: null };
    const v = { ...p, ...campos };
    db.prepare('INSERT INTO escola_progresso (item_id, projeto_id, passos, visto_em, concluido_em) VALUES (?,?,?,?,?) ON CONFLICT(item_id, projeto_id) DO UPDATE SET passos = excluded.passos, visto_em = excluded.visto_em, concluido_em = excluded.concluido_em')
      .run(item, pid, v.passos, v.visto_em, v.concluido_em);
  };

  /** O que a Escola mostra para um projeto. Admin vê rascunhos; cliente só publicados. */
  function sala(p, user) {
    const admin = user.role === 'admin', pid = p.row.id;
    const files = projectView(p, user).files || [];
    const nomeArq = id => files.find(f => f.id === id);
    const itens = db.prepare(`SELECT * FROM escola_itens WHERE (projeto_id = ? OR projeto_id IS NULL) ${admin ? '' : 'AND publicado = 1'} ORDER BY tipo, COALESCE(publicado_em, criado) DESC`).all(pid).map(i => {
      const passos = JSON.parse(i.passos), pr = prog(i.id, pid), feitos = pr ? JSON.parse(pr.passos) : [];
      const a = i.arquivo_id ? nomeArq(i.arquivo_id) : null;
      return { id: i.id, tipo: i.tipo, titulo: i.titulo, texto: i.texto, link: i.link, geral: !i.projeto_id, publicado: Boolean(i.publicado), publicado_em: i.publicado_em,
        passos: passos.map((t, n) => ({ t, feito: feitos.includes(n) })), concluido_em: pr?.concluido_em || null, visto_em: pr?.visto_em || null,
        arquivo: a ? { id: a.id, nome: a.name, url: a.asset || `/api/file/${pid}/${a.id}`, mime: a.type || '' } : null };
    });
    // materiais enviados pelo cliente para revisão (stories, vídeos…) e se já têm feedback publicado
    const envios = files.filter(f => f.revisao).map(f => ({ id: f.id, nome: f.name, url: f.asset || `/api/file/${pid}/${f.id}`, mime: f.type || '', em: f.at,
      feedback: itens.some(i => i.tipo === 'feedback' && i.arquivo?.id === f.id && (i.publicado || admin)) }));
    const contaveis = itens.filter(i => i.publicado && i.tipo !== 'feedback');
    return { projeto: { id: pid, titulo: p.data.title }, admin, podeMarcar: !admin && !p.row.sample, itens, envios,
      progresso: { concluidos: contaveis.filter(i => i.concluido_em).length, total: contaveis.length } };
  }

  /** Pendências da Escola para a Academia: o que foi publicado e o cliente ainda não concluiu/viu. */
  function pendencias(p, user) {
    const s = sala(p, { ...user, role: 'client' });
    return s.itens.filter(i => (i.tipo === 'feedback' ? !i.visto_em : !i.concluido_em)).map(i => ({ id: 'escola:' + i.id, titulo: (i.tipo === 'feedback' ? 'Feedback da MA RY: ' : i.tipo === 'treinamento' ? 'Treinamento: ' : 'Orientação: ') + i.titulo,
      detalhe: i.passos.length ? `${i.passos.filter(x => x.feito).length} de ${i.passos.length} passos` : '', prazo: '', acao: { tipo: 'escola', rotulo: 'Ir à Escola' } }));
  }

  async function handle(ctx) {
    const { req, res, user, url } = ctx;
    if (!url.pathname.startsWith('/api/escola/')) return false;
    if (!user) fail(401, 'Entre na Área do Cliente.');
    const p = requireProject(db, user, decodeURIComponent(url.pathname.slice('/api/escola/'.length).split('/')[0] || ''));
    if (req.method === 'GET') { sendJson(res, 200, sala(p, user)); return true; }
    if (req.method !== 'POST') fail(405, 'Método não permitido.');
    const b = await readBody(req), admin = user.role === 'admin', pid = p.row.id;
    const item = id => db.prepare('SELECT * FROM escola_itens WHERE id = ? AND (projeto_id = ? OR projeto_id IS NULL)').get(String(id || ''), pid) || fail(404, 'Item não encontrado.');
    if (b.kind === 'salvar') { // só a MA RY
      if (!admin) fail(403, 'Só a MA RY escreve na Escola.');
      const tipo = TIPOS.includes(b.tipo) ? b.tipo : fail(400, 'Escolha o tipo.');
      const titulo = str(b.titulo, 160); if (!titulo) fail(400, 'Dê um título.');
      const link = str(b.link, 500); if (link && !/^https:\/\//i.test(link)) fail(400, 'O link precisa começar com https://');
      const files = p.data.files || [];
      if (b.arquivo_id && !files.some(f => f.id === b.arquivo_id)) fail(400, 'Arquivo não encontrado neste projeto.');
      if (tipo === 'feedback' && !b.arquivo_id && !str(b.texto, 10)) fail(400, 'Feedback precisa do material avaliado ou de um texto.');
      const passos = (Array.isArray(b.passos) ? b.passos : String(b.passos || '').split('\n')).map(x => str(x, 300)).filter(Boolean).slice(0, 30);
      const geral = tipo === 'treinamento' && Boolean(b.geral);
      const publicar = Boolean(b.publicado), at = now();
      const atual = b.id ? item(b.id) : null;
      if (atual && !atual.projeto_id && !geral && tipo === 'treinamento') fail(409, 'Treinamento para todos os clientes continua geral.');
      if (atual) db.prepare('UPDATE escola_itens SET tipo = ?, titulo = ?, texto = ?, link = ?, passos = ?, arquivo_id = ?, publicado = ?, publicado_em = COALESCE(publicado_em, ?), atualizado = ? WHERE id = ?')
        .run(tipo, titulo, str(b.texto, 6000), link, JSON.stringify(passos), b.arquivo_id || null, publicar ? 1 : 0, publicar ? at : null, at, atual.id);
      else db.prepare('INSERT INTO escola_itens (id, projeto_id, tipo, titulo, texto, link, passos, arquivo_id, publicado, publicado_em, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(newId(), geral ? null : pid, tipo, titulo, str(b.texto, 6000), link, JSON.stringify(passos), b.arquivo_id || null, publicar ? 1 : 0, publicar ? at : null, at, at);
      sendJson(res, 200, sala(p, user)); return true;
    }
    if (admin) fail(403, 'A administradora vê a Escola, mas quem marca o progresso é o cliente.');
    if (p.row.sample) fail(403, 'Projeto de demonstração.');
    const it = item(b.item); if (!it.publicado) fail(404, 'Item não encontrado.');
    if (b.kind === 'passo') {
      const passos = JSON.parse(it.passos), n = Number(b.indice); if (!Number.isInteger(n) || n < 0 || n >= passos.length) fail(400, 'Passo inválido.');
      const feitos = new Set(JSON.parse(prog(it.id, pid)?.passos || '[]')); if (b.feito) feitos.add(n); else feitos.delete(n);
      salvarProg(it.id, pid, { passos: JSON.stringify([...feitos].sort((a, c) => a - c)), visto_em: prog(it.id, pid)?.visto_em || now() });
    } else if (b.kind === 'concluir') {
      const pr = prog(it.id, pid), passos = JSON.parse(it.passos), feitos = JSON.parse(pr?.passos || '[]');
      if (passos.length && feitos.length < passos.length) fail(409, 'Marque os passos antes de concluir.');
      if (pr?.concluido_em) fail(409, 'Já concluído.');
      salvarProg(it.id, pid, { concluido_em: now(), visto_em: pr?.visto_em || now() });
      notifyAdmins?.({ titulo: 'Escola: ' + (user.name || user.email) + ' concluiu', texto: it.titulo, janela: 'projects', projetoId: pid });
    } else if (b.kind === 'visto') {
      if (!prog(it.id, pid)?.visto_em) salvarProg(it.id, pid, { visto_em: now() });
    } else fail(400, 'Ação inválida.');
    sendJson(res, 200, sala(p, user)); return true;
  }
  return { handle, pendencias, sala };
}
