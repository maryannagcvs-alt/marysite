import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
const PNG = fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'assets', 'acordar-cedo.png'));

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-test-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

/** Cliente HTTP simples que guarda o cookie de sessão. */
function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base };
    if (cookie) headers.Cookie = cookie;
    let payload = body;
    if (body && !(body instanceof FormData)) { payload = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
    const res = await fetch(base + p, { method, headers, body: payload, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text(), headers: res.headers };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}

async function loginAs(email, password) {
  const a = agent();
  const r = await a.post('/api/login', { email, password });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  return a;
}

/** Cria projeto pela admin e ativa a conta do cliente pelo convite. */
async function newClient(admin, email, title) {
  const r = await admin.post('/api/projects', { title, email, services: [0] });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.match(r.data.inviteUrl, /\/convite\//);
  const token = r.data.inviteUrl.split('/convite/')[1];
  const c = agent();
  assert.equal((await c.post('/api/convite', { token, password: 'senha-cliente-123' })).status, 200);
  return { client: c, projectId: r.data.id, token };
}

test('login recusa senha errada e aceita a correta', async () => {
  const a = agent();
  assert.equal((await a.post('/api/login', { email: 'mary@teste.com', password: 'errada-errada' })).status, 401);
  await loginAs('mary@teste.com', 'senha-da-mary-123');
});

test('painel exige login e POST de outro site é bloqueado', async () => {
  const a = agent();
  const r = await a.get('/cliente?painel=1');
  assert.equal(r.status, 303);
  const res = await fetch(base + '/api/scraps', { method: 'POST', headers: { Origin: 'https://site-malicioso.com', 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(res.status, 403);
});

test('convite só pode ser usado uma vez', async () => {
  const admin = await loginAs('mary@teste.com', 'senha-da-mary-123');
  const { token } = await newClient(admin, 'unico@teste.com', 'Projeto Único');
  const again = await agent().post('/api/convite', { token, password: 'outra-senha-123' });
  assert.equal(again.status, 400);
});

test('um cliente não acessa dados, arquivos nem projetos de outro', async () => {
  const admin = await loginAs('mary@teste.com', 'senha-da-mary-123');
  const a = await newClient(admin, 'cliente-a@teste.com', 'Projeto A');
  const b = await newClient(admin, 'cliente-b@teste.com', 'Projeto B');

  const listA = await a.client.get('/api/projects');
  assert.deepEqual(listA.data.projects.map(p => p.title), ['Projeto A']);
  assert.equal(listA.data.admin, false);

  assert.equal((await b.client.get('/api/project/' + a.projectId)).status, 404);
  assert.equal((await b.client.post('/api/project/' + a.projectId, { kind: 'request', title: 'x', description: 'y' })).status, 404);

  const form = new FormData(); form.set('category', 'support'); form.set('file', new Blob([PNG], { type: 'image/png' }), 'foto.png');
  assert.equal((await a.client.post('/api/upload/' + a.projectId, form)).status, 200);
  const fileId = (await a.client.get('/api/project/' + a.projectId)).data.files[0].id;
  assert.equal((await a.client.get(`/api/file/${a.projectId}/${fileId}`)).status, 200);
  assert.equal((await b.client.get(`/api/file/${a.projectId}/${fileId}`)).status, 404);
  assert.equal((await agent().get(`/api/file/${a.projectId}/${fileId}`)).status, 401);
});

test('cliente não executa ações da administração', async () => {
  const admin = await loginAs('mary@teste.com', 'senha-da-mary-123');
  const { client, projectId } = await newClient(admin, 'perm@teste.com', 'Permissões');
  for (const kind of ['alignment', 'task', 'contract_meta', 'contract_rule', 'delivery_gate']) {
    const r = await client.post('/api/project/' + projectId, { kind, text: 'x', title: 'x', start: '2026-01-01' });
    assert.equal(r.status, 403, kind);
  }
  assert.equal((await client.get('/api/crm')).status, 403);
  assert.equal((await client.get('/api/scraps-admin')).status, 403);
  const form = new FormData(); form.set('delivery', '1'); form.set('file', new Blob([PNG]), 'x.png');
  assert.equal((await client.post('/api/upload/' + projectId, form)).status, 403);
});

test('fluxo de aprovação: entrega só aparece após aprovação interna e exige comentário no ajuste', async () => {
  const admin = await loginAs('mary@teste.com', 'senha-da-mary-123');
  const { client, projectId } = await newClient(admin, 'aprova@teste.com', 'Aprovações');
  const form = new FormData(); form.set('delivery', '1'); form.set('file', new Blob([PNG]), 'post-1.png');
  assert.equal((await admin.post('/api/upload/' + projectId, form)).status, 200);
  const fileId = (await admin.get('/api/project/' + projectId)).data.files[0].id;

  assert.equal((await client.get('/api/project/' + projectId)).data.files.length, 0, 'cliente não vê antes da aprovação interna');
  assert.equal((await client.get(`/api/file/${projectId}/${fileId}`)).status, 404);

  await admin.post('/api/project/' + projectId, { kind: 'delivery_gate', file: fileId, action: 'review' });
  await admin.post('/api/project/' + projectId, { kind: 'delivery_gate', file: fileId, action: 'approve' });
  assert.equal((await client.get('/api/project/' + projectId)).data.files.length, 1);

  const semComentario = await client.post('/api/project/' + projectId, { kind: 'review', file: fileId, decision: 'Ajuste solicitado', comment: '' });
  assert.equal(semComentario.status, 400);
  assert.equal((await client.post('/api/project/' + projectId, { kind: 'review', file: fileId, decision: 'Aprovado', comment: 'Amei' })).status, 200);
  const p = (await admin.get('/api/project/' + projectId)).data;
  assert.equal(p.files[0].status, 'Aprovado');
  assert.equal(p.files[0].decidedBy, 'aprova@teste.com');
  assert.ok(p.history.some(h => h.event.includes('Aprovado')));
  assert.equal((await client.post('/api/project/' + projectId, { kind: 'review', file: fileId, decision: 'Destaque' })).status, 409, 'não decide duas vezes');
});

test('upload recusa arquivo disfarçado de imagem', async () => {
  const admin = await loginAs('mary@teste.com', 'senha-da-mary-123');
  const { client } = await newClient(admin, 'fundo@teste.com', 'Fundo');
  const fake = new FormData(); fake.set('file', new Blob(['<script>alert(1)</script>'], { type: 'image/png' }), 'fundo.png');
  assert.equal((await client.post('/api/meu-fundo', fake)).status, 400);
  const real = new FormData(); real.set('file', new Blob([PNG], { type: 'image/png' }), 'fundo.png');
  assert.equal((await client.post('/api/meu-fundo', real)).status, 200);
  assert.equal((await client.get('/api/meu-fundo')).status, 200);
  assert.equal((await client.get('/api/theme')).data.wallpaper, 'custom');
});

test('preferências persistem entre sessões e são individuais', async () => {
  const admin = await loginAs('mary@teste.com', 'senha-da-mary-123');
  await newClient(admin, 'tema@teste.com', 'Tema');
  const first = await loginAs('tema@teste.com', 'senha-cliente-123');
  assert.equal((await first.post('/api/theme', { color: '#B03D9F', wallpaper: 'mary', cursor: 'cat-paw' })).status, 200);
  const second = await loginAs('tema@teste.com', 'senha-cliente-123');
  const t = (await second.get('/api/theme')).data;
  assert.equal(t.color, '#B03D9F'); assert.equal(t.wallpaper, 'mary'); assert.equal(t.cursor, 'cat-paw');
  assert.equal((await admin.get('/api/theme')).data.color, '#FB0790');
});

test('depoimento só aparece no perfil depois da aprovação', async () => {
  const admin = await loginAs('mary@teste.com', 'senha-da-mary-123');
  const { client } = await newClient(admin, 'dep@teste.com', 'Depoimento');
  assert.equal((await client.post('/api/testimonials', { name: 'Loja Teste', text: 'Trabalho incrível do começo ao fim.', consent: false })).status, 400);
  assert.equal((await client.post('/api/testimonials', { name: 'Loja Teste', text: 'Trabalho incrível do começo ao fim.', consent: true })).status, 200);
  assert.ok(!(await agent().get('/')).data.includes('Loja Teste'));
  const item = (await admin.get('/api/testimonials')).data.items.find(t => t.name === 'Loja Teste');
  assert.equal(item.status, 'pending');
  await admin.post('/api/testimonials/' + item.id, { action: 'approve' });
  assert.ok((await agent().get('/')).data.includes('Loja Teste'));
});

test('scrap fica pendente até a aprovação', async () => {
  const visitor = agent();
  assert.equal((await visitor.post('/api/scraps', { name: 'Ana', message: '<b>oi</b> Mary!' })).status, 200);
  assert.equal((await visitor.get('/api/scraps?page=1')).data.total, 0);
  const admin = await loginAs('mary@teste.com', 'senha-da-mary-123');
  const scrap = (await admin.get('/api/scraps-admin')).data.items[0];
  await admin.post('/api/scraps-admin/' + scrap.id, { action: 'approve' });
  const pub = (await visitor.get('/api/scraps?page=1')).data;
  assert.equal(pub.total, 1);
  assert.equal(pub.items[0].message, '<b>oi</b> Mary!', 'texto guardado como texto, exibido com textContent');
});

test('páginas públicas carregam e a galeria original foi importada', async () => {
  const a = agent();
  for (const p of ['/', '/cliente', '/burn-book', '/comunidade/acordar-cedo', '/scrap/portexcondo']) assert.equal((await a.get(p)).status, 200, p);
  const home = (await a.get('/')).data;
  assert.ok(home.includes('fotos <strong>8</strong>'));
  assert.equal((await a.get('/galeria/f6680c95-6690-490b-acc8-d09b3d353f83')).status, 200);
});

test('álbuns de projeto: capa, telas e vídeo existem, e o vídeo aceita Range', async () => {
  const a = agent();
  const home = (await a.get('/')).data;
  const pasta = new URL('../public/', import.meta.url);
  for (const id of ['mollo', 'zekoo', 'versso', 'gadasi', 'diggoo', 'mille', 'portexcondo', 'movvo', 'commo']) {
    assert.ok(home.includes(`class="community-card" href="/scrap/${id}"`), id + ' na home');
    const r = await a.get('/scrap/' + id); assert.equal(r.status, 200, id);
    for (const m of r.data.matchAll(/(?:src|href|poster)="(\/assets\/projetos\/[^"?]+)/g)) assert.ok(fs.existsSync(new URL('.' + m[1], pasta)), m[1]);
  }
  const antigo = await a.get('/scrap/sentinela');
  assert.ok([301, 302, 303].includes(antigo.status), 'endereço antigo leva ao movvo');
  const v = await fetch(base + '/assets/projetos/mille/video.mp4', { headers: { Range: 'bytes=0-99' } });
  assert.equal(v.status, 206); assert.equal(v.headers.get('content-type'), 'video/mp4');
  assert.equal((await v.arrayBuffer()).byteLength, 100);
});
