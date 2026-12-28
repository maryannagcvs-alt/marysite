import crypto from 'node:crypto';
import { ocultarContato } from './contato.js';
import { painelAdmin } from './painel-admin.js';
import { questDoMes } from './quest.js';
import fs from 'node:fs';
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson, sendFile } from './http.js';
import { createUser, createInvite, pendingInviteToken, normalizeEmail, validEmail, login, createSession, sessionCookie, acceptInvite, listarSessoes, encerrarOutrasSessoes } from './auth.js';
import { saveUpload, uploadPath, deleteUpload, MB, IMAGES, AUDIO } from './storage.js';
import { estadoConversa, resumoNaoLidas, marcarDigitando, pararDigitando, ladoDe } from './conversa-aovivo.js';
import { previaMensagem } from './projects.js';
import { emptyProject, requireProject, projectView, applyAction, addProjectFile, findVisibleFile, sampleProject, saveProject } from './projects.js';

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const STAGES = ['Novo', 'Qualificado', 'Contato iniciado', 'Reunião', 'Proposta', 'Fechado', 'Perdido'];
const CURSORS = ['pink-glitter', 'pink-fade', 'rgb-dark', 'bow-hearts', 'maple-finger', 'iori', 'cat-paw', 'stick-man', 'system'];
export const WALLPAPERS = ['colinas', 'colinas-mary', 'classic', 'mary', 'cream', 'xp-azul', 'xp-entardecer', 'pink-coracoes', 'pink-glitter', 'nostalgia-sabado', 'nostalgia-fita', 'games-8bit', 'games-arcade'];
const FITS = ['fill', 'fit', 'center', 'tile'];
const DEFAULT_THEME = { color: '#FB0790', cursor: 'pink-glitter', wallpaper: 'colinas', wallpaperFit: 'fill', wallpaperUpload: null, avatarUpload: null, music: null, taskbarColor: null, brandColor: null, brandTextColor: null, brandText: null, iconPositions: {} };
const SYSTEM_PROJECTS = ['portexcondo', 'sentinela', 'portextv', 'portexlite', 'social-media', 'designs'];

