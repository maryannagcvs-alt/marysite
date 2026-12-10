import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { openDatabase, newId, now } from './src/db.js';
import { HttpError, sendJson, sendHtml, serveStatic, redirect, parseCookies, readBody } from './src/http.js';
import { createPush } from './src/push.js';
import { limparContasTeste } from './src/limpeza-teste.js';
import { configJs } from './src/ia-config.js';
import { currentUser, destroySession, clearCookie, createUser, createInvite } from './src/auth.js';
import { handleApi } from './src/api.js';
import { createPages } from './src/pages.js';
import { createAssistentes } from './src/assistentes.js';
import { createGoogle } from './src/google.js';
import { createCoordenacao } from './src/coordenacao.js';
import { createNegocios } from './src/negocios.js';
import { createArquivo } from './src/arquivo.js';
import { createJuridico } from './src/juridico.js';
import { createWinks } from './src/winks.js';
import { createLixeira } from './src/lixeira.js';
import { createConquistas, CATALOGO_PADRAO } from './src/conquistas.js';
import { createMembros } from './src/membros.js';
import { createCriancas } from './src/criancas.js';
import { createSocial } from './src/social.js';
import { createCaderno } from './src/caderno.js';
import { createPontos } from './src/pontos.js';
import { createCity } from './src/city.js';
import { createCinema } from './src/cinema.js';
import { createAcademia } from './src/academia.js';
import { createEscola } from './src/escola.js';
import { createCopiadora } from './src/copiadora.js';
import { createMaryOs } from './src/mary-os.js';
import { receberImportacao, aplicarImportacaoPendente } from './src/importar.js';

const root = import.meta.dirname;

