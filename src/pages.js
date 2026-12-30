import fs from 'node:fs';
import path from 'node:path';
import { newId, now, audit } from './db.js';
import { fail, sendHtml, redirect, readBody, sendFile } from './http.js';
import { findInvite } from './auth.js';
import { privacidadeHtml } from './privacidade.js';
import { paginaCurriculo, impressaoCurriculo } from './curriculo.js';
import { ocultarContato } from './contato.js';
import { saveUpload, uploadPath, deleteUpload, MB, IMAGES } from './storage.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SYSTEMS = ['portexcondo', 'sentinela', 'portextv', 'portexlite'];

export function createPages(viewsDir) {
  const cache = new Map();
  const view = name => {
    if (!cache.has(name) || process.env.NODE_ENV !== 'production') cache.set(name, fs.readFileSync(path.join(viewsDir, name), 'utf8'));
    return cache.get(name);
  };
  const fill = (html, values) => html.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => values[key] ?? '');
  const shell = (title, mainClass, content) => fill(view('shell.html'), { TITLE: esc(title) + ' | MA RY', MAIN_CLASS: mainClass, CONTENT: content });

  return async function handlePage(ctx) {
    const { db, req, res, user, url, dataDir } = ctx;
    const p = url.pathname;
    const isAdmin = user?.role === 'admin';

    if (p === '/' && req.method === 'GET') {
      const photos = db.prepare("SELECT id, caption, project, upload_id FROM gallery WHERE album = 'Trabalhos' ORDER BY created_at").all().filter(g => !SYSTEMS.includes(g.project));
      const testimonials = db.prepare("SELECT name, text, created_at FROM testimonials WHERE status = 'approved' ORDER BY created_at DESC LIMIT 30").all();
      const approvedScraps = db.prepare("SELECT COUNT(*) AS n FROM scraps WHERE status = 'approved'").get().n;
      const approvedTestimonials = db.prepare("SELECT COUNT(*) AS n FROM testimonials WHERE status = 'approved'").get().n;
      const deps = '<div class="scrap-mural testimonial-mural" id="depoimentos">' + (testimonials.length
        ? testimonials.map(t => `<article class="scrap-entry testimonial-entry"><header><strong>${esc(ocultarContato(t.name))}</strong><time datetime="${esc(t.created_at)}">${esc(new Date(t.created_at).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }))}</time></header><p>${esc(ocultarContato(t.text))}</p><span class="testimonial-tag">depoimento de cliente 💗</span></article>`).join('')
        : '<p class="scraps-empty">Os primeiros depoimentos vão aparecer aqui. Já é cliente? Escreva o seu na <a href="/cliente">Área do Cliente</a>.</p>') + '</div>';
      return sendHtml(res, 200, fill(view('index.html'), {
        FOTOS: photos.map(g => `<figure class="album-photo"><img loading="lazy" src="/galeria/${esc(g.id)}?v=${esc(g.upload_id.slice(0, 8))}" alt="${esc(g.caption)}"></figure>`).join('') || '<p>As fotos aparecerão aqui em breve.</p>',
        FOTOS_TOTAL: String(photos.length), DEPOIMENTOS: deps,
        SCRAPS_TOTAL: String(approvedScraps + approvedTestimonials),
        STATUS: statusHtml(new Date()),
      }));
    }

    const comunidade = /^\/(comunidade|scrap)\/([a-z0-9-]+)$/.exec(p);
    if (p === '/scrap/sentinela') return redirect(res, '/scrap/movvo'); // o Sentinella virou movvo
    if (comunidade && req.method === 'GET') {
      const file = path.join(comunidade[1], comunidade[2] + '.html');
      if (!fs.existsSync(path.join(viewsDir, file))) return false;
      const html = view(file).replace(/<!--galeria:([a-z0-9,-]+)-->/g, (_, lista) => {
        const projetos = lista.split(',');
        const fotos = db.prepare(`SELECT id, caption, upload_id FROM gallery WHERE album = 'Trabalhos' AND project IN (${projetos.map(() => '?').join(',')}) ORDER BY created_at DESC`).all(...projetos);
        return fotos.map(g => `<figure><img loading="lazy" src="/galeria/${esc(g.id)}?v=${esc(g.upload_id.slice(0, 8))}" alt="${esc(g.caption)}"></figure>`).join('') || '<p>Os trabalhos aparecerão aqui em breve.</p>';
      });
      return sendHtml(res, 200, html);
    }

    const galeria = /^\/galeria\/([0-9a-f-]{36})$/.exec(p);
    if (galeria) {
      const row = db.prepare('SELECT u.* FROM gallery g JOIN uploads u ON u.id = g.upload_id WHERE g.id = ?').get(galeria[1]);
      if (!row) fail(404, 'Imagem não encontrada.');
      return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, headers: { 'Cache-Control': 'public, max-age=600' } });
    }

    const musica = /^\/musicas\/arquivo\/([0-9a-f-]{36})$/.exec(p);
    if (musica) {
      const row = db.prepare('SELECT u.* FROM music m JOIN uploads u ON u.id = m.upload_id WHERE m.id = ?').get(musica[1]);
      if (!row) fail(404, 'Música não encontrada.');
      return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true });
    }

    // ---------- Área do Cliente ----------
    if (p === '/cliente') {
      const wantsPanel = url.searchParams.has('painel') || url.searchParams.has('projeto');
      if (wantsPanel) {
        if (!user) return redirect(res, '/cliente?voltar=' + encodeURIComponent(url.pathname + url.search));
        return sendHtml(res, 200, view('painel.html'));
      }
      if (user) return redirect(res, '/cliente?painel=1');
      const voltar = url.searchParams.get('voltar') || '';
      return sendHtml(res, 200, fill(view('login.html'), { LOGIN_FORM: loginForm(voltar) }));
    }
    const convite = /^\/convite\/([A-Za-z0-9_-]{20,64})$/.exec(p);
    if (convite) {
      const invite = findInvite(db, convite[1]);
      const content = invite
        ? `<h2>Crie sua senha da<br><strong>Área do Cliente</strong></h2><p>Conta: <strong>${esc(invite.email)}</strong></p><form class="login-form" id="invite-form"><input type="hidden" name="token" value="${esc(convite[1])}"><label>Nova senha (mínimo 10 caracteres)<input type="password" name="password" minlength="10" maxlength="200" required autocomplete="new-password"></label><label>Repita a senha<input type="password" name="confirm" minlength="10" maxlength="200" required autocomplete="new-password"></label><p class="login-error" role="alert"></p><button class="button" type="submit">Criar senha e entrar</button></form>${inviteScript}`
        : '<h2>Convite inválido</h2><p>Este link expirou ou já foi usado. Peça um novo convite para a Mary.</p><a class="button" href="/cliente">Ir para o login</a>';
      return sendHtml(res, invite ? 200 : 410, view('login.html').replace(/<section class="login-box login-entry">[\s\S]*?<\/section>/, () => `<section class="login-box login-entry">${content}</section>`));
    }

    if (p === '/musicas/administrar') {
      if (!isAdmin) return redirect(res, user ? '/cliente?painel=1' : '/cliente');
      return sendHtml(res, 200, view('musicas-admin.html'));
    }

    // ---------- Currículo interativo (?imprimir=1 é a versão que vira PDF) ----------
    if (p === '/curriculo' && ['GET', 'HEAD'].includes(req.method)) return sendHtml(res, 200, url.searchParams.has('imprimir') ? impressaoCurriculo(ctx.baseUrl || '') : paginaCurriculo(ctx.baseUrl || '', view('shell.html').match(/<section id="mini-player"[\s\S]*?(?=<script src="\/assets\/player\.js")/)?.[0] || ''));

    // ---------- Política de privacidade ----------
    if (p === '/privacidade' && ['GET', 'HEAD'].includes(req.method)) {
      const empresa = ctx.arquivo?.empresa?.() || {};
      return sendHtml(res, 200, shell('Política de Privacidade', 'pagina-privacidade', privacidadeHtml(empresa, { retencaoDias: Number(process.env.ATENDIMENTO_RETENCAO_DIAS || 180) })));
    }

    // ---------- Livro do Arraso ----------
    if (p === '/burn-book') {
      const posts = db.prepare('SELECT * FROM posts WHERE published = 1 ORDER BY date DESC, created_at DESC').all();
      const list = posts.length ? '<div class="burn-posts">' + posts.map(postCard).join('') + '</div>' : '<p>Os primeiros artigos aparecerão aqui.</p>';
      return sendHtml(res, 200, fill(view('burn-book.html'), { POSTS: list + (isAdmin ? '<p><a href="/burn-book/editar">+ Escrever no Livro do Arraso</a></p>' : '') }));
    }
    if (p === '/burn-book/editar' || p === '/burn-book/editar/') {
      if (!isAdmin) return redirect(res, user ? '/burn-book' : '/cliente');
      const editing = url.searchParams.get('id') ? db.prepare('SELECT * FROM posts WHERE id = ?').get(url.searchParams.get('id')) : null;
      if (req.method === 'POST') return savePost(ctx, editing);
      const all = db.prepare('SELECT id, title, date, published FROM posts ORDER BY date DESC').all();
      return sendHtml(res, 200, shell('Editar Livro do Arraso', 'burn-book burn-editor', editorHtml(editing, all, url.searchParams.get('ok'))));
    }
    const post = /^\/burn-book\/([a-z0-9-]{1,90})$/.exec(p);
    if (post) {
      const row = db.prepare('SELECT * FROM posts WHERE slug = ?').get(post[1]);
      if (!row || (!row.published && !isAdmin)) return false;
      const paragraphs = row.content.split(/\n{2,}/).map(par => '<p>' + esc(par).replace(/\n/g, '<br>') + '</p>').join('');
      return sendHtml(res, 200, shell(row.title, 'burn-book', `<section class="card"><a href="/burn-book">← Livro do Arraso</a><p class="burn-meta">${esc(row.category)} · ${esc(fmtDate(row.date))}</p><h1>${esc(row.title)}</h1>${row.cover_upload_id ? `<img class="burn-cover" src="/burn-book/capa/${esc(row.id)}" alt="">` : ''}${paragraphs}${isAdmin ? `<p><a href="/burn-book/editar?id=${esc(row.id)}">Editar</a></p>` : ''}</section>`));
    }
    const capa = /^\/burn-book\/capa\/([0-9a-f-]{36})$/.exec(p);
    if (capa) {
      const row = db.prepare('SELECT u.*, p.published FROM posts p JOIN uploads u ON u.id = p.cover_upload_id WHERE p.id = ?').get(capa[1]);
      if (!row || (!row.published && !isAdmin)) fail(404, 'Imagem não encontrada.');
      return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true });
    }
    return false;
  };
}