// Limite simples por IP para formulários públicos
const buckets = new Map();
/** Lê um link de playlist e devolve só o que é preciso para o player oficial (nada de URL livre no iframe). */
export function playlistDe(url) {
  let u; try { u = new URL(url); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^www\.|^m\.|^music\./, '');
  if (['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
    const list = u.searchParams.get('list');
    return list && /^[A-Za-z0-9_-]{10,64}$/.test(list) ? { servico: 'youtube', tipo: 'playlist', id: list } : null;
  }
  if (host === 'open.spotify.com') {
    const m = /^\/(?:intl-[a-z-]+\/)?(playlist|album)\/([A-Za-z0-9]{10,40})/.exec(u.pathname);
    return m ? { servico: 'spotify', tipo: m[1], id: m[2] } : null;
  }
  return null;
}
function rateLimit(key, max, windowMs) {
  const t = Date.now(); const list = (buckets.get(key) || []).filter(x => t - x < windowMs);
  if (list.length >= max) fail(429, 'Muitos envios seguidos. Tente novamente mais tarde.');
  list.push(t); buckets.set(key, list);
}

export function themeFor(db, userId) {
  const row = userId && db.prepare('SELECT data FROM themes WHERE user_id = ?').get(userId);
  const t = { ...DEFAULT_THEME, ...(row ? JSON.parse(row.data) : {}) };
  // 25/11/2026: "Colinas" virou o fundo padrão. Quem estava no padrão antigo (Campo clássico) passa para ele uma vez;
  // depois disso (wpColinas), escolher o clássico de novo é respeitado.
  if (!t.wpColinas) { if (t.wallpaper === 'classic') t.wallpaper = 'colinas'; t.wpColinas = true; }
  return t;
}

export async function handleApi(ctx) {
  const { db, req, res, user, url, dataDir, ip, secure, baseUrl } = ctx;
  const parts = url.pathname.replace(/^\/api\//, '').split('/').filter(Boolean);
  const [route, id, sub] = parts;
  const method = req.method;
  const isAdmin = user?.role === 'admin';
  const needUser = () => { if (!user) fail(401, 'Sua sessão terminou. Entre novamente.'); };
  const needAdmin = () => { needUser(); if (!isAdmin) fail(403, 'Acesso restrito à MA RY.'); };
  const body = () => readBody(req);
  const ok = data => sendJson(res, 200, data);

  // ---------- Conta ----------
  if (route === 'login' && method === 'POST') {
    const b = await body();
    const u = login(db, b.email, b.password, ip);
    const s = createSession(db, u.id);
    res.setHeader('Set-Cookie', sessionCookie(s.token, s.expires, secure));
    return ok({ ok: true });
  }
  if (route === 'convite' && method === 'POST') {
    const b = await body();
    const userId = acceptInvite(db, b.token, b.password);
    const s = createSession(db, userId);
    res.setHeader('Set-Cookie', sessionCookie(s.token, s.expires, secure));
    return ok({ ok: true });
  }

  // ---------- Tema / personalização ----------
  if (route === 'theme') {
    if (method === 'GET') {
      const t = themeFor(db, user?.id);
      return ok({ ...t, wallpaperUrl: t.wallpaperUpload ? '/api/meu-fundo' : null, avatarUrl: t.avatarUpload ? '/api/meu-avatar' : null, name: user?.name || '', email: user?.email || '', role: user?.role || null });
    }
    needUser();
    const b = await body(); const t = themeFor(db, user.id);
    if (b.color !== undefined) { if (!/^#[0-9a-f]{6}$/i.test(b.color)) fail(400, 'Cor inválida.'); t.color = b.color.toUpperCase(); }
    if (b.cursor !== undefined) { if (!CURSORS.includes(b.cursor)) fail(400, 'Ponteiro inválido.'); t.cursor = b.cursor; }
    if (b.wallpaper !== undefined) {
      if (b.wallpaper === 'custom') { if (!t.wallpaperUpload) fail(400, 'Envie uma imagem primeiro.'); }
      else if (!WALLPAPERS.includes(b.wallpaper)) fail(400, 'Papel de parede inválido.');
      t.wallpaper = b.wallpaper;
    }
    if (b.welcomed === true && !t.welcomedAt) t.welcomedAt = new Date().toISOString();
    const hexOrNull = (v, label) => { if (v !== null && !/^#[0-9a-f]{6}$/i.test(v)) fail(400, label + ' inválida.'); return v ? v.toUpperCase() : null; };
    if (b.brandColor !== undefined) t.brandColor = hexOrNull(b.brandColor, 'Cor da logo');
    if (b.brandTextColor !== undefined) t.brandTextColor = hexOrNull(b.brandTextColor, 'Cor do texto');
    if (b.brandText !== undefined) { const v = b.brandText === null ? null : str(b.brandText, 40); t.brandText = v || null; }
    if (b.iconPositions !== undefined) {
      const out = {};
      for (const [k, p] of Object.entries(b.iconPositions && typeof b.iconPositions === 'object' ? b.iconPositions : {}).slice(0, 20)) {
        if (/^[a-z-]{1,20}$/.test(k) && p && Number.isFinite(p.x) && Number.isFinite(p.y)) out[k] = { x: Math.max(0, Math.min(1, +p.x.toFixed(4))), y: Math.max(0, Math.min(1, +p.y.toFixed(4))) };
      }
      t.iconPositions = out;
    }
    if (b.taskbarColor !== undefined) { if (b.taskbarColor !== null && !/^#[0-9a-f]{6}$/i.test(b.taskbarColor)) fail(400, 'Cor inválida.'); t.taskbarColor = b.taskbarColor ? b.taskbarColor.toUpperCase() : null; }
    if (b.wallpaperFit !== undefined) { if (!FITS.includes(b.wallpaperFit)) fail(400, 'Ajuste inválido.'); t.wallpaperFit = b.wallpaperFit; }
    if (b.music !== undefined) {
      const m = b.music || {};
      t.music = { skin: ['xp', 'pink', 'glitter'].includes(m.skin) ? m.skin : 'xp', volume: Math.max(0, Math.min(1, Number(m.volume) || 0)), shuffle: Boolean(m.shuffle) };
    }
    db.prepare('INSERT INTO themes (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data').run(user.id, JSON.stringify(t));
    return ok({ ok: true });
  }
  if (route === 'meu-fundo' || route === 'meu-avatar') {
    needUser();
    const key = route === 'meu-fundo' ? 'wallpaperUpload' : 'avatarUpload';
    const t = themeFor(db, user.id);
    if (method === 'GET') {
      const row = t[key] && db.prepare('SELECT * FROM uploads WHERE id = ? AND owner = ?').get(t[key], user.id);
      if (!row) fail(404, 'Nenhuma imagem enviada.');
      return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
    }
    const b = await readBody(req, 6 * MB);
    if (b.multipart) {
      const up = saveUpload(db, dataDir, { kind: 'personal', owner: user.id, file: b.files.file, allowed: IMAGES, maxBytes: 5 * MB });
      checkImageSize(dataDir, up, db);
      if (t[key]) deleteUpload(db, dataDir, t[key]);
      t[key] = up.id;
      if (key === 'wallpaperUpload') t.wallpaper = 'custom';
    } else if (b.action === 'remove') {
      if (t[key]) deleteUpload(db, dataDir, t[key]);
      t[key] = null; if (key === 'wallpaperUpload' && t.wallpaper === 'custom') t.wallpaper = 'colinas';
    } else fail(400, 'Envie uma imagem.');
    db.prepare('INSERT INTO themes (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data').run(user.id, JSON.stringify(t));
    audit(db, user.id, route + '_alterado');
    return ok({ ok: true });
  }

  // ---------- Projetos ----------
  if (route === 'projects') {
    needUser();
    if (method === 'GET') {
      const rows = isAdmin ? db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all()
        : db.prepare('SELECT * FROM projects WHERE client_id = ? AND sample = 0 ORDER BY created_at DESC').all(user.id);
      const projects = rows.map(r => { const d = JSON.parse(r.data); return { id: r.id, title: r.title, sample: Boolean(r.sample), submitted: d.submitted, alignment: Boolean(d.alignment), confirmed: d.confirmed }; });
      return ok({ admin: isAdmin, projects, accountEmail: user.email, setup: false });
    }
    needAdmin();
    const b = await body();
    const title = str(b.title, 140); if (!title) fail(400, 'Informe o nome do projeto.');
    const email = normalizeEmail(b.email); if (!validEmail(email)) fail(400, 'E-mail do cliente inválido.');
    const services = (Array.isArray(b.services) ? b.services : []).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 4);
    let client = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (client && client.role === 'admin') fail(400, 'Use o e-mail do cliente, não o da administração.');
    let invite = null;
    if (!client) { client = createUser(db, { email, role: 'client' }); invite = createInvite(db, client.id); }
    else if (!client.password_hash) invite = pendingInviteToken(db, client.id) || createInvite(db, client.id);
    const pid = newId();
    db.prepare('INSERT INTO projects (id, title, client_id, sample, data, created_at) VALUES (?, ?, ?, 0, ?, ?)')
      .run(pid, title, client.id, JSON.stringify(emptyProject(title, [...new Set(services)])), now());
    db.prepare("INSERT OR IGNORE INTO fichas (user_id, email, atualizado) VALUES (?, ?, ?)").run(client.id, email, now());
    audit(db, user.id, 'projeto_criado', pid + ' ' + email);
    return ok({ id: pid, clientId: client.id, inviteUrl: invite ? baseUrl + '/convite/' + invite : null });
  }
  if (route === 'sessoes') {
    needUser();
    if (method === 'GET') return ok({ items: listarSessoes(db, req, user.id) });
    if (id === 'encerrar-outras' && method === 'POST') { const n = encerrarOutrasSessoes(db, req, user.id); audit(db, user.id, 'sessoes_encerradas', String(n)); return ok({ encerradas: n }); }
    fail(404, 'Endereço não encontrado.');
  }
  if (route === 'quest' && id && method === 'GET') {
    needUser();
    const p = requireProject(db, user, id); // cliente só vê o próprio projeto
    const mes = /^\d{4}-\d{2}$/.test(url.searchParams.get('mes') || '') ? url.searchParams.get('mes') : new Date().toISOString().slice(0, 7);
    // perfis do Instagram cadastrados pelo próprio cliente em "Contas e Integrações" (nada é inventado)
    let perfis = [], nome = '';
    try {
      perfis = db.prepare("SELECT id, identificador, link, estado FROM acessos WHERE cliente_id = ? AND lower(plataforma) LIKE '%instagram%' ORDER BY atualizado DESC").all(p.row.client_id || '')
        .map(a => ({ id: a.id, arroba: a.identificador ? '@' + String(a.identificador).replace(/^@+/, '') : '', link: a.link, confirmado: a.estado === 'conectado' })).filter(a => a.arroba || a.link);
      nome = db.prepare('SELECT nome FROM fichas WHERE user_id = ?').get(p.row.client_id || '')?.nome || '';
    } catch {}
    if (!nome) nome = db.prepare('SELECT name FROM users WHERE id = ?').get(p.row.client_id || '')?.name || '';
    return ok({ ...questDoMes(p.data, mes), perfis, nome, projetoId: p.row.id });
  }
  if (route === 'painel-admin' && method === 'GET') { needAdmin(); return ok(painelAdmin(db)); }
  if (route === 'mensagens' && method === 'GET') {
    needAdmin();
    const items = db.prepare('SELECT p.id, p.title, p.data, p.sample, u.email, u.name FROM projects p LEFT JOIN users u ON u.id = p.client_id ORDER BY p.created_at DESC').all().map(r => {
      let d = {}; try { d = JSON.parse(r.data); } catch {}
      const ms = Array.isArray(d.mensagens) ? d.mensagens : [];
      const ult = ms[ms.length - 1] || null;
      return { projetoId: r.id, titulo: r.title, cliente: r.name || r.email || '', email: r.email || '', demonstracao: Boolean(r.sample), total: ms.length, naoLidas: ms.filter(m => m.de === 'cliente' && !m.lidaEm).length, ultima: ult ? { de: ult.de, texto: previaMensagem(ult), at: ult.at } : null };
    }).sort((a, b) => (b.naoLidas - a.naoLidas) || String(b.ultima?.at || '').localeCompare(String(a.ultima?.at || '')));
    return ok({ items, naoLidas: items.reduce((n, i) => n + i.naoLidas, 0) });
  }
  // ---------- Mensagens ao vivo (Mary ↔ cliente) ----------
  // GET /api/conversa → contador de não lidas; GET /api/conversa/:projeto?v= → conversa (só se mudou) + "digitando";
  // POST /api/conversa/:projeto/digitando → avisa que está escrevendo. Mesmas permissões do projeto (cliente só o dele).
  if (route === 'conversa') {
    needUser();
    if (!id && method === 'GET') return ok(resumoNaoLidas(db, user));
    if (!id) fail(404, 'Endereço não encontrado.');
    const p = requireProject(db, user, id);
    if (!sub && method === 'GET') return ok(estadoConversa(p, user, String(url.searchParams.get('v') || '')));
    // foto de perfil de cada lado ("Fale com a Mary"): a do cliente do projeto ou a da administradora; sem foto, 404 e o navegador usa a padrão
    if (sub === 'foto' && method === 'GET') {
      const lado = url.searchParams.get('lado') === 'mary' ? 'mary' : 'cliente';
      const ids = lado === 'cliente' ? [p.row.client_id].filter(Boolean) : db.prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY created_at").all().map(r => r.id);
      for (const uid of ids) {
        const up = themeFor(db, uid).avatarUpload;
        const row = up && db.prepare('SELECT * FROM uploads WHERE id = ? AND owner = ?').get(up, uid);
        if (row) return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
      }
      // sem foto no perfil: manda para a imagem padrão (a Mary com a cabeça da marca; o cliente, o boneco de visitante)
      res.writeHead(302, { Location: lado === 'mary' ? '/assets/mary-cabeca.webp' : '/assets/icones/visitante.svg', 'Cache-Control': 'private, no-cache' });
      return res.end();
    }
    if (sub === 'digitando' && method === 'POST') {
      const b = await body();
      if (b.parou) pararDigitando(p.row.id, ladoDe(user)); else marcarDigitando(p.row.id, ladoDe(user));
      return ok({ ok: true });
    }
    fail(404, 'Endereço não encontrado.');
  }
  if (route === 'sample' && method === 'POST') {
    needAdmin();
    if (!db.prepare('SELECT 1 FROM projects WHERE sample = 1').get()) {
      db.prepare('INSERT INTO projects (id, title, client_id, sample, data, created_at) VALUES (?, ?, NULL, 1, ?, ?)').run(newId(), 'Projeto de demonstração', JSON.stringify(sampleProject()), now());
    }
    return ok({ ok: true });
  }
  if (route === 'project' && id) {
    needUser();
    const p = requireProject(db, user, id);
    if (method === 'GET') {
      let extras = {};
      if (isAdmin && p.row.client_id) {
        const client = db.prepare('SELECT email, password_hash FROM users WHERE id = ?').get(p.row.client_id);
        const token = client && !client.password_hash ? pendingInviteToken(db, p.row.client_id) : null;
        extras = { clientEmail: client?.email, inviteUrl: token ? baseUrl + '/convite/' + token : null };
      }
      return ok(projectView(p, user, extras));
    }
    const acao = await body();
    if (acao?.kind === 'mensagem' && acao.wink && !ctx.winks?.valido(String(acao.wink))) fail(400, 'Wink indisponível.');
    ctx.juridico?.verificarAcaoProjeto(p, acao); // projeto ligado a contrato assinado: obrigações só mudam por aditivo
    ctx.negocios.onProjectEvents(p, user, applyAction(db, user, p, acao));
    if (acao?.kind === 'mensagem') pararDigitando(p.row.id, ladoDe(user)); // quem enviou não está mais digitando
    return ok({ ok: true });
  }
  if (route === 'upload' && id && method === 'POST') {
    needUser();
    const p = requireProject(db, user, id);
    if (p.row.sample && !isAdmin) fail(403, 'Projeto de demonstração.');
    const b = await readBody(req, 21 * MB);
    if (!b.multipart) fail(400, 'Envie um arquivo.');
    const up = saveUpload(db, dataDir, { kind: 'project', owner: p.row.id, file: b.files.file, maxBytes: 20 * MB });
    addProjectFile(db, user, p, up, b.fields);
    if (!isAdmin && b.fields.mensagem !== '1') ctx.negocios.notifyAdmins({ titulo: 'Novo arquivo do cliente', texto: up.name + ' · ' + p.data.title, janela: 'projects', projetoId: p.row.id });
    return ok({ ok: true, id: up.id, name: up.name });
  }
  if (route === 'file' && id && sub) {
    needUser();
    const p = requireProject(db, user, id);
    const file = findVisibleFile(p, user, sub);
    const row = file && db.prepare('SELECT * FROM uploads WHERE id = ? AND owner = ?').get(file.id, p.row.id);
    if (!row) fail(404, 'Arquivo não encontrado.');
    return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
  }

  // ---------- Depoimentos ----------
  if (route === 'testimonials') {
    needUser();
    if (!id && method === 'GET') {
      const items = isAdmin
        ? db.prepare('SELECT t.*, u.email FROM testimonials t JOIN users u ON u.id = t.user_id ORDER BY t.created_at DESC').all()
        : db.prepare('SELECT id, name, text, status, created_at FROM testimonials WHERE user_id = ? ORDER BY created_at DESC').all(user.id);
      // na aprovação a Mary vê o texto original e como ele vai aparecer (contatos escondidos)
      if (isAdmin) for (const it of items) { it.nomePublico = ocultarContato(it.name); it.textoPublico = ocultarContato(it.text); }
      return ok({ items });
    }
    if (!id && method === 'POST') {
      if (isAdmin) fail(403, 'Depoimentos são escritos pelos clientes.');
      rateLimit('dep|' + user.id, 5, 3600e3);
      const b = await body();
      const name = str(b.name, 80), text = str(b.text, 1000);
      if (!name) fail(400, 'Informe o nome para exibição.');
      if (text.length < 20) fail(400, 'Escreva pelo menos 20 caracteres.');
      if (b.consent !== true) fail(400, 'É preciso autorizar a publicação.');
      db.prepare('INSERT INTO testimonials (id, user_id, name, text, consent_at, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(newId(), user.id, name, text, now(), 'pending', now());
      audit(db, user.id, 'depoimento_enviado');
      return ok({ ok: true });
    }
    if (id && method === 'POST') {
      needAdmin();
      const b = await body();
      const action = { approve: 'approved', reject: 'rejected', hide: 'rejected' }[b.action];
      if (b.action === 'delete') ctx.lixeira.mover({ tipo: 'depoimento', titulo: r => 'Depoimento de ' + (r.name || 'cliente'), detalhe: '', tabela: 'testimonials', id, por: user.id });
      else if (action) { if (!db.prepare('UPDATE testimonials SET status = ? WHERE id = ?').run(action, id).changes) fail(404, 'Depoimento não encontrado.'); }
      else fail(400, 'Ação inválida.');
      audit(db, user.id, 'depoimento_' + b.action, id);
      return ok({ ok: true });
    }
  }

  // ---------- Scraps ----------
  if (route === 'scraps') {
    if (method === 'GET') {
      const page = Math.max(1, Math.min(1000, Number(url.searchParams.get('page')) || 1));
      const total = db.prepare("SELECT COUNT(*) AS n FROM scraps WHERE status = 'approved'").get().n;
      const items = db.prepare("SELECT id, name, message, giphy_id AS giphyId, wink_id AS winkId, created_at AS createdAt FROM scraps WHERE status = 'approved' ORDER BY created_at DESC LIMIT 10 OFFSET ?").all((page - 1) * 10);
      for (const it of items) { it.name = ocultarContato(it.name); it.message = ocultarContato(it.message); } // site/contato não aparece no recado publicado
      return ok({ items, total });
    }
    const b = await body();
    if (b.website) return ok({ ok: true }); // armadilha para robôs
    rateLimit('scrap|' + ip, 3, 10 * 60e3);
    const name = str(b.name, 80), message = str(b.message, 1000);
    if (!name || message.length < 5) fail(400, 'Preencha seu nome e um recado com pelo menos 5 caracteres.');
    const giphyId = /^[a-zA-Z0-9_-]{1,80}$/.test(String(b.giphyId || '')) ? b.giphyId : '';
    const giphyType = ['gifs', 'stickers'].includes(b.giphyType) ? b.giphyType : '';
    const ipHash = crypto.createHash('sha256').update('mary|' + ip).digest('hex').slice(0, 16);
    // Wink no scrap só se a função estiver ligada na Biblioteca de Winks; vai junto para a aprovação.
    const winkId = b.winkId && ctx.winks?.config().scraps && ctx.winks.valido(b.winkId) ? String(b.winkId) : null;
    db.prepare('INSERT INTO scraps (id, name, message, giphy_id, giphy_type, status, ip_hash, created_at, wink_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(newId(), name, message, giphyId, giphyType, 'pending', ipHash, now(), winkId);
    return ok({ ok: true });
  }
  if (route === 'scraps-admin') {
    needAdmin();
    if (method === 'GET') return ok({ items: db.prepare('SELECT id, name, message, giphy_id AS giphyId, wink_id AS winkId, status, created_at AS createdAt FROM scraps ORDER BY created_at DESC LIMIT 200').all().map(it => ({ ...it, nomePublico: ocultarContato(it.name), mensagemPublica: ocultarContato(it.message) })) });
    const b = await body();
    if (b.action === 'delete') ctx.lixeira.mover({ tipo: 'scrap', titulo: r => 'Scrap de ' + (r.name || 'visitante'), tabela: 'scraps', id, por: user.id });
    else {
      const status = { approve: 'approved', hide: 'hidden', reject: 'rejected' }[b.action] || fail(400, 'Ação inválida.');
      db.prepare('UPDATE scraps SET status = ? WHERE id = ?').run(status, id);
    }
    audit(db, user.id, 'scrap_' + b.action, id);
    return ok({ ok: true });
  }
  if (route === 'giphy-config') return ok({ key: process.env.GIPHY_KEY || '' });

  // ---------- Assistentes de IA: Nena (site) e Nany (Área do Cliente) ----------
  if (route === 'ia-custos' && method === 'GET') { needAdmin(); return ok(ctx.assistentes.custos({ dias: Math.min(365, Number(url.searchParams.get('dias')) || 30) })); }
  if (route === 'assistente' && ['nena', 'nany', 'nana', 'mary'].includes(id)) {
    const A = ctx.assistentes;
    if (method === 'GET' && !sub) return ok({ available: A.available() });
    if (method === 'GET') return ok(A.poll({ assistant: id, conversationId: sub, since: url.searchParams.get('desde'), ip, user }));
    if (id === 'nana' || id === 'mary') { needAdmin(); rateLimit(id + '|' + user.id, 60, 10 * 60e3); }
    else if (id === 'nany') { needUser(); rateLimit('nany|' + user.id, 30, 10 * 60e3); }
    else rateLimit('nena|' + ip, 15, 10 * 60e3);
    const b = await body();
    return ok(await A.send({ assistant: id, conversationId: String(b.conversationId || ''), text: b.message, ip, user, wink: b.wink, nudge: b.nudge, pagina: b.pagina }));
  }
  if (route === 'atendimentos') {
    needAdmin();
    if (method === 'GET' && !id) return ok({ items: ctx.assistentes.list() });
    if (method === 'GET') return ok(ctx.assistentes.get(id));
    ctx.assistentes.act(user, id, await body());
    return ok({ ok: true });
  }
  if (route === 'google') {
    needAdmin();
    if (id === 'conectar') { res.writeHead(303, { Location: ctx.google.authUrl(user, baseUrl) }); return res.end(); }
    if (id === 'desconectar' && method === 'POST') { ctx.google.disconnect(user); return ok({ ok: true }); }
    if (id === 'horarios') return ok({ items: await ctx.google.freeSlots({ limite: 12 }) });
    return ok({ ...ctx.google.status(), reunioes: ctx.google.upcoming() });
  }
  // ---------- Coordenação dos agentes (só a fundadora) ----------
  if (route === 'tarefas') {
    needAdmin();
    const C = ctx.assistentes.coord;
    if (method === 'GET') return ok({ items: C.listarTarefas({ para: url.searchParams.get('para') || undefined, situacao: url.searchParams.get('situacao') || 'abertas', limite: 200 }) });
    const b = await body();
    if (id) { C.atualizarTarefa(id, { situacao: b.situacao, nota: b.nota, por: 'fundadora' }); return ok({ ok: true }); }
    return ok({ id: C.criarTarefa({ de: 'fundadora', para: b.para, tipo: 'pedido_da_fundadora', titulo: b.titulo, descricao: b.descricao, prioridade: b.prioridade }) });
  }
  if (route === 'execucoes') { needAdmin(); return ok({ items: ctx.assistentes.coord.execucoes({ agente: url.searchParams.get('agente') || undefined, limite: 200 }) }); }
  if (route === 'biblioteca') {
    needAdmin();
    const C = ctx.assistentes.coord;
    if (method === 'GET') return ok({ items: C.memoriaCompleta('mary') });
    const b = await body();
    if (id && b.action === 'delete') { C.esquecer('mary', id); return ok({ ok: true }); }
    const tipos = ['regra_de_marca', 'quadro_autoral', 'repertorio', 'referencia', 'correcao_autorizada'];
    if (!tipos.includes(b.tipo)) fail(400, 'Tipo inválido.');
    return ok({ id: C.lembrar('mary', { tipo: b.tipo, titulo: b.titulo, conteudo: b.conteudo, origem: 'cadastrado pela fundadora' }) });
  }
  if (route === 'conhecimento') {
    needAdmin();
    if (method === 'GET') return ok({ items: ctx.assistentes.kbList() });
    const b = await body();
    if (id && b.action === 'delete') { ctx.lixeira.mover({ tipo: 'conhecimento', titulo: r => r.titulo, tabela: 'conhecimento', id: String(id), por: user.id }); audit(db, user.id, 'conhecimento_excluido', String(id)); }
    else ctx.assistentes.kbSave(user, { ...b, id: id || b.id });
    return ok({ ok: true });
  }

  // ---------- Galeria pública ----------
  if (route === 'gallery') {
    needAdmin();
    if (method === 'GET') return ok(db.prepare('SELECT id, album, project, caption, created_at FROM gallery ORDER BY created_at').all());
    const b = await readBody(req, 11 * MB);
    if (!b.multipart) fail(400, 'Envie uma imagem.');
    const caption = str(b.fields.caption, 180); if (!caption) fail(400, 'Escreva a legenda.');
    const album = ['Mary', 'Trabalhos'].includes(b.fields.album) ? b.fields.album : 'Trabalhos';
    const project = SYSTEM_PROJECTS.includes(b.fields.project) ? b.fields.project : '';
    const up = saveUpload(db, dataDir, { kind: 'gallery', file: b.files.file, allowed: IMAGES, maxBytes: 10 * MB });
    db.prepare('INSERT INTO gallery (id, album, project, caption, upload_id, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(newId(), album, project, caption, up.id, now());
    audit(db, user.id, 'galeria_publicada', caption);
    return ok({ ok: true });
  }

  // ---------- CRM ----------
  if (route === 'crm') {
    needAdmin();
    if (method === 'GET') return ok({ leads: db.prepare('SELECT data FROM leads ORDER BY created_at DESC').all().map(r => JSON.parse(r.data)) });
    const b = await body();
    const lead = leadFrom(b, { id: newId(), stage: 'Novo', history: [] });
    if (!lead.name) fail(400, 'Informe o nome do contato.');
    lead.history.push({ at: now(), event: 'Lead cadastrado' });
    db.prepare('INSERT INTO leads (id, data, created_at) VALUES (?, ?, ?)').run(lead.id, JSON.stringify(lead), now());
    return ok(lead);
  }
  if (route === 'lead' && id) {
    needAdmin();
    const row = db.prepare('SELECT data FROM leads WHERE id = ?').get(id); if (!row) fail(404, 'Lead não encontrado.');
    const current = JSON.parse(row.data);
    if (method === 'GET') return ok(current);
    const b = await body();
    const lead = leadFrom(b, current);
    if (!lead.name) fail(400, 'Informe o nome do contato.');
    if (STAGES.includes(b.stage)) { if (b.stage !== current.stage) lead.history.push({ at: now(), event: 'Etapa: ' + b.stage }); lead.stage = b.stage; }
    lead.history.push({ at: now(), event: 'Dados atualizados' });
    db.prepare('UPDATE leads SET data = ? WHERE id = ?').run(JSON.stringify(lead), id);
    return ok(lead);
  }
  if (route === 'community-contact' && method === 'POST') {
    const b = await body();
    if (b.website) return ok({ ok: true });
    rateLimit('contato|' + ip, 3, 10 * 60e3);
    const name = str(b.name, 140), email = normalizeEmail(b.email), message = str(b.message, 2000);
    if (!name || !validEmail(email) || !message) fail(400, 'Preencha nome, e-mail válido e mensagem.');
    const community = str(b.community, 60).replace(/[^a-z0-9-]/g, '');
    const lead = { id: newId(), name, business: str(b.business, 140), source: 'Site · ' + community, contact: email, nextDate: '', evidence: '', notes: 'Mensagem recebida pelo site:\n' + message, nextAction: 'Responder pelo e-mail informado', meeting: '', proposal: '', stage: 'Novo', history: [{ at: now(), event: 'Contato recebido pelo site (' + community + ')' }] };
    db.prepare('INSERT INTO leads (id, data, created_at) VALUES (?, ?, ?)').run(lead.id, JSON.stringify(lead), now());
    return ok({ ok: true });
  }

  // ---------- Música ----------
  // Playlist oficial do YouTube ou do Spotify (a música toca pelo próprio serviço, que paga os artistas).
  const playlistAtual = () => { const r = db.prepare("SELECT valor FROM configuracoes WHERE chave = 'playlist'").get(); return r ? JSON.parse(r.valor) : null; };
  if (route === 'music') return ok({ items: db.prepare('SELECT id, title, artist FROM music ORDER BY position').all(), playlist: playlistAtual() });
  if (route === 'music-admin' && id === 'playlist' && method === 'POST') {
    needAdmin();
    const b = await body();
    const url = str(b.url, 400);
    if (!url) { db.prepare("DELETE FROM configuracoes WHERE chave = 'playlist'").run(); audit(db, user.id, 'playlist_removida'); return ok({ playlist: null }); }
    const p = playlistDe(url) || fail(400, 'Cole o link de uma playlist do YouTube (com "list=") ou do Spotify (open.spotify.com/playlist/... ou /album/...).');
    p.titulo = str(b.titulo, 120) || 'Playlist';
    db.prepare("INSERT INTO configuracoes (chave, valor) VALUES ('playlist', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").run(JSON.stringify(p));
    audit(db, user.id, 'playlist_definida', p.servico + ' ' + p.id);
    return ok({ playlist: p });
  }
  if (route === 'music-admin') {
    needAdmin();
    if (method === 'GET') return ok({ items: db.prepare('SELECT id, title, artist FROM music ORDER BY position').all() });
    if (!id) {
      const b = await readBody(req, 21 * MB);
      if (!b.multipart) fail(400, 'Envie um arquivo de áudio.');
      if (b.fields.rights !== 'on') fail(400, 'Confirme que tem autorização para usar a música.');
      const title = str(b.fields.title, 120), artist = str(b.fields.artist, 120);
      if (!title || !artist) fail(400, 'Informe música e artista.');
      const up = saveUpload(db, dataDir, { kind: 'music', file: b.files.file, allowed: AUDIO, maxBytes: 20 * MB });
      const pos = (db.prepare('SELECT MAX(position) AS m FROM music').get().m ?? -1) + 1;
      db.prepare('INSERT INTO music (id, title, artist, upload_id, position, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(newId(), title, artist, up.id, pos, now());
      return ok({ ok: true });
    }
    const b = await body();
    const list = db.prepare('SELECT * FROM music ORDER BY position').all();
    const index = list.findIndex(t => t.id === id); if (index < 0) fail(404, 'Música não encontrada.');
    if (b.action === 'up' || b.action === 'down') {
      const other = list[index + (b.action === 'up' ? -1 : 1)];
      if (other) { db.prepare('UPDATE music SET position = ? WHERE id = ?').run(other.position, id); db.prepare('UPDATE music SET position = ? WHERE id = ?').run(list[index].position, other.id); }
    } else if (b.action === 'edit') {
      const title = str(b.title, 120), artist = str(b.artist, 120); if (!title || !artist) fail(400, 'Informe música e artista.');
      db.prepare('UPDATE music SET title = ?, artist = ? WHERE id = ?').run(title, artist, id);
    } else if (b.action === 'delete') {
      ctx.lixeira.mover({ tipo: 'musica', titulo: r => r.title + ' — ' + r.artist, tabela: 'music', id, por: user.id });
    } else fail(400, 'Ação inválida.');
    return ok({ ok: true });
  }

  if (ctx.lixeira && await ctx.lixeira.handle(ctx, route, id, sub) !== false) return;
  if (ctx.winks && await ctx.winks.handle(ctx, route, id, sub) !== false) return;
  if (ctx.conquistas && await ctx.conquistas.handle(ctx, route, id, sub) !== false) return;
  if (ctx.membros && await ctx.membros.handle(ctx, route, id, sub) !== false) return;
  if (ctx.social && await ctx.social.handle(ctx, route, id, sub) !== false) return;
  if (ctx.caderno && await ctx.caderno.handle(ctx, route, id, sub) !== false) return;
  if (ctx.pontos && await ctx.pontos.handle(ctx, route, id, sub) !== false) return;
  if (ctx.juridico && await ctx.juridico.handle({ ...ctx, method }, route, id, sub) !== false) return;
  if (await ctx.arquivo.handle({ ...ctx, method }, route, id, sub) !== false) return;
  if (await ctx.negocios.handle({ ...ctx, method }, route, id, sub) !== false) return;
  fail(404, 'Endereço não encontrado.');
}

function leadFrom(b, base) {
  const lead = { ...base };
  for (const [key, max] of [['name', 140], ['business', 140], ['source', 140], ['contact', 254], ['evidence', 1200], ['notes', 3000], ['nextAction', 500], ['meeting', 1200], ['proposal', 3000]]) {
    if (b[key] !== undefined) lead[key] = str(b[key], max);
    else lead[key] ??= '';
  }
  if (b.nextDate !== undefined) lead.nextDate = /^\d{4}-\d{2}-\d{2}$/.test(b.nextDate) ? b.nextDate : '';
  lead.nextDate ??= '';
  return lead;
}

/** Recusa imagens minúsculas ou gigantes (lê as dimensões do cabeçalho PNG/JPEG/WebP). */
function checkImageSize(dataDir, up, db) {
  const buf = fs.readFileSync(uploadPath(dataDir, { kind: 'personal', id: up.id }));
  const dim = imageDimensions(buf);
  if (!dim || dim.w < 64 || dim.h < 64 || dim.w > 8000 || dim.h > 8000) {
    deleteUpload(db, dataDir, up.id);
    fail(400, 'A imagem precisa ter entre 64 e 8000 pixels de largura e altura.');
  }
}
export function imageDimensions(b) {
  if (b[0] === 0x89 && b.subarray(1, 4).toString() === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') {
    const chunk = b.subarray(12, 16).toString();
    if (chunk === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (chunk === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (chunk === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length - 9) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}