/** Coloca a galeria original no banco na primeira vez (fotos recuperadas do site antigo). */
function seedGallery(db, dataDir) {
  if (db.prepare('SELECT 1 FROM gallery LIMIT 1').get()) return;
  const captionsFile = path.join(root, 'scripts', 'galeria-inicial.json');
  const sourceDir = path.join(root, 'arquivos', 'galeria');
  if (!fs.existsSync(captionsFile) || !fs.existsSync(sourceDir)) return;
  const captions = JSON.parse(fs.readFileSync(captionsFile, 'utf8'));
  fs.mkdirSync(path.join(dataDir, 'uploads', 'gallery'), { recursive: true });
  let order = 0;
  for (const [id, caption] of Object.entries(captions)) {
    const src = path.join(sourceDir, id + '.png');
    if (!fs.existsSync(src)) continue;
    const album = caption === 'Mary Gonçalves' ? 'Mary' : 'Trabalhos';
    const project = caption.startsWith('PortexCondo') ? 'portexcondo' : caption.startsWith('Rações e Pesca Freitas') ? 'social-media' : caption.startsWith('Adesivos da Mary') ? 'adesivos' : '';
    const uploadId = newId();
    // Link físico quando possível (não ocupa espaço extra); se não der, copia.
    try { fs.linkSync(src, path.join(dataDir, 'uploads', 'gallery', uploadId)); } catch { fs.copyFileSync(src, path.join(dataDir, 'uploads', 'gallery', uploadId)); }
    const at = new Date(Date.UTC(2026, 0, 1, 0, 0, order++)).toISOString();
    db.prepare('INSERT INTO uploads (id, kind, owner, name, type, size, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?)').run(uploadId, 'gallery', id + '.png', 'image/png', fs.statSync(src).size, at);
    db.prepare('INSERT INTO gallery (id, album, project, caption, upload_id, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(id, album, project, caption, uploadId, at);
  }
}

export function createApp({ dataDir = path.join(root, 'data'), baseUrl, aiClient, googleFetch, asaasFetch, checarSite, pushEnviar } = {}) {
  const db = openDatabase(dataDir);
  const membros = createMembros({ db, dataDir });
  const push = createPush(db, dataDir, pushEnviar ? { enviar: pushEnviar } : {}); // avisos no celular (Web Push)
  const criancas = createCriancas({ db, dataDir, push }); // Cantinho das Crianças (papel 'crianca')
  seedGallery(db, dataDir);
  const handlePage = createPages(path.join(root, 'views'));
  const google = createGoogle({ db, dataDir, fetchImpl: googleFetch });
  const coord = createCoordenacao(db);
  const negocios = createNegocios({ db, dataDir, coord });
  const arquivo = createArquivo({ db, dataDir, contratosDir: path.join(root, 'contratos'), negocios, coord });
  const juridico = createJuridico({ db, dataDir, contratosDir: path.join(root, 'contratos'), arquivo, negocios, coord });
  const lixeira = createLixeira({ db, dataDir });
  const winks = createWinks({ db, dataDir, lixeira });
  const conquistas = createConquistas({ db, arquivo: CATALOGO_PADRAO(root) });
  const social = createSocial({ db, dataDir, lixeira, conquistas });
  const caderno = createCaderno({ db, dataDir, lixeira, conquistas });
  const pontos = createPontos({ db });
  const city = createCity(db, dataDir, { aiClient });
  const cinema = createCinema(db); // Cinema MA RY: aprovações dentro da The Mary City
  const escola = createEscola(db, { notifyAdmins: x => negocios.notifyAdmins(x) }); // Escola MA RY: como fazer
  const copiadora = createCopiadora(db); // Copiadora MA RY: o que posso utilizar
  const academia = createAcademia(db, { city, escola }); // Academia MA RY: o que o cliente precisa fazer
  const maryOs = createMaryOs(db, { coord, asaasFetch, dataDir, checarSite, gerarRecorrencias: negocios.gerarRecorrencias });
  const assistentes = createAssistentes({ lixeira, winks, db, viewsDir: path.join(root, 'views'), promptsDir: path.join(root, 'prompts'), client: aiClient, google, coord, negocios, push });
  const publicDir = path.join(root, 'public');
  // em produção, scripts e estilos minificados (npm run build) têm prioridade; o resto vem de public/
  const distDir = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(root, 'dist')) ? path.join(root, 'dist') : null;

  const server = http.createServer(async (req, res) => {
    const secure = req.headers['x-forwarded-proto'] === 'https' || Boolean(req.socket.encrypted);
    const host = req.headers.host || 'localhost';
    const origin = baseUrl || `${secure ? 'https' : 'http'}://${host}`;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-src 'self' https://www.youtube-nocookie.com https://open.spotify.com; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.giphy.com; media-src 'self'; connect-src 'self' https://api.giphy.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const url = new URL(req.url, 'http://local');
    const isApi = url.pathname.startsWith('/api/');
    try {
      // liga/desliga da Nena e da Nany para as páginas (window.MARY_IA)
      if (url.pathname === '/config.js') { res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(configJs()); }
      // verificação de saúde (Railway/Docker): responde rápido, sem sessão, e confere se o banco abre
      // envio dos dados do computador (só com IMPORTAR_TOKEN definida; ver src/importar.js)
      if (await receberImportacao(req, res, url, dataDir)) return;
      if (url.pathname === '/saude' && ['GET', 'HEAD'].includes(req.method)) { db.prepare('SELECT 1').get(); return sendJson(res, 200, { ok: true }); }
      // Proteção contra envio de formulários a partir de outros sites
      if (!['GET', 'HEAD'].includes(req.method) && url.pathname !== '/api/asaas/webhook' && !/^\/api\/automacoes\/[\w-]+\/execucao$/.test(url.pathname)) { // webhooks (Asaas e registro de execução das automações) são validados pelo token próprio
        const from = req.headers.origin;
        let fromHost = ''; try { fromHost = new URL(from).host; } catch {}
        if (!from || fromHost !== host) throw new HttpError(403, 'Origem não permitida.');
      }
      const sessao = currentUser(db, req);
      // modo "ver como visitante": só a administradora liga; enquanto ligado, o site a trata como visitante (só tira permissões)
      if (url.pathname === '/api/visitante/entrar' && req.method === 'POST') {
        if (sessao?.role !== 'admin') throw new HttpError(403, 'Só a administradora pode usar o modo visitante.');
        res.setHeader('Set-Cookie', 'mary_visitante=1; Path=/; SameSite=Lax' + (secure ? '; Secure' : ''));
        return sendJson(res, 200, { ok: true });
      }
      if (url.pathname === '/api/visitante/sair' && req.method === 'POST') {
        res.setHeader('Set-Cookie', 'mary_visitante=; Path=/; Max-Age=0; SameSite=Lax' + (secure ? '; Secure' : ''));
        return sendJson(res, 200, { ok: true });
      }
      const comoVisitante = sessao?.role === 'admin' && parseCookies(req).mary_visitante === '1';
      // conta infantil: só /criancas, /assets e /api/criancas/* (o resto da API responde 403; páginas voltam para /criancas)
      if (sessao?.role === 'crianca' && criancas.bloquear({ url, res, req })) return;
      // contas de membro só valem nas rotas novas; no resto do site o membro é visitante
      const user = comoVisitante ? null : membros.filtrar(sessao, url.pathname);
      if (sessao?.role === 'membro' && url.pathname === '/cliente') return redirect(res, '/?conta=1');
      const ip = (process.env.TRUST_PROXY ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : '') || req.socket.remoteAddress || '';
      const ctx = { db, req, res, user, url, dataDir, ip, secure, baseUrl: origin, assistentes, google, negocios, arquivo, juridico, winks, lixeira, conquistas, membros, social, caderno, pontos };

      if (await maryOs.asaasWebhook(ctx) !== false) return;
      if (await maryOs.automacaoWebhook(ctx) !== false) return;
      if (await maryOs.resultadosCliente(ctx) !== false) return;
      if (await push.rota(ctx, readBody)) return;
      if (await criancas.handle(ctx) !== false) return;
      if (await maryOs.handle(ctx) !== false) return;
      if (await city.handle(ctx) !== false) return;
      if (await cinema.handle(ctx) !== false) return;
      if (await academia.handle(ctx) !== false) return;
      if (await escola.handle(ctx) !== false) return;
      if (await copiadora.handle(ctx) !== false) return;
      if (isApi) return await handleApi(ctx);
      if (url.pathname === '/google/retorno') {
        if (user?.role !== 'admin') return redirect(res, '/cliente');
        if (url.searchParams.get('error')) return redirect(res, '/cliente?painel=1&google=cancelado');
        await google.finish(user, { code: url.searchParams.get('code'), state: url.searchParams.get('state') }, origin);
        return redirect(res, '/cliente?painel=1&google=conectado');
      }
      if (url.pathname === '/sair') { destroySession(db, req); return redirect(res, '/?ate-logo=1', { 'Set-Cookie': clearCookie(secure) }); }
      // ícone da aba para navegadores que procuram /favicon.ico (o "m" da logo)
      if (['GET', 'HEAD'].includes(req.method) && url.pathname === '/favicon.ico' && serveStatic(req, res, publicDir, '/assets/favicon-32.png')) return;
      if (['GET', 'HEAD'].includes(req.method) && (url.pathname.startsWith('/assets/') || url.pathname === '/manifest.webmanifest')) {
        if (distDir && /\.(js|css)$/.test(url.pathname) && serveStatic(req, res, distDir, url.pathname)) return;
        if (serveStatic(req, res, publicDir, url.pathname)) return;
      }
      if (await winks.pagina(ctx) !== false) return;
      if (await handlePage(ctx) !== false) return;
      sendHtml(res, 404, '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/assets/site.css"><main class="card" style="margin:3rem auto;max-width:30rem;padding:2rem;text-align:center"><h1>Página não encontrada</h1><p>Esse scrap se perdeu na internet. 💔</p><a href="/">Voltar ao perfil</a></main>');
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) console.error(error);
      const message = status === 500 ? 'Algo deu errado. Tente novamente.' : error.message;
      if (res.headersSent) return res.end();
      if (isApi || req.headers['content-type']?.includes('json')) sendJson(res, status, { error: message });
      else sendHtml(res, status, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/assets/site.css"><main class="card" style="margin:3rem auto;max-width:30rem;padding:2rem;text-align:center"><h1>Ops!</h1><p>${message.replace(/[<>&]/g, '')}</p><a href="javascript:history.back()">Voltar</a></main>`);
    }
  });
  return { server, db };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const port = Number(process.env.PORT || 3000);
  aplicarImportacaoPendente(path.resolve(root, process.env.DATA_DIR || 'data'));
  const { server, db } = createApp({ dataDir: path.resolve(root, process.env.DATA_DIR || 'data'), baseUrl: process.env.BASE_URL });
  primeiraAdmin(db);
  // só no site no ar: no computador, as contas de teste são usadas nos testes e não podem sumir
  if (process.env.NODE_ENV === 'production') limparContasTeste(db, path.resolve(root, process.env.DATA_DIR || 'data')); // contas de teste do computador (aprovado em 01/12/2026)
  server.listen(port, () => console.log(`MA RY no ar em http://localhost:${port}`));
}

/** Banco novo (ex.: primeiro deploy no Railway): se ADMIN_EMAIL estiver definida e ainda não houver administradora,
 *  cria a conta e mostra no log um link de uso único para ela criar a senha. Não faz nada se já existir admin. */
export function primeiraAdmin(db, email = process.env.ADMIN_EMAIL, base = process.env.BASE_URL || 'http://localhost:' + (process.env.PORT || 3000)) {
  if (!email || db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) return null;
  const existente = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim().toLowerCase());
  const user = existente || createUser(db, { email, name: 'Mary', role: 'admin' });
  if (existente) db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
  const link = base.replace(/\/$/, '') + '/convite/' + createInvite(db, user.id);
  console.log('PRIMEIRO ACESSO: abra este link para criar a senha da administração (vale 7 dias, uso único): ' + link);
  return link;
}

export { now };