/** Status da Mary pelo horário de São Paulo: online de segunda a sexta, das 10h às 18h. */
export function maryOnline(date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(date).map(x => [x.type, x.value]));
  const weekday = !['Sat', 'Sun'].includes(parts.weekday);
  const hour = Number(parts.hour);
  return { online: weekday && hour >= 10 && hour < 18, weekend: !weekday, beforeOpen: hour < 10, day: parts.weekday };
}
import { iaLigada } from './ia-config.js';
const SEM_NENA = {
  offline: 'offline agora. Até diva precisa do sono de beleza. 💋 Deixa um recado que eu respondo a partir das 10h.',
  weekend: 'offline no fim de semana, recarregando a criatividade. 💋 Deixa um recado que eu respondo na segunda, a partir das 10h.',
};
export const STATUS_TEXT = {
  online: 'estou online, bora tirar uma ideia do papel? ✨',
  offline: 'offline agora. Até diva precisa do sono de beleza. 💋 Mas chama a Nena (aqui no cantinho da tela): ela te ajuda com o atendimento até eu estar disponível, a partir das 10h.',
  weekend: 'offline no fim de semana, recarregando a criatividade. 💋 Mas chama a Nena (aqui no cantinho da tela): ela te ajuda com o atendimento até eu voltar, na segunda, a partir das 10h.',
};
function statusHtml(date) {
  const s = maryOnline(date);
  const key = s.online ? 'online' : (s.weekend || (s.day === 'Fri' && !s.beforeOpen)) ? 'weekend' : 'offline';
  return `<p class="profile-status is-${s.online ? 'online' : 'offline'}" id="mary-status"><span class="status-dot" aria-hidden="true"></span><strong>status da MA RY:</strong> <span class="status-text">${(!iaLigada() && SEM_NENA[key]) || STATUS_TEXT[key]}</span> ${s.online ? '<a href="/?aba=scraps" onclick="if(window.MaryNena){event.preventDefault();window.MaryNena.open();}">Chamar agora 💗</a>' : '<a href="/?aba=scraps" data-view="scraps">Deixar um recado 💌</a>'}</p>
<script>(function(){const T=${JSON.stringify(iaLigada() ? STATUS_TEXT : { ...STATUS_TEXT, ...SEM_NENA })};function upd(){const f=new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',weekday:'short',hour:'numeric',hourCycle:'h23'}).formatToParts(new Date()),p={};f.forEach(x=>p[x.type]=x.value);const we=p.weekday==='Sat'||p.weekday==='Sun',h=+p.hour,on=!we&&h>=10&&h<18,key=on?'online':(we||(p.weekday==='Fri'&&h>=10))?'weekend':'offline';const el=document.getElementById('mary-status');if(!el)return;el.className='profile-status is-'+(on?'online':'offline');el.querySelector('.status-text').textContent=T[key];const a=el.querySelector('a');if(on){a.href='/?aba=scraps';a.removeAttribute('target');a.removeAttribute('data-view');a.onclick=function(e){if(window.MaryNena){e.preventDefault();window.MaryNena.open();}};a.textContent='Chamar agora 💗';}else{a.onclick=null;a.href='/?aba=scraps';a.removeAttribute('target');a.setAttribute('data-view','scraps');a.textContent='Deixar um recado 💌';}}upd();setInterval(upd,60000);})();</script>`;
}

