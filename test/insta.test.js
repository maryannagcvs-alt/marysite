// Meu Insta em Movimento: missões vêm só do contrato e das entregas registradas; cliente só vê o próprio caminho.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import { questDoMes } from '../src/quest.js';

test('missões do mês: mensais e semanais, concluídas primeiro, mês completo só com tudo registrado', () => {
  const d = { contract: { start: '2026-11-01', rules: [{ id: 'p', title: 'Posts no feed', cadence: 'monthly', quantity: 2, dueDay: 28 }, { id: 's', title: 'Stories', cadence: 'weekly', quantity: 1, dueDay: 5 }], checks: [{ ruleId: 'p', period: '2026-11', slot: 2, doneAt: '2026-11-10T10:00:00Z' }] }, files: [] };
  const q = questDoMes(d, '2026-11');
  assert.equal(q.total, 6); // 2 posts + 4 semanas de stories com prazo em novembro
  assert.equal(q.concluidas, 1);
  assert.equal(q.missoes[0].concluida, true);
  assert.equal(q.missoes[0].tipo, 'post');
  assert.equal(q.completo, false);
  assert.equal(questDoMes(d, '2026-10').total, 0, 'antes do início do contrato não há missões');
  d.contract.rules = [d.contract.rules[0]]; d.contract.checks.push({ ruleId: 'p', period: '2026-11', slot: 1, doneAt: '2026-11-12T10:00:00Z' });
  const ok = questDoMes(d, '2026-11'); assert.equal(ok.completo, true); assert.equal(ok.proximoMes, '2026-12');
});

test('aprovação pendente aparece, e aprovado não conta como entregue', () => {
  const d = { contract: { start: '2026-11-01', rules: [{ id: 'p', title: 'Post', cadence: 'monthly', quantity: 1, dueDay: 28 }], checks: [] },
    files: [{ id: 'f1', name: 'arte.png', delivery: true, version: 2, workflow: { approvedAt: '2026-11-20T10:00:00Z' } }, { id: 'f2', name: 'outra.png', delivery: true, status: 'Aprovado', decidedAt: '2026-11-21T10:00:00Z', workflow: { approvedAt: '2026-11-19T10:00:00Z' } }] };
  const q = questDoMes(d, '2026-11');
  assert.equal(q.aguardandoAprovacao.length, 1);
  assert.equal(q.aguardandoAprovacao[0].versao, 2);
  assert.equal(q.concluidas, 0, 'aprovado não é entrega registrada');
  assert.equal(q.aprovadosRecentes[0].nome, 'outra.png');
});

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-insta-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
  createUser(db, { email: 'ana@teste.com', role: 'client', password: 'senha-da-ana-123' });
  createUser(db, { email: 'bia@teste.com', role: 'client', password: 'senha-da-bia-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });
function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base }; if (cookie) headers.Cookie = cookie; if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}

test('rota do mapa: cliente vê o próprio caminho com o Instagram dele; outra cliente não', async () => {
  const mary = agent(); await mary.post('/api/login', { email: 'mary@teste.com', password: 'senha-da-mary-123' });
  const pid = (await mary.post('/api/projects', { title: 'Insta da Ana', email: 'ana@teste.com' })).data.id;
  await mary.post('/api/project/' + pid, { kind: 'contract_meta', summary: 'x', start: '2026-11-01', end: '' });
  await mary.post('/api/project/' + pid, { kind: 'contract_rule', title: 'Posts', cadence: 'monthly', quantity: 3, dueDay: 28 });
  const ana = agent(); await ana.post('/api/login', { email: 'ana@teste.com', password: 'senha-da-ana-123' });
  await ana.post('/api/acessos', { plataforma: 'Instagram', identificador: '@ana.loja' });
  const r = await ana.get(`/api/quest/${pid}?mes=2026-11`);
  assert.equal(r.status, 200);
  assert.equal(r.data.total, 3);
  assert.equal(r.data.perfis[0].arroba, '@ana.loja');
  assert.equal(r.data.perfis[0].confirmado, false);
  const bia = agent(); await bia.post('/api/login', { email: 'bia@teste.com', password: 'senha-da-bia-123' });
  assert.equal((await bia.get(`/api/quest/${pid}?mes=2026-11`)).status, 404);
  assert.equal((await agent().get(`/api/quest/${pid}`)).status, 401);
});
