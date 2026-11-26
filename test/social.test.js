import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a5f8d5d90000000049454e44ae426082', 'hex');
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-social-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@social.test', role: 'admin', password: 'senha-da-mary-123', name: 'Mary' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base };
    if (!(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body instanceof FormData ? body : body && JSON.stringify(body) });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const tipo = res.headers.get('content-type') || '';
    return { status: res.status, data: tipo.includes('json') ? await res.json() : null };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
// cria direto (o cadastro pelo site tem limite de 3 contas por hora por endereço, testado em membros.test.js)
async function membro(nome, email) { const u = createUser(db, { email, name: nome, role: 'membro', password: 'senha-de-membro-1' }); const a = agent(); assert.equal((await a.post('/api/login', { email, password: 'senha-de-membro-1' })).status, 200); a.id = u.id; return a; }
async function admin() { const a = agent(); await a.post('/api/login', { email: 'mary@social.test', password: 'senha-da-mary-123' }); return a; }
const foto = (legenda = 'minha foto') => { const fd = new FormData(); fd.set('legenda', legenda); fd.set('arquivo', new Blob([PNG], { type: 'image/png' }), 'f.png'); return fd; };

test('Flogão: foto entra pendente, só aparece depois da aprovação; livro de visitas também', async () => {
  const ana = await membro('Ana', 'ana@social.test'), visitante = agent(), mary = await admin();
  assert.equal((await visitante.post('/api/flogao/foto', foto())).status, 401, 'visitante não publica');
  const r = await ana.post('/api/flogao/foto', foto());
  assert.equal(r.data.status, 'pendente');
  assert.equal((await visitante.get('/api/flogao/' + ana.id)).data.posts.length, 0, 'pendente não aparece');
  assert.equal((await visitante.get('/api/flogao/img/' + r.data.id)).status, 404);
  assert.equal((await ana.get('/api/flogao/eu')).data.posts[0].status, 'pendente', 'a dona vê a própria foto pendente');
  assert.equal((await ana.get('/api/moderacao')).status, 403, 'membro não modera');
  await mary.post('/api/moderacao', { acao: 'aprovar', tipo: 'flogao', id: r.data.id });
  assert.equal((await visitante.get('/api/flogao/' + ana.id)).data.posts.length, 1);
  assert.equal((await visitante.get('/api/flogao/img/' + r.data.id)).status, 200);
  assert.ok((await visitante.get('/api/flogao')).data.itens.some(x => x.id === ana.id));
  await visitante.post('/api/flogao/' + ana.id + '/livro', { nome: 'Fã', texto: 'Que foto linda!' });
  assert.equal((await visitante.get('/api/flogao/' + ana.id)).data.livro.length, 0);
  const pend = (await mary.get('/api/moderacao')).data.recados[0];
  await mary.post('/api/moderacao', { acao: 'aprovar', tipo: 'recado', id: pend.id });
  assert.equal((await visitante.get('/api/flogao/' + ana.id)).data.livro[0].texto, 'Que foto linda!');
  // página privada some para os outros
  await ana.post('/api/flogao/perfil', { tema: 'noite', privado: true });
  assert.equal((await visitante.get('/api/flogao/' + ana.id)).status, 404);
  assert.equal((await ana.get('/api/flogao/eu')).data.tema, 'noite');
  await ana.post('/api/flogao/perfil', { tema: 'rosa', privado: false });
});

test('Presentes: limites por pessoa e bloqueio', async () => {
  const bia = await membro('Bia', 'bia@social.test'), cris = await membro('Cris', 'cris@social.test');
  for (let i = 0; i < 3; i++) assert.equal((await bia.post('/api/presentes', { para: cris.id, item: 'cd', mensagem: 'oi' })).status, 200);
  assert.equal((await bia.post('/api/presentes', { para: cris.id, item: 'cd' })).status, 429, 'no máximo 3 por dia para a mesma pessoa');
  assert.equal((await bia.post('/api/presentes', { para: cris.id, item: 'bomba' })).status, 400);
  assert.equal((await cris.get('/api/presentes/recebidos')).data.itens.length, 3);
  await cris.post('/api/presentes/bloquear', { id: bia.id });
  assert.equal((await cris.get('/api/presentes/recebidos')).data.itens.length, 0, 'presentes de quem foi bloqueado somem');
  const dani = await membro('Dani', 'dani@social.test');
  await cris.post('/api/presentes/bloquear', { id: dani.id });
  assert.equal((await dani.post('/api/presentes', { para: cris.id, item: 'flor' })).status, 403);
});

test('Desafios: uma participação por pessoa, aprovação, reação e destaque', async () => {
  const eva = await membro('Eva', 'eva@social.test'), mary = await admin(), visitante = agent();
  const d = (await visitante.get('/api/desafios?comunidade=odeio-burocracia')).data.itens[0];
  assert.ok(d, 'desafio inicial existe');
  assert.equal((await eva.post(`/api/desafios/${d.id}/participar`, foto('meu meme'))).status, 200);
  assert.equal((await eva.post(`/api/desafios/${d.id}/participar`, foto('outro'))).status, 409);
  const ent = (await mary.get('/api/moderacao')).data.desafios[0];
  await mary.post('/api/moderacao', { acao: 'aprovar', tipo: 'desafio', id: ent.id });
  await mary.post('/api/moderacao', { acao: 'destaque', id: ent.id });
  assert.equal((await visitante.post('/api/desafios/reagir/' + ent.id, { tipo: 'amei' })).status, 401);
  await eva.post('/api/desafios/reagir/' + ent.id, { tipo: 'genial' });
  const lista = (await eva.get('/api/desafios?comunidade=odeio-burocracia')).data.itens[0].entradas[0];
  assert.equal(lista.destaque, true); assert.equal(lista.reacoes.genial, 1); assert.equal(lista.minha, 'genial');
});

test('Moderação: suspender membro faz a conta valer como visitante; denúncia registrada', async () => {
  const fe = await membro('Fê', 'fe@social.test'), mary = await admin();
  assert.equal((await agent().post('/api/denunciar', { tipo: 'membro', id: fe.id, motivo: 'spam' })).status, 200);
  assert.equal((await mary.get('/api/moderacao')).data.denuncias.length >= 1, true);
  await mary.post('/api/moderacao', { acao: 'bloquear', id: fe.id, motivo: 'teste' });
  assert.equal((await fe.get('/api/membro/eu')).data.conta, null, 'sessão encerrada');
  const de_novo = agent(); await de_novo.post('/api/login', { email: 'fe@social.test', password: 'senha-de-membro-1' });
  assert.equal((await de_novo.get('/api/membro/eu')).data.conta, null, 'mesmo entrando, segue como visitante');
  assert.equal((await de_novo.post('/api/flogao/foto', foto())).status, 401);
  await mary.post('/api/moderacao', { acao: 'desbloquear', id: fe.id });
  assert.equal((await de_novo.get('/api/membro/eu')).data.conta.nome, 'Fê');
});
