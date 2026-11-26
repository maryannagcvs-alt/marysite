import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

const queue = [], calls = [];
const fakeAI = { beta: { messages: { create: async params => { calls.push(structuredClone(params)); return queue.shift() ?? { stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }] }; } } } };
const text = t => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] });
const tool = (name, input) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 'tu_' + Math.random().toString(36).slice(2), name, input }] });

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-winks-'));
  ({ server, db } = createApp({ dataDir, aiClient: fakeAI }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@winks.test', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base };
    if (!(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body instanceof FormData ? body : body && JSON.stringify(body), redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, headers: res.headers, data: type.includes('json') ? await res.json() : await res.text() };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function admin() { const a = agent(); assert.equal((await a.post('/api/login', { email: 'mary@winks.test', password: 'senha-da-mary-123' })).status, 200); return a; }
const GIF = Buffer.from('474946383961010001000000002c00000000010001000002024401003b', 'hex');
const SWF = Buffer.concat([Buffer.from('FWS'), Buffer.alloc(30)]);
function form(fields, files) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  for (const [k, [buf, name]] of Object.entries(files || {})) fd.set(k, new Blob([buf]), name);
  return fd;
}

test('winks originais vêm ativos; visitante não acessa a administração', async () => {
  const pub = await agent().get('/api/winks');
  assert.equal(pub.status, 200);
  assert.ok(pub.data.items.length >= 5 && pub.data.items.every(w => w.tipo === 'nativo'));
  assert.equal(pub.data.scraps, false);
  assert.equal((await agent().get('/api/winks-admin')).status, 403);
});

test('upload exige licença, entra desativado e o arquivo só fica público depois de ativar', async () => {
  const a = await admin();
  assert.equal((await a.post('/api/winks-admin', form({ nome: 'Sem licença', categoria: 'Amor' }, { arquivo: [GIF, 'a.gif'] }))).status, 400);
  assert.equal((await a.post('/api/winks-admin', form({ nome: 'Falso', licenca: 'minha', autorizado: 'sim' }, { arquivo: [Buffer.from('<script>alert(1)</script>'), 'x.gif'] }))).status, 400, 'conteúdo que não é animação é recusado');
  const r = await a.post('/api/winks-admin', form({ nome: 'Coração GIF', categoria: 'Amor', licenca: 'Criado pela MA RY', autorizado: 'sim', duracao: '3' }, { arquivo: [GIF, 'c.gif'] }));
  assert.equal(r.status, 200); assert.equal(r.data.tipo, 'imagem');
  assert.equal((await agent().get('/api/winks/arquivo/' + r.data.id)).status, 404, 'desativado não é servido ao público');
  assert.ok(!(await agent().get('/api/winks')).data.items.some(w => w.id === r.data.id));
  assert.equal((await a.post('/api/winks-admin/' + r.data.id, { ativo: true })).status, 200);
  const f = await agent().get('/api/winks/arquivo/' + r.data.id);
  assert.equal(f.status, 200); assert.equal(f.headers.get('content-type'), 'image/gif'); assert.equal(f.headers.get('x-content-type-options'), 'nosniff');
});

test('SWF só pode ser ativado depois do teste no Ruffle, e a página dele é isolada', async () => {
  const a = await admin();
  const r = await a.post('/api/winks-admin', form({ nome: 'Clássico SWF', categoria: 'Clássicos', licenca: 'Autorizado pelo autor', autorizado: 'sim' }, { arquivo: [SWF, 'w.swf'] }));
  assert.equal(r.data.tipo, 'swf');
  assert.equal((await a.post('/api/winks-admin/' + r.data.id, { ativo: true })).status, 400);
  const pg = await a.get('/winks/swf/' + r.data.id);
  assert.equal(pg.status, 200);
  const csp = pg.headers.get('content-security-policy');
  assert.match(csp, /sandbox allow-scripts/); assert.doesNotMatch(csp, /allow-same-origin/);
  assert.match(pg.data, /allowNetworking:"none"/);
  assert.equal((await agent().get('/winks/swf/' + r.data.id)).status, 404, 'público não vê SWF não testado');
  await a.post(`/api/winks-admin/${r.data.id}/teste`, { resultado: 'ok' });
  assert.equal((await a.post('/api/winks-admin/' + r.data.id, { ativo: true })).status, 200);
  assert.equal((await agent().get('/winks/swf/' + r.data.id)).status, 200);
});

test('chat: wink sem texto não chama a IA; a Nena só usa winks liberados e sem exagero', async () => {
  const { items } = (await agent().get('/api/winks')).data;
  const oi = items.find(w => w.nativo === 'oi'), tremida = items.find(w => w.nativo === 'tremida');
  const v = agent();
  calls.length = 0;
  const r1 = await v.post('/api/assistente/nena', { wink: oi.id });
  assert.equal(r1.status, 200); assert.equal(calls.length, 0, 'wink sozinho não gasta IA');
  assert.equal(r1.data.entries[0].wink, oi.id);
  assert.equal((await v.post('/api/assistente/nena', { conversationId: r1.data.conversationId, wink: '00000000-0000-0000-0000-000000000000' })).status, 400);

  queue.push(tool('enviar_wink', { wink: 'Oiii!' }), text('Oiii, que bom te ver por aqui!'));
  const r2 = await v.post('/api/assistente/nena', { conversationId: r1.data.conversationId, message: 'Oi Nena!' });
  const enviada = calls.at(-1).tools.find(t => t.name === 'enviar_wink');
  assert.ok(!enviada.input_schema.properties.wink.enum.includes(tremida.nome), 'wink intenso não vai para a IA');
  assert.equal(r2.data.entries.at(-1).wink, oi.id);
  assert.ok(!r2.data.actions.some(x => x.type === 'wink'));

  queue.push(tool('enviar_wink', { wink: 'Oiii!' }), text('De novo!'));
  const r3 = await v.post('/api/assistente/nena', { conversationId: r1.data.conversationId, message: 'Hehe' });
  assert.equal(r3.data.entries.at(-1).wink, undefined, 'não manda outro wink logo em seguida');
});

test('Mary responde ao vivo com wink; scrap com wink só se a função estiver ligada e passa pela aprovação', async () => {
  const a = await admin();
  const { items } = (await agent().get('/api/winks')).data;
  const v = agent();
  const r = await v.post('/api/assistente/nena', { message: 'Quero falar com a Mary' });
  await a.post('/api/atendimentos/' + r.data.conversationId, { action: 'responder', text: '', wink: items[0].id });
  const poll = await v.get(`/api/assistente/nena/${r.data.conversationId}?desde=0`);
  assert.ok(poll.data.entries.some(e => e.from === 'mary' && e.wink === items[0].id));
  assert.equal(poll.data.status, 'humano');

  await agent().post('/api/scraps', { name: 'Ana', message: 'Recado com wink', winkId: items[0].id });
  let adm = (await a.get('/api/scraps-admin')).data.items.find(s => s.name === 'Ana');
  assert.equal(adm.winkId, null, 'função desligada: wink descartado');
  await a.post('/api/winks-admin/config', { scraps: true });
  await agent().post('/api/scraps', { name: 'Bia', message: 'Recado com wink', winkId: items[0].id });
  adm = (await a.get('/api/scraps-admin')).data.items.find(s => s.name === 'Bia');
  assert.equal(adm.winkId, items[0].id); assert.equal(adm.status, 'pending');
  assert.ok(!(await agent().get('/api/scraps')).data.items.some(s => s.name === 'Bia'), 'não publica sem aprovação');
});

test('chamar atenção: cliente e Mary podem chamar, sem gastar IA e com limite contra spam', async () => {
  const a = await admin();
  const v = agent();
  calls.length = 0;
  const r = await v.post('/api/assistente/nena', { nudge: true });
  assert.equal(r.status, 200); assert.equal(calls.length, 0);
  assert.equal(r.data.entries[0].nudge, true);
  assert.equal((await v.post('/api/assistente/nena', { conversationId: r.data.conversationId, nudge: true })).status, 429, 'não deixa chamar de novo logo em seguida');
  const lista = (await a.get('/api/atendimentos')).data.items.find(i => i.id === r.data.conversationId);
  assert.equal(lista.naoLido, true); assert.match(lista.ultima, /chamou sua atenção/);
  assert.equal((await a.post('/api/atendimentos/' + r.data.conversationId, { action: 'responder', text: '', nudge: true })).status, 200);
  const poll = await v.get(`/api/assistente/nena/${r.data.conversationId}?desde=0`);
  assert.ok(poll.data.entries.some(e => e.from === 'mary' && e.nudge));
});
