// Conquistas, itens colecionáveis e missões do MA RY OS (base compartilhada por todos os apps novos).
// O catálogo fica em conteudo/conquistas.json: novas conquistas e missões entram editando o arquivo, sem programar.
// Só cria tabelas novas (nada do banco existente é alterado).
import fs from 'node:fs';
import path from 'node:path';
import { fail, readBody, sendJson } from './http.js';

const REF = /^[a-z0-9][a-z0-9-]{0,39}$/;
const hoje = () => new Date().toISOString().slice(0, 10);

export function lerCatalogo(arquivo) {
  const c = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const eventos = c.eventos || {}, itens = c.itens || {};
  for (const q of c.conquistas || []) {
    if (q.evento && !eventos[q.evento]) throw new Error(`Conquista ${q.id}: evento desconhecido ${q.evento}`);
    if (q.item && !itens[q.item]) throw new Error(`Conquista ${q.id}: item desconhecido ${q.item}`);
  }
  for (const m of c.missoes || []) for (const p of m.passos || []) if (!eventos[p.evento]) throw new Error(`Missão ${m.id}: evento desconhecido ${p.evento}`);
  return { eventos, itens, conquistas: c.conquistas || [], missoes: c.missoes || [] };
}

/** Avalia o que está destravado a partir de uma lista de eventos [{evento, ref}]. Usado no servidor; o navegador faz o mesmo. */
export function avaliar(cat, eventos, data = hoje()) {
  const conquistas = new Set(), itens = new Set(), missoes = [];
  for (const m of cat.missoes) {
    if ((m.inicio && data < m.inicio) || (m.fim && data > m.fim)) continue;
    const feitos = m.passos.map(p => eventos.some(e => e.evento === p.evento && (!p.ref || e.ref === p.ref)));
    if (feitos.every(Boolean)) { missoes.push(m.id); if (m.conquista) conquistas.add(m.conquista); if (m.item) itens.add(m.item); }
  }
  const comMissoes = missoes.length ? [...eventos, ...missoes.map(id => ({ evento: 'missao_concluida', ref: id }))] : eventos;
  const contar = ev => new Set(comMissoes.filter(e => e.evento === ev).map((e, i) => e.ref || '#' + i)).size;
  for (const q of cat.conquistas) {
    if (q.evento && contar(q.evento) >= (q.vezes || 1)) conquistas.add(q.id);
  }
  for (const q of cat.conquistas) if (conquistas.has(q.id) && q.item) itens.add(q.item);
  return { conquistas: [...conquistas], itens: [...itens], missoes };
}