const fmtDate = d =>(d ? d.split('-').reverse().join('/') : '');
const postCard = r => `<article class="burn-post">${r.cover_upload_id ? `<img loading="lazy" src="/burn-book/capa/${esc(r.id)}" alt="">` : ''}<p class="burn-meta">${esc(r.category)} · ${esc(fmtDate(r.date))}</p><h3>${esc(r.title)}</h3><p>${esc(r.content.slice(0, 220))}${r.content.length > 220 ? '…' : ''}</p><a class="button" href="/burn-book/${esc(r.slug)}">Abrir o babado</a></article>`;

function editorHtml(post, all, saved) {
  const v = post || { title: '', category: '', date: new Date().toISOString().slice(0, 10), content: '', published: 1 };
  return `<section class="card"><a href="/burn-book">← Livro do Arraso</a><h1>${post ? 'Editar publicação' : 'Nova publicação'}</h1>${saved ? '<p class="notice">Publicação salva.</p>' : ''}
  <form method="post" enctype="multipart/form-data" action="/burn-book/editar${post ? '?id=' + esc(post.id) : ''}">
  <label>Título<input name="title" maxlength="160" required value="${esc(v.title)}"></label>
  <label>Categoria<input name="category" maxlength="60" value="${esc(v.category)}" placeholder="Marketing, Cultura pop, Desabafo…"></label>
  <label>Data<input type="date" name="date" required value="${esc(v.date)}"></label>
  <label>Imagem de capa (JPG, PNG ou WebP; até 8 MB)${post?.cover_upload_id ? ' — deixe vazio para manter a atual' : ''}<input type="file" name="cover" accept="image/jpeg,image/png,image/webp"></label>
  <label>Texto (deixe uma linha em branco entre parágrafos)<textarea name="content" maxlength="40000" required>${esc(v.content)}</textarea></label>
  <label><input type="checkbox" name="published" ${v.published ? 'checked' : ''}> Publicado (desmarque para guardar como rascunho)</label>
  ${post ? '<label><input type="checkbox" name="delete"> Excluir esta publicação</label>' : ''}
  <button class="primary">Salvar</button></form></section>
  <section class="card"><h2>Todas as publicações</h2>${all.length ? '<ul>' + all.map(r => `<li><a href="/burn-book/editar?id=${esc(r.id)}">${esc(r.title)}</a> · ${esc(fmtDate(r.date))}${r.published ? '' : ' · rascunho'}</li>`).join('') + '</ul>' : '<p>Nenhuma publicação ainda.</p>'}<p><a href="/burn-book/editar">+ Nova publicação</a></p></section>`;
}

