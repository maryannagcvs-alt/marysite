// Levar os dados do computador (banco + uploads + chave) para o servidor sem SSH (ex.: Railway).
// Só funciona com a variável IMPORTAR_TOKEN definida (24+ caracteres). Depois de usar, apague a variável.
//
// 1) O computador envia o pacote do preparar-dados.ps1 em partes:
//      PUT /importar-dados?parte=1&total=4   (Authorization: Bearer <IMPORTAR_TOKEN>)
// 2) Com todas as partes, o servidor junta, confere se o pacote abre e tem o banco, e reinicia.
// 3) Ao ligar, aplicarImportacaoPendente() guarda os dados atuais em antes-da-restauracao-<data>/
//    (nada é apagado) e coloca os do pacote no lugar.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const BANCO_NO_PACOTE = /^(?:\.\/)?(ma-ry-\d{8}-\d{4}\.db)$/;

function bancoDoPacote(arquivo) {
  const lista = execFileSync('tar', ['-tzf', path.basename(arquivo)], { cwd: path.dirname(arquivo), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n');
  for (const linha of lista) { const m = linha.trim().match(BANCO_NO_PACOTE); if (m) return m[1]; }
  return null;
}

function tokenOk(req, esperado) {
  if (!esperado || esperado.length < 24) return false;
  const recebido = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const a = crypto.createHash('sha256').update(recebido).digest(), b = crypto.createHash('sha256').update(esperado).digest();
  return crypto.timingSafeEqual(a, b);
}

const responder = (res, status, obj) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

/** Trata PUT /importar-dados. Devolve true se a rota era esta. */
export async function receberImportacao(req, res, url, dataDir, { token = process.env.IMPORTAR_TOKEN, reiniciar = () => setTimeout(() => process.exit(1), 1000) } = {}) {
  if (url.pathname !== '/importar-dados') return false;
  if (!token) { responder(res, 404, { error: 'Não encontrado.' }); return true; }
  if (req.method !== 'PUT') { responder(res, 405, { error: 'Use PUT.' }); return true; }
  if (!tokenOk(req, token)) { responder(res, 403, { error: 'Token inválido.' }); return true; }
  const parte = Number(url.searchParams.get('parte')), total = Number(url.searchParams.get('total'));
  if (!Number.isInteger(parte) || !Number.isInteger(total) || total < 1 || total > 200 || parte < 1 || parte > total) { responder(res, 400, { error: 'Informe parte e total.' }); return true; }

  const pasta = path.join(dataDir, 'importar');
  fs.mkdirSync(pasta, { recursive: true });
  const nomeParte = n => path.join(pasta, 'parte-' + String(n).padStart(3, '0'));
  const tmp = nomeParte(parte) + '.recebendo';
  await new Promise((ok, falha) => { const out = fs.createWriteStream(tmp); req.pipe(out); out.on('finish', ok); out.on('error', falha); req.on('error', falha); });
  fs.renameSync(tmp, nomeParte(parte));

  const faltam = [];
  for (let n = 1; n <= total; n++) if (!fs.existsSync(nomeParte(n))) faltam.push(n);
  if (faltam.length) { responder(res, 200, { ok: true, recebida: parte, faltam }); return true; }

  const pacote = path.join(pasta, 'pacote.tar.gz');
  const juntando = pacote + '.parcial';
  fs.rmSync(juntando, { force: true });
  for (let n = 1; n <= total; n++) fs.appendFileSync(juntando, fs.readFileSync(nomeParte(n)));
  let banco = null;
  try { banco = bancoDoPacote(juntando); } catch {}
  for (let n = 1; n <= total; n++) fs.rmSync(nomeParte(n), { force: true });
  if (!banco) { fs.rmSync(juntando, { force: true }); responder(res, 422, { error: 'O pacote não abriu ou não tem a cópia do banco. Nada foi alterado.' }); return true; }
  fs.renameSync(juntando, pacote);
  responder(res, 200, { ok: true, completo: true, banco, mensagem: 'Pacote recebido. O site vai reiniciar e aplicar os dados em instantes.' });
  reiniciar();
  return true;
}

/** Ao ligar o site (antes de abrir o banco): aplica um pacote recebido, se houver. */
export function aplicarImportacaoPendente(dataDir, log = console.log) {
  const pacote = path.join(dataDir, 'importar', 'pacote.tar.gz');
  if (!fs.existsSync(pacote)) return false;
  const banco = bancoDoPacote(pacote);
  if (!banco) { fs.renameSync(pacote, pacote + '.invalido'); log('IMPORTAÇÃO: pacote sem banco; ignorado.'); return false; }
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const guarda = path.join(dataDir, 'antes-da-restauracao-' + stamp);
  fs.mkdirSync(guarda, { recursive: true });
  for (const item of ['ma-ry.db', 'ma-ry.db-wal', 'ma-ry.db-shm', 'uploads', '.chave-integracoes']) {
    const p = path.join(dataDir, item);
    if (fs.existsSync(p)) fs.renameSync(p, path.join(guarda, item));
  }
  execFileSync('tar', ['-xzf', path.basename(pacote), '-C', dataDir], { cwd: path.dirname(pacote) }); // nome relativo: o tar do Git no Windows confunde "C:" com servidor remoto
  fs.renameSync(path.join(dataDir, banco), path.join(dataDir, 'ma-ry.db'));
  fs.mkdirSync(path.join(dataDir, 'uploads'), { recursive: true });
  fs.rmSync(pacote, { force: true });
  log(`IMPORTAÇÃO: dados do pacote aplicados (${banco}). Os dados anteriores estão em ${guarda}.`);
  return true;
}