export function createConquistas({ db, arquivo }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS conquistas_eventos (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      evento TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS conquistas_eventos_user ON conquistas_eventos(user_id);
    CREATE TABLE IF NOT EXISTS conquistas_obtidas (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, conquista_id TEXT NOT NULL, obtida_em TEXT NOT NULL,
      PRIMARY KEY (user_id, conquista_id));
    CREATE TABLE IF NOT EXISTS inventario (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, item_id TEXT NOT NULL, origem TEXT NOT NULL DEFAULT '', obtido_em TEXT NOT NULL,
      PRIMARY KEY (user_id, item_id));`);
  let cat = null, lidoEm = 0;
  const catalogo = () => {
    const m = fs.statSync(arquivo).mtimeMs;
    if (!cat || m !== lidoEm) { cat = lerCatalogo(arquivo); lidoEm = m; }
    return cat;
  };
  const publico = c => ({
    eventos: Object.fromEntries(Object.entries(c.eventos).map(([k, v]) => [k, { nome: v.nome, unico: !!v.unico }])),
    itens: c.itens,
    conquistas: c.conquistas.map(q => q.secreta ? { id: q.id, secreta: true, nome: '???', descricao: 'Conquista secreta.', icone: '❔', revelada: { nome: q.nome, descricao: q.descricao, icone: q.icone } } : q),
    missoes: c.missoes,
  });
  const eventosDe = uid => db.prepare('SELECT evento, ref FROM conquistas_eventos WHERE user_id = ? ORDER BY id').all(uid);
  function progresso(uid) {
    const c = catalogo();
    const obtidas = db.prepare('SELECT conquista_id AS id, obtida_em FROM conquistas_obtidas WHERE user_id = ?').all(uid);
    const itens = db.prepare('SELECT item_id AS id, origem, obtido_em FROM inventario WHERE user_id = ?').all(uid);
    const ev = eventosDe(uid);
    const missoes = c.missoes.map(m => ({ id: m.id, passos: m.passos.map(p => ev.some(e => e.evento === p.evento && (!p.ref || e.ref === p.ref))) }));
    return { conquistas: obtidas, itens, missoes };
  }
  /** Grava os eventos (lista fechada, sem repetir os "únicos") e entrega o que foi destravado agora. */
  function registrar(uid, lista) {
    const c = catalogo(), agora = new Date().toISOString();
    const ja = new Set(eventosDe(uid).map(e => e.evento + '|' + e.ref));
    const ins = db.prepare('INSERT INTO conquistas_eventos (user_id, evento, ref, criado_em) VALUES (?, ?, ?, ?)');
    for (const { evento, ref = '' } of lista) {
      if (!c.eventos[evento]) fail(400, 'Evento desconhecido.');
      if (ref && !REF.test(ref)) fail(400, 'Referência inválida.');
      const chave = evento + '|' + ref;
      if ((c.eventos[evento].unico || ref) && ja.has(chave)) continue;
      ins.run(uid, evento, ref, agora); ja.add(chave);
    }
    const r = avaliar(c, eventosDe(uid));
    const temQ = new Set(db.prepare('SELECT conquista_id FROM conquistas_obtidas WHERE user_id = ?').all(uid).map(x => x.conquista_id));
    const temI = new Set(db.prepare('SELECT item_id FROM inventario WHERE user_id = ?').all(uid).map(x => x.item_id));
    const novas = r.conquistas.filter(id => !temQ.has(id)), novosItens = r.itens.filter(id => !temI.has(id));
    for (const id of novas) db.prepare('INSERT OR IGNORE INTO conquistas_obtidas (user_id, conquista_id, obtida_em) VALUES (?, ?, ?)').run(uid, id, agora);
    for (const id of novosItens) db.prepare('INSERT OR IGNORE INTO inventario (user_id, item_id, origem, obtido_em) VALUES (?, ?, ?, ?)').run(uid, id, 'conquista', agora);
    for (const id of r.missoes) if (!ja.has('missao_concluida|' + id)) { ins.run(uid, 'missao_concluida', id, agora); ja.add('missao_concluida|' + id); }
    const porId = Object.fromEntries(c.conquistas.map(q => [q.id, q]));
    return { novas: novas.map(id => porId[id]).filter(Boolean), itens: novosItens.map(id => ({ id, ...c.itens[id] })) };
  }

  const buckets = new Map();
  const limite = (key, max, ms) => {
    const t = Date.now(), l = (buckets.get(key) || []).filter(x => t - x < ms);
    if (l.length >= max) fail(429, 'Calma! Muitos eventos seguidos.');
    l.push(t); buckets.set(key, l);
  };

  async function handle(ctx, route, id) {
    if (route !== 'conquistas') return false;
    const { req, res, user } = ctx;
    const ok = d => sendJson(res, 200, d);
    if (req.method === 'GET' && !id) return ok({ catalogo: publico(catalogo()), progresso: user ? progresso(user.id) : null });
    if (req.method === 'POST' && (id === 'evento' || id === 'sincronizar')) {
      if (!user) fail(401, 'Visitantes guardam o progresso no próprio navegador.');
      limite('cq|' + user.id, 40, 10 * 60e3);
      const b = await readBody(req, 64 * 1024);
      const lista = id === 'evento' ? [{ evento: String(b.evento || ''), ref: String(b.ref || '') }]
        : (Array.isArray(b.eventos) ? b.eventos.slice(0, 200) : []).map(e => ({ evento: String(e?.evento || ''), ref: String(e?.ref || '') }));
      return ok(registrar(user.id, lista));
    }
    fail(404, 'Não encontrado.');
  }
  return { handle, registrar, progresso, catalogo };
}

export const CATALOGO_PADRAO = root => path.join(root, 'conteudo', 'conquistas.json');