async function savePost({ db, req, res, user, dataDir, lixeira }, existing) {
  const b = await readBody(req, 9 * MB);
  const f = b.fields || b;
  if (existing && f.delete === 'on') {
    lixeira.mover({ tipo: 'burnbook', titulo: r => r.title, tabela: 'posts', id: existing.id, por: user.id });
    audit(db, user.id, 'burnbook_excluido', existing.id);
    return redirect(res, '/burn-book/editar?ok=1');
  }
  const title = String(f.title || '').trim().slice(0, 160), content = String(f.content || '').trim().slice(0, 40000);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(f.date) ? f.date : fail(400, 'Data inválida.');
  if (!title || !content) fail(400, 'Preencha título e texto.');
  let cover = existing?.cover_upload_id || null;
  if (b.files?.cover?.data?.length) {
    const up = saveUpload(db, dataDir, { kind: 'burnbook', file: b.files.cover, allowed: IMAGES, maxBytes: 8 * MB });
    if (cover) deleteUpload(db, dataDir, cover);
    cover = up.id;
  }
  const published = f.published === 'on' ? 1 : 0;
  const category = String(f.category || '').trim().slice(0, 60);
  let id = existing?.id;
  if (existing) {
    db.prepare('UPDATE posts SET title=?, category=?, date=?, content=?, cover_upload_id=?, published=?, updated_at=? WHERE id=?').run(title, category, date, content, cover, published, now(), id);
  } else {
    id = newId();
    const base = title.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'post';
    let slug = base, n = 2;
    while (db.prepare('SELECT 1 FROM posts WHERE slug = ?').get(slug) || ['editar', 'capa'].includes(slug)) slug = base + '-' + n++;
    db.prepare('INSERT INTO posts (id, slug, title, category, date, content, cover_upload_id, published, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, slug, title, category, date, content, cover, published, now(), now());
  }
  audit(db, user.id, 'burnbook_salvo', id);
  return redirect(res, '/burn-book/editar?id=' + id + '&ok=1');
}

function loginForm(voltar) {
  const safe = /^\/cliente\?(painel|projeto)=[A-Za-z0-9-]*(&[a-z]+=[A-Za-z0-9-]*)*$/.test(voltar) ? voltar : '/cliente?painel=1';
  return `<form class="login-form" id="login-form"><label class="login-linha"><span>E-mail:</span><input type="email" name="email" required autocomplete="username" maxlength="254"></label><small class="login-dica">ex.: voce@seunegocio.com.br</small><label class="login-linha"><span>Senha:</span><input type="password" name="password" required autocomplete="current-password" maxlength="200"></label><p class="login-error" role="alert"></p><button class="button" type="submit">Entrar</button></form><p class="login-criancas"><a href="/criancas">🧸 É criança? Entre no Cantinho das Crianças</a></p>
<script>(function(){const f=document.querySelector('#login-form');f.addEventListener('submit',async e=>{e.preventDefault();const b=f.querySelector('button'),err=f.querySelector('.login-error');b.disabled=true;err.textContent='';try{const d=Object.fromEntries(new FormData(f));const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await r.json();if(!r.ok)throw Error(j.error);try{sessionStorage.setItem("mary-xp-login","1");sessionStorage.removeItem("mary-xp-welcome")}catch(_){}if(window.MaryBoasVindas)MaryBoasVindas(${JSON.stringify(safe)});else location.href=${JSON.stringify(safe)};}catch(x){err.textContent=x.message||'Não foi possível entrar.';b.disabled=false;}});})();</script>`;
}

const inviteScript = `<script>(function(){const f=document.querySelector('#invite-form');f.addEventListener('submit',async e=>{e.preventDefault();const b=f.querySelector('button'),err=f.querySelector('.login-error');const d=Object.fromEntries(new FormData(f));if(d.password!==d.confirm){err.textContent='As senhas não são iguais.';return;}b.disabled=true;err.textContent='';try{const r=await fetch('/api/convite',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:d.token,password:d.password})});const j=await r.json();if(!r.ok)throw Error(j.error);try{sessionStorage.setItem('mary-xp-login','1');sessionStorage.removeItem('mary-xp-welcome')}catch(_){}location.href='/cliente?painel=1';}catch(x){err.textContent=x.message;b.disabled=false;}});})();</script>`;
