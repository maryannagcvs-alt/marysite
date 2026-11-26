// Converte a cópia capturada do site (paginas/ + arquivos/) em views/ e public/.
// Rodar uma vez: node scripts/preparar-views.js
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const src = p => path.join(root, 'paginas', p);
const out = p => { const f = path.join(root, p); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };
const read = p => fs.readFileSync(src(p), 'utf8');

function replaceOnce(text, from, to, label) {
  if (!text.includes(from)) throw new Error('Trecho não encontrado: ' + label);
  return text.replace(from, () => to);
}

// 1. CSS compartilhado (idêntico em todas as páginas)
const index = read('index.html');
const css = index.match(/<style>([\s\S]*?)<\/style>/)[1];
fs.writeFileSync(out('public/assets/site.css'), css + `
/* --- adições do servidor próprio --- */
.login-form{display:grid;gap:.6rem;text-align:left}
.login-form label{display:grid;gap:.25rem;font-weight:600}
.login-form input{padding:.5rem;border:1px solid #c9a3bb;border-radius:4px;font:inherit}
.login-error{color:#b00045;font-weight:600;min-height:1.2em}
.public-testimonials{margin-top:1rem}
.public-testimonials article{border-top:1px dashed #e7b8d3;padding:.6rem 0}
.public-testimonials small{color:#8a4b72}
.burn-posts{display:grid;gap:1rem}
.burn-post{display:grid;gap:.4rem;border:1px dashed #e7b8d3;padding:.8rem;border-radius:8px;background:#fff}
.burn-post img{max-width:100%;border-radius:6px}
.burn-meta{color:#8a4b72;font-size:.85rem}
.burn-editor form{display:grid;gap:.6rem}
.burn-editor label{display:grid;gap:.25rem}
.burn-editor textarea{min-height:14rem}
`);

const stripCommon = html => html
  .replace(/<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="/assets/site.css">')
  .replace(/<script>\(function\(\)\{function c\(\)[\s\S]*?<\/script>/g, '') // script do Cloudflare
  .replace(/<script>if\("serviceWorker" in navigator\)[\s\S]*?<\/script>/g, '');

// 2. Página inicial com trechos dinâmicos
let home = stripCommon(index);
home = home.replace(/<section class="card" id="fotos" aria-label="Fotos"><div class="album-grid">[\s\S]*?<\/div><\/section>/,
  '<section class="card" id="fotos" aria-label="Fotos"><div class="album-grid">{{FOTOS}}</div></section>');
home = replaceOnce(home, 'fotos <strong>8</strong>', 'fotos <strong>{{FOTOS_TOTAL}}</strong>', 'contador de fotos');
home = home.replace(/(<section class="home-mural">[\s\S]*?<\/section>)/, '$1{{DEPOIMENTOS}}');
if (!home.includes('{{FOTOS}}') || !home.includes('{{DEPOIMENTOS}}')) throw new Error('marcadores da home');
fs.writeFileSync(out('views/index.html'), home);

// 3. Páginas estáticas
const staticPages = ['comunidade/acordar-cedo', 'comunidade/odeio-burocracia', 'comunidade/digitassaum', 'comunidade/ajuda',
  'comunidade/desce-e-arrasa', 'comunidade/pareco-metido', 'comunidade/sou-legal',
  'scrap/portexcondo', 'scrap/sentinela', 'scrap/portextv', 'scrap/portexlite', 'scrap/social-media'];
for (const p of staticPages) fs.writeFileSync(out('views/' + p + '.html'), stripCommon(read(p + '.html')));

// 4. Login (antes dependia da conta do ChatGPT)
let login = stripCommon(read('cliente.html'));
login = login.replace(/<section class="login-box login-entry">[\s\S]*?<\/section>/,
  `<section class="login-box login-entry"><h2>Entre na sua<br><strong>Área do Cliente</strong></h2>{{LOGIN_FORM}}<p class="login-help">Não consegue acessar? <a href="https://wa.me/5511942796857" target="_blank" rel="noopener noreferrer">Fale com a Mary pelo WhatsApp</a>.</p></section>`);
if (!login.includes('{{LOGIN_FORM}}')) throw new Error('marcador do login');
fs.writeFileSync(out('views/login.html'), login);

// 5. Painel (Área do Cliente XP)
let panel = stripCommon(read('cliente__painel-1.html'));
panel = replaceOnce(panel, '<a href="/signout-with-chatgpt?returnTo=%2Fcliente" target="_top">', '<a href="/sair">', 'link de sair');
panel = replaceOnce(panel, 'E-mail usado pelo cliente para entrar no ChatGPT', 'E-mail do cliente (login da Área do Cliente)', 'rótulo de e-mail');
panel = replaceOnce(panel, "{ const project = await api('projects',{...fields,services:data.getAll('service').map(Number)}); await open(project.id); }",
  "{ const project = await api('projects',{...fields,services:data.getAll('service').map(Number)}); await open(project.id); if(project.inviteUrl){msg('Projeto criado. Envie ao cliente este link para ele criar a senha: '+project.inviteUrl);return;} }", 'criação de projeto');
panel = replaceOnce(panel, "<p>A conta convidada precisa ter acesso ao site.</p>",
  "'+(p.inviteUrl?'<label>Convite para o cliente criar a senha<input readonly value=\"'+esc(p.inviteUrl)+'\"></label><p>Envie este link ao cliente. Ele vale por 7 dias e só pode ser usado uma vez.</p>':'<p>O cliente já tem acesso com e-mail e senha.</p>')+'", 'compartilhar projeto');
fs.writeFileSync(out('views/painel.html'), panel);

// 6. Burn Book e biblioteca musical
let burn = stripCommon(read('burn-book.html'));
burn = burn.replace(/<section class="card"><h2>Publicações recentes<\/h2>[\s\S]*?<\/section>/, '<section class="card"><h2>Publicações recentes</h2>{{POSTS}}</section>');
if (!burn.includes('{{POSTS}}')) throw new Error('marcador do burn book');
fs.writeFileSync(out('views/burn-book.html'), burn);
// Casca genérica (cabeçalho + rodapé + player) para páginas novas
const shell = burn.replace(/<main class="burn-book">[\s\S]*?<\/main>/, '<main class="{{MAIN_CLASS}}">{{CONTENT}}</main>').replace(/<title>[^<]*<\/title>/, '<title>{{TITLE}}</title>');
fs.writeFileSync(out('views/shell.html'), shell);
fs.writeFileSync(out('views/musicas-admin.html'), stripCommon(read('musicas/administrar.html')));

// 7. Arquivos públicos
fs.cpSync(path.join(root, 'arquivos/assets'), path.join(root, 'public/assets'), { recursive: true });
fs.copyFileSync(src('manifest.webmanifest'), out('public/manifest.webmanifest'));

// 8. Legendas da galeria (tiradas do texto alternativo das páginas)
const captions = {};
for (const file of ['index.html', 'scrap/portexcondo.html', 'scrap/social-media.html', 'scrap/sentinela.html', 'scrap/portextv.html', 'scrap/portexlite.html']) {
  for (const m of read(file).matchAll(/src="\/galeria\/([0-9a-f-]{36})"[^>]*alt="([^"]*)"/g)) if (m[2]) captions[m[1]] ||= m[2];
}
fs.writeFileSync(out('scripts/galeria-inicial.json'), JSON.stringify(captions, null, 2));
console.log('Views prontas. Legendas da galeria:', Object.keys(captions).length);
