// Notificações no celular e no computador (Web Push), mesmo com o site fechado.
// As chaves VAPID vêm de VAPID_PUBLIC/VAPID_PRIVATE ou são geradas uma vez em <dados>/.vapid.json (fica no volume).
// No iPhone só funciona com o site instalado na tela inicial (limite da Apple).
import fs from 'node:fs';
import path from 'node:path';
import * as webpush from 'web-push';
import { now } from './db.js';

export function createPush(db, dataDir, { enviar = (s, p, o) => webpush.sendNotification(s, p, o) } = {}) {
  db.exec(`CREATE TABLE IF NOT EXISTS push_assinaturas (endpoint TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    dados TEXT NOT NULL, criado_em TEXT NOT NULL)`);
  let chaves = null;
  const carregar = () => {
    if (chaves) return chaves;
    if (process.env.VAPID_PUBLIC && process.env.VAPID_PRIVATE) return (chaves = { publicKey: process.env.VAPID_PUBLIC, privateKey: process.env.VAPID_PRIVATE });
    const arq = path.join(dataDir, '.vapid.json');
    try { chaves = JSON.parse(fs.readFileSync(arq, 'utf8')); } catch {}
    if (!chaves?.publicKey) { chaves = webpush.generateVAPIDKeys(); fs.mkdirSync(dataDir, { recursive: true }); fs.writeFileSync(arq, JSON.stringify(chaves), { mode: 0o600 }); }
    return chaves;
  };
  const contato = () => 'mailto:' + (process.env.PUSH_CONTATO || 'contato@ma-ry.app');

  function assinar(userId, sub) {
    if (!sub || typeof sub.endpoint !== 'string' || !/^https:\/\//.test(sub.endpoint) || !sub.keys?.p256dh || !sub.keys?.auth) return false;
    const dados = JSON.stringify({ endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } });
    db.prepare('INSERT INTO push_assinaturas (endpoint, user_id, dados, criado_em) VALUES (?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, dados = excluded.dados').run(sub.endpoint, userId, dados, now());
    return true;
  }
  const remover = (userId, endpoint) => db.prepare('DELETE FROM push_assinaturas WHERE endpoint = ? AND user_id = ?').run(String(endpoint || ''), userId);

  /** Manda a notificação para todos os aparelhos das pessoas. Nunca derruba quem chamou. */
  async function notificar(userIds, { titulo, texto, url = '/cliente', tag = 'mary' }) {
    const ids = [...new Set((userIds || []).filter(Boolean))];
    if (!ids.length) return 0;
    const subs = db.prepare(`SELECT endpoint, dados FROM push_assinaturas WHERE user_id IN (${ids.map(() => '?').join(',')})`).all(...ids);
    if (!subs.length) return 0;
    const k = carregar();
    const payload = JSON.stringify({ titulo: String(titulo).slice(0, 80), texto: String(texto || '').slice(0, 160), url, tag });
    let ok = 0;
    await Promise.all(subs.map(async s => {
      try { await enviar(JSON.parse(s.dados), payload, { TTL: 3600, vapidDetails: { subject: contato(), publicKey: k.publicKey, privateKey: k.privateKey } }); ok++; }
      catch (e) { if (e?.statusCode === 404 || e?.statusCode === 410) db.prepare('DELETE FROM push_assinaturas WHERE endpoint = ?').run(s.endpoint); }
    }));
    return ok;
  }
  const admins = () => db.prepare("SELECT id FROM users WHERE role = 'admin'").all().map(r => r.id);

  /** Rotas: /api/push/chave (GET), /api/push/assinar e /api/push/remover (POST, com login). */
  async function rota(ctx, readBody) {
    const { url, req, user } = ctx;
    if (!url.pathname.startsWith('/api/push/')) return false;
    const json = (status, obj) => { ctx.res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); ctx.res.end(JSON.stringify(obj)); return true; };
    if (url.pathname === '/api/push/chave' && req.method === 'GET') return json(200, { chave: carregar().publicKey });
    if (!user) return json(401, { error: 'Entre na sua conta para ativar os avisos.' });
    if (url.pathname === '/api/push/assinar' && req.method === 'POST') { const b = await readBody(req, 8 * 1024); return assinar(user.id, b.assinatura) ? json(200, { ok: true }) : json(400, { error: 'Assinatura inválida.' }); }
    if (url.pathname === '/api/push/remover' && req.method === 'POST') { const b = await readBody(req, 4 * 1024); remover(user.id, b.endpoint); return json(200, { ok: true }); }
    return json(404, { error: 'Não encontrado.' });
  }
  return { notificar, admins, rota, assinar, chavePublica: () => carregar().publicKey };
}
