// Cantinho das Crianças: perfil infantil (papel 'crianca') para os sobrinhos da Mary.
// - Conta criada SÓ pela administradora (usuário + senha, sem e-mail). A criança entra em /criancas.
// - Logada, a criança só enxerga /criancas, os arquivos de /assets e as rotas /api/criancas/*.
//   Qualquer outra rota de API responde 403 e qualquer outra página leva de volta a /criancas.
// - The Mary City no modo infantil: a mesma cidade (mapa, prédios, interiores), cada prédio vira uma matéria, perguntas por nível
//   de idade, estrelas e conquistas. O banco é editável pela Mary; as perguntas de matemática também são geradas
//   (e conferidas) pelo servidor, então nunca têm resposta errada.
import fs from 'node:fs';
import path from 'node:path';
import { fail, readBody, sendJson, sendHtml, redirect, sendFile } from './http.js';
import { saveUpload, uploadPath, deleteUpload, IMAGES, MB } from './storage.js';
import { createUser, createSession, sessionCookie, login, hashPassword, normalizeEmail } from './auth.js';
import { newId, now, audit } from './db.js';
import { MATERIAS, NIVEIS, bancoInicial, bancoArquivo, quiz11a14 } from './criancas-banco.js';
import { CITY_BUILDINGS, CITY_ROUTES } from './city-catalog.js';
import { JOGOS_PONTOS } from './pontos.js';
import { ocultarContato } from './contato.js';

