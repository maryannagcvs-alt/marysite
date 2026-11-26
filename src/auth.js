import crypto from 'node:crypto';
import { newId, now, audit } from './db.js';
import { fail, parseCookies } from './http.js';

const SESSION_DAYS = 30;
const INVITE_DAYS = 7;
export const COOKIE = 'mary_sid';
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}
export function verifyPassword(password, stored) {
  if (!stored) return false;
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt') return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = crypto.scryptSync(password, Buffer.from(salt, 'base64'), expected.length, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return crypto.timingSafeEqual(actual, expected);
}
export function checkPasswordRules(password) {
  if (typeof password !== 'string' || password.length < 10) fail(400, 'A senha precisa ter pelo menos 10 caracteres.');
  if (password.length > 200) fail(400, 'Senha longa demais.');
}
export const normalizeEmail = email => String(email || '').trim().toLowerCase();
export const validEmail = email => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(email);

export function createUser(db, { email, name = '', role, password }) {
  email = normalizeEmail(email);
  if (!validEmail(email)) fail(400, 'E-mail inválido.');
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) fail(409, 'Já existe uma conta com este e-mail.');
  const id = newId();
  db.prepare('INSERT INTO users (id, email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, email, String(name).slice(0, 120), role, password ? hashPassword(password) : null, now());
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export function createSession(db, userId) {
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now()); // limpa sessões vencidas
  for (const [k, v] of attempts) if (v.until < Date.now() && !v.count) attempts.delete(k);
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(sha256(token), userId, expires, now());
  return { token, expires };
}
export function sessionCookie(token, expires, secure) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${new Date(expires).toUTCString()}${secure ? '; Secure' : ''}`;
}
export const clearCookie = secure => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;

export function currentUser(db, req) {
  const token = parseCookies(req)[COOKIE];
  if (!token) return null;
  const row = db.prepare(`SELECT u.id, u.email, u.name, u.role, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`).get(sha256(token));
  if (!row) return null;
  if (row.expires_at < now()) { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token)); return null; }
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}
// Sessões da própria pessoa: listar (sem expor tokens) e encerrar as dos outros aparelhos, mantendo a atual.
export function listarSessoes(db, req, userId) {
  const atual = sha256(parseCookies(req)[COOKIE] || '');
  return db.prepare('SELECT token_hash, created_at, expires_at FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC').all(userId, now())
    .map(s => ({ criada: s.created_at, expira: s.expires_at, atual: s.token_hash === atual }));
}
export function encerrarOutrasSessoes(db, req, userId) {
  const atual = sha256(parseCookies(req)[COOKIE] || '');
  return Number(db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(userId, atual).changes);
}
export function destroySession(db, req) {
  const token = parseCookies(req)[COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
}

// Tentativas de login: bloqueio simples por e-mail + IP
const attempts = new Map();
export function login(db, email, password, ip) {
  email = normalizeEmail(email);
  const key = email + '|' + ip;
  const entry = attempts.get(key) || { count: 0, until: 0 };
  if (entry.until > Date.now()) fail(429, 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const ok = user && verifyPassword(String(password || ''), user.password_hash);
  if (!ok) {
    entry.count++;
    if (entry.count >= 5) { entry.until = Date.now() + 15 * 60e3; entry.count = 0; }
    attempts.set(key, entry);
    audit(db, user?.id, 'login_falhou', email);
    fail(401, 'E-mail ou senha incorretos.');
  }
  attempts.delete(key);
  const f = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'fichas'").get() && db.prepare('SELECT ativo FROM fichas WHERE user_id = ?').get(user.id);
  if (f && f.ativo === 0) fail(403, 'Este acesso está desativado. Fale com a MA RY.');
  audit(db, user.id, 'login');
  return user;
}

export function createInvite(db, userId) {
  db.prepare('DELETE FROM invites WHERE user_id = ? AND used_at IS NULL').run(userId);
  const token = crypto.randomBytes(24).toString('base64url');
  db.prepare('INSERT INTO invites (token_hash, user_id, token_plain_for_admin, expires_at) VALUES (?, ?, ?, ?)')
    .run(sha256(token), userId, token, new Date(Date.now() + INVITE_DAYS * 864e5).toISOString());
  return token;
}
export function pendingInviteToken(db, userId) {
  const row = db.prepare('SELECT token_plain_for_admin AS t FROM invites WHERE user_id = ? AND used_at IS NULL AND expires_at > ?').get(userId, now());
  return row?.t || null;
}
export function findInvite(db, token) {
  const row = db.prepare('SELECT i.*, u.email FROM invites i JOIN users u ON u.id = i.user_id WHERE i.token_hash = ?').get(sha256(String(token || '')));
  if (!row || row.used_at || row.expires_at < now()) return null;
  return row;
}
export function acceptInvite(db, token, password) {
  const invite = findInvite(db, token);
  if (!invite) fail(400, 'Este convite expirou ou já foi usado. Peça um novo para a Mary.');
  checkPasswordRules(password);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), invite.user_id);
  db.prepare('UPDATE invites SET used_at = ? WHERE token_hash = ?').run(now(), invite.token_hash);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(invite.user_id);
  audit(db, invite.user_id, 'convite_aceito');
  return invite.user_id;
}
