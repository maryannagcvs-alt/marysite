// Integração com o Google Agenda da Mary (OAuth 2.0). O token fica criptografado no servidor.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { newId, now, audit } from './db.js';
import { fail } from './http.js';

const SCOPES = ['https://www.googleapis.com/auth/calendar.events', 'https://www.googleapis.com/auth/calendar.freebusy'];
const TZ = 'America/Sao_Paulo';
const OFFSET = '-03:00'; // Brasil sem horário de verão desde 2019
export const MEETING_MINUTES = Number(process.env.REUNIAO_MINUTOS || 60);
const OPEN_HOUR = 10, CLOSE_HOUR = 18, DAYS_AHEAD = 10, MIN_NOTICE_HOURS = 2;

/** Chave de criptografia: variável INTEGRACOES_CHAVE ou um arquivo gerado na pasta de dados. */
function loadKey(dataDir) {
  if (process.env.INTEGRACOES_CHAVE) return crypto.createHash('sha256').update(process.env.INTEGRACOES_CHAVE).digest();
  const file = path.join(dataDir, '.chave-integracoes');
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString('base64'), { mode: 0o600 });
  return Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'base64');
}
const seal = (key, text) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); const data = Buffer.concat([c.update(text, 'utf8'), c.final()]); return [iv, c.getAuthTag(), data].map(b => b.toString('base64')).join('.'); };
const open = (key, sealed) => { const [iv, tag, data] = sealed.split('.').map(s => Buffer.from(s, 'base64')); const d = crypto.createDecipheriv('aes-256-gcm', key, iv); d.setAuthTag(tag); return Buffer.concat([d.update(data), d.final()]).toString('utf8'); };

/** Horário de São Paulo de um Date: { dia (0=domingo), data 'AAAA-MM-DD', hora }. */
function spParts(date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(date).map(x => [x.type, x.value]));
  return { weekday: p.weekday, date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}
const fmt = d => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(d);

/** Todos os inícios possíveis (de hora em hora), em dias úteis, das 10h às 18h, a partir de agora + antecedência mínima. */
export function candidateSlots(from = new Date(), minutes = MEETING_MINUTES) {
  const slots = [];
  const earliest = from.getTime() + MIN_NOTICE_HOURS * 3600e3;
  let day = new Date(from.getTime());
  for (let i = 0; slots.length < 200 && i < DAYS_AHEAD * 2; i++, day = new Date(day.getTime() + 864e5)) {
    const { weekday, date } = spParts(day);
    if (weekday === 'Sat' || weekday === 'Sun') continue;
    for (let h = OPEN_HOUR; h * 60 + minutes <= CLOSE_HOUR * 60; h++) {
      const start = new Date(`${date}T${String(h).padStart(2, '0')}:00:00${OFFSET}`);
      if (start.getTime() >= earliest) slots.push(start);
    }
  }
  return slots;
}

