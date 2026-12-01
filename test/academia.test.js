// Academia MA RY: "O que eu preciso fazer?" junta só pendências reais do cliente e deixa marcar as tarefas dele.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser, createSession, sessionCookie } from '../src/auth.js';
import { emptyProject, loadProject } from '../src/projects.js';
import { newId, now } from '../src/db.js';

let app, base, dataDir, adminCookie, aCookie, bCookie, projeto, vazio;
const cookie = id => sessionCookie(createSession(app.db, id).token, new Date(Date.now() + 864e5), false).split(';')[0];
const req = async (c, method, rota, body) => {
  const r = await fetch(base + rota, { method, headers: { Origin: base, Cookie: c, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => ({})) };
};
const grupo = (d, id) => d.grupos.find(g => g.id === id)?.itens || [];

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-academia-test-'));
  app = createApp({ dataDir });
  await new Promise(ok => app.server.listen(0, ok));
  base = 'http://localhost:' + app.server.address().port;
  const admin = createUser(app.db, { email: 'admin-academia@example.test', role: 'admin', password: 'password-123' });
  const a = createUser(app.db, { email: 'academia-a@example.test', role: 'client', password: 'password-123' });
  const b = createUser(app.db, { email: 'academia-b@example.test', role: 'client', password: 'password-123' });
  adminCookie = cookie(admin.id); aCookie = cookie(a.id); bCookie = cookie(b.id);
  projeto = newId(); vazio = newId();
  const d = emptyProject('Loja da Academia', [0]);
  d.files = [
    { id: 'e1', name: 'reel.mp4', type: 'video/mp4', delivery: true, version: 1, workflow: { reviewedAt: now(), approvedAt: now() }, at: now() },
    { id: 'e2', name: 'interno.png', type: 'image/png', delivery: true, version: 1, workflow: { reviewedAt: now() }, at: now() },
  ];
  d.tasks = [
    { id: 't1', title: 'Enviar fotos da equipe', note: 'Pelo menos 5', due: '2020-01-10', lane: 0, responsavel: 'cliente' },
    { id: 't2', title: 'Planejar conteúdos', note: '', due: '', lane: 1, responsavel: 'mary' },
    { id: 't3', title: 'Tarefa sem dono', note: '', due: '', lane: 0 },
    { id: 't4', title: 'Já feita', note: '', due: '', lane: 3, responsavel: 'cliente' },
  ];
  d.mensagens = [{ id: 'm1', de: 'mary', texto: 'Oi!', at: now() }, { id: 'm2', de: 'cliente', texto: 'Oi', at: now() }];
  d.alignment = 'Plano do mês'; d.confirmed = false;
  const ins = app.db.prepare('INSERT INTO projects(id,title,client_id,sample,data,created_at) VALUES (?,?,?,?,?,?)');
  ins.run(projeto, d.title, a.id, 0, JSON.stringify(d), now());
  ins.run(vazio, 'Sem nada', b.id, 0, JSON.stringify(emptyProject('Sem nada', [])), now());
  app.db.prepare("INSERT INTO fin_lancamentos (id,tipo,cliente_id,projeto_id,descricao,valor,vencimento,pago_em,criado) VALUES (?,?,?,?,?,?,?,?,?)").run(newId(), 'receber', a.id, projeto, 'Mensalidade novembro', 200000, '2026-11-10', null, now());
  app.db.prepare("INSERT INTO fin_lancamentos (id,tipo,cliente_id,projeto_id,descricao,valor,vencimento,pago_em,criado) VALUES (?,?,?,?,?,?,?,?,?)").run(newId(), 'receber', a.id, projeto, 'Mensalidade outubro', 200000, '2026-10-10', now(), now());
});
after(async () => { await new Promise(ok => app.server.close(ok)); app.db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

test('a ficha mostra só o que está pendente com o cliente, vindo de cada módulo', async () => {
  const { status, data } = await req(aCookie, 'GET', '/api/academia/' + projeto);
  assert.equal(status, 200);
  assert.deepEqual(grupo(data, 'aprovar').map(i => i.id), ['cinema:e1'], 'entrega sem aprovação interna não entra');
  assert.deepEqual(grupo(data, 'tarefas').map(i => i.tarefa), ['t1'], 'só tarefa do cliente e não concluída');
  assert.equal(grupo(data, 'tarefas')[0].atrasada, true);
  const responder = grupo(data, 'responder').map(i => i.id);
  assert.ok(responder.includes('mensagens')); assert.ok(responder.includes('alinhamento'));
  assert.equal(grupo(data, 'briefing').length, 1, 'próximo local do briefing');
  assert.deepEqual(grupo(data, 'pagamentos').map(i => i.titulo), ['Mensalidade novembro'], 'pago não aparece');
  assert.equal(grupo(data, 'documentos').length, 0);
  assert.equal(data.total, data.grupos.reduce((n, g) => n + g.itens.length, 0));
  assert.equal(data.podeMarcar, true);
});

test('projeto sem pendências de cinema, tarefas ou contas não inventa nada', async () => {
  const { data } = await req(bCookie, 'GET', '/api/academia/' + vazio);
  for (const g of ['aprovar', 'tarefas', 'pagamentos', 'documentos']) assert.equal(grupo(data, g).length, 0, g);
});

test('permissões: outro cliente 404, administradora vê mas não marca', async () => {
  assert.equal((await req(bCookie, 'GET', '/api/academia/' + projeto)).status, 404);
  const adm = await req(adminCookie, 'GET', '/api/academia/' + projeto);
  assert.equal(adm.status, 200); assert.equal(adm.data.podeMarcar, false);
  assert.equal((await req(adminCookie, 'POST', '/api/project/' + projeto, { kind: 'task_feita', id: 't1' })).status, 403);
});

test('cliente marca a própria tarefa como feita; tarefa da MA RY não pode', async () => {
  assert.equal((await req(aCookie, 'POST', '/api/project/' + projeto, { kind: 'task_feita', id: 't2' })).status, 404);
  assert.equal((await req(aCookie, 'POST', '/api/project/' + projeto, { kind: 'task_feita', id: 't1' })).status, 200);
  const t1 = loadProject(app.db, projeto).data.tasks.find(t => t.id === 't1');
  assert.equal(t1.lane, 3); assert.ok(t1.feitaEm);
  assert.equal((await req(aCookie, 'POST', '/api/project/' + projeto, { kind: 'task_feita', id: 't1' })).status, 409);
  const { data } = await req(aCookie, 'GET', '/api/academia/' + projeto);
  assert.equal(grupo(data, 'tarefas').length, 0);
});

test('administradora define o responsável da tarefa', async () => {
  assert.equal((await req(adminCookie, 'POST', '/api/project/' + projeto, { kind: 'task_responsavel', id: 't3', responsavel: 'cliente' })).status, 200);
  assert.equal(loadProject(app.db, projeto).data.tasks.find(t => t.id === 't3').responsavel, 'cliente');
  assert.equal((await req(aCookie, 'POST', '/api/project/' + projeto, { kind: 'task_responsavel', id: 't3', responsavel: '' })).status, 403);
  assert.equal((await req(adminCookie, 'POST', '/api/project/' + projeto, { kind: 'task', title: 'Gravar vídeo', responsavel: 'cliente' })).status, 200);
  const { data } = await req(aCookie, 'GET', '/api/academia/' + projeto);
  assert.deepEqual(grupo(data, 'tarefas').map(i => i.titulo).sort(), ['Gravar vídeo', 'Tarefa sem dono']);
});
