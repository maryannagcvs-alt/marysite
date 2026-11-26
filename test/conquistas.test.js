import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import { lerCatalogo, avaliar } from '../src/conquistas.js';

const CAT = path.join(import.meta.dirname, '..', 'conteudo', 'conquistas.json');
let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-conquistas-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'cliente@cq.test', role: 'client', password: 'senha-do-cliente-123', name: 'Cliente' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base, 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body && JSON.stringify(body) });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}

test('o catálogo é válido: eventos e itens citados existem', () => {
  const c = lerCatalogo(CAT);
  assert.ok(c.conquistas.length >= 9);
  assert.ok(c.missoes.find(m => m.id === 'salve-internet-2005'));
});

test('avaliar: conquista por contagem de referências diferentes e missão completa', () => {
  const c = lerCatalogo(CAT);
  const um = avaliar(c, [{ evento: 'comunidade_visitada', ref: 'a' }, { evento: 'comunidade_visitada', ref: 'a' }]);
  assert.ok(!um.conquistas.includes('turista-de-comunidade'), 'a mesma comunidade não conta duas vezes');
  const tres = avaliar(c, ['a', 'b', 'c'].map(ref => ({ evento: 'comunidade_visitada', ref })));
  assert.ok(tres.conquistas.includes('turista-de-comunidade'));
  const missao = avaliar(c, [{ evento: 'museu_descoberta', ref: 'disquete' }, { evento: 'arte_criada' }, { evento: 'comunidade_visitada', ref: 'x' }, { evento: 'arquivo_secreto' }]);
  assert.deepEqual(missao.missoes, ['salve-internet-2005']);
  for (const id of ['agente-2005', 'missao-cumprida', 'primeira-arte']) assert.ok(missao.conquistas.includes(id), id);
  assert.ok(missao.itens.includes('acessorio-asas') && missao.itens.includes('figurinha-pincel'));
});

test('visitante vê o catálogo (secretas escondidas) e não grava no servidor', async () => {
  const a = agent();
  const r = await a.get('/api/conquistas');
  assert.equal(r.status, 200);
  assert.equal(r.data.progresso, null);
  const secreta = r.data.catalogo.conquistas.find(q => q.id === 'agente-2005');
  assert.equal(secreta.nome, '???');
  assert.equal((await a.post('/api/conquistas/evento', { evento: 'arte_criada' })).status, 401);
});

test('pessoa logada: evento destrava conquista e item uma vez só; evento desconhecido é recusado', async () => {
  const a = agent();
  assert.equal((await a.post('/api/login', { email: 'cliente@cq.test', password: 'senha-do-cliente-123' })).status, 200);
  const r1 = await a.post('/api/conquistas/evento', { evento: 'arte_criada' });
  assert.equal(r1.status, 200);
  assert.deepEqual(r1.data.novas.map(q => q.id), ['primeira-arte']);
  assert.deepEqual(r1.data.itens.map(i => i.id), ['figurinha-pincel']);
  const r2 = await a.post('/api/conquistas/evento', { evento: 'arte_criada' });
  assert.deepEqual(r2.data.novas, []);
  assert.equal((await a.post('/api/conquistas/evento', { evento: 'hackear_tudo' })).status, 400);
  assert.equal((await a.post('/api/conquistas/evento', { evento: 'easter_egg', ref: '../x' })).status, 400);
  // o que a pessoa fez como visitante é levado junto
  const s = await a.post('/api/conquistas/sincronizar', { eventos: [{ evento: 'easter_egg', ref: 'pasta-secreta' }] });
  assert.deepEqual(s.data.novas.map(q => q.id), ['primeiro-segredo']);
  const p = (await a.get('/api/conquistas')).data.progresso;
  assert.deepEqual(p.conquistas.map(x => x.id).sort(), ['primeira-arte', 'primeiro-segredo']);
  assert.deepEqual(p.itens.map(x => x.id).sort(), ['figurinha-disquete', 'figurinha-pincel']);
});