export function createGoogle({ db, dataDir, fetchImpl = globalThis.fetch }) {
  db.exec(`CREATE TABLE IF NOT EXISTS integracoes (nome TEXT PRIMARY KEY, dados TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS reunioes (
      id TEXT PRIMARY KEY, inicio TEXT NOT NULL, fim TEXT NOT NULL, nome TEXT NOT NULL, contato TEXT NOT NULL, email TEXT,
      assunto TEXT NOT NULL, resumo TEXT NOT NULL DEFAULT '', google_event_id TEXT, link TEXT, atendimento_id TEXT, lead_id TEXT,
      status TEXT NOT NULL DEFAULT 'agendada', criado TEXT NOT NULL)`);
  const key = loadKey(dataDir);
  const clientId = process.env.GOOGLE_CLIENT_ID, clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const states = new Map();
  let cached = null; // { token, expires }

  const configured = () => Boolean(clientId && clientSecret);
  const stored = () => { const r = db.prepare("SELECT dados FROM integracoes WHERE nome = 'google'").get(); return r ? JSON.parse(r.dados) : null; };
  const connected = () => Boolean(stored()?.refresh);

  async function call(url, options = {}) {
    const res = await fetchImpl(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const err = new Error('Google: ' + (data.error_description || data.error?.message || data.error || res.status)); err.status = res.status; throw err; }
    return data;
  }
  async function accessToken() {
    if (cached && cached.expires > Date.now() + 60e3) return cached.token;
    const s = stored(); if (!s?.refresh) fail(409, 'Google Agenda não conectado.');
    const data = await call('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: open(key, s.refresh), grant_type: 'refresh_token' }) });
    cached = { token: data.access_token, expires: Date.now() + (data.expires_in || 3600) * 1000 };
    return cached.token;
  }
  async function busyRanges(from, to) {
    const token = await accessToken();
    const data = await call('https://www.googleapis.com/calendar/v3/freeBusy', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), timeZone: TZ, items: [{ id: 'primary' }] }) });
    return (data.calendars?.primary?.busy || []).map(b => [new Date(b.start).getTime(), new Date(b.end).getTime()]);
  }
  const overlaps = (start, busy) => { const s = start.getTime(), e = s + MEETING_MINUTES * 60e3; return busy.some(([bs, be]) => s < be && e > bs); };

  return {
    status: () => ({ configurado: configured(), conectado: connected(), conta: stored()?.email || null, duracao: MEETING_MINUTES }),

    /** Começa a conexão: devolve o endereço de autorização do Google. */
    authUrl(adminUser, baseUrl) {
      if (!configured()) fail(409, 'Faltam GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no servidor.');
      const state = crypto.randomBytes(18).toString('base64url');
      states.set(state, { admin: adminUser.id, at: Date.now() });
      return 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
        client_id: clientId, redirect_uri: baseUrl + '/google/retorno', response_type: 'code', access_type: 'offline', prompt: 'consent',
        scope: ['openid', 'email', ...SCOPES].join(' '), state,
      });
    },
    async finish(adminUser, { code, state }, baseUrl) {
      const s = states.get(String(state || '')); states.delete(String(state || ''));
      if (!s || s.admin !== adminUser.id || Date.now() - s.at > 10 * 60e3) fail(400, 'Pedido de conexão expirado. Tente de novo.');
      const data = await call('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ code: String(code || ''), client_id: clientId, client_secret: clientSecret, redirect_uri: baseUrl + '/google/retorno', grant_type: 'authorization_code' }) });
      if (!data.refresh_token) fail(400, 'O Google não devolveu a autorização permanente. Remova o acesso do app na sua conta Google e conecte de novo.');
      let email = null;
      try { email = JSON.parse(Buffer.from(String(data.id_token || '').split('.')[1] || '', 'base64url').toString()).email || null; } catch {}
      db.prepare("INSERT INTO integracoes (nome, dados, atualizado) VALUES ('google', ?, ?) ON CONFLICT(nome) DO UPDATE SET dados = excluded.dados, atualizado = excluded.atualizado")
        .run(JSON.stringify({ refresh: seal(key, data.refresh_token), email }), now());
      cached = { token: data.access_token, expires: Date.now() + (data.expires_in || 3600) * 1000 };
      audit(db, adminUser.id, 'google_conectado', email || '');
    },
    disconnect(adminUser) {
      db.prepare("DELETE FROM integracoes WHERE nome = 'google'").run(); cached = null;
      audit(db, adminUser.id, 'google_desconectado');
    },

    /** Horários livres reais (consulta a agenda da Mary). */
    async freeSlots({ desde, limite = 8 } = {}) {
      let from = new Date();
      if (desde && /^\d{4}-\d{2}-\d{2}$/.test(desde)) { const d = new Date(`${desde}T00:00:00${OFFSET}`); if (d > from) from = d; }
      const slots = candidateSlots(from);
      if (!slots.length) return [];
      const busy = await busyRanges(slots[0], new Date(slots.at(-1).getTime() + MEETING_MINUTES * 60e3));
      return slots.filter(s => !overlaps(s, busy)).slice(0, Math.min(20, limite)).map(s => ({ inicio: s.toISOString(), quando: fmt(s) }));
    },

    /** Cria a reunião depois de conferir de novo que o horário está livre. */
    async book({ inicio, nome, contato, email, assunto, resumo, atendimentoId, leadId }) {
      const start = new Date(String(inicio || ''));
      if (Number.isNaN(start.getTime())) fail(400, 'Horário inválido.');
      if (!candidateSlots(new Date()).some(s => s.getTime() === start.getTime())) fail(400, 'Fora do horário de atendimento (segunda a sexta, das 10h às 18h) ou com pouca antecedência.');
      const end = new Date(start.getTime() + MEETING_MINUTES * 60e3);
      if (overlaps(start, await busyRanges(start, end))) fail(409, 'Esse horário acabou de ser ocupado. Ofereça outro.');
      const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '')) ? String(email) : null;
      const token = await accessToken();
      const event = await call(`https://www.googleapis.com/calendar/v3/calendars/primary/events?sendUpdates=${validEmail ? 'all' : 'none'}`, {
        method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summary: `Reunião MA RY · ${nome}`,
          description: `Agendada pela Nena (assistente de IA do site).\n\nContato: ${contato}${validEmail ? '\nE-mail: ' + validEmail : ''}\nAssunto: ${assunto}\n\n${resumo || ''}\n\nPendente: enviar o link da reunião ao cliente.`,
          start: { dateTime: start.toISOString(), timeZone: TZ }, end: { dateTime: end.toISOString(), timeZone: TZ },
          attendees: validEmail ? [{ email: validEmail, displayName: nome }] : [],
          reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 60 }, { method: 'email', minutes: 24 * 60 }] },
        }),
      });
      const id = newId();
      db.prepare('INSERT INTO reunioes (id, inicio, fim, nome, contato, email, assunto, resumo, google_event_id, link, atendimento_id, lead_id, criado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, start.toISOString(), end.toISOString(), nome, contato, validEmail, assunto, resumo || '', event.id || null, event.htmlLink || null, atendimentoId || null, leadId || null, now());
      audit(db, null, 'reuniao_agendada', id);
      return { id, quando: fmt(start), convite_por_email: Boolean(validEmail) };
    },
    upcoming: () => db.prepare("SELECT * FROM reunioes WHERE fim > ? ORDER BY inicio LIMIT 50").all(new Date().toISOString()),
  };
}
