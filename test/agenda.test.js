import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.GOOGLE_CLIENT_ID = 'teste-client';
process.env.GOOGLE_CLIENT_SECRET = 'teste-secret';
const { createApp } = await import('../server.js');
const { createUser } = await import('../src/auth.js');
const { candidateSlots } = await import('../src/google.js');

// Google falso: guarda as chamadas e responde como a API real responderia.
const google = { calls: [], busy: [], events: [] };
async function fakeGoogle(url, options = {}) {
  google.calls.push({ url: String(url), body: options.body ? String(options.body) : '' });
  const json = data => new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });
  if (String(url).startsWith('https://oauth2.googleapis.com/token')) {
    const p = new URLSearchParams(String(options.body));
    if (p.get('grant_type') === 'authorization_code') {
      const idToken = 'x.' + Buffer.from(JSON.stringify({ email: 'mary@gmail.test' })).toString('base64url') + '.y';
      return json({ access_token: 'at-1', expires_in: 3600, refresh_token: 'rt-secreto', id_token: idToken });
    }
    return json({ access_token: 'at-2', expires_in: 3600 });
  }
  if (String(url).includes('/freeBusy')) return json({ calendars: { primary: { busy: google.busy } } });
  if (String(url).includes('/events')) { const ev = JSON.parse(options.body); google.events.push(ev); return json({ id: 'ev' + google.events.length, htmlLink: 'https://calendar.google.com/ev' }); }
  return new Response('{}', { status: 404 });
}
const queue = [];
const calls = [];
const fakeAI = { beta: { messages: { create: async p => { calls.push(structuredClone(p)); return queue.shift() ?? { stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }] }; } } } };

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-agenda-'));
  ({ server, db } = createApp({ dataDir, aiClient: fakeAI, googleFetch: fakeGoogle }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@agenda.test', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base, 'Content-Type': 'application/json' }; if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body && JSON.stringify(body), redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, location: res.headers.get('location'), data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}

test('horários candidatos: só dias úteis, das 10h às 18h (São Paulo), com antecedência', () => {
  const sexta16h = new Date('2026-11-27T19:00:00Z'); // sexta 16h em SP
  const slots = candidateSlots(sexta16h);
  for (const s of slots) {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(s);
    const wd = p.find(x => x.type === 'weekday').value, h = Number(p.find(x => x.type === 'hour').value);
    assert.ok(!['Sat', 'Sun'].includes(wd), 'sem fim de semana');
    assert.ok(h >= 10 && h <= 17, 'entre 10h e 17h (última reunião termina às 18h)');
  }
  assert.equal(slots[0].toISOString(), '2026-11-30T13:00:00.000Z', 'primeiro horário: segunda às 10h');
});

test('conectar o Google, ver horários livres e a Nena marcar reunião de verdade', async () => {
  const admin = agent();
  await admin.post('/api/login', { email: 'mary@agenda.test', password: 'senha-da-mary-123' });
  // Sem conexão: a Nena não recebe as ferramentas de agenda.
  queue.push({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'oi' }] });
  await agent().post('/api/assistente/nena', { message: 'quero marcar reunião' });
  assert.ok(!calls.at(-1).tools.some(t => t.name === 'agendar_reuniao'));

  // Conexão OAuth (com state válido).
  const start = await admin.get('/api/google/conectar');
  assert.equal(start.status, 303);
  const state = new URL(start.location).searchParams.get('state');
  assert.equal((await admin.get('/google/retorno?code=abc&state=nao-vale')).status, 400, 'state inválido é recusado');
  const again = await admin.get('/api/google/conectar');
  const state2 = new URL(again.location).searchParams.get('state');
  const back = await admin.get(`/google/retorno?code=abc&state=${state2}`);
  assert.equal(back.status, 303);
  const st = (await admin.get('/api/google')).data;
  assert.equal(st.conectado, true);
  assert.equal(st.conta, 'mary@gmail.test');
  assert.ok(!fs.readFileSync(path.join(dataDir, 'ma-ry.db')).includes('rt-secreto'), 'token guardado criptografado');
  assert.ok(state);

  // Horários livres respeitam a agenda ocupada.
  const slots = candidateSlots(new Date());
  google.busy = [{ start: slots[0].toISOString(), end: new Date(slots[0].getTime() + 3600e3).toISOString() }];
  const livres = (await admin.get('/api/google/horarios')).data.items;
  assert.ok(!livres.some(l => l.inicio === slots[0].toISOString()), 'horário ocupado não aparece');

  // A Nena consulta e marca.
  const alvo = livres[0].inicio;
  queue.push(
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'ver_horarios_livres', input: { a_partir_de: '' } }] },
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't2', name: 'agendar_reuniao', input: { inicio: alvo, nome: 'Bia', contato: '11999990000', email: 'bia@teste.com', assunto: 'Social media', resumo: 'Loja de roupas' } }] },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Marcado!' }] },
  );
  const r = await agent().post('/api/assistente/nena', { message: 'pode marcar no primeiro horário livre' });
  assert.equal(r.status, 200);
  assert.ok(calls.at(-1).tools.some(t => t.name === 'agendar_reuniao'), 'com agenda conectada, a Nena tem a ferramenta');
  assert.equal(google.events.length, 1);
  assert.equal(google.events[0].start.dateTime, alvo);
  assert.equal(google.events[0].attendees[0].email, 'bia@teste.com');
  const reunioes = (await admin.get('/api/google')).data.reunioes;
  assert.equal(reunioes[0].nome, 'Bia');

  // Horário fora do expediente é recusado pelo servidor.
  queue.push(
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't3', name: 'agendar_reuniao', input: { inicio: '2026-11-29T15:00:00.000Z', nome: 'Domingo', contato: '1', email: '', assunto: 'x', resumo: '' } }] },
    { stop_reason: 'end_turn', content: [{ type: 'text', text: 'Esse não dá.' }] },
  );
  await agent().post('/api/assistente/nena', { message: 'domingo?' });
  assert.equal(google.events.length, 1, 'nenhum evento novo no domingo');
  assert.equal(calls.at(-1).messages.at(-1).content[0].is_error, true);

  // Cliente comum não acessa a agenda.
  const r2 = await admin.post('/api/projects', { title: 'P', email: 'cli@agenda.test', services: [0] });
  const c = agent(); await c.post('/api/convite', { token: r2.data.inviteUrl.split('/convite/')[1], password: 'senha-cliente-123' });
  assert.equal((await c.get('/api/google')).status, 403);
});
