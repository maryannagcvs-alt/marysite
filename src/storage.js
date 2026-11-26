import fs from 'node:fs';
import path from 'node:path';
import { newId, now } from './db.js';
import { fail } from './http.js';

export const MB = 1024 * 1024;

/** Detecta o tipo real pelo conteúdo (não confia na extensão nem no navegador). */
export function sniff(buf) {
  const hex = buf.subarray(0, 12).toString('hex');
  if (hex.startsWith('89504e470d0a1a0a')) return 'image/png';
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (hex.startsWith('52494646') && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (hex.startsWith('474946383')) return 'image/gif';
  if (hex.startsWith('25504446')) return 'application/pdf';
  if (buf.subarray(0, 3).toString() === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  if (buf.subarray(4, 8).toString() === 'ftyp') return 'audio/mp4';
  if (buf.subarray(0, 4).toString() === 'OggS') return 'audio/ogg';
  if (hex.startsWith('52494646') && buf.subarray(8, 12).toString() === 'WAVE') return 'audio/wav';
  if (hex.startsWith('1a45dfa3')) return 'audio/webm';
  return null;
}

export function saveUpload(db, dataDir, { kind, owner = null, file, allowed, maxBytes }) {
  if (!file || !file.data?.length) fail(400, 'Selecione um arquivo.');
  if (file.data.length > maxBytes) fail(413, `O arquivo passa do limite de ${Math.round(maxBytes / MB)} MB.`);
  const detected = sniff(file.data);
  if (allowed) {
    if (!detected || !allowed.includes(detected)) fail(400, 'Formato de arquivo não aceito.');
  }
  const type = detected || 'application/octet-stream';
  const id = newId();
  const dir = path.join(dataDir, 'uploads', kind);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, id), file.data);
  const name = path.basename(String(file.name || 'arquivo')).replace(/[\u0000-\u001f]/g, '').slice(0, 180) || 'arquivo';
  db.prepare('INSERT INTO uploads (id, kind, owner, name, type, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, kind, owner, name, type, file.data.length, now());
  return { id, name, type, size: file.data.length };
}

export function uploadPath(dataDir, row) {
  return path.join(dataDir, 'uploads', row.kind, row.id);
}

export function deleteUpload(db, dataDir, id) {
  const row = db.prepare('SELECT * FROM uploads WHERE id = ?').get(id);
  if (!row) return;
  db.prepare('DELETE FROM uploads WHERE id = ?').run(id);
  fs.rmSync(uploadPath(dataDir, row), { force: true });
}

export const IMAGES = ['image/png', 'image/jpeg', 'image/webp'];
export const AUDIO = ['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/webm'];
