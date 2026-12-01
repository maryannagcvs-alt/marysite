// Cinema MA RY: bilheteria com dados reais do projeto e decisões gravadas no mesmo lugar das Aprovações.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser, createSession, sessionCookie } from '../src/auth.js';
import { emptyProject, loadProject } from '../src/projects.js';
import { newId, now } from '../src/db.js';

let app, base, dataDir, adminCookie, aCookie, bCookie, projeto;
const cookie = id => sessionCookie(createSession(app.db, id).token, new Date(Date.now() + 864e5), false).split(';')[0];
const req = async (c, method, rota, body) => {
  const r = await fetch(base + rota, { method, headers: { Origin: base, Cookie: c, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => ({})) };
};
const sessao = (d, id) => d.sessoes.find(s => s.id === id).itens;
const futuro = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);

before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-cinema-test-'));
  app = createApp({ dataDir });
  await new Promise(ok => app.server.listen(0, ok));
  base = 'http://localhost:' + app.server.address().port;
  const admin = createUser(app.db, { email: 'admin-cinema@example.test', role: 'admin', password: 'password-123' });
  const a = createUser(app.db, { email: 'cinema-a@example.test', role: 'client', password: 'password-123' });
  const b = createUser(app.db, { email: 'cinema-b@example.test', role: 'client', password: 'password-123' });
  adminCookie = cookie(admin.id); aCookie = cookie(a.id); bCookie = cookie(b.id);
  projeto = newId();
  const d = emptyProject('Loja do Cinema', [0]);
  const liberada = { reviewedAt: now(), approvedAt: now() };
  d.contract.revisoes = 1;
  d.files = [
    { id: 'f1', name: 'reel-lancamento.mp4', type: 'video/mp4', delivery: true, version: 1, workflow: liberada, at: now() },
    { id: 'f2', name: 'carrossel-dicas.png', type: 'image/png', delivery: true, version: 1, workflow: liberada, at: now(), material: 'carrossel' },
    { id: 'f3', name: 'stories-bastidores.png', type: 'image/png', delivery: true, version: 1, workflow: liberada, at: now() },
    { id: 'f4', name: 'rascunho-interno.png', type: 'image/png', delivery: true, version: 1, workflow: { reviewedAt: now() }, at: now() },
    { id: 'f5', name: 'post-antigo.png', type: 'image/png', delivery: true, version: 1, workflow: liberada, at: now(), status: 'Aprovado', decidedAt: now() },
  ];
  app.db.prepare('INSERT INTO projects(id,title,client_id,sample,data,created_at) VALUES (?,?,?,?,?,?)').run(projeto, d.title, a.id, 0, JSON.stringify(d), now());
  const ins = app.db.prepare('INSERT INTO os_conteudos (id,projeto_id,arquivo_id,data,formato,plataforma,etapa,dados,publicado_em,criado,atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
  ins.run('c1', projeto, 'f3', futuro, 'Stories', 'Instagram', 'aprovacao', JSON.stringify({ titulo: 'Bastidores da semana', titulo_cliente: 'Bastidores da semana', legenda: 'Vem ver como a gente faz 💖' }), null, now(), now());
  ins.run('c2', projeto, 'f5', '2026-11-01', 'Post', 'Instagram', 'publicado', JSON.stringify({ titulo: 'Campanha da semana', titulo_cliente: 'Campanha da semana', link_publicado: 'https://instagram.com/p/x' }), '2026-11-02T10:00:00Z', now(), now());
  ins.run('c3', projeto, null, futuro, 'Campanha', 'Instagram', 'copy', JSON.stringify({ titulo: 'Black Friday', titulo_cliente: 'Black Friday' }), null, now(), now());
  ins.run('c4', projeto, null, null, 'Post', 'Instagram', 'ideia', JSON.stringify({ titulo: 'Ideia solta', titulo_cliente: 'Ideia solta' }), null, now(), now());
});
after(async () => { await new Promise(ok => app.server.close(ok)); app.db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

test('bilheteria do cliente mostra só materiais reais e liberados, nas sessões certas', async () => {
  const { status, data } = await req(aCookie, 'GET', '/api/cinema/' + projeto);
  assert.equal(status, 200);
  assert.deepEqual(data.sessoes.map(s => s.nome), ['Pré-estreia', 'Em cartaz', 'De volta à produção', 'Grandes sucessos', 'Próximos lançamentos']);
  const pre = sessao(data, 'pre_estreia');
  assert.deepEqual(pre.map(i => i.id).sort(), ['f1', 'f2', 'f3'], 'entrega sem aprovação interna não aparece');
  assert.equal(pre.find(i => i.id === 'f1').tipoNome, 'Reels e vídeos');
  assert.equal(pre.find(i => i.id === 'f2').tipoNome, 'Carrossel');
  const f3 = pre.find(i => i.id === 'f3');
  assert.equal(f3.titulo, 'Bastidores da semana'); assert.equal(f3.tipoNome, 'Stories'); assert.equal(f3.legenda, 'Vem ver como a gente faz 💖');
  assert.deepEqual(sessao(data, 'sucessos').map(i => i.id), ['f5']);
  assert.deepEqual(sessao(data, 'proximos').map(i => i.titulo), ['Black Friday'], 'ideia do banco não aparece');
  assert.equal(data.podeDecidir, true);
});

test('outro cliente não vê o cinema; administradora vê sem decidir', async () => {
  assert.equal((await req(bCookie, 'GET', '/api/cinema/' + projeto)).status, 404);
  const adm = await req(adminCookie, 'GET', '/api/cinema/' + projeto);
  assert.equal(adm.status, 200); assert.equal(adm.data.podeDecidir, false);
});

test('aprovar, amar e pedir ajuste gravam na entrega do projeto (mesmo lugar das Aprovações)', async () => {
  const rota = '/api/project/' + projeto;
  assert.equal((await req(aCookie, 'POST', rota, { kind: 'review', file: 'f1', decision: 'Aprovado', comment: '' })).status, 200);
  assert.equal((await req(aCookie, 'POST', rota, { kind: 'review', file: 'f3', decision: 'Destaque', comment: '' })).status, 200);
  assert.equal((await req(aCookie, 'POST', rota, { kind: 'review', file: 'f2', decision: 'Ajuste solicitado', comment: '' })).status, 400, 'ajuste exige comentário');
  assert.equal((await req(aCookie, 'POST', rota, { kind: 'review', file: 'f2', decision: 'Ajuste solicitado', comment: 'Trocar a capa' })).status, 200);
  const files = loadProject(app.db, projeto).data.files;
  assert.equal(files.find(f => f.id === 'f1').status, 'Aprovado');
  assert.equal(files.find(f => f.id === 'f3').status, 'Destaque');
  assert.equal(files.find(f => f.id === 'f2').comment, 'Trocar a capa');
  const { data } = await req(aCookie, 'GET', '/api/cinema/' + projeto);
  assert.equal(sessao(data, 'pre_estreia').length, 0);
  assert.deepEqual(sessao(data, 'em_cartaz').map(i => i.id).sort(), ['f1', 'f3']);
  assert.deepEqual(sessao(data, 'producao').map(i => i.id), ['f2']);
  assert.equal(sessao(data, 'producao')[0].comentario, 'Trocar a capa');
  // "Amei!" também conta como aprovação no calendário editorial
  const cal = await req(adminCookie, 'GET', '/api/os/conteudo/c1');
  assert.equal(cal.data.aprovacao.cliente, 'aprovado');
});
