import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { Readable } from 'node:stream';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };

export function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
const ASSET_VERSION = Date.now().toString(36);
export function sendHtml(res, status, html, extraHeaders = {}) {
  html = html.replace(/(["(]\/assets\/[\w.-]+\.(?:css|js))([")])/g, '$1?v=' + ASSET_VERSION + '$2');
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders });
  res.end(html);
}
export function redirect(res, location, headers = {}) {
  res.writeHead(303, { Location: location, ...headers });
  res.end();
}

export function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

async function readRaw(req, limit) {
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > limit) fail(413, 'Arquivo ou mensagem grande demais.');
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) fail(413, 'Arquivo ou mensagem grande demais.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Lê JSON (o painel envia JSON sem Content-Type) ou formulário. */
export async function readBody(req, limit = 256 * 1024) {
  const type = req.headers['content-type'] || '';
  if (type.startsWith('multipart/form-data')) return readMultipart(req, limit);
  const raw = await readRaw(req, limit);
  if (type.startsWith('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(raw.toString('utf8')));
  if (!raw.length) return {};
  try { const data = JSON.parse(raw.toString('utf8')); return data && typeof data === 'object' ? data : {}; }
  catch { fail(400, 'Dados inválidos.'); }
}

/** Multipart usando o parser nativo do Node (undici). Retorna { fields, files }. */
export async function readMultipart(req, limit) {
  const raw = await readRaw(req, limit);
  const request = new Request('http://local/', { method: 'POST', headers: { 'content-type': req.headers['content-type'] }, body: raw });
  let form;
  try { form = await request.formData(); } catch { fail(400, 'Formulário inválido.'); }
  const fields = {}; const files = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === 'string') { if (key in fields) fields[key] = [].concat(fields[key], value); else fields[key] = value; }
    else files[key] = { name: value.name || 'arquivo', type: value.type || 'application/octet-stream', data: Buffer.from(await value.arrayBuffer()) };
  }
  return { fields, files, multipart: true };
}

const MIME = { '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };

const COMPRIMIR = /\.(css|js|svg|json|webmanifest|html|txt)$/i;
const gzCache = new Map(); // arquivo → { chave, buf } (comprime uma vez por versão do arquivo)
const PRODUCAO = process.env.NODE_ENV === 'production';
export function serveStatic(req, res, baseDir, urlPath) {
  let decoded; try { decoded = decodeURIComponent(urlPath); } catch { return false; }
  const file = path.normalize(path.join(baseDir, decoded));
  if (!file.startsWith(baseDir + path.sep)) return false;
  let stat; try { stat = fs.statSync(file); } catch { return false; }
  if (!stat.isFile() || /\.map$/i.test(file)) return false; // source maps nunca são públicos
  if (/\.mp4$/i.test(file)) { sendFile(req, res, file, { type: 'video/mp4', name: path.basename(file), inline: true }); return true; } // vídeo precisa de Range (sem isso o iPhone não toca)
  const etag = '"' + stat.size.toString(36) + '-' + Math.floor(stat.mtimeMs).toString(36) + '"';
  // cache de 1 ano só para a versão atual (a que o HTML carimba); "?v=1" escrito à mão é revalidado, senão o navegador fica preso numa versão velha
  const versionado = (String(req.url || '').match(/[?&]v=([\w-]+)/) || [])[1] === ASSET_VERSION;
  const headers = { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', ETag: etag, Vary: 'Accept-Encoding',
    'Cache-Control': PRODUCAO && versionado ? 'public, max-age=31536000, immutable' : /.(css|js)$/.test(file) ? 'no-cache' : 'public, max-age=3600' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(), true; }
  if (COMPRIMIR.test(file) && /gzip/i.test(req.headers['accept-encoding'] || '') && stat.size > 1024 && stat.size < 8 * 1024 * 1024) {
    let c = gzCache.get(file);
    if (!c || c.chave !== etag) { c = { chave: etag, buf: zlib.gzipSync(fs.readFileSync(file), { level: 9 }) }; gzCache.set(file, c); }
    res.writeHead(200, { ...headers, 'Content-Encoding': 'gzip', 'Content-Length': c.buf.length });
    return res.end(req.method === 'HEAD' ? undefined : c.buf), true;
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  if (req.method === 'HEAD') return res.end(), true;
  fs.createReadStream(file).pipe(res);
  return true;
}

/** Envia um arquivo enviado, com suporte a Range (necessário para o áudio avançar/voltar). */
export function sendFile(req, res, file, { type, name, inline, privateCache, headers: extra = {} }) {
  let stat; try { stat = fs.statSync(file); } catch { fail(404, 'Arquivo não encontrado.'); }
  const safeInline = inline && /^(image\/(png|jpeg|webp|gif)|audio\/|video\/|application\/pdf)/.test(type);
  const headers = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Cache-Control': privateCache ? 'private, no-store' : 'public, max-age=86400',
    'Content-Disposition': (safeInline ? 'inline' : 'attachment') + "; filename*=UTF-8''" + encodeURIComponent(name || 'arquivo'),
    ...extra,
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range) {
    let start = range[1] === '' ? stat.size - Number(range[2]) : Number(range[1]);
    let end = range[1] !== '' && range[2] !== '' ? Number(range[2]) : stat.size - 1;
    if (start < 0 || start >= stat.size || end < start) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); return res.end(); }
    end = Math.min(end, stat.size - 1);
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${stat.size}`, 'Content-Length': end - start + 1 });
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...headers, 'Content-Length': stat.size });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

export const streamFrom = Readable;