export const DOMINIO_CRIANCA = 'criancas.ma-ry.local';
// Personalizar (os mesmos cursores e fundos do site; cores da paleta MA RY e algumas alegres)
export const CURSORES = ['pink-glitter', 'pink-fade', 'rgb-dark', 'bow-hearts', 'maple-finger', 'iori', 'cat-paw', 'stick-man', 'system'];
export const FUNDOS = ['site', 'colinas-mary', 'colinas', 'mary', 'cream', 'classic'];
export const CORES = ['#FB0790', '#B03D9F', '#E4148A', '#1F7FBF', '#2E8B57', '#F28C28', '#6A4C93', '#C8102E'];
const TEMA_PADRAO = { cursor: 'pink-glitter', fundo: 'site', cor: '#FB0790' };
export const AVATARES = ['🦊', '🐼', '🦄', '🐸', '🐱', '🐶', '🦖', '🐙', '🐯', '🐰', '🚀', '⚽'];
const ESTRELAS_POR_DIA_QUIZ = 400;
const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const hoje = () => new Date().toISOString().slice(0, 10);
const sorteio = n => Math.floor(Math.random() * n);
const embaralhar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = sorteio(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- migração: users passa a aceitar o papel 'crianca' (mesma técnica segura do papel membro) ----------
export function migrarPapelCrianca(db, dataDir) {
  const sql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()?.sql || '';
  if (!sql || sql.includes("'crianca'")) return false;
  const m = /CHECK \(role IN \(([^)]*)\)\)/.exec(sql);
  if (!m) throw new Error('Migração crianca: formato inesperado da tabela users; nada foi alterado.');
  const novo = sql.replace(m[0], `CHECK (role IN (${m[1]},'crianca'))`);
  const total = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  const pasta = path.join(dataDir, 'backups');
  // se a migração do papel membro acabou de copiar o banco neste mesmo arranque, essa cópia já serve (nada mudou desde então)
  const copiaRecente = (() => { try { return fs.readdirSync(pasta).some(n => n.startsWith('membro-') && Date.now() - fs.statSync(path.join(pasta, n)).mtimeMs < 120e3); } catch { return false; } })();
  if (total > 0 && !copiaRecente) {
    fs.mkdirSync(pasta, { recursive: true });
    const destino = path.join(pasta, 'crianca-' + Date.now().toString(36) + '.db');
    try { db.exec(`VACUUM INTO '${destino.replace(/'/g, "''")}'`); }
    catch (e) { try { fs.rmSync(destino, { force: true }); } catch {} throw new Error('Migração crianca: não foi possível fazer o backup (' + e.message + '); nada foi alterado.'); }
    if (!fs.statSync(destino).size) throw new Error('Migração crianca: backup vazio; nada foi alterado.');
  }
  db.exec('PRAGMA foreign_keys = OFF');
  try {
    db.exec('BEGIN');
    db.exec(novo.replace(/CREATE TABLE (IF NOT EXISTS )?"?users"?/, 'CREATE TABLE users_novo'));
    db.exec('INSERT INTO users_novo SELECT * FROM users');
    if (db.prepare('SELECT COUNT(*) AS n FROM users_novo').get().n !== total) throw new Error('Migração crianca: contagem diferente.');
    db.exec('DROP TABLE users');
    db.exec('ALTER TABLE users_novo RENAME TO users');
    if (db.prepare('PRAGMA foreign_key_check').all().length) throw new Error('Migração crianca: chaves estrangeiras quebradas.');
    db.exec('COMMIT');
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch {}
    throw e;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
  return true;
}

// ---------- matemática gerada: o id carrega os números e o servidor recalcula a resposta ----------
const GERADORES = {
  1: {
    soma: { gerar: () => [1 + sorteio(10), 1 + sorteio(10)], ok: ([a, b]) => a >= 1 && a <= 10 && b >= 1 && b <= 10, texto: ([a, b]) => `Quanto é ${a} + ${b}?`, resp: ([a, b]) => a + b },
    sub: { gerar: () => { const a = 5 + sorteio(16); return [a, 1 + sorteio(a)]; }, ok: ([a, b]) => a >= 5 && a <= 20 && b >= 1 && b <= a, texto: ([a, b]) => `Quanto é ${a} − ${b}?`, resp: ([a, b]) => a - b },
    dobro: { gerar: () => [1 + sorteio(10)], ok: ([a]) => a >= 1 && a <= 10, texto: ([a]) => `Qual é o dobro de ${a}?`, resp: ([a]) => a * 2 },
  },
  2: {
    mult: { gerar: () => [2 + sorteio(9), 2 + sorteio(9)], ok: ([a, b]) => a >= 2 && a <= 10 && b >= 2 && b <= 10, texto: ([a, b]) => `Quanto é ${a} × ${b}?`, resp: ([a, b]) => a * b },
    div: { gerar: () => { const b = 2 + sorteio(9), q = 2 + sorteio(9); return [b * q, b]; }, ok: ([a, b]) => b >= 2 && b <= 10 && a % b === 0 && a / b >= 2 && a / b <= 10, texto: ([a, b]) => `Quanto é ${a} ÷ ${b}?`, resp: ([a, b]) => a / b },
    soma: { gerar: () => [100 + sorteio(401), 100 + sorteio(401)], ok: ([a, b]) => a >= 100 && a <= 500 && b >= 100 && b <= 500, texto: ([a, b]) => `Quanto é ${a} + ${b}?`, resp: ([a, b]) => a + b },
  },
  3: {
    pct: { gerar: () => [[10, 20, 25, 50][sorteio(4)], 20 * (2 + sorteio(19))], ok: ([p, v]) => [10, 20, 25, 50].includes(p) && v % 20 === 0 && v >= 40 && v <= 400, texto: ([p, v]) => `Quanto é ${p}% de ${v}?`, resp: ([p, v]) => p * v / 100 },
    quad: { gerar: () => [2 + sorteio(14)], ok: ([a]) => a >= 2 && a <= 15, texto: ([a]) => `Quanto é ${a}² (${a} ao quadrado)?`, resp: ([a]) => a * a },
    expr: { gerar: () => [1 + sorteio(20), 2 + sorteio(8), 2 + sorteio(8)], ok: ([a, b, c]) => a >= 1 && a <= 20 && b >= 2 && b <= 9 && c >= 2 && c <= 9, texto: ([a, b, c]) => `Quanto é ${a} + ${b} × ${c}?`, resp: ([a, b, c]) => a + b * c },
  },
};
function alternativas(certa) {
  const set = new Set([certa]);
  for (const d of embaralhar([1, -1, 2, -2, 10, -10, 3, 5])) { if (set.size >= 4) break; const v = certa + d; if (v >= 0) set.add(v); }
  while (set.size < 4) set.add(certa + set.size * 7);
  return embaralhar([...set].map(String));
}
export function perguntaGerada(nivel) {
  const tipos = Object.keys(GERADORES[nivel]); const tipo = tipos[sorteio(tipos.length)];
  const g = GERADORES[nivel][tipo]; const p = g.gerar();
  return { id: `gen.${nivel}.${tipo}.${p.join('.')}`, materia: 'matematica', nivel, enunciado: g.texto(p), opcoes: alternativas(g.resp(p)) };
}
/** Confere uma pergunta gerada pelo id. Devolve { nivel, enunciado, certa, explicacao } ou null se o id não for válido. */
export function conferirGerada(id) {
  const m = /^gen\.([123])\.([a-z]+)\.(\d{1,4}(?:\.\d{1,4}){0,2})$/.exec(String(id || ''));
  if (!m) return null;
  const nivel = Number(m[1]), g = GERADORES[nivel][m[2]]; if (!g) return null;
  const p = m[3].split('.').map(Number); if (!g.ok(p)) return null;
  const certa = String(g.resp(p));
  return { nivel, enunciado: g.texto(p), certa, explicacao: `${g.texto(p).replace(/^Quanto é |\?$/g, '').replace('Qual é o dobro de ', 'O dobro de ')} = ${certa}.` };
}

// ---------- conquistas (calculadas a partir das respostas; nada fica "preso" numa tabela) ----------
function conquistasDe(stats) {
  const lista = [
    { id: 'primeira', emoji: '🌟', nome: 'Primeira resposta certa', desc: 'Acerte uma pergunta na The Mary City.', ganha: stats.acertos >= 1 },
    { id: 'sequencia5', emoji: '🔥', nome: 'Pegando fogo', desc: 'Acerte 5 perguntas seguidas.', ganha: stats.melhorSequencia >= 5 },
    { id: 'sequencia10', emoji: '⚡', nome: 'Imparável', desc: 'Acerte 10 perguntas seguidas.', ganha: stats.melhorSequencia >= 10 },
    { id: 'explorador', emoji: '🗺️', nome: 'Explorador(a) da cidade', desc: 'Acerte pelo menos uma pergunta em cada lugar da cidade.', ganha: MATERIAS.every(m => (stats.porMateria[m.id]?.acertos || 0) >= 1) },
    ...MATERIAS.map(m => ({ id: 'craque-' + m.id, emoji: m.emoji, nome: 'Craque de ' + m.nome, desc: `Acerte 10 perguntas diferentes em ${m.nome}.`, ganha: (stats.porMateria[m.id]?.distintas || 0) >= 10 })),
    { id: 'estrelas100', emoji: '💯', nome: '100 estrelas', desc: 'Junte 100 estrelas.', ganha: stats.estrelas >= 100 },
    { id: 'estrelas500', emoji: '🏆', nome: '500 estrelas', desc: 'Junte 500 estrelas.', ganha: stats.estrelas >= 500 },
    { id: 'jogador', emoji: '🎮', nome: 'Rei/Rainha dos jogos', desc: 'Ganhe estrelas em 3 jogos diferentes.', ganha: stats.jogosDiferentes >= 3 },
  ];
  return lista;
}

export function createCriancas({ db, dataDir, push = null }) {
  let ativo = true;
  try { migrarPapelCrianca(db, dataDir); } catch (e) { ativo = false; console.error(e.message); }
  db.exec(`
    CREATE TABLE IF NOT EXISTS criancas_perfis (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, usuario TEXT UNIQUE NOT NULL,
      nivel INTEGER NOT NULL DEFAULT 1, avatar TEXT NOT NULL DEFAULT '🦊', ativo INTEGER NOT NULL DEFAULT 1, ultimo_acesso TEXT, criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS criancas_perguntas (id TEXT PRIMARY KEY, materia TEXT NOT NULL, nivel INTEGER NOT NULL, enunciado TEXT NOT NULL,
      opcoes TEXT NOT NULL, correta INTEGER NOT NULL, explicacao TEXT NOT NULL DEFAULT '', fonte TEXT NOT NULL DEFAULT '',
      ativo INTEGER NOT NULL DEFAULT 1, origem TEXT NOT NULL DEFAULT 'banco', editado INTEGER NOT NULL DEFAULT 0, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS criancas_respostas (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      pergunta_id TEXT NOT NULL, materia TEXT NOT NULL, acertou INTEGER NOT NULL, estrelas INTEGER NOT NULL DEFAULT 0, criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS criancas_jogos (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      jogo TEXT NOT NULL, estrelas INTEGER NOT NULL, criado_em TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS criancas_respostas_user ON criancas_respostas(user_id, criado_em);
    CREATE INDEX IF NOT EXISTS criancas_jogos_user ON criancas_jogos(user_id, criado_em);
    CREATE INDEX IF NOT EXISTS criancas_perguntas_mn ON criancas_perguntas(materia, nivel, ativo);
    CREATE TABLE IF NOT EXISTS criancas_chat (n INTEGER PRIMARY KEY AUTOINCREMENT, de TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      para TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, texto TEXT NOT NULL DEFAULT '', original TEXT NOT NULL DEFAULT '', chamar INTEGER NOT NULL DEFAULT 0,
      lida INTEGER NOT NULL DEFAULT 0, criado_em TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS criancas_chat_par ON criancas_chat(de, para, n);
    CREATE INDEX IF NOT EXISTS criancas_chat_para ON criancas_chat(para, lida);
    CREATE TABLE IF NOT EXISTS criancas_contatos (a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY (a, b));
    CREATE TABLE IF NOT EXISTS criancas_adultos (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS criancas_bp_status (chave TEXT PRIMARY KEY, status TEXT NOT NULL DEFAULT 'disponivel', recado TEXT NOT NULL DEFAULT '', atualizado TEXT NOT NULL);`);
  // perfil no estilo do site (sobre mim, gosto de), personalização e presença no chat
  { const cols = db.prepare('PRAGMA table_info(criancas_perfis)').all().map(c => c.name);
    for (const [c, def] of [['sobre', "TEXT NOT NULL DEFAULT ''"], ['gosto', "TEXT NOT NULL DEFAULT ''"], ['tema', "TEXT NOT NULL DEFAULT '{}'"], ['visto_em', 'TEXT'], ['foto', 'TEXT']])
      if (!cols.includes(c)) db.exec(`ALTER TABLE criancas_perfis ADD COLUMN ${c} ${def}`); }
  { const cols = db.prepare('PRAGMA table_info(criancas_chat)').all().map(c => c.name);
    if (!cols.includes('wink')) db.exec("ALTER TABLE criancas_chat ADD COLUMN wink TEXT"); }
  // banco inicial: entra o que falta; o que a Mary nunca editou acompanha correções do código
  {
    const ins = db.prepare("INSERT INTO criancas_perguntas (id, materia, nivel, enunciado, opcoes, correta, explicacao, fonte, origem, atualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'banco', ?)");
    const upd = db.prepare('UPDATE criancas_perguntas SET enunciado = ?, opcoes = ?, correta = ?, explicacao = ?, fonte = ?, atualizado = ? WHERE id = ? AND editado = 0');
    const get = db.prepare('SELECT enunciado, opcoes, correta, explicacao, fonte, editado FROM criancas_perguntas WHERE id = ?');
    const doArquivo = bancoArquivo(path.join(import.meta.dirname, '..', 'conteudo', 'criancas'));
    const quizNovo = quiz11a14(path.join(import.meta.dirname, '..', 'conteudo', 'criancas'));
    for (const q of [...bancoInicial(), ...doArquivo, ...quizNovo]) {
      const atual = get.get(q.id), op = JSON.stringify(q.opcoes);
      if (!atual) ins.run(q.id, q.materia, q.nivel, q.enunciado, op, q.correta, q.explicacao, q.fonte, now());
      else if (!atual.editado && (atual.enunciado !== q.enunciado || atual.opcoes !== op || atual.correta !== q.correta || atual.explicacao !== q.explicacao || atual.fonte !== q.fonte)) upd.run(q.enunciado, op, q.correta, q.explicacao, q.fonte, now(), q.id);
    }
    // uma vez só: o banco da Mary substitui as perguntas antigas das mesmas matérias (as que ela editou ou criou ficam)
    db.exec("CREATE TABLE IF NOT EXISTS criancas_config (chave TEXT PRIMARY KEY, valor TEXT NOT NULL)");
    if (doArquivo.length && !db.prepare("SELECT 1 FROM criancas_config WHERE chave = 'banco1600'").get()) {
      const materias = [...new Set(doArquivo.map(q => q.materia))];
      db.prepare(`UPDATE criancas_perguntas SET ativo = 0, atualizado = ? WHERE origem = 'banco' AND editado = 0 AND id NOT LIKE 'arq.%' AND id NOT LIKE 'arq2.%' AND materia IN (${materias.map(() => '?').join(',')})`).run(now(), ...materias);
      db.prepare("INSERT INTO criancas_config (chave, valor) VALUES ('banco1600', ?)").run(now());
    }
  }
  const perfil = uid => db.prepare('SELECT p.*, u.name AS nome FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE p.user_id = ?').get(uid);
  const materiaValida = m => MATERIAS.some(x => x.id === m);
  // bate-papo: a "Tia Mary" é a administradora (a primeira conta admin recebe; qualquer admin lê e responde)
  const TIA = 'tia-mary';
  const adminIds = () => db.prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY created_at").all().map(r => r.id);
  let adminVistoEm = 0;
  const sinais = new Map(); // chave de quem recebe → sinais de chamada pendentes (só na memória)
  const servidoresIce = () => {
    const lista = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
    if (process.env.TURN_URL) lista.push({ urls: process.env.TURN_URL.split(',').map(x => x.trim()).filter(Boolean), username: process.env.TURN_USER || '', credential: process.env.TURN_PASS || '' });
    return lista;
  };
  const vistoEm = new Map(); // presença no bate-papo de quem não é criança (Mary = 'tia-mary', adultos = id)
  // amizades autorizadas pela Mary (guardadas nos dois sentidos)
  const autorizados = uid => new Set(db.prepare('SELECT b FROM criancas_contatos WHERE a = ?').all(uid).map(r => r.b));
  const fotoUrl = pf => pf?.foto ? `/api/criancas/foto/${pf.usuario}?v=${String(pf.foto).slice(0, 8)}` : null;
  // prédios e mapa: os mesmos da The Mary City (lidos do banco da cidade quando a Mary reposicionou algo; só leitura).
  // Imagens enviadas pela Mary ficam atrás da permissão do projeto, então aqui vale a imagem padrão do prédio.
  const arquivo = (v, padrao) => v && !String(v).startsWith('upload:') ? (String(v).startsWith('/assets/city/') ? v : '/assets/city/' + v) : '/assets/city/' + padrao;
  function prediosDaCidade() {
    const out = {};
    for (const b of CITY_BUILDINGS) out[b.id] = { name: b.name, x: b.x, y: b.y, w: b.w, h: b.h, entrance: b.entrance, route: CITY_ROUTES[b.id] || [], interiorUrl: '/assets/city/' + b.interior };
    try {
      for (const r of db.prepare('SELECT id, name, x, y, w, h, entrance_json, route_json, interior FROM city_buildings').all()) {
        if (!out[r.id]) continue;
        const ent = JSON.parse(r.entrance_json || 'null'), rota = JSON.parse(r.route_json || '[]');
        Object.assign(out[r.id], { name: r.name || out[r.id].name, x: r.x, y: r.y, w: r.w, h: r.h, entrance: Array.isArray(ent) ? ent : out[r.id].entrance, route: Array.isArray(rota) && rota.length ? rota : out[r.id].route, interiorUrl: arquivo(r.interior, CITY_BUILDINGS.find(b => b.id === r.id).interior) });
      }
    } catch { /* banco sem a cidade ainda: usa o catálogo */ }
    return out;
  }
  function mapaDaCidade() {
    let v = null; try { v = db.prepare("SELECT value FROM city_settings WHERE key='map'").get()?.value; } catch {}
    return arquivo(v, 'mapa-v1.webp');
  }

  function estatisticas(uid) {
    const resp = db.prepare('SELECT pergunta_id, materia, acertou, estrelas FROM criancas_respostas WHERE user_id = ? ORDER BY criado_em, rowid').all(uid);
    const porMateria = {}; let acertos = 0, seq = 0, melhorSequencia = 0, estrelasQuiz = 0;
    for (const r of resp) {
      const pm = porMateria[r.materia] ||= { acertos: 0, respondidas: 0, distintas: 0, _ids: new Set() };
      pm.respondidas++; estrelasQuiz += r.estrelas;
      if (r.acertou) { acertos++; pm.acertos++; if (!pm._ids.has(r.pergunta_id)) { pm._ids.add(r.pergunta_id); pm.distintas++; } seq++; melhorSequencia = Math.max(melhorSequencia, seq); }
      else seq = 0;
    }
    for (const pm of Object.values(porMateria)) delete pm._ids;
    const jogos = db.prepare('SELECT jogo, SUM(estrelas) s FROM criancas_jogos WHERE user_id = ? GROUP BY jogo').all(uid);
    const estrelasJogos = jogos.reduce((t, j) => t + j.s, 0);
    return { acertos, respondidas: resp.length, melhorSequencia, sequenciaAtual: seq, porMateria, estrelas: estrelasQuiz + estrelasJogos, estrelasJogos, jogosDiferentes: jogos.filter(j => j.s > 0).length };
  }
  const ganhas = uid => new Set(conquistasDe(estatisticas(uid)).filter(c => c.ganha).map(c => c.id));

  // Sorteio sem repetição: a criança nunca recebe de novo uma pergunta que já respondeu (certa ou errada).
  // Ordem: o nível dela; acabando, os níveis abaixo; depois os de cima. Acabou tudo: avisa que ela respondeu todas.
  // A matemática gerada na hora só entra se a matéria não tiver nenhuma pergunta no banco.
  function sortearPergunta(uid, materia, nivel) {
    const ativas = db.prepare('SELECT id, materia, nivel, enunciado, opcoes FROM criancas_perguntas WHERE materia = ? AND ativo = 1').all(materia);
    if (!ativas.length) return materia === 'matematica' ? perguntaGerada(nivel) : null;
    const respondidas = new Set(uid ? db.prepare('SELECT DISTINCT pergunta_id FROM criancas_respostas WHERE user_id = ? AND materia = ?').all(uid, materia).map(r => r.pergunta_id) : []);
    // a mesma pergunta não volta nem com outro id (ex.: igual no texto e nas alternativas)
    const chave = q => q.enunciado.toLowerCase() + '|' + [...JSON.parse(q.opcoes)].sort().join('|');
    const chavesRespondidas = new Set(ativas.filter(q => respondidas.has(q.id)).map(chave));
    const livres = ativas.filter(q => !respondidas.has(q.id) && !chavesRespondidas.has(chave(q)));
    const ordem = [nivel, ...[1, 2, 3].filter(n => n < nivel).reverse(), ...[1, 2, 3].filter(n => n > nivel)];
    for (const n of ordem) {
      const pool = livres.filter(q => q.nivel === n);
      if (pool.length) { const q = pool[sorteio(pool.length)]; return { id: q.id, materia: q.materia, nivel: q.nivel, enunciado: q.enunciado, opcoes: embaralhar(JSON.parse(q.opcoes)) }; }
    }
    return { acabou: true, total: ativas.length };
  }

  /** Chamado pelo servidor para toda requisição de uma conta 'crianca': prende a criança dentro do Cantinho. */
  function bloquear(ctx) {
    const { url, res, req } = ctx, p = url.pathname;
    const leitura = !req || ['GET', 'HEAD'].includes(req.method);
    if (leitura && (p === '/api/winks' || p.startsWith('/api/winks/') || p.startsWith('/winks/swf/'))) return false;
    if (p.startsWith('/api/')) {
      if (p === '/api/criancas' || p.startsWith('/api/criancas/') || p === '/api/music' || p.startsWith('/api/push/')) return false;
      fail(403, 'Esta conta é do Cantinho das Crianças. 🧸');
    }
    if (p === '/criancas' || p === '/criancas/cidade' || p.startsWith('/musicas/arquivo/') || p === '/sair' || p.startsWith('/assets/') || p === '/favicon.ico' || p === '/manifest.webmanifest') return false;
    redirect(res, '/criancas');
    return true;
  }

  async function handle(ctx) {
    const { req, res, user, url, ip, secure } = ctx;
    const p = url.pathname;
    if (p === '/criancas' && ['GET', 'HEAD'].includes(req.method)) {
      const views = path.join(import.meta.dirname, '..', 'views');
      let html = fs.readFileSync(path.join(views, 'criancas.html'), 'utf8');
      // o player vem do shell do site (mesmo HTML e mesmo script), para os dois nunca ficarem diferentes
      const shell = fs.readFileSync(path.join(views, 'shell.html'), 'utf8');
      const ini = shell.indexOf('<section id="mini-player"'), fimTag = '<script src="/assets/ares.js"></script>', fim = shell.indexOf(fimTag);
      if (ini > 0 && fim > ini) html = html.replace('</body>', shell.slice(ini, fim + fimTag.length) + '</body>');
      return sendHtml(res, 200, html);
    }
    // a mesma The Mary City, no modo infantil (só a criança e a administradora; abre numa janela do Cantinho)
    if (p === '/criancas/cidade' && ['GET', 'HEAD'].includes(req.method)) {
      if (!(user?.role === 'crianca' && perfil(user.id)?.ativo) && user?.role !== 'admin') { redirect(res, '/criancas'); return true; }
      res.setHeader('X-Frame-Options', 'SAMEORIGIN');
      const csp = String(res.getHeader('Content-Security-Policy') || '');
      if (csp) res.setHeader('Content-Security-Policy', csp.includes('frame-ancestors') ? csp.replace(/frame-ancestors [^;]*/, "frame-ancestors 'self'") : csp + "; frame-ancestors 'self'");
      return sendHtml(res, 200, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>The Mary City · Cantinho das Crianças</title><link rel="icon" href="/assets/city/mary-city-icone.png" type="image/png">
    <link rel="stylesheet" href="/assets/city/city.css"><link rel="stylesheet" href="/assets/city/city-perguntas.css"><link rel="stylesheet" href="/assets/city/city-kids.css"></head>
    <body${url.searchParams.get('janela') === '1' ? ' class="city-embed"' : ''}><div id="city-app" data-kids="1"${url.searchParams.get('janela') === '1' ? ' data-embed="1"' : ''}><p class="city-loading" role="status">Abrindo The Mary City…</p></div>
    <script src="/assets/sons-jogos.js" defer></script><script src="/assets/city/city-kids.js" defer></script></body></html>`, { 'Cache-Control': 'no-store' });
    }
    if (!(p === '/api/criancas' || p.startsWith('/api/criancas/'))) return false;
    const [, a, b, c] = p.slice(5).split('/'); // criancas/<a>/<b>/<c>
    const m = req.method, ok = d => sendJson(res, 200, d);
    const isAdmin = user?.role === 'admin';
    const crianca = user?.role === 'crianca' ? perfil(user.id) : null;
    if (crianca && !crianca.ativo) fail(403, 'Sua conta está descansando. Peça para a tia Mary liberar. 💗');
    const precisaJogador = () => { if (!crianca && !isAdmin) fail(401, 'Entre com seu usuário e senha.'); };
    const precisaAdmin = () => { if (!isAdmin) fail(user ? 403 : 401, 'Acesso restrito à MA RY.'); };

    // ---------- entrar (criança) ----------
    if (a === 'entrar' && m === 'POST') {
      if (!ativo) fail(503, 'O Cantinho das Crianças está temporariamente indisponível.');
      const body = await readBody(req, 4 * 1024);
      const usuario = String(body.usuario || '').trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,20}$/.test(usuario)) fail(401, 'Usuário ou senha incorretos.');
      let u;
      try { u = login(db, `${usuario}@${DOMINIO_CRIANCA}`, body.senha, ip); }
      catch (e) { if (e.status === 401) fail(401, 'Usuário ou senha incorretos.'); throw e; }
      const pf = u.role === 'crianca' && perfil(u.id);
      if (!pf) fail(401, 'Usuário ou senha incorretos.');
      if (!pf.ativo) fail(403, 'Sua conta está descansando. Peça para a tia Mary liberar. 💗');
      db.prepare('UPDATE criancas_perfis SET ultimo_acesso = ? WHERE user_id = ?').run(now(), u.id);
      const s = createSession(db, u.id);
      res.setHeader('Set-Cookie', sessionCookie(s.token, s.expires, secure));
      return ok({ ok: true });
    }

    // ---------- conta da criança ----------
    const tema = pf => { let t = {}; try { t = JSON.parse(pf?.tema || '{}'); } catch {} return { ...TEMA_PADRAO, ...t }; };
    const contaDe = pf => ({ chave: pf.user_id, nome: pf.nome, usuario: pf.usuario, nivel: pf.nivel, faixa: NIVEIS[pf.nivel], avatar: pf.avatar, foto: fotoUrl(pf), sobre: pf.sobre || '', gosto: pf.gosto || '', tema: tema(pf) });
    if (crianca) db.prepare('UPDATE criancas_perfis SET visto_em = ? WHERE user_id = ?').run(now(), user.id);
    if (a === 'eu' && m === 'GET') {
      const opcoes = { avatares: AVATARES, cursores: CURSORES, fundos: FUNDOS, cores: CORES };
      if (crianca) return ok({ conta: contaDe(crianca), ...opcoes, previa: false });
      if (isAdmin) return ok({ conta: { nome: user.name || 'Mary', usuario: 'admin', nivel: 1, faixa: NIVEIS[1], avatar: '👑', foto: '/assets/mary-cabeca.webp', sobre: '', gosto: '', tema: { ...TEMA_PADRAO } }, ...opcoes, previa: true });
      return ok({ conta: null });
    }
    if (a === 'eu' && m === 'POST') {
      if (!crianca) fail(403, 'Só a conta da criança muda o próprio perfil.');
      const body = await readBody(req, 8 * 1024);
      if (body.avatar !== undefined) { if (!AVATARES.includes(body.avatar)) fail(400, 'Avatar inválido.'); db.prepare('UPDATE criancas_perfis SET avatar = ? WHERE user_id = ?').run(body.avatar, user.id); }
      // texto do perfil: sem links, telefones, e-mails nem @ (o contato vira "🔒 contato oculto")
      if (body.sobre !== undefined) db.prepare('UPDATE criancas_perfis SET sobre = ? WHERE user_id = ?').run(ocultarContato(String(body.sobre).trim().slice(0, 300)), user.id);
      if (body.gosto !== undefined) db.prepare('UPDATE criancas_perfis SET gosto = ? WHERE user_id = ?').run(ocultarContato(String(body.gosto).trim().slice(0, 200)), user.id);
      if (body.tema !== undefined) {
        const t = tema(crianca), n = body.tema || {};
        if (n.cursor !== undefined) { if (!CURSORES.includes(n.cursor)) fail(400, 'Cursor inválido.'); t.cursor = n.cursor; }
        if (n.fundo !== undefined) { if (!FUNDOS.includes(n.fundo)) fail(400, 'Fundo inválido.'); t.fundo = n.fundo; }
        if (n.cor !== undefined) { if (!CORES.includes(n.cor)) fail(400, 'Cor inválida.'); t.cor = n.cor; }
        db.prepare('UPDATE criancas_perfis SET tema = ? WHERE user_id = ?').run(JSON.stringify(t), user.id);
      }
      return ok({ conta: contaDe(perfil(user.id)) });
    }

    // ---------- foto da criança (só ela, os amigos autorizados e a Mary veem) ----------
    if (a === 'foto' && !b && m === 'POST') {
      if (!crianca) fail(403, 'Só a conta da criança muda a própria foto.');
      const body = await readBody(req, 4 * MB);
      if (body.remover === true || body.fields?.remover === '1') {
        if (crianca.foto) deleteUpload(db, dataDir, crianca.foto);
        db.prepare('UPDATE criancas_perfis SET foto = NULL WHERE user_id = ?').run(user.id);
      } else {
        const up = saveUpload(db, dataDir, { kind: 'crianca_foto', owner: user.id, file: body.files?.foto, allowed: IMAGES, maxBytes: 3 * MB });
        if (crianca.foto) deleteUpload(db, dataDir, crianca.foto);
        db.prepare('UPDATE criancas_perfis SET foto = ? WHERE user_id = ?').run(up.id, user.id);
      }
      return ok({ conta: contaDe(perfil(user.id)) });
    }
    if (a === 'foto' && b && m === 'GET') {
      const pf = db.prepare("SELECT p.* FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE p.usuario = ? AND u.role = 'crianca'").get(String(b).toLowerCase());
      const pode = pf && (isAdmin || crianca?.user_id === pf.user_id || (user && autorizados(user.id).has(pf.user_id)));
      const row = pode && pf.foto && db.prepare("SELECT * FROM uploads WHERE id = ? AND kind = 'crianca_foto'").get(pf.foto);
      if (!row) fail(404, 'Foto não encontrada.');
      return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
    }

    // ---------- perfis e amigos: só entre as crianças que a Mary autorizou ----------
    const online = pf => Boolean(pf.visto_em && Date.now() - Date.parse(pf.visto_em) < 70e3);
    const perfilPorUsuario = usu => db.prepare("SELECT p.*, u.name AS nome FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE p.usuario = ? AND u.role = 'crianca' AND p.ativo = 1").get(String(usu || '').toLowerCase());
    // amigos de uma criança = os que a Mary autorizou; na prévia da Mary (uid vazio), todas as crianças
    const amigosDe = uid => db.prepare("SELECT p.*, u.name AS nome FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE u.role = 'crianca' AND p.ativo = 1 AND p.user_id != ? ORDER BY u.name").all(uid || '')
      .filter(pf => !uid || autorizados(uid).has(pf.user_id));
    const resumo = pf => ({ usuario: pf.usuario, nome: pf.nome, avatar: pf.avatar, foto: fotoUrl(pf), cor: tema(pf).cor });
    if (a === 'amigos' && m === 'GET') {
      precisaJogador();
      if (!crianca) return ok({ amigos: amigosDe('').map(pf => ({ ...resumo(pf), online: online(pf), naoLidas: 0 })) });
      const nao = Object.fromEntries(db.prepare('SELECT de, COUNT(*) n FROM criancas_chat WHERE para = ? AND lida = 0 GROUP BY de').all(user.id).map(r => [r.de, r.n]));
      const admins = adminIds(), daTia = admins.reduce((t, id) => t + (nao[id] || 0), 0);
      const tia = { usuario: TIA, nome: 'Tia Mary', avatar: '👑', foto: '/assets/mary-cabeca.webp', cor: '#FB0790', online: Date.now() - Math.max(adminVistoEm, vistoEm.get(TIA) || 0) < 70e3, naoLidas: daTia, tia: true };
      return ok({ amigos: [tia, ...amigosDe(user.id).map(pf => ({ ...resumo(pf), online: online(pf), naoLidas: nao[pf.user_id] || 0 }))] });
    }
    if (a === 'perfil' && b && m === 'GET') {
      precisaJogador();
      const pf = perfilPorUsuario(b);
      const pode = pf && (isAdmin || crianca.user_id === pf.user_id || autorizados(crianca.user_id).has(pf.user_id));
      if (!pode) fail(404, 'Perfil não encontrado.');
      const stt = estatisticas(pf.user_id);
      return ok({ perfil: { ...contaDe(pf), online: online(pf), eu: crianca?.user_id === pf.user_id, estrelas: stt.estrelas, acertos: stt.acertos,
        conquistas: conquistasDe(stt).filter(x => x.ganha).map(({ id, emoji, nome }) => ({ id, emoji, nome })),
        materias: MATERIAS.map(mt => ({ id: mt.id, nome: mt.nome, emoji: mt.emoji, acertos: stt.porMateria[mt.id]?.acertos || 0 })) },
        amigos: amigosDe(pf.user_id).map(resumo) });
    }

    // ---------- bate-papo ao vivo: com a Tia Mary e com os amigos autorizados (a Mary acompanha tudo) ----------
    const mensagemNova = async (de, para) => {
      const body = await readBody(req, 4 * 1024);
      const ultimos = db.prepare('SELECT COUNT(*) n FROM criancas_chat WHERE de = ? AND criado_em > ?').get(de, new Date(Date.now() - 60e3).toISOString()).n;
      if (ultimos >= 20) fail(429, 'Calma! Muitas mensagens seguidas. Espere um pouquinho. 🙂');
      const original = String(body.texto || '').replace(/\s+/g, ' ').trim().slice(0, 500);
      const chamar = body.chamar === true;
      let wink = null;
      if (body.wink) { try { wink = db.prepare("SELECT id FROM winks WHERE id = ? AND ativo = 1").get(String(body.wink))?.id || null; } catch {} if (!wink) fail(400, 'Wink não encontrado.'); }
      if (!original && !chamar && !wink) fail(400, 'Escreva uma mensagem.');
      // a criança não manda contatos (telefone, e-mail, link, @); a Mary pode
      const texto = isAdmin ? original : ocultarContato(original);
      const r = db.prepare('INSERT INTO criancas_chat (de, para, texto, original, chamar, wink, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)').run(de, para, texto, original, chamar ? 1 : 0, wink, now());
      // aviso no celular de quem recebe (se a Mary recebe, avisa todas as contas de administração)
      if (push) {
        const admins = adminIds(), paraMary = admins.includes(para);
        const nome = isAdmin ? 'Tia Mary' : (crianca?.nome || user.name || 'Bate-papo');
        const paraCrianca = !paraMary && db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'crianca'").get(para);
        push.notificar(paraMary ? admins : [para], { titulo: '💬 ' + nome, texto: texto || (wink ? '😉 mandou um wink' : '📳 chamou sua atenção'), url: paraCrianca ? '/criancas' : '/cliente', tag: 'bp-' + de }).catch(() => {});
      }
      return Number(r.lastInsertRowid);
    };
    const conversaComTia = (kid, depois) => {
      const ids = adminIds(); if (!ids.length) return [];
      const q = ids.map(() => '?').join(',');
      return db.prepare(`SELECT n, de, texto, chamar, wink, criado_em FROM criancas_chat WHERE ((de = ? AND para IN (${q})) OR (para = ? AND de IN (${q}))) AND n > ? ORDER BY n DESC LIMIT 100`).all(kid, ...ids, kid, ...ids, depois).reverse();
    };
    if (a === 'chat' && b) {
      if (!crianca) fail(403, 'O bate-papo é das contas de criança. A Mary responde pela Central.');
      const depois = Math.max(0, Number(url.searchParams.get('depois')) || 0);
      if (b === TIA) {
        if (m === 'POST') { const ids = adminIds(); if (!ids.length) fail(503, 'A tia Mary ainda não tem conta.'); return ok({ n: await mensagemNova(user.id, ids[0]) }); }
        const msgs = conversaComTia(user.id, depois);
        const ids = adminIds(); if (ids.length) db.prepare(`UPDATE criancas_chat SET lida = 1 WHERE para = ? AND lida = 0 AND de IN (${ids.map(() => '?').join(',')})`).run(user.id, ...ids);
        return ok({ amigo: { usuario: TIA, nome: 'Tia Mary', foto: '/assets/mary-cabeca.webp', online: Date.now() - Math.max(adminVistoEm, vistoEm.get(TIA) || 0) < 70e3 }, mensagens: msgs.map(x => ({ n: x.n, meu: x.de === user.id, texto: x.texto, chamar: Boolean(x.chamar), wink: x.wink || null, em: x.criado_em })) });
      }
      const outro = perfilPorUsuario(b);
      if (!outro || outro.user_id === user.id || !autorizados(user.id).has(outro.user_id)) fail(404, 'Esse amigo ainda não está liberado. Peça para a tia Mary. 💗');
      if (m === 'POST') return ok({ n: await mensagemNova(user.id, outro.user_id) });
      const msgs = db.prepare('SELECT n, de, texto, chamar, wink, criado_em FROM criancas_chat WHERE ((de = ? AND para = ?) OR (de = ? AND para = ?)) AND n > ? ORDER BY n DESC LIMIT 100').all(user.id, outro.user_id, outro.user_id, user.id, depois).reverse();
      db.prepare('UPDATE criancas_chat SET lida = 1 WHERE de = ? AND para = ? AND lida = 0').run(outro.user_id, user.id);
      return ok({ amigo: { ...resumo(outro), online: online(outro) }, mensagens: msgs.map(x => ({ n: x.n, meu: x.de === user.id, texto: x.texto, chamar: Boolean(x.chamar), wink: x.wink || null, em: x.criado_em })) });
    }

    // ---------- bate-papo (mesma janela para todos): crianças, a Tia Mary e os adultos que ela liberar ----------
    if (a === 'conversas') {
      const eAdulto = !crianca && !isAdmin && user && db.prepare('SELECT 1 FROM criancas_adultos WHERE user_id = ?').get(user.id);
      if (!crianca && !isAdmin && !eAdulto) { if (!b && m === 'GET') return ok({ participa: false }); fail(403, 'O bate-papo é só para quem a Mary convidou.'); }
      const admins = adminIds(), eu = user.id;
      vistoEm.set(isAdmin ? TIA : eu, Date.now());
      const visto = id => { const pf = perfil(id); if (pf) return online(pf); return Date.now() - (vistoEm.get(id) || 0) < 70e3; };
      const STATUS = ['disponivel', 'ocupado', 'ausente', 'invisivel'];
      const lerStatus = k => db.prepare('SELECT status, recado FROM criancas_bp_status WHERE chave = ?').get(k) || { status: 'disponivel', recado: '' };
      // quem está invisível aparece offline para os outros
      const comStatus = (c, estaOnline) => { const st = lerStatus(c.chave); const on = estaOnline && st.status !== 'invisivel'; return { ...c, online: on, status: on ? st.status : 'offline', recado: st.recado }; };
      const cartao = id => {
        const pf = perfil(id);
        if (pf) return { chave: id, nome: pf.nome, avatar: pf.avatar, foto: fotoUrl(pf), cor: tema(pf).cor, crianca: true, sub: pf.usuario };
        const u = db.prepare('SELECT name, email FROM users WHERE id = ?').get(id);
        return { chave: id, nome: u?.name || u?.email || 'Convidado', avatar: '🧑', foto: null, cor: '#B03D9F', adulto: true, sub: 'família' };
      };
      const tiaCartao = () => comStatus({ chave: TIA, nome: 'Tia Mary', avatar: '👑', foto: '/assets/mary-cabeca.webp', cor: '#FB0790', tia: true, sub: 'MA RY' }, Date.now() - (vistoEm.get(TIA) || 0) < 70e3);
      // quem eu posso ver: Mary vê todo mundo do bate-papo; os outros veem a Tia Mary e quem ela liberou
      const contatos = () => {
        if (isAdmin) {
          const kids = db.prepare("SELECT p.user_id AS id FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE u.role = 'crianca' AND p.ativo = 1 ORDER BY u.name").all().map(r => r.id);
          const adultos = db.prepare('SELECT a.user_id AS id FROM criancas_adultos a JOIN users u ON u.id = a.user_id ORDER BY u.name').all().map(r => r.id);
          return [...kids, ...adultos].map(id => comStatus(cartao(id), visto(id)));
        }
        const ativos = [...autorizados(eu)].filter(id => { const pf = perfil(id); return pf ? pf.ativo : db.prepare('SELECT 1 FROM criancas_adultos WHERE user_id = ?').get(id); });
        return [tiaCartao(), ...ativos.map(id => comStatus(cartao(id), visto(id))).sort((x, y) => x.nome.localeCompare(y.nome))];
      };
      const naoLidas = () => {
        const q = admins.map(() => '?').join(',') || "''";
        const rows = isAdmin ? db.prepare(`SELECT de, COUNT(*) n, SUM(chamar) c FROM criancas_chat WHERE lida = 0 AND para IN (${q}) GROUP BY de`).all(...admins) : db.prepare('SELECT de, COUNT(*) n, SUM(chamar) c FROM criancas_chat WHERE para = ? AND lida = 0 GROUP BY de').all(eu);
        const out = {}; for (const r of rows) { const k = admins.includes(r.de) ? TIA : r.de; out[k] = (out[k] || 0) + r.n; if (r.c) out[k + ':chamou'] = true; } return out;
      };
      if (!b && m === 'GET') {
        const nao = naoLidas();
        const me = crianca ? { nome: crianca.nome, avatar: crianca.avatar, foto: fotoUrl(crianca), cor: tema(crianca).cor } : isAdmin ? { nome: 'Tia Mary', avatar: '👑', foto: '/assets/mary-cabeca.webp', cor: '#FB0790' } : { nome: user.name || 'Convidado', avatar: '🧑', foto: null, cor: '#B03D9F' };
        const lista = contatos().map(k => ({ ...k, naoLidas: nao[k.chave] || 0, chamou: Boolean(nao[k.chave + ':chamou']) }));
        const st = lerStatus(isAdmin ? TIA : eu);
        return ok({ participa: true, eu: { ...me, status: st.status, recado: st.recado }, souMary: isAdmin, contatos: lista, total: lista.reduce((t, k) => t + k.naoLidas, 0) });
      }
      // meu status e meu recadinho
      if (b === '_eu' && m === 'POST') {
        const body = await readBody(req, 2 * 1024);
        const atual = lerStatus(isAdmin ? TIA : eu);
        const status = body.status === undefined ? atual.status : String(body.status);
        if (!STATUS.includes(status)) fail(400, 'Status inválido.');
        let recado = body.recado === undefined ? atual.recado : String(body.recado).replace(/\s+/g, ' ').trim().slice(0, 80);
        if (!isAdmin) recado = ocultarContato(recado);
        db.prepare('INSERT INTO criancas_bp_status (chave, status, recado, atualizado) VALUES (?, ?, ?, ?) ON CONFLICT(chave) DO UPDATE SET status = excluded.status, recado = excluded.recado, atualizado = excluded.atualizado').run(isAdmin ? TIA : eu, status, recado, now());
        return ok({ status, recado });
      }
      // chamada de vídeo e voz (01/12/2026): o servidor só repassa os "sinais" do WebRTC (oferta, resposta, candidatos)
      // entre contatos que já podem conversar. Áudio e vídeo vão direto entre os navegadores; nada é gravado.
      if (b === '_sinal') {
        const minha = isAdmin ? TIA : eu;
        if (m === 'GET') {
          const fila = (sinais.get(minha) || []).filter(x => Date.now() - x.em < 60e3);
          sinais.delete(minha);
          return ok({ sinais: fila, ice: servidoresIce() });
        }
        if (m === 'POST') {
          const body = await readBody(req, 96 * 1024);
          const para = String(body.para || ''), tipo = String(body.tipo || ''), id = String(body.id || '').slice(0, 40);
          if (!['oferta', 'resposta', 'ice', 'recusar', 'encerrar', 'ocupado'].includes(tipo) || !id) fail(400, 'Sinal inválido.');
          const contato = contatos().find(k => k.chave === para);
          if (!contato) fail(404, 'Esse contato ainda não está liberado. Peça para a tia Mary. 💗');
          if (tipo === 'oferta' && !contato.online) fail(409, contato.nome + ' não está online agora.');
          const fila = (sinais.get(para) || []).filter(x => Date.now() - x.em < 60e3);
          if (fila.length > 300) fail(429, 'Calma! Tente de novo em instantes.');
          fila.push({ de: minha, id, tipo, video: Boolean(body.video), dados: body.dados ?? null, em: Date.now() });
          sinais.set(para, fila);
          return ok({ ok: true });
        }
      }
      // conversa com um contato
      const chave = String(b);
      const pode = contatos().some(k => k.chave === chave);
      if (!pode) fail(404, 'Esse contato ainda não está liberado. Peça para a tia Mary. 💗');
      const outro = chave === TIA ? null : chave;
      if (m === 'POST') {
        const para = outro || admins[0]; if (!para) fail(503, 'A tia Mary ainda não tem conta.');
        // a Mary escreve "como Tia Mary" para qualquer pessoa; os outros escrevem como eles mesmos
        return ok({ n: await mensagemNova(eu, para) });
      }
      const depois = Math.max(0, Number(url.searchParams.get('depois')) || 0);
      let msgs;
      if (isAdmin || !outro) msgs = conversaComTia(isAdmin ? outro : eu, depois);
      else msgs = db.prepare('SELECT n, de, texto, chamar, wink, criado_em FROM criancas_chat WHERE ((de = ? AND para = ?) OR (de = ? AND para = ?)) AND n > ? ORDER BY n DESC LIMIT 100').all(eu, outro, outro, eu, depois).reverse();
      // marca como lidas as que chegaram para mim
      if (isAdmin) { const q = admins.map(() => '?').join(','); db.prepare(`UPDATE criancas_chat SET lida = 1 WHERE de = ? AND lida = 0 AND para IN (${q})`).run(outro, ...admins); }
      else if (!outro) { const q = admins.map(() => '?').join(','); if (admins.length) db.prepare(`UPDATE criancas_chat SET lida = 1 WHERE para = ? AND lida = 0 AND de IN (${q})`).run(eu, ...admins); }
      else db.prepare('UPDATE criancas_chat SET lida = 1 WHERE de = ? AND para = ? AND lida = 0').run(outro, eu);
      const meu = x => isAdmin ? admins.includes(x.de) : x.de === eu;
      return ok({ contato: outro ? comStatus(cartao(outro), visto(outro)) : tiaCartao(), mensagens: msgs.map(x => ({ n: x.n, meu: meu(x), texto: x.texto, chamar: Boolean(x.chamar), wink: x.wink || null, em: x.criado_em })) });
    }

    // ---------- cidade ----------
    if (a === 'cidade' && m === 'GET') {
      precisaJogador();
      const nivel = crianca ? crianca.nivel : Math.min(3, Math.max(1, Number(url.searchParams.get('nivel')) || 1));
      const st = crianca ? estatisticas(user.id) : estatisticas('');
      const total = Object.fromEntries(db.prepare('SELECT materia, COUNT(*) n FROM criancas_perguntas WHERE nivel = ? AND ativo = 1 GROUP BY materia').all(nivel).map(r => [r.materia, r.n]));
      const predios = prediosDaCidade();
      const materias = MATERIAS.map(mt => {
        const pr = predios[mt.predio] || {};
        return { ...mt, predioNome: pr.name, x: pr.x, y: pr.y, w: pr.w, h: pr.h, entrada: pr.entrance, rota: pr.route || [], interiorUrl: pr.interiorUrl, perguntas: total[mt.id] || 0,
          acertos: st.porMateria[mt.id]?.acertos || 0, distintas: st.porMateria[mt.id]?.distintas || 0, respondidas: st.porMateria[mt.id]?.respondidas || 0 };
      });
      return ok({ nivel, faixa: NIVEIS[nivel], mapa: mapaDaCidade(), materias, estrelas: st.estrelas, acertos: st.acertos, sequencia: st.sequenciaAtual, conquistas: conquistasDe(st), previa: !crianca });
    }
    if (a === 'pergunta' && m === 'GET') {
      precisaJogador();
      const materia = url.searchParams.get('materia');
      if (!materiaValida(materia)) fail(400, 'Lugar da cidade desconhecido.');
      const nivel = crianca ? crianca.nivel : Math.min(3, Math.max(1, Number(url.searchParams.get('nivel')) || 1));
      const q = sortearPergunta(crianca ? user.id : null, materia, nivel);
      if (!q) fail(404, 'Ainda não há perguntas aqui para a sua idade. A tia Mary vai colocar!');
      if (q.acabou) fail(404, `Uau! Você já respondeu todas as ${q.total} perguntas daqui! 🏆 Escolha outro prédio.`);
      return ok({ pergunta: q });
    }
    if (a === 'responder' && m === 'POST') {
      precisaJogador();
      const body = await readBody(req, 4 * 1024);
      const id = String(body.id || ''), resposta = String(body.resposta ?? '');
      let materia, certa, explicacao;
      const gen = conferirGerada(id);
      if (gen) { materia = 'matematica'; certa = gen.certa; explicacao = gen.explicacao; }
      else {
        const q = db.prepare('SELECT * FROM criancas_perguntas WHERE id = ?').get(id);
        if (!q) fail(404, 'Pergunta não encontrada.');
        materia = q.materia; certa = JSON.parse(q.opcoes)[q.correta]; explicacao = q.explicacao;
      }
      const acertou = resposta === certa;
      if (!crianca) return ok({ acertou, certa, explicacao, ganhou: 0, previa: true });
      const antes = ganhas(user.id);
      let ganhou = 0;
      if (acertou) {
        const ja = db.prepare('SELECT 1 FROM criancas_respostas WHERE user_id = ? AND pergunta_id = ? AND acertou = 1').get(user.id, id);
        ganhou = ja ? 3 : 10;
        const feitoHoje = db.prepare('SELECT COALESCE(SUM(estrelas),0) s FROM criancas_respostas WHERE user_id = ? AND substr(criado_em,1,10) = ?').get(user.id, hoje()).s;
        ganhou = Math.max(0, Math.min(ganhou, ESTRELAS_POR_DIA_QUIZ - feitoHoje));
      }
      db.prepare('INSERT INTO criancas_respostas (id, user_id, pergunta_id, materia, acertou, estrelas, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)').run(newId(), user.id, id, materia, acertou ? 1 : 0, ganhou, now());
      const st = estatisticas(user.id);
      const novas = conquistasDe(st).filter(cq => cq.ganha && !antes.has(cq.id));
      return ok({ acertou, certa, explicacao, ganhou, estrelas: st.estrelas, sequencia: st.sequenciaAtual, novas });
    }
    if (a === 'jogo' && m === 'POST') {
      if (!crianca) return ok({ ganhou: 0, previa: true });
      const body = await readBody(req, 2 * 1024);
      const jogo = JOGOS_PONTOS[String(body.jogo || '')]; if (!jogo) fail(400, 'Jogo desconhecido.');
      const pts = Math.min(Math.floor(Number(body.pontos) || 0), jogo.porPartida); if (pts <= 0) return ok({ ganhou: 0 });
      const limiteDia = Math.ceil(jogo.porDia / 5);
      const jaHoje = db.prepare('SELECT COALESCE(SUM(estrelas),0) s FROM criancas_jogos WHERE user_id = ? AND jogo = ? AND substr(criado_em,1,10) = ?').get(user.id, body.jogo, hoje()).s;
      const antes = ganhas(user.id);
      const ganhou = Math.max(0, Math.min(Math.ceil(pts / 5), limiteDia - jaHoje));
      if (ganhou) db.prepare('INSERT INTO criancas_jogos (id, user_id, jogo, estrelas, criado_em) VALUES (?, ?, ?, ?, ?)').run(newId(), user.id, String(body.jogo), ganhou, now());
      const st = estatisticas(user.id);
      return ok({ ganhou, estrelas: st.estrelas, limiteDoDia: !ganhou, novas: conquistasDe(st).filter(cq => cq.ganha && !antes.has(cq.id)) });
    }

    // ---------- administração (só a Mary) ----------
    if (a === 'admin') {
      precisaAdmin();
      if (!b && m === 'GET') {
        const contas = db.prepare("SELECT p.user_id AS id, u.name AS nome, p.usuario, p.nivel, p.avatar, p.foto, p.ativo, p.ultimo_acesso, p.criado_em FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE u.role = 'crianca' ORDER BY u.name").all()
          .map(cn => { const st = estatisticas(cn.id); return { ...cn, foto: fotoUrl(cn), amigos: [...autorizados(cn.id)], estrelas: st.estrelas, acertos: st.acertos, respondidas: st.respondidas, conquistas: conquistasDe(st).filter(x => x.ganha).length }; });
        return ok({ ativo, contas, niveis: NIVEIS, materias: MATERIAS, avatares: AVATARES });
      }
      if (b === 'contas' && !c && m === 'POST') {
        if (!ativo) fail(503, 'O Cantinho das Crianças está temporariamente indisponível.');
        const body = await readBody(req, 8 * 1024);
        const nome = str(body.nome, 40); if (nome.length < 2) fail(400, 'Escreva o nome da criança (2 a 40 letras).');
        const usuario = String(body.usuario || '').trim().toLowerCase();
        if (!/^[a-z0-9._-]{3,20}$/.test(usuario)) fail(400, 'Usuário: de 3 a 20 letras minúsculas, números, ponto, hífen ou sublinhado (sem espaço nem acento).');
        if (usuario === TIA) fail(400, 'Esse usuário é reservado para a tia Mary.');
        const senha = String(body.senha || ''); if (senha.length < 6 || senha.length > 200) fail(400, 'A senha da criança precisa ter pelo menos 6 caracteres.');
        const nivel = Number(body.nivel); if (!NIVEIS[nivel]) fail(400, 'Escolha a faixa de idade.');
        if (db.prepare('SELECT 1 FROM criancas_perfis WHERE usuario = ?').get(usuario)) fail(409, 'Já existe uma criança com esse usuário.');
        const u = createUser(db, { email: `${usuario}@${DOMINIO_CRIANCA}`, name: nome, role: 'crianca', password: senha });
        db.prepare('INSERT INTO criancas_perfis (user_id, usuario, nivel, avatar, criado_em) VALUES (?, ?, ?, ?, ?)').run(u.id, usuario, nivel, AVATARES[sorteio(AVATARES.length)], now());
        audit(db, user.id, 'crianca_criada', usuario);
        return ok({ conta: { id: u.id, nome, usuario, nivel } });
      }
      if (b === 'contas' && c && m === 'POST') {
        const alvo = db.prepare("SELECT p.* FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE p.user_id = ? AND u.role = 'crianca'").get(c);
        if (!alvo) fail(404, 'Conta infantil não encontrada.');
        const body = await readBody(req, 8 * 1024);
        if (body.excluir === true) {
          db.prepare("DELETE FROM users WHERE id = ? AND role = 'crianca'").run(c);
          audit(db, user.id, 'crianca_excluida', alvo.usuario);
          return ok({ ok: true });
        }
        if (body.nome !== undefined) { const nome = str(body.nome, 40); if (nome.length < 2) fail(400, 'Nome muito curto.'); db.prepare('UPDATE users SET name = ? WHERE id = ?').run(nome, c); }
        if (body.nivel !== undefined) { const nivel = Number(body.nivel); if (!NIVEIS[nivel]) fail(400, 'Faixa de idade inválida.'); db.prepare('UPDATE criancas_perfis SET nivel = ? WHERE user_id = ?').run(nivel, c); }
        if (body.ativo !== undefined) {
          db.prepare('UPDATE criancas_perfis SET ativo = ? WHERE user_id = ?').run(body.ativo ? 1 : 0, c);
          if (!body.ativo) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(c);
        }
        if (body.amigos !== undefined) {
          // quem pode ver o perfil e conversar com esta criança (vale para os dois lados)
          const validos = new Set([...db.prepare("SELECT user_id FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE u.role = 'crianca'").all().map(r => r.user_id), ...db.prepare('SELECT user_id FROM criancas_adultos').all().map(r => r.user_id)]);
          const lista = [...new Set((Array.isArray(body.amigos) ? body.amigos : []).map(String))].filter(id => id !== c && validos.has(id));
          db.prepare('DELETE FROM criancas_contatos WHERE a = ? OR b = ?').run(c, c);
          const ins = db.prepare('INSERT OR IGNORE INTO criancas_contatos (a, b) VALUES (?, ?)');
          for (const id of lista) { ins.run(c, id); ins.run(id, c); }
        }
        if (body.senha !== undefined) {
          const senha = String(body.senha || ''); if (senha.length < 6 || senha.length > 200) fail(400, 'A senha precisa ter pelo menos 6 caracteres.');
          db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(senha), c);
          db.prepare('DELETE FROM sessions WHERE user_id = ?').run(c);
        }
        audit(db, user.id, 'crianca_editada', alvo.usuario);
        return ok({ ok: true });
      }
      if (b === 'adultos' && m === 'GET') {
        return ok({ adultos: db.prepare("SELECT a.user_id AS id, u.name AS nome, u.email, u.role FROM criancas_adultos a JOIN users u ON u.id = a.user_id ORDER BY u.name").all().map(x => ({ ...x, criancas: [...autorizados(x.id)] })) });
      }
      if (b === 'adultos' && m === 'POST') {
        const body = await readBody(req, 4 * 1024);
        if (body.remover) {
          db.prepare('DELETE FROM criancas_contatos WHERE a = ? OR b = ?').run(String(body.remover), String(body.remover));
          db.prepare('DELETE FROM criancas_adultos WHERE user_id = ?').run(String(body.remover));
          return ok({ ok: true });
        }
        const email = String(body.email || '').trim().toLowerCase();
        const u = db.prepare("SELECT id, role FROM users WHERE email = ?").get(email);
        if (!u || u.role !== 'client') fail(404, 'Não achei uma conta de cliente com esse e-mail. Crie a conta em Clientes e depois libere aqui.');
        db.prepare('INSERT OR IGNORE INTO criancas_adultos (user_id, criado_em) VALUES (?, ?)').run(u.id, now());
        audit(db, user.id, 'crianca_adulto_liberado', email);
        return ok({ ok: true, id: u.id });
      }
      if (b === 'bate-papo' && !c && m === 'GET') {
        adminVistoEm = Date.now();
        const ids = adminIds(), q = ids.map(() => '?').join(',');
        const conversas = db.prepare("SELECT p.user_id AS id, u.name AS nome, p.usuario, p.avatar, p.foto, p.visto_em FROM criancas_perfis p JOIN users u ON u.id = p.user_id WHERE u.role = 'crianca' AND p.ativo = 1 ORDER BY u.name").all()
          .map(k => ({ id: k.id, nome: k.nome, usuario: k.usuario, avatar: k.avatar, foto: fotoUrl(k), online: Boolean(k.visto_em && Date.now() - Date.parse(k.visto_em) < 70e3),
            naoLidas: ids.length ? db.prepare(`SELECT COUNT(*) n FROM criancas_chat WHERE de = ? AND lida = 0 AND para IN (${q})`).get(k.id, ...ids).n : 0 }));
        return ok({ conversas, total: conversas.reduce((t, k) => t + k.naoLidas, 0) });
      }
      if (b === 'bate-papo' && c) {
        adminVistoEm = Date.now();
        const k = perfil(c); if (!k) fail(404, 'Conta infantil não encontrada.');
        if (m === 'POST') return ok({ n: await mensagemNova(user.id, c) });
        const depois = Math.max(0, Number(url.searchParams.get('depois')) || 0);
        const ids = adminIds();
        const msgs = conversaComTia(c, depois);
        if (ids.length) db.prepare(`UPDATE criancas_chat SET lida = 1 WHERE de = ? AND lida = 0 AND para IN (${ids.map(() => '?').join(',')})`).run(c, ...ids);
        return ok({ crianca: { id: c, nome: k.nome, usuario: k.usuario, avatar: k.avatar, foto: fotoUrl(k), online: Boolean(k.visto_em && Date.now() - Date.parse(k.visto_em) < 70e3) },
          mensagens: msgs.map(x => ({ n: x.n, meu: ids.includes(x.de), texto: x.texto, chamar: Boolean(x.chamar), wink: x.wink || null, em: x.criado_em })) });
      }
      if (b === 'chat' && m === 'GET') {
        const itens = db.prepare('SELECT c.n, c.texto, c.original, c.chamar, c.criado_em, a.name AS de_nome, pa.usuario AS de_usuario, b.name AS para_nome, pb.usuario AS para_usuario FROM criancas_chat c JOIN users a ON a.id = c.de JOIN users b ON b.id = c.para LEFT JOIN criancas_perfis pa ON pa.user_id = c.de LEFT JOIN criancas_perfis pb ON pb.user_id = c.para ORDER BY c.n DESC LIMIT 300').all();
        return ok({ itens });
      }
      if (b === 'progresso' && c && m === 'GET') {
        const pf = perfil(c); if (!pf) fail(404, 'Conta infantil não encontrada.');
        const st = estatisticas(c);
        const ultimas = db.prepare('SELECT r.pergunta_id, r.materia, r.acertou, r.estrelas, r.criado_em, q.enunciado FROM criancas_respostas r LEFT JOIN criancas_perguntas q ON q.id = r.pergunta_id WHERE r.user_id = ? ORDER BY r.criado_em DESC LIMIT 40').all(c)
          .map(r => ({ ...r, enunciado: r.enunciado || conferirGerada(r.pergunta_id)?.enunciado || r.pergunta_id }));
        return ok({ nome: pf.nome, nivel: pf.nivel, stats: st, conquistas: conquistasDe(st), ultimas });
      }
      if (b === 'perguntas' && !c && m === 'GET') {
        const mt = url.searchParams.get('materia'), nv = Number(url.searchParams.get('nivel')) || null;
        const itens = db.prepare('SELECT * FROM criancas_perguntas WHERE (? IS NULL OR materia = ?) AND (? IS NULL OR nivel = ?) ORDER BY materia, nivel, id').all(mt, mt, nv, nv)
          .map(q => ({ ...q, opcoes: JSON.parse(q.opcoes) }));
        return ok({ itens });
      }
      if (b === 'perguntas' && m === 'POST') {
        const body = await readBody(req, 16 * 1024);
        const existente = c ? db.prepare('SELECT * FROM criancas_perguntas WHERE id = ?').get(c) : null;
        if (c && !existente) fail(404, 'Pergunta não encontrada.');
        if (existente && Object.keys(body).length === 1 && body.ativo !== undefined) {
          db.prepare('UPDATE criancas_perguntas SET ativo = ?, atualizado = ? WHERE id = ?').run(body.ativo ? 1 : 0, now(), c);
          return ok({ ok: true });
        }
        const materia = body.materia ?? existente?.materia; if (!materiaValida(materia)) fail(400, 'Escolha a matéria.');
        const nivel = Number(body.nivel ?? existente?.nivel); if (!NIVEIS[nivel]) fail(400, 'Escolha a faixa de idade.');
        const enunciado = str(body.enunciado, 400); if (enunciado.length < 5) fail(400, 'Escreva a pergunta.');
        const opcoes = (Array.isArray(body.opcoes) ? body.opcoes : []).map(o => str(o, 160)).filter(Boolean);
        if (opcoes.length < 2 || opcoes.length > 5) fail(400, 'A pergunta precisa de 2 a 5 alternativas.');
        if (new Set(opcoes).size !== opcoes.length) fail(400, 'Há alternativas repetidas.');
        const correta = Number(body.correta); if (!Number.isInteger(correta) || correta < 0 || correta >= opcoes.length) fail(400, 'Marque qual alternativa é a certa.');
        const explicacao = str(body.explicacao, 400), fonte = str(body.fonte, 300);
        if (existente) {
          db.prepare('UPDATE criancas_perguntas SET materia = ?, nivel = ?, enunciado = ?, opcoes = ?, correta = ?, explicacao = ?, fonte = ?, editado = 1, ativo = ?, atualizado = ? WHERE id = ?')
            .run(materia, nivel, enunciado, JSON.stringify(opcoes), correta, explicacao, fonte, body.ativo === false ? 0 : 1, now(), c);
          return ok({ id: c });
        }
        const id = 'mary.' + newId().slice(0, 8);
        db.prepare("INSERT INTO criancas_perguntas (id, materia, nivel, enunciado, opcoes, correta, explicacao, fonte, origem, editado, atualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'mary', 1, ?)")
          .run(id, materia, nivel, enunciado, JSON.stringify(opcoes), correta, explicacao, fonte, now());
        return ok({ id });
      }
    }
    fail(404, 'Não encontrado.');
  }
  return { handle, bloquear, ativo: () => ativo };
}
