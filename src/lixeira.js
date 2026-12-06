// Lixeira: tudo o que é apagado vai para cá com uma cópia dos dados (e os arquivos continuam guardados).
// Dá para restaurar ou apagar de vez. Depois de 30 dias na lixeira, o item é apagado de vez automaticamente.
// Cliente: vê o que ele mesmo apagou e as entregas que não aprovou (pediu ajuste).
import { newId, now, audit } from './db.js';
import { fail, readBody } from './http.js';
import { deleteUpload } from './storage.js';
import { loadProject, saveProject, canAccess } from './projects.js';

const DIAS = Number(process.env.LIXEIRA_DIAS || 30);
const TABELAS = new Set(['winks', 'testimonials', 'scraps', 'music', 'documentos', 'acessos', 'docs_internos', 'atendimentos', 'conhecimento', 'fin_lancamentos', 'posts', 'gallery', 'flogao_posts', 'flogao_recados', 'desafio_entradas', 'cadernos']);

export function createLixeira({ db, dataDir }) {
  db.exec(`CREATE TABLE IF NOT EXISTS lixeira (
    id TEXT PRIMARY KEY, tipo TEXT NOT NULL, titulo TEXT NOT NULL, detalhe TEXT NOT NULL DEFAULT '',
    linhas TEXT NOT NULL DEFAULT '[]', uploads TEXT NOT NULL DEFAULT '[]', extra TEXT NOT NULL DEFAULT '{}',
    dono_id TEXT, apagado_por TEXT, apagado_em TEXT NOT NULL)`);

  /** Move linhas do banco para a lixeira (guarda cópia e apaga do lugar original). Os arquivos NÃO são apagados. */
  function mover({ tipo, titulo, detalhe = '', tabela, id, extras = [], uploads = [], donoId = null, por = null, extra = {} }) {
    if (!TABELAS.has(tabela)) throw new Error('Tabela sem lixeira: ' + tabela);
    const row = db.prepare(`SELECT * FROM ${tabela} WHERE id = ?`).get(id);
    if (!row) fail(404, 'Item não encontrado.');
    if (typeof titulo === 'function') titulo = titulo(row);
    // arquivos ligados ao item (qualquer coluna *upload_id ou comprovante_id) ficam guardados junto
    uploads = [...uploads, ...Object.entries(row).filter(([k, v]) => v && /(upload_id|comprovante_id)$/.test(k)).map(([, v]) => v)];
    const linhas = [{ tabela, row }, ...extras];
    const lid = newId();
    db.exec('BEGIN');
    try {
      db.prepare('INSERT INTO lixeira (id, tipo, titulo, detalhe, linhas, uploads, extra, dono_id, apagado_por, apagado_em) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .run(lid, tipo, String(titulo || 'Sem título').slice(0, 200), String(detalhe).slice(0, 300), JSON.stringify(linhas), JSON.stringify(uploads.filter(Boolean)), JSON.stringify(extra), donoId, por, now());
      for (const l of linhas) db.prepare(`DELETE FROM ${l.tabela} WHERE id = ?`).run(l.row.id);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    audit(db, por, 'lixeira_' + tipo, lid);
    return lid;
  }

  function restaurar(item) {
    const linhas = JSON.parse(item.linhas);
    db.exec('BEGIN');
    try {
      for (const { tabela, row } of linhas) {
        if (!TABELAS.has(tabela)) throw new Error('tabela');
        if (db.prepare(`SELECT 1 FROM ${tabela} WHERE id = ?`).get(row.id)) fail(409, 'Já existe um item com esse identificador no lugar original.');
        // só colunas que ainda existem na tabela
        const cols = db.prepare(`PRAGMA table_info(${tabela})`).all().map(c => c.name).filter(c => c in row);
        db.prepare(`INSERT INTO ${tabela} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...cols.map(c => row[c]));
      }
      db.prepare('DELETE FROM lixeira WHERE id = ?').run(item.id);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  function apagarDeVez(item) {
    for (const u of JSON.parse(item.uploads)) deleteUpload(db, dataDir, u);
    db.prepare('DELETE FROM lixeira WHERE id = ?').run(item.id);
  }
  function limparAntigos() {
    const limite = new Date(Date.now() - DIAS * 864e5).toISOString();
    for (const item of db.prepare('SELECT * FROM lixeira WHERE apagado_em < ?').all(limite)) apagarDeVez(item);
  }
  limparAntigos();
  setInterval(limparAntigos, 6 * 3600e3).unref();

  // ---------- Entregas que o cliente não aprovou (ficam no projeto para a MA RY ajustar) ----------
  function naoAprovadas(user) {
    const out = [];
    for (const r of db.prepare('SELECT id FROM projects WHERE client_id = ? AND sample = 0').all(user.id)) {
      const p = loadProject(db, r.id);
      if (!p || !canAccess(user, p.row)) continue;
      for (const f of p.data.files || []) {
        if (f.delivery && f.status === 'Ajuste solicitado' && !f.lixeiraCliente?.restaurado && !f.lixeiraCliente?.apagado)
          out.push({ id: `entrega:${p.row.id}:${f.id}`, tipo: 'entrega', titulo: f.name + (f.version > 1 ? ` · v${f.version}` : ''), detalhe: `Não aprovado · ${p.data.title}${f.comment ? ' · "' + String(f.comment).slice(0, 80) + '"' : ''}`, apagado_em: f.decidedAt || f.at, abrir: `/api/file/${p.row.id}/${f.id}`, podeRestaurar: true });
      }
    }
    return out;
  }
  function marcarEntrega(user, chave, campo) {
    const [, pid, fid] = chave.split(':');
    const p = loadProject(db, pid);
    if (!p || !canAccess(user, p.row) || p.row.client_id !== user.id) fail(404, 'Item não encontrado.');
    const f = (p.data.files || []).find(x => x.id === fid && x.delivery);
    if (!f) fail(404, 'Item não encontrado.');
    f.lixeiraCliente = { ...(f.lixeiraCliente || {}), [campo]: now() };
    saveProject(db, p.row.id, p.data);
  }

  const TIPOS = { wink: 'Wink', depoimento: 'Depoimento', scrap: 'Scrap', musica: 'Música', documento: 'Documento', acesso: 'Conta/acesso', interno: 'Documento interno', atendimento: 'Conversa', conhecimento: 'Base de conhecimento', lancamento: 'Lançamento financeiro', burnbook: 'Livro do Arraso', foto: 'Foto do perfil', entrega: 'Entrega não aprovada' };
  function listar(user) {
    const admin = user.role === 'admin';
    const rows = admin ? db.prepare('SELECT * FROM lixeira ORDER BY apagado_em DESC LIMIT 500').all() : db.prepare('SELECT * FROM lixeira WHERE dono_id = ? ORDER BY apagado_em DESC LIMIT 500').all(user.id);
    const itens = rows.map(r => ({ id: r.id, tipo: r.tipo, titulo: r.titulo, detalhe: r.detalhe, apagado_em: r.apagado_em, podeRestaurar: admin || r.dono_id === user.id }));
    return [...(admin ? [] : naoAprovadas(user)), ...itens].map(i => ({ ...i, tipoNome: TIPOS[i.tipo] || i.tipo, expira: i.tipo === 'entrega' ? null : new Date(Date.parse(i.apagado_em) + DIAS * 864e5).toISOString() }));
  }
  function pegar(user, id) {
    const item = db.prepare('SELECT * FROM lixeira WHERE id = ?').get(String(id));
    if (!item || (user.role !== 'admin' && item.dono_id !== user.id)) fail(404, 'Item não encontrado na lixeira.');
    return item;
  }

  async function handle(ctx, route, id, sub) {
    if (route !== 'lixeira') return false;
    const { req, res, user } = ctx, method = req.method;
    if (!user) fail(401, 'Entre na sua conta.');
    const ok = d => { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(d)); return true; };
    if (method === 'GET') return ok({ itens: listar(user), dias: DIAS });
    if (method !== 'POST') fail(405, 'Método não permitido.');
    await readBody(req);
    if (id === 'esvaziar') {
      const rows = user.role === 'admin' ? db.prepare('SELECT * FROM lixeira').all() : db.prepare('SELECT * FROM lixeira WHERE dono_id = ?').all(user.id);
      rows.forEach(apagarDeVez);
      if (user.role !== 'admin') for (const e of naoAprovadas(user)) marcarEntrega(user, e.id, 'apagado');
      audit(db, user.id, 'lixeira_esvaziada', String(rows.length)); return ok({ ok: true, apagados: rows.length });
    }
    const chave = decodeURIComponent(String(id || ''));
    if (chave.startsWith('entrega:')) {
      if (user.role === 'admin') fail(404, 'Item não encontrado.');
      marcarEntrega(user, chave, sub === 'restaurar' ? 'restaurado' : 'apagado'); return ok({ ok: true });
    }
    const item = pegar(user, chave);
    if (sub === 'restaurar') { restaurar(item); audit(db, user.id, 'lixeira_restaurado', item.id); return ok({ ok: true }); }
    if (sub === 'apagar') { apagarDeVez(item); audit(db, user.id, 'lixeira_apagado_de_vez', item.id); return ok({ ok: true }); }
    fail(400, 'Ação inválida.');
  }
  const contagem = user => listar(user).length;
  return { mover, handle, listar, contagem };
}
