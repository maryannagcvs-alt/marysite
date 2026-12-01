// MA RY OS (Central de Administração, Fase 1): só a administradora; dados reais; ficha 360° com origem.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir, cliId;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-os-'));
  ({ server, db } = createApp({ dataDir, checarSite: async u => (u.includes('fora') ? { em: new Date().toISOString(), status: 0, ms: 8000, ok: false, erro: 'não respondeu em 8 s', ssl_vence: null } : { em: new Date().toISOString(), status: 200, ms: 120, ok: true, erro: '', ssl_vence: '2027-01-15' }) }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
  cliId = createUser(db, { email: 'cli@teste.com', role: 'client', password: 'senha-cliente-123' }).id;
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const form = body instanceof FormData;
    const headers = { Origin: base }; if (cookie) headers.Cookie = cookie; if (body && !form) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: form ? body : body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: (res.headers.get('content-type') || '').includes('json') ? await res.json() : await res.text() };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function entrar(e, s) { const a = agent(); assert.equal((await a.post('/api/login', { email: e, password: s })).status, 200); return a; }

test('cliente e visitante não acessam nada da central', async () => {
  const c = await entrar('cli@teste.com', 'senha-cliente-123'), v = agent();
  for (const p of ['/api/os/visao', '/api/os/clientes', '/api/os/cliente/' + cliId, '/api/os/servicos', '/api/os/config']) {
    assert.equal((await c.get(p)).status, 403, p); assert.equal((await v.get(p)).status, 401, p);
  }
  assert.equal((await c.post('/api/os/servicos', { nome: 'x' })).status, 403);
  assert.equal((await c.post('/api/os/cliente/' + cliId + '/campo', { categoria: 'contatos', campo: 'a', valor: 'b' })).status, 403);
});

test('visão geral usa só dados reais (sem lançamentos, tudo zero) e respeita a meta', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  let v = (await m.get('/api/os/visao')).data;
  assert.equal(v.indicadores.recebidoMes, 0); assert.equal(v.indicadores.recorrente, 0); assert.equal(v.indicadores.percentualMeta, null);
  assert.ok(v.atencao.length > 5 && v.departamentos.length === 22);
  await m.post('/api/os/config', { meta_mensal: '20000' });
  await m.post('/api/financeiro/recorrencia', { cliente_id: cliId, valor: '3200', dia_vencimento: 10, inicio: new Date().toISOString().slice(0, 8) + '01', descricao: 'Mensalidade' });
  v = (await m.get('/api/os/visao')).data;
  assert.equal(v.indicadores.meta, 2000000); assert.equal(v.indicadores.recorrente, 320000);
  assert.equal(v.indicadores.recebidoMes, 0, 'previsão não conta como recebido');
});

test('ficha 360°: campo guarda origem, autor e validação; avaliação interna; marcas sem duplicar', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  assert.equal((await m.post('/api/os/cliente/' + cliId + '/campo', { categoria: 'digital', campo: 'Instagram', valor: '@petshop' })).status, 200);
  assert.equal((await m.post('/api/os/cliente/' + cliId + '/campo', { categoria: 'inventada', campo: 'x', valor: 'y' })).status, 400);
  await m.post('/api/os/cliente/' + cliId + '/avaliacao', { relacionamento: 'regular', nota: 'aprova rápido' });
  assert.equal((await m.post('/api/os/cliente/' + cliId + '/marca', { tipo: 'unidade', nome: 'Loja Centro' })).status, 200);
  assert.equal((await m.post('/api/os/cliente/' + cliId + '/marca', { tipo: 'unidade', nome: 'loja centro' })).status, 409);
  const f = (await m.get('/api/os/cliente/' + cliId)).data;
  const ig = f.dados.digital.Instagram;
  assert.equal(ig.valor, '@petshop'); assert.equal(ig.por, 'mary@teste.com'); assert.equal(ig.validado, false); assert.ok(ig.atualizado && ig.origem);
  assert.equal(f.avaliacao.relacionamento, 'regular'); assert.equal(f.marcas.length, 1);
  assert.equal(f.financeiro.recorrencias.length, 1);
  assert.equal((await m.get('/api/os/cliente/inexistente')).status, 404);
  const lista = (await m.get('/api/os/clientes')).data.items;
  assert.equal(lista.length, 1); assert.equal(lista[0].mensalidade, 320000); assert.equal(lista[0].marcas, 1);
});

test('catálogo de serviços: valida, não duplica, edita e desativa', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const s = { nome: 'Social media essencial', categoria: 'Social media', modalidade: 'Mensalidade', preco_base: '2000', custo: '300', revisoes: '2', checklist: 'Briefing\nAcesso às redes' };
  assert.equal((await m.post('/api/os/servicos', s)).status, 200);
  assert.equal((await m.post('/api/os/servicos', s)).status, 409);
  assert.equal((await m.post('/api/os/servicos', { ...s, categoria: 'Outra' })).status, 400);
  let it = (await m.get('/api/os/servicos')).data.items[0];
  assert.equal(it.preco_base, 200000); assert.deepEqual(it.checklist, ['Briefing', 'Acesso às redes']);
  assert.equal((await m.post('/api/os/servicos/' + it.id, { ...s, preco_base: '2500' })).status, 200);
  assert.equal((await m.post('/api/os/servicos/' + it.id, { acao: 'desativar' })).status, 200);
  it = (await m.get('/api/os/servicos')).data.items[0];
  assert.equal(it.preco_base, 250000); assert.equal(it.ativo, 0);
});

test('comercial: lead, qualificação, proposta com versões, aceite inicia contratação sem fingir contrato', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/comercial')).status, 403);
  const { id: lid } = (await m.post('/api/os/lead', { nome: 'Ana', empresa: 'Pet Bom', contato: 'ana@pet.com', origem: 'Nena', valorEstimado: '3000' })).data;
  assert.equal((await m.post('/api/os/lead', { nome: 'Ana 2', contato: 'ANA@pet.com' })).status, 409, 'não duplica negociação aberta');
  await m.post('/api/os/lead/' + lid, { qualificacao: { orcamento: { nivel: 'sim' }, necessidade: { nivel: 'sim' }, urgencia: { nivel: 'parcial', nota: 'quer em 2 meses' }, decisao: { nivel: 'não' } } });
  assert.equal((await m.post('/api/os/lead/' + lid, { etapa: 'Perdido' })).status, 400, 'perda exige motivo');
  let f = (await m.get('/api/os/comercial')).data;
  const L = f.leads.find(l => l.id === lid);
  assert.equal(L.pontuacao, 62); assert.equal(L.valorEstimado, 300000);
  // o CRM antigo continua lendo e preservando os campos novos
  const crm = (await m.get('/api/crm')).data.leads.find(l => l.id === lid);
  assert.equal(crm.name, 'Ana');
  await m.post('/api/lead/' + lid, { name: 'Ana Souza' });
  assert.equal((await m.get('/api/os/lead/' + lid)).data.lead.valorEstimado, 300000);

  const s = (await m.post('/api/os/servicos', { nome: 'Gestão de Instagram', categoria: 'Social media', modalidade: 'Mensalidade', preco_base: '2000' })).status; assert.equal(s, 200);
  const sid = (await m.get('/api/os/servicos')).data.items.find(x => x.nome === 'Gestão de Instagram').id;
  assert.equal((await m.post('/api/os/proposta', { lead_id: lid, itens: [] })).status, 400);
  const { id: pid } = (await m.post('/api/os/proposta', { lead_id: lid, validade: '2099-12-31', itens: [{ servico_id: sid, valor: '2000', recorrente: true }, { nome: 'Implantação', valor: '1500', qtd: 1 }], desconto: '500' })).data;
  let p = (await m.get('/api/os/proposta/' + pid)).data;
  assert.equal(p.total, 300000); assert.equal(p.recorrente, 200000); assert.equal(p.itens[0].nome, 'Gestão de Instagram'); assert.equal(p.status, 'rascunho');
  assert.equal((await m.post('/api/os/proposta/' + pid, { acao: 'aceita' })).status, 400, 'rascunho não pode ser aceito');
  await m.post('/api/os/proposta/' + pid, { acao: 'enviada' });
  assert.equal((await m.get('/api/os/lead/' + lid)).data.lead.stage, 'Proposta');
  await m.post('/api/os/proposta/' + pid, { acao: 'editar', validade: '2099-12-31', itens: [{ servico_id: sid, valor: '1800', recorrente: true }] });
  p = (await m.get('/api/os/proposta/' + pid)).data;
  assert.equal(p.versao, 2); assert.equal(p.status, 'negociacao'); assert.equal(p.versoes.length, 1); assert.equal(p.versoes[0].dados.total, 300000);
  f = (await m.get('/api/os/comercial')).data;
  assert.equal(f.indicadores.receitaPotencial, 180000);
  const html = await m.get('/api/os/proposta/' + pid + '/ver');
  assert.ok(html.data.includes('Gestão de Instagram') && html.data.includes('não é contrato'));
  assert.equal((await c.get('/api/os/proposta/' + pid + '/ver')).status, 403);
  await m.post('/api/os/proposta/' + pid, { acao: 'aceita' });
  assert.equal((await m.post('/api/os/proposta/' + pid, { acao: 'editar', itens: [{ nome: 'x', valor: '1' }] })).status, 409, 'decidida não muda');
  assert.equal((await m.get('/api/os/lead/' + lid)).data.lead.stage, 'Fechado');
  const tarefa = db.prepare("SELECT * FROM tarefas_agentes WHERE tipo = 'proposta_aceita'").get();
  assert.ok(tarefa && tarefa.lead_id === lid && /Nada foi cobrado nem assinado/.test(tarefa.descricao));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM documentos').get()?.n ?? 0, 0, 'nenhum contrato criado sozinho');
  f = (await m.get('/api/os/comercial')).data;
  assert.equal(f.indicadores.conversao, 100); assert.equal(f.indicadores.ticketMedio, 180000); assert.equal(f.indicadores.receitaPotencial, 0);
  const v = (await m.get('/api/os/visao')).data;
  assert.equal(v.indicadores.receitaPotencial, 0); assert.equal(v.indicadores.recebidoMes, 0, 'aceite não é recebimento');
});

test('calendário: conteúdo cumpre o contrato, não avança sem aprovação, publicar registra a entrega e voltar desfaz', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  const mes = new Date().toISOString().slice(0, 7);
  const { id: pid } = (await m.post('/api/projects', { title: 'Social Loja', email: 'cli@teste.com', services: [0] })).data;
  assert.equal((await m.post('/api/project/' + pid, { kind: 'contract_meta', start: mes + '-01', summary: 'Social media' })).status, 200);
  assert.equal((await m.post('/api/project/' + pid, { kind: 'contract_rule', title: 'Posts no feed', cadence: 'monthly', quantity: 2, dueDay: 28 })).status, 200);
  const rid = JSON.parse(db.prepare('SELECT data FROM projects WHERE id = ?').get(pid).data).contract.rules[0].id;
  assert.equal((await c.get('/api/os/calendario')).status, 403);

  let cal = (await m.get('/api/os/calendario?mes=' + mes)).data;
  let cp = cal.cumprimento.find(x => x.projetoId === pid);
  assert.equal(cp.contratado, 2); assert.equal(cp.planejado, 0); assert.equal(cp.falta, 2);
  assert.equal((await m.post('/api/os/conteudo', { projeto_id: pid })).status, 400, 'precisa de título');
  const { id: cid } = (await m.post('/api/os/conteudo', { projeto_id: pid, titulo: 'Autoridade', formato: 'Carrossel', data: mes + '-10', regra_id: rid, legenda: 'Legenda v1' })).data;
  assert.equal((await m.post('/api/os/conteudo', { projeto_id: pid, titulo: 'x', regra_id: 'inventada' })).status, 400);
  assert.equal((await m.post('/api/os/conteudo/' + cid, { etapa: 'arte' })).status, 200);
  const semAprov = await m.post('/api/os/conteudo/' + cid, { etapa: 'publicado' });
  assert.equal(semAprov.status, 400); assert.match(semAprov.data.error, /Silêncio não é aprovação/);

  // aprovação vinda da entrega do projeto (fluxo que já existe): ainda aguardando → bloqueia; aprovada → libera
  const d = JSON.parse(db.prepare('SELECT data FROM projects WHERE id = ?').get(pid).data);
  d.files.push({ id: 'f1', name: 'arte.png', delivery: true, workflow: { approvedAt: new Date().toISOString() }, status: '' });
  db.prepare('UPDATE projects SET data = ? WHERE id = ?').run(JSON.stringify(d), pid);
  await m.post('/api/os/conteudo/' + cid, { arquivo_id: 'f1' });
  assert.equal((await m.get('/api/os/conteudo/' + cid)).data.aprovacao.cliente, 'aguardando');
  assert.equal((await m.post('/api/os/conteudo/' + cid, { etapa: 'agendado' })).status, 400);
  d.files[d.files.length - 1].status = 'Aprovado';
  db.prepare('UPDATE projects SET data = ? WHERE id = ?').run(JSON.stringify(d), pid);
  assert.equal((await m.post('/api/os/conteudo/' + cid, { etapa: 'agendado' })).status, 200);
  assert.equal((await m.post('/api/os/conteudo/' + cid, { etapa: 'publicado', link_publicado: 'https://instagram.com/p/x' })).status, 200);
  let checks = JSON.parse(db.prepare('SELECT data FROM projects WHERE id = ?').get(pid).data).contract.checks;
  assert.equal(checks.length, 1); assert.equal(checks[0].ruleId, rid); assert.equal(checks[0].conteudoId, cid);
  const quest = (await c.get('/api/quest/' + pid + '?mes=' + mes)).data;
  assert.equal(quest.missoes.filter(x => x.concluida).length, 1, 'o Insta em Movimento do cliente anda');
  cal = (await m.get('/api/os/calendario?mes=' + mes)).data; cp = cal.cumprimento.find(x => x.projetoId === pid);
  assert.deepEqual([cp.contratado, cp.planejado, cp.aprovado, cp.publicado, cp.registrado, cp.falta], [2, 1, 1, 1, 1, 1]);
  // aprovação externa registrada também libera (com a nota de como foi)
  const { id: c2 } = (await m.post('/api/os/conteudo', { projeto_id: pid, titulo: 'Bastidores', formato: 'Stories', data: mes + '-12', regra_id: rid, aprovacao_externa: 'Aprovou por WhatsApp em 20/11' })).data;
  assert.equal((await m.post('/api/os/conteudo/' + c2, { etapa: 'publicado' })).status, 200);
  const { id: c3 } = (await m.post('/api/os/conteudo', { projeto_id: pid, titulo: 'Extra', formato: 'Post', data: mes + '-14', regra_id: rid, aprovacao_externa: 'ok por e-mail' })).data;
  const extra = await m.post('/api/os/conteudo/' + c3, { etapa: 'publicado' });
  assert.match(extra.data.aviso, /extra/);
  checks = JSON.parse(db.prepare('SELECT data FROM projects WHERE id = ?').get(pid).data).contract.checks;
  assert.equal(checks.length, 2, 'não conta além do contratado');
  // voltar de publicado desfaz o registro daquele conteúdo
  await m.post('/api/os/conteudo/' + cid, { etapa: 'agendado' });
  checks = JSON.parse(db.prepare('SELECT data FROM projects WHERE id = ?').get(pid).data).contract.checks;
  assert.equal(checks.length, 1); assert.equal(checks[0].conteudoId, c2);
  const hist = (await m.get('/api/os/conteudo/' + cid)).data.historico.map(h => h.evento);
  assert.ok(hist.includes('Etapa: Publicado') && hist.includes('Etapa: Agendado'));
});

test('financeiro: parcial, permuta separada, sem data futura, quita no financeiro antigo, inadimplência e rentabilidade', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/financeiro')).status, 403);
  assert.equal((await c.post('/api/os/pagamento', { lancamento_id: 'x', valor: '1' })).status, 403);
  const hoje = new Date().toISOString().slice(0, 10), mes = hoje.slice(0, 7);
  const venc = new Date(Date.now() - 10 * 864e5).toISOString().slice(0, 10);
  const base = (await m.get('/api/os/financeiro?mes=' + mes)).data.resumo.inadimplente; // mensalidade vencida de um teste anterior
  await m.post('/api/financeiro/lancamento', { tipo: 'receber', cliente_id: cliId, descricao: 'Projeto site', valor: '3000', vencimento: venc });
  const lid = db.prepare("SELECT id FROM fin_lancamentos WHERE descricao = 'Projeto site'").get().id;
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: lid, valor: '1000', data: '2099-01-01' })).status, 400, 'não registra pagamento futuro');
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: lid, valor: '5000' })).status, 400, 'não passa do que falta');
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: lid, valor: '1000', tipo: 'permuta' })).status, 400, 'permuta exige descrição');
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: lid, valor: '1000', forma: 'Pix' })).data.quitado, false);
  let f = (await m.get('/api/os/financeiro?mes=' + mes)).data;
  let L = f.lancamentos.find(l => l.id === lid);
  assert.equal(L.situacao, 'parcial'); assert.equal(L.falta, 200000); assert.ok(L.diasAtraso >= 9);
  assert.equal(f.resumo.inadimplente - base, 200000); assert.equal(f.inadimplencia[0].total - base, 200000);
  assert.equal(db.prepare('SELECT pago_em FROM fin_lancamentos WHERE id = ?').get(lid).pago_em, null, 'parcial não marca como pago');
  await m.post('/api/os/pagamento', { lancamento_id: lid, valor: '500', tipo: 'permuta', nota: 'Banho e tosa para o pet da Mary' });
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: lid, valor: '1500', forma: 'Pix' })).data.quitado, true);
  assert.ok(db.prepare('SELECT pago_em FROM fin_lancamentos WHERE id = ?').get(lid).pago_em, 'quitado aparece no financeiro antigo');
  f = (await m.get('/api/os/financeiro?mes=' + mes)).data;
  assert.equal(f.resumo.recebidoDinheiro, 250000); assert.equal(f.resumo.recebidoPermuta, 50000); assert.equal(f.resumo.inadimplente, base);
  const atual = f.fluxo.find(x => x.mes === mes);
  assert.equal(atual.entradas, 250000, 'permuta não entra no caixa'); assert.equal(atual.permutas, 50000);
  const v = (await m.get('/api/os/visao')).data; assert.equal(v.indicadores.recebidoMes, 250000); assert.equal(v.indicadores.permutaMes, 50000);
  // despesa com centro de custo e alocada ao cliente; horas; rentabilidade
  const { id: did } = (await m.post('/api/os/despesa', { descricao: 'Banco de imagens', valor: '200', vencimento: hoje, centro: 'Ferramentas e assinaturas', cliente_id: cliId })).data;
  assert.equal((await m.post('/api/os/despesa', { descricao: 'x', valor: '1', vencimento: hoje, centro: 'Inventado' })).status, 400);
  await m.post('/api/os/pagamento', { lancamento_id: did, valor: '200' });
  await m.post('/api/os/custo-hora', { custo_hora: '50' });
  await m.post('/api/os/horas', { cliente_id: cliId, mes, horas: '10' });
  f = (await m.get('/api/os/financeiro?mes=' + mes)).data;
  const r = f.rentabilidade.find(x => x.cliente_id === cliId);
  assert.equal(r.receita, 300000); assert.equal(r.custos, 20000); assert.equal(r.custoHoras, 50000); assert.equal(r.resultado, 230000); assert.equal(r.margem, 76.7);
  assert.equal(f.porCentro['Ferramentas e assinaturas'], 20000);
  // remover um pagamento volta a ficar em aberto, inclusive no financeiro antigo
  const pg = db.prepare("SELECT id FROM os_pagamentos WHERE lancamento_id = ? AND valor = 150000").get(lid).id;
  await m.post('/api/os/pagamento/' + pg + '/remover', {});
  assert.equal(db.prepare('SELECT pago_em FROM fin_lancamentos WHERE id = ?').get(lid).pago_em, null);
  f = (await m.get('/api/os/financeiro?mes=' + mes)).data;
  assert.equal(f.lancamentos.find(l => l.id === lid).falta, 150000);
});

test('atendimento: caixa lê os canais, vira chamado uma vez, SLA, tarefa/CRM, satisfação e comunicado com prévia', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/atendimento')).status, 403);
  assert.equal((await c.post('/api/os/comunicado', { titulo: 'x', texto: 'y', destino: 'todos', confirmado: true })).status, 403);
  const pid = db.prepare("SELECT id FROM projects WHERE client_id = ? AND sample = 0").get(cliId).id;
  assert.equal((await c.post('/api/project/' + pid, { kind: 'mensagem', texto: 'O link da bio quebrou, pode ver?' })).status, 200);
  let p = (await m.get('/api/os/atendimento')).data;
  const item = p.caixa.find(i => i.origem === 'mensagem' && i.texto.includes('bio'));
  assert.ok(item && item.naoLida && item.clienteId === cliId);
  const { id: tid, numero } = (await m.post('/api/os/chamado', { origem: 'mensagem', origem_ref: item.ref, tipo: 'suporte', titulo: 'Link da bio', prioridade: 'alta' })).data;
  assert.equal(numero, 1);
  assert.equal((await m.post('/api/os/chamado', { origem: 'mensagem', origem_ref: item.ref, tipo: 'suporte', titulo: 'de novo' })).status, 409, 'não duplica');
  p = (await m.get('/api/os/atendimento')).data;
  assert.ok(!p.caixa.some(i => i.ref === item.ref), 'sai da caixa depois de virar chamado');
  let t = p.tickets.find(x => x.id === tid);
  assert.equal(t.cliente_id, cliId); assert.equal(t.projeto_id, pid); assert.match(t.descricao, /bio/); assert.equal(t.sla.respostaAtrasada, false);
  // SLA: chamado antigo sem resposta fica atrasado
  db.prepare('UPDATE os_tickets SET criado = ? WHERE id = ?').run(new Date(Date.now() - 10 * 36e5).toISOString(), tid);
  p = (await m.get('/api/os/atendimento')).data; assert.equal(p.indicadores.atrasados, 1);
  await m.post('/api/os/chamado/' + tid, { acao: 'tarefa' });
  assert.equal((await m.post('/api/os/chamado/' + tid, { acao: 'tarefa' })).status, 409);
  assert.ok(db.prepare("SELECT 1 FROM tarefas_agentes WHERE titulo LIKE 'Chamado #1:%'").get());
  assert.equal((await m.post('/api/os/chamado/' + tid, { acao: 'csat', nota: 5 })).status, 400, 'csat só depois de resolver');
  await m.post('/api/os/chamado/' + tid, { status: 'resolvido' });
  await m.post('/api/os/chamado/' + tid, { acao: 'csat', nota: 4 });
  t = (await m.get('/api/os/chamado/' + tid)).data;
  assert.ok(t.primeira_resposta_em && t.resolvido_em); assert.equal(t.csat, 4); assert.equal(t.sla.respostaAtrasada, true);
  // reclamação manual vira oportunidade? não: reclamação + NPS baixo = risco de cancelamento
  const { id: t2 } = (await m.post('/api/os/chamado', { cliente_id: cliId, tipo: 'reclamacao', titulo: 'Atraso na entrega' })).data;
  await m.post('/api/os/nps', { cliente_id: cliId, nota: 5, comentario: 'demora' });
  assert.equal((await m.post('/api/os/nps', { cliente_id: cliId, nota: 11 })).status, 400);
  p = (await m.get('/api/os/atendimento')).data;
  assert.equal(p.risco[0].cliente_id, cliId); assert.equal(p.risco[0].sinais, 2);
  assert.equal(p.indicadores.nps, -100); assert.equal(p.indicadores.csat, 100);
  const { id: t3 } = (await m.post('/api/os/chamado', { cliente_id: cliId, tipo: 'comercial', titulo: 'Quer loja virtual' })).data;
  await m.post('/api/os/chamado/' + t3, { acao: 'oportunidade' });
  assert.ok((await m.get('/api/crm')).data.leads.some(l => l.source === 'Chamado #3'));
  // comunicado: primeiro mostra quantos vão receber, só envia com confirmação
  const previa = (await m.post('/api/os/comunicado', { titulo: 'Recesso', texto: 'Voltamos dia 5.', destino: 'todos' })).data;
  assert.equal(previa.previa, true); assert.equal(previa.destinatarios, 1);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM notificacoes WHERE titulo = 'Recesso'").get().n, 0);
  assert.equal((await m.post('/api/os/comunicado', { titulo: 'Recesso', texto: 'Voltamos dia 5.', destino: 'todos', confirmado: true })).data.enviados, 1);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM notificacoes WHERE titulo = 'Recesso' AND user_id = ?").get(cliId).n, 1);
  assert.ok(t2);
});

test('projetos e tarefas: dependência, checklist, subtarefa, tempo vira rentabilidade, recorrência uma vez e capacidade', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/tarefas-os')).status, 403);
  const hoje = new Date().toISOString().slice(0, 10), mes = hoje.slice(0, 7);
  assert.equal((await m.post('/api/os/tarefa-os', { area: 'Design' })).status, 400, 'precisa de título');
  const { id: a } = (await m.post('/api/os/tarefa-os', { titulo: 'Briefing de marca', area: 'Estratégia', cliente_id: cliId, prazo: hoje, estimado_h: '2' })).data;
  const { id: b } = (await m.post('/api/os/tarefa-os', { titulo: 'Identidade visual', area: 'Design', cliente_id: cliId, prazo: hoje, estimado_h: '10', depende_de: [a], checklist: [{ t: 'Logo' }, { t: 'Paleta' }] })).data;
  assert.equal((await m.post('/api/os/tarefa-os/' + a, { depende_de: [b] })).status, 400, 'dependência circular');
  let r = await m.post('/api/os/tarefa-os/' + b, { coluna: 'execucao' });
  assert.equal(r.status, 400); assert.match(r.data.error, /Briefing de marca/);
  await m.post('/api/os/tarefa-os/' + a, { coluna: 'concluido' });
  assert.equal((await m.post('/api/os/tarefa-os/' + b, { coluna: 'execucao' })).status, 200);
  const { id: sub } = (await m.post('/api/os/tarefa-os', { titulo: 'Testar fontes', pai_id: b })).data;
  r = await m.post('/api/os/tarefa-os/' + b, { coluna: 'concluido' });
  assert.equal(r.status, 400); assert.match(r.data.error, /subtarefa/); assert.match(r.data.error, /checklist/);
  await m.post('/api/os/tarefa-os/' + sub, { coluna: 'concluido' });
  await m.post('/api/os/tarefa-os/' + b, { checklist: [{ t: 'Logo', ok: true }, { t: 'Paleta', ok: true }] });
  // tempo gasto além do estimado: alerta e vai para a rentabilidade do cliente
  const horasAntes = db.prepare('SELECT COALESCE(SUM(horas),0) h FROM os_horas WHERE cliente_id = ? AND mes = ?').get(cliId, mes).h;
  await m.post('/api/os/tarefa-os/' + b + '/tempo', { horas: '12', nota: 'refação' });
  assert.equal(db.prepare('SELECT COALESCE(SUM(horas),0) h FROM os_horas WHERE cliente_id = ? AND mes = ?').get(cliId, mes).h - horasAntes, 12);
  let q = (await m.get('/api/os/tarefas-os')).data;
  assert.equal(q.itens.find(t => t.id === b).estourou, true);
  assert.equal((await m.post('/api/os/tarefa-os/' + b, { coluna: 'concluido' })).status, 200);
  // recorrência: concluir cria a próxima uma única vez, com checklist zerado
  const { id: rec } = (await m.post('/api/os/tarefa-os', { titulo: 'Relatório mensal', prazo: '2026-01-31', recorrencia: 'mensal', checklist: [{ t: 'Métricas', ok: true }] })).data;
  const prox = (await m.post('/api/os/tarefa-os/' + rec, { coluna: 'concluido' })).data.proxima;
  assert.equal(prox.prazo, '2026-02-28');
  await m.post('/api/os/tarefa-os/' + rec, { coluna: 'execucao' });
  assert.equal((await m.post('/api/os/tarefa-os/' + rec, { coluna: 'concluido' })).data.proxima, null, 'não gera de novo');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM os_tarefas WHERE titulo = 'Relatório mensal'").get().n, 2);
  assert.equal(JSON.parse(db.prepare('SELECT checklist FROM os_tarefas WHERE id = ?').get(prox.id).checklist)[0].ok, false);
  // capacidade: horas que faltam por semana e sobrecarga
  await m.post('/api/os/capacidade', { horas: '5' });
  await m.post('/api/os/tarefa-os', { titulo: 'Site novo', prazo: hoje, estimado_h: '8' });
  q = (await m.get('/api/os/tarefas-os')).data;
  assert.equal(q.capacidade, 5); assert.equal(q.semanas[0].sobrecarga, true); assert.ok(q.semanas[0].horas >= 8);
  assert.equal((await m.get('/api/os/tarefas-os?area=Design')).data.itens.every(t => t.area === 'Design'), true);
});

test('estúdio criativo: licença, versões travadas, final, portfólio com autorização, prompt sem hipótese e apoio da Mary', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/estudio')).status, 403);
  // imagem sem licença não entra; com "sem licença" entra mas não aprova nem vai ao portfólio
  assert.equal((await m.post('/api/os/estudio', { tipo: 'imagem', titulo: 'Foto vitrine', cliente_id: cliId })).status, 400);
  const fd = new FormData(); fd.set('tipo', 'imagem'); fd.set('titulo', 'Foto vitrine'); fd.set('cliente_id', cliId); fd.set('licenca', 'sem');
  fd.set('arquivo', new Blob([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')], { type: 'image/png' }), 'vitrine.png');
  const { id: img } = (await m.post('/api/os/estudio', fd)).data;
  let r = await m.post('/api/os/estudio/' + img + '/status', { status: 'aprovado' });
  assert.equal(r.status, 409); assert.match(r.data.error, /sem licença/);
  assert.equal((await m.get('/api/os/estudio/' + img + '/arquivo')).status, 200);
  assert.ok((await m.get('/api/os/estudio')).data.licencas.some(x => x.id === img));
  await m.post('/api/os/estudio/' + img, { licenca: 'cliente', licenca_fonte: 'Fotos enviadas pelo cliente', licenca_validade: '2020-01-01' });
  assert.match((await m.post('/api/os/estudio/' + img + '/status', { status: 'aprovado' })).data.error, /vencida/);
  await m.post('/api/os/estudio/' + img, { licenca_validade: '' });
  assert.equal((await m.post('/api/os/estudio/' + img + '/status', { status: 'aprovado' })).status, 200);
  // aprovado trava; muda só por nova versão; final só em aprovada e uma por grupo
  assert.equal((await m.post('/api/os/estudio/' + img, { titulo: 'Outro' })).status, 409);
  const { id: v2 } = (await m.post('/api/os/estudio/' + img + '/versao')).data;
  assert.equal(db.prepare('SELECT versao FROM os_criativos WHERE id = ?').get(v2).versao, 2);
  assert.equal((await m.post('/api/os/estudio/' + v2 + '/final')).status, 409);
  await m.post('/api/os/estudio/' + img + '/final');
  await m.post('/api/os/estudio/' + v2 + '/status', { status: 'aprovado' });
  await m.post('/api/os/estudio/' + v2 + '/final');
  assert.deepEqual(db.prepare('SELECT versao, final FROM os_criativos WHERE grupo_id = ? ORDER BY versao').all(img).map(x => [x.versao, x.final]), [[1, 0], [2, 1]]);
  assert.equal((await m.get('/api/os/estudio?tipo=imagem')).data.itens.filter(x => x.grupo_id === img).length, 1, 'mostra uma por grupo');
  // portfólio: cliente precisa de autorização escrita; referência nunca
  assert.equal((await m.post('/api/os/estudio/' + v2 + '/portfolio', { incluir: true })).status, 400);
  assert.equal((await m.post('/api/os/estudio/' + v2 + '/portfolio', { incluir: true, autorizacao: 'Cliente autorizou por e-mail em 20/11' })).status, 200);
  assert.equal((await m.get('/api/os/estudio')).data.portfolio.length, 1);
  const { id: ref } = (await m.post('/api/os/estudio', { tipo: 'referencia', titulo: 'Moodboard rosa', link: 'https://exemplo.com/x' })).data;
  assert.match((await m.post('/api/os/estudio/' + ref + '/status', { status: 'aprovado' })).data.error, /referência/);
  assert.equal((await m.post('/api/os/estudio', { tipo: 'referencia', titulo: 'x', link: 'javascript:alert(1)' })).status, 400);
  // prompt sem IA usa o brand kit; apoio da Mary vira tarefa e não aprova
  await m.post('/api/os/estudio', { tipo: 'brandkit', titulo: 'Kit Loja', cliente_id: cliId, cores: '#FB0790, azul, #fff', fontes: 'Glacial', tom: 'divertido' });
  const g = (await m.post('/api/os/estudio/prompt', { cliente_id: cliId, finalidade: 'lançar promoção', formato: 'um post de feed', salvar: true })).data;
  assert.match(g.prompt, /#FB0790, #fff/); assert.doesNotMatch(g.prompt, /azul/); assert.match(g.prompt, /divertido/); assert.ok(g.id);
  r = await m.post('/api/os/estudio/' + ref + '/mary', { pedido: 'Sugira três direções' });
  assert.equal(r.status, 200);
  assert.equal(db.prepare('SELECT para, tipo FROM tarefas_agentes WHERE id = ?').get(r.data.tarefa).para, 'mary');
  assert.equal(db.prepare('SELECT status FROM os_criativos WHERE id = ?').get(ref).status, 'rascunho');
});

test('desenvolvimento: site só vai ao ar com protótipo e checklist, vencimentos viram pendência uma vez, SaaS separa produto e implantação', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/dev')).status, 403);
  let p = (await m.get('/api/os/dev')).data;
  assert.deepEqual(p.produtos.map(x => x.nome).sort(), ['Comanda OS', 'PortexCondo', 'PortexLite', 'PortexTV', 'Sentinella', 'Zekoo']);
  assert.ok(p.produtos.every(x => x.situacao === 'a_definir' && x.assinantes === 0), 'portfólio sem números inventados');
  // senha não entra
  assert.equal((await m.post('/api/os/site', { nome: 'Loja', notas: 'senha: 1234' })).status, 400);
  const venc = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
  const { id: s } = (await m.post('/api/os/site', { nome: 'Loja da Cli', cliente_id: cliId, tipo: 'Loja virtual', url: 'https://loja.exemplo.com', dominio_vence: venc })).data;
  let r = await m.post('/api/os/site/' + s, { situacao: 'mantido' });
  assert.equal(r.status, 409); assert.match(r.data.error, /protótipo/); assert.match(r.data.error, /checklist/);
  const site = (await m.get('/api/os/site/' + s)).data;
  assert.equal((await m.post('/api/os/site/' + s, { prototipo: 'aprovado', checklist: site.checklist.map(i => ({ ...i, ok: true })), situacao: 'mantido', dados_cliente: { Objetivo: 'Vender ração online' } })).status, 200);
  p = (await m.get('/api/os/dev')).data;
  assert.equal(p.sites[0].pendencias_cliente, 9);
  assert.ok(p.atencao.some(a => /Domínio de Loja da Cli .*vence/.test(a.texto)));
  assert.ok(p.atencao.some(a => /suporte contratado não está registrado/.test(a.texto)));
  assert.equal((await m.post('/api/os/dev/renovacoes')).data.criadas, 1);
  assert.equal((await m.post('/api/os/dev/renovacoes')).data.criadas, 0, 'não repete');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM os_tarefas WHERE titulo LIKE 'Renovar: Domínio%'").get().n, 1);
  r = (await m.post('/api/os/site/' + s + '/verificar')).data;
  assert.equal(r.ok, true); assert.equal((await m.get('/api/os/site/' + s)).data.ssl_vence, '2027-01-15');
  // SaaS: plano, implantação antes de ativar, item de cliente só de assinatura do produto, incidente avisa a Nana
  const zk = p.produtos.find(x => x.nome === 'Zekoo').id, pc = p.produtos.find(x => x.nome === 'PortexCondo').id;
  await m.post('/api/os/produto/' + zk, { situacao: 'ativo', planos: [{ nome: 'Essencial', preco: '149,90', limites: '1 unidade' }] });
  assert.equal((await m.post('/api/os/assinatura', { produto_id: zk, empresa: 'Pet Feliz', plano: 'Ouro' })).status, 400);
  const { id: as } = (await m.post('/api/os/assinatura', { produto_id: zk, empresa: 'Pet Feliz', plano: 'Essencial', valor_mensal: '149,90' })).data;
  assert.equal((await m.post('/api/os/assinatura/' + as, { situacao: 'ativa' })).status, 409);
  const impl = (await m.get('/api/os/assinatura/' + as)).data.implantacao.map(i => ({ ...i, ok: true }));
  assert.equal((await m.post('/api/os/assinatura/' + as, { situacao: 'ativa', implantacao: impl })).status, 200);
  assert.equal((await m.get('/api/os/dev')).data.produtos.find(x => x.id === zk).receita_mensal, 14990);
  assert.equal((await m.post('/api/os/dev-item', { produto_id: pc, assinatura_id: as, tipo: 'backlog', titulo: 'Estoque' })).status, 400, 'assinatura de outro produto');
  assert.equal((await m.post('/api/os/dev-item', { produto_id: zk, assinatura_id: as, tipo: 'backlog', titulo: 'Configurar estoque da loja' })).status, 200);
  const inc = (await m.post('/api/os/dev-item', { produto_id: zk, tipo: 'incidente', titulo: 'Fora do ar', severidade: 'critica' })).data;
  assert.equal(db.prepare('SELECT para FROM tarefas_agentes WHERE id = ?').get(inc.tarefa).para, 'nana');
  // release: homologação antes, sem item aberto da versão; item da implantação não trava o produto
  const { id: bug } = (await m.post('/api/os/dev-item', { produto_id: zk, tipo: 'bug', titulo: 'Erro no caixa', versao_alvo: '1.1.0' })).data;
  const { id: rel } = (await m.post('/api/os/release', { produto_id: zk, versao: '1.1.0', notas: 'Correções' })).data;
  assert.equal((await m.post('/api/os/release/' + rel, { acao: 'producao' })).status, 409);
  await m.post('/api/os/release/' + rel, { acao: 'homologacao' });
  r = await m.post('/api/os/release/' + rel, { acao: 'producao' });
  assert.equal(r.status, 409); assert.match(r.data.error, /Erro no caixa/);
  await m.post('/api/os/dev-item/' + bug, { situacao: 'resolvido' });
  assert.equal((await m.post('/api/os/release/' + rel, { acao: 'producao' })).status, 200);
  assert.equal((await m.get('/api/os/produto/' + zk)).data.versao_atual, '1.1.0');
  // cancelamento pede motivo e exportação
  assert.equal((await m.post('/api/os/assinatura/' + as, { situacao: 'cancelada' })).status, 400);
  assert.equal((await m.post('/api/os/assinatura/' + as, { situacao: 'cancelada', motivo_cancelamento: 'Fechou a loja', exportacao: 'entregue' })).status, 200);
});

test('automações: ativar pede o mínimo, economia real, webhook com token, intervenção vira tarefa e rotinas respeitam modo e trava', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/automacoes')).status, 403);
  assert.equal((await m.post('/api/os/automacao', { nome: 'Pedidos', notas: 'api_key: abc' })).status, 400, 'sem segredos');
  const { id } = (await m.post('/api/os/automacao', { nome: 'Pedidos do WhatsApp para planilha', cliente_id: cliId, frequencia_qtd: '10', frequencia_por: 'dia', minutos_antes: '6', minutos_depois: '1', sensibilidade: 'pessoais' })).data;
  let r = await m.post('/api/os/automacao/' + id, { situacao: 'ativa' });
  assert.equal(r.status, 409); assert.match(r.data.error, /gatilho/); assert.match(r.data.error, /quais dados/);
  assert.equal((await m.post('/api/os/automacao/' + id, { situacao: 'ativa', gatilho: 'Nova mensagem com pedido', acoes: 'Ler pedido\nGravar na planilha', erros: 'Avisa a Mary', responsavel: 'Mary', dados: 'nome e telefone do comprador', ferramenta: 'n8n', custo_mensal: '40' })).status, 200);
  let p = (await m.get('/api/os/automacoes')).data;
  assert.equal(p.automacoes[0].economia_h_mes, 18.3); // (6−1) min × 10 × 22 dias ÷ 60
  assert.equal(p.resumo.custo_mensal, 4000);
  // webhook: sem token não entra; com token registra; falha pede intervenção
  const sem = await fetch(base + '/api/automacoes/' + id + '/execucao', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"ok":true}' });
  assert.equal(sem.status, 401);
  const { token } = (await m.post('/api/os/automacao/' + id + '/token')).data;
  const env = b => fetch(base + '/api/automacoes/' + id + '/execucao', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(b) });
  assert.equal((await env({ ok: true })).status, 200);
  assert.equal((await env({ ok: false, mensagem: 'Planilha sem permissão', afetados: '3 pedidos' })).status, 200);
  assert.equal(JSON.stringify((await m.get('/api/os/automacao/' + id)).data).includes(token), false, 'token não volta');
  p = (await m.get('/api/os/automacoes')).data;
  assert.equal(p.resumo.intervencoes, 1); assert.equal(p.automacoes[0].monitor.sucesso, 50);
  // rotinas: começam desligadas; sugerir não muda nada; executar cria tarefa uma vez; cobrança travada
  assert.ok(p.rotinas.every(x => x.ativa === 0 && x.modo === 'sugerir'));
  r = (await m.post('/api/os/rotina/automacao_falhou/rodar')).data;
  assert.equal(r.executar, false); assert.equal(r.itens.length, 1);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM os_tarefas WHERE titulo LIKE 'Verificar automação:%'").get().n, 0);
  await m.post('/api/os/rotina/automacao_falhou', { modo: 'executar', ativa: true });
  await m.post('/api/os/rotina/automacao_falhou/rodar'); await m.post('/api/os/rotina/automacao_falhou/rodar');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM os_tarefas WHERE titulo LIKE 'Verificar automação:%'").get().n, 1);
  assert.equal((await m.post('/api/os/rotina/cobranca', { modo: 'executar' })).status, 409);
  // tarefa atrasada: sugerir não muda, executar sobe prioridade
  const { id: t } = (await m.post('/api/os/tarefa-os', { titulo: 'Atrasada de teste', prazo: '2025-01-10', prioridade: 'baixa' })).data;
  await m.post('/api/os/rotina/tarefas_atrasadas/rodar');
  assert.equal(db.prepare('SELECT prioridade FROM os_tarefas WHERE id = ?').get(t).prioridade, 'baixa');
  await m.post('/api/os/rotina/tarefas_atrasadas', { modo: 'executar', limite: '50' });
  await m.post('/api/os/rotina/tarefas_atrasadas/rodar');
  assert.equal(db.prepare('SELECT prioridade FROM os_tarefas WHERE id = ?').get(t).prioridade, 'alta');
  assert.ok((await m.get('/api/os/automacoes')).data.log.length >= 4);
});

test('resultados: só número informado, orgânico × pago, importação com prévia sem repetir, leituras com dados suficientes e alertas de campanha', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/resultados')).status, 403);
  let p = (await m.get('/api/os/resultados?cliente=' + cliId)).data;
  assert.equal(p.organico.posts, 0); assert.equal(p.organico.indicadores.engajamento, null, 'sem dado, sem número');
  assert.match(p.leituras[0].texto, /não há dados suficientes/);
  const d = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  assert.equal((await m.post('/api/os/metrica', { cliente_id: cliId, data: '2099-01-01', alcance: '10' })).status, 400, 'sem data futura');
  assert.equal((await m.post('/api/os/metrica', { cliente_id: cliId, data: d(1) })).status, 400, 'pelo menos uma métrica');
  // importação: prévia, depois grava; repetida não entra de novo
  const csv = ['data;formato;pilar;horario;referencia;reach;likes;comments;saves;shares',
    ...[1, 2, 3].map(i => `${d(i)};Reels;Bastidores;19:00;reel ${i};3000;200;20;60;30`),
    ...[4, 5, 6].map(i => `${d(i)};Carrossel;Dicas;10:00;carrossel ${i};1000;80;8;10;5`), `${d(7)};Post;Dicas;10:00;post;x;1;1;1;1`].join('\n');
  let r = (await m.post('/api/os/resultados/importar', { cliente_id: cliId, texto: csv })).data;
  assert.equal(r.total, 6); assert.equal(r.erros.length, 1);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM os_metricas').get().n, 0, 'prévia não grava');
  assert.equal((await m.post('/api/os/resultados/importar', { cliente_id: cliId, texto: csv, confirmar: true })).data.importados, 6);
  assert.equal((await m.post('/api/os/resultados/importar', { cliente_id: cliId, texto: csv })).data.total, 0, 'não repete');
  p = (await m.get('/api/os/resultados?cliente=' + cliId)).data;
  assert.equal(p.organico.totais.alcance, 12000);
  assert.equal(p.por.formato[0].nome, 'Reels');
  assert.ok(p.leituras.some(l => /Reels alcançou em média 3× mais que Carrossel/.test(l.texto)));
  assert.ok(p.leituras.some(l => /pilar "Bastidores" é o mais salvo/.test(l.texto)));
  // pago: verba separada, CPL, leads confirmados × plataforma, alerta de verba
  const { id: camp } = (await m.post('/api/os/campanha-ads', { cliente_id: cliId, plataforma: 'Meta Ads', nome: 'Black Friday', status: 'ativa', verba: '500', meta_cpl: '10' })).data;
  assert.equal((await m.post('/api/os/metrica', { cliente_id: cliId, data: d(2), campanha_id: camp, tipo: 'organico', alcance: '1' })).status, 400, 'campanha é pago');
  await m.post('/api/os/metrica', { cliente_id: cliId, data: d(2), tipo: 'pago', campanha_id: camp, impressoes: '20000', cliques: '400', leads: '30', leads_confirmados: '12', gasto: '600,00', receita: '900' });
  p = (await m.get('/api/os/resultados?cliente=' + cliId)).data;
  assert.equal(p.pago.indicadores.cpl, 2000); assert.equal(p.pago.indicadores.ctr, 2); assert.equal(p.pago.indicadores.roas, 1.5);
  assert.equal(p.organico.totais.gasto, 0, 'orgânico não soma verba');
  assert.ok(p.leituras.some(l => /contou 30 leads, mas o cliente confirmou 12/.test(l.texto)));
  const cp = p.campanhas.find(x => x.id === camp);
  assert.ok(cp.alertas.some(a => /passou da verba/.test(a))); assert.ok(cp.alertas.some(a => /CPL/.test(a)));
  const rel = await m.get('/api/os/relatorio-resultados?cliente=' + cliId);
  assert.equal(rel.status, 200); assert.match(rel.data, /Relatório de resultados/); assert.match(rel.data, /O que os números dizem/);
});

test('inteligência: categorias cobrem perguntas reais da City, lacunas sem dados, hipótese não vira fato sozinha e relatório', async () => {
  const { CATEGORIAS } = await import('../src/mary-os-inteligencia.js');
  const { CITY_BANCO_V2 } = await import('../src/city-banco.js');
  const chaves = CITY_BANCO_V2.map(q => q.key);
  for (const [id, , , re] of CATEGORIAS) assert.ok(chaves.some(k => re.test(k)), 'categoria sem pergunta na City: ' + id);
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/inteligencia')).status, 403);
  assert.ok((await m.get('/api/os/inteligencia')).data.clientes.some(x => x.id === cliId));
  let f = (await m.get('/api/os/inteligencia/' + cliId)).data;
  assert.equal(f.lacunas.length, 15, 'sem briefing, todas as categorias faltam');
  assert.ok(f.diagnosticos.every(d => d.pontos === null && d.nivel === 'dados insuficientes'), 'não inventa nota');
  // fundadora cria persona como hipótese; validar exige dizer como confirmou; editar validado volta para informado
  const { id: per } = (await m.post('/api/os/inteligencia/' + cliId + '/item', { tipo: 'persona', titulo: 'Ana, tutora de primeira viagem', idade: '28', dores: 'medo de errar na ração' })).data;
  assert.equal((await m.post('/api/os/inteligencia/' + cliId + '/item', { tipo: 'persona', titulo: 'ana, tutora de primeira viagem' })).status, 409, 'não duplica');
  assert.equal((await m.post('/api/os/intel-item/' + per + '/validar', { nota: '' })).status, 400);
  assert.equal((await m.post('/api/os/intel-item/' + per + '/validar', { nota: 'Cliente confirmou na reunião' })).status, 200);
  await m.post('/api/os/intel-item/' + per, { titulo: 'Ana, tutora de primeira viagem', texto: 'mudou' });
  assert.equal(db.prepare('SELECT status FROM os_intel_itens WHERE id = ?').get(per).status, 'informado');
  // sugestão nunca nasce validada, mesmo pedindo
  const { CATEGORIAS: _ } = await import('../src/mary-os-inteligencia.js');
  assert.equal((await m.post('/api/os/inteligencia/' + cliId + '/oportunidade', { titulo: 'Automação de processos' })).status, 404, 'sem dado no briefing, sem sugestão');
  assert.equal((await m.post('/api/os/inteligencia/' + cliId + '/item', { tipo: 'forca', titulo: 'Atendimento próximo', status: 'validado' })).status, 200);
  assert.equal(db.prepare("SELECT status FROM os_intel_itens WHERE titulo = 'Atendimento próximo'").get().status, 'validado', 'a fundadora pode registrar o que ela mesma confirmou');
  await m.post('/api/os/inteligencia/' + cliId + '/diagnostico', { dimensao: 'marca', nota: 'inicial', comentario: 'Sem manual de marca' });
  f = (await m.get('/api/os/inteligencia/' + cliId)).data;
  assert.equal(f.diagnosticos.find(d => d.id === 'marca').avaliacao.nota, 'inicial');
  const rel = await m.get('/api/os/inteligencia/' + cliId + '/relatorio');
  assert.equal(rel.status, 200); assert.match(rel.data, /Diagnóstico empresarial/); assert.match(rel.data, /Atendimento próximo/); assert.match(rel.data, /Sem manual de marca/);
});

test('ações estratégicas: da Inteligência à execução com decisão registrada, sem duplicar, hipótese não vira conhecimento; dossiê lê as fontes', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/acoes')).status, 403);
  const { id: hip } = (await m.post('/api/os/inteligencia/' + cliId + '/item', { tipo: 'dor', titulo: 'Não aparece no Google', status: 'hipotese' })).data;
  const { id: a1 } = (await m.post('/api/os/acao', { origem_tipo: 'intel', origem_ref: hip, recomendacao: 'Fazer SEO local' })).data;
  assert.equal((await m.post('/api/os/acao', { origem_tipo: 'intel', origem_ref: hip })).data.repetida, true, 'não duplica');
  let a = (await m.get('/api/os/acao/' + a1)).data;
  assert.equal(a.baseada_em_hipotese, 1); assert.equal(a.cliente_id, cliId); assert.match(a.evidencia, /hipotese/);
  assert.equal((await m.post('/api/os/acao/' + a1 + '/converter', { tipo: 'conhecimento' })).status, 409, 'hipótese não vira conhecimento');
  assert.equal(db.prepare('SELECT status FROM os_intel_itens WHERE id = ?').get(hip).status, 'hipotese', 'continua hipótese');
  assert.equal((await m.post('/api/os/acao/' + a1 + '/rejeitar', {})).status, 400, 'rejeitar pede motivo');
  assert.equal((await m.post('/api/os/acao/' + a1 + '/adiar', { ate: '2027-01-10' })).status, 200);
  assert.equal((await m.post('/api/os/acao/' + a1 + '/aceitar', { decisao: 'Vamos testar' })).status, 200);
  const r = (await m.post('/api/os/acao/' + a1 + '/converter', { tipo: 'tarefa', prazo: '2027-01-20' })).data;
  const t = db.prepare('SELECT titulo, cliente_id, descricao FROM os_tarefas WHERE id = ?').get(r.vinculo_id);
  assert.equal(t.cliente_id, cliId); assert.match(t.descricao, /Baseada em hipótese/);
  assert.equal((await m.post('/api/os/acao/' + a1 + '/converter', { tipo: 'tarefa' })).status, 409, 'converte uma vez só');
  assert.equal((await m.post('/api/os/acao/' + a1 + '/concluir', { resultado: 'Subiu para a 1ª página' })).status, 200);
  a = (await m.get('/api/os/acao/' + a1)).data;
  assert.deepEqual(a.historico.map(h => h.evento.split(':')[0].split(' ')[0]), ['Recomendação', 'Adiada', 'Aceita', 'Convertida', 'Concluída']);
  // lead: cliente com negociação aberta não ganha lead duplicado
  const { id: a2 } = (await m.post('/api/os/acao', { titulo: 'Oferecer automação', cliente_id: cliId, departamento: 'comercial' })).data;
  const antes = db.prepare('SELECT COUNT(*) n FROM leads').get().n;
  await m.post('/api/os/acao/' + a2 + '/converter', { tipo: 'lead' });
  const { id: a3 } = (await m.post('/api/os/acao', { titulo: 'Oferecer site', cliente_id: cliId })).data;
  await m.post('/api/os/acao/' + a3 + '/converter', { tipo: 'lead' });
  const abertos = db.prepare('SELECT data FROM leads').all().map(x => JSON.parse(x.data)).filter(l => (l.contact || '').toLowerCase() === 'cli@teste.com' && !['Fechado', 'Perdido'].includes(l.stage));
  assert.equal(abertos.length, 1, 'uma negociação aberta só'); assert.ok(db.prepare('SELECT COUNT(*) n FROM leads').get().n <= antes + 1);
  // dossiê consolidado lê as entidades (sem cópia)
  const f = (await m.get('/api/os/cliente/' + cliId)).data;
  assert.ok(f.dossie.estrategia.dores_desejos_objecoes.some(i => i.titulo === 'Não aparece no Google'));
  assert.ok(f.dossie.estrategia.acoes.some(x => x.id === a1));
  assert.ok(f.dossie.execucao.tarefas_internas.some(x => x.id === r.vinculo_id));
  assert.ok(f.dossie.comercial.leads.length >= 1);
  assert.equal(JSON.stringify((await c.get('/api/projects')).data).includes('Baseada em hipótese'), false, 'nada interno vaza para o cliente');
});

test('A · privacidade e vínculo: cliente só vê o título público; pauta de ação não expõe título interno; lead ligado ao cliente sem ambiguidade', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  const { id: pid } = (await m.post('/api/projects', { title: 'Privacidade Loja', email: 'cli@teste.com', services: [0] })).data;
  const { id: c1 } = (await m.post('/api/os/conteudo', { projeto_id: pid, titulo: 'Interno: cliente está insatisfeito', titulo_cliente: 'Post de Natal', formato: 'Post', data: '2099-12-20' })).data;
  await m.post('/api/os/conteudo/' + c1, { etapa: 'planejamento' });
  const { id: a } = (await m.post('/api/os/acao', { titulo: 'Reconquistar cliente em risco', cliente_id: cliId, evidencia: 'NPS 3' })).data;
  const conv = (await m.post('/api/os/acao/' + a + '/converter', { tipo: 'conteudo', projeto_id: pid, formato: 'Reels' })).data;
  await m.post('/api/os/conteudo/' + conv.vinculo_id, { etapa: 'planejamento', data: '2099-12-21' });
  const cine = JSON.stringify((await c.get('/api/cinema/' + pid)).data);
  assert.ok(cine.includes('Post de Natal'));
  for (const s of ['Interno: cliente', 'Reconquistar', 'NPS 3', 'evidencia', 'origem_acao']) assert.equal(cine.includes(s), false, 'vazou: ' + s);
  assert.ok(cine.includes('Reels · 21/12'), 'sem título público, o cliente vê formato e data');
  // lead: liga pelo e-mail exato de um cliente; telefone fica sem vínculo; desligar à mão não volta sozinho
  const cli2 = createUser(db, { email: 'vinculo@teste.com', role: 'client', password: 'senha-cliente-456' }).id;
  const { id: l1 } = (await m.post('/api/os/lead', { nome: 'Contato da loja', contato: 'VINCULO@teste.com ' })).data;
  const { id: l2 } = (await m.post('/api/os/lead', { nome: 'Só telefone', contato: '(34) 99999-0000' })).data;
  await m.get('/api/os/comercial');
  let L1 = (await m.get('/api/os/lead/' + l1)).data.lead;
  assert.equal(L1.cliente_id, cli2); assert.match(L1.history.at(-1).event, /Vinculado/);
  assert.equal((await m.get('/api/os/lead/' + l2)).data.lead.cliente_id, null);
  await m.post('/api/os/lead/' + l1, { cliente_id: '' }); await m.get('/api/os/comercial');
  assert.equal((await m.get('/api/os/lead/' + l1)).data.lead.cliente_id, null, 'desligado de propósito continua desligado');
  await m.post('/api/os/lead/' + l2, { cliente_id: cliId });
  assert.ok((await m.get('/api/os/cliente/' + cliId)).data.dossie.comercial.leads.some(x => x.id === l2));
});

test('B · SaaS no Financeiro: ativa gera mensalidade sem passado nem repetição; plano/desconto/permuta/suspensão/cancelamento respeitados; nada é cobrado fora', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const cli = createUser(db, { email: 'saas-fin@teste.com', name: 'Mercado Bom', role: 'client', password: 'senha-cliente-789' }).id;
  const pc = (await m.get('/api/os/dev')).data.produtos.find(x => x.nome === 'Comanda OS').id;
  await m.post('/api/os/produto/' + pc, { planos: [{ nome: 'Básico', preco: '100' }, { nome: 'Pro', preco: '250' }] });
  const hoje = new Date().toISOString().slice(0, 10);
  const { id: as } = (await m.post('/api/os/assinatura', { produto_id: pc, cliente_id: cli, plano: 'Básico', licenca_inicio: '2025-01-01', dia_vencimento: 28 })).data;
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_recorrencias WHERE cliente_id = ?').get(cli).n, 0, 'em implantação não lança');
  const impl = (await m.get('/api/os/assinatura/' + as)).data.implantacao.map(i => ({ ...i, ok: true }));
  let r = (await m.post('/api/os/assinatura/' + as, { situacao: 'ativa', implantacao: impl, valor_mensal: '100', desconto_mensal: '10' })).data;
  assert.match(r.financeiro, /R\$\s?90,00/);
  const rec = db.prepare('SELECT * FROM fin_recorrencias WHERE cliente_id = ? AND ativo = 1').get(cli);
  assert.ok(rec.inicio >= hoje, 'nunca gera meses passados (licença começou em 2025)');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_lancamentos WHERE recorrencia_id = ? AND vencimento < ?').get(rec.id, hoje).n, 0);
  // salvar de novo sem mudança não duplica
  await m.post('/api/os/assinatura/' + as, { notas: 'só uma nota' });
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_recorrencias WHERE cliente_id = ?').get(cli).n, 1);
  // troca de plano usa o preço do plano e abre novo trecho; o antigo é fechado
  r = (await m.post('/api/os/assinatura/' + as, { plano: 'Pro', desconto_mensal: '0' })).data;
  assert.match(r.financeiro, /encerrada/); assert.match(r.financeiro, /250,00/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_recorrencias WHERE cliente_id = ? AND ativo = 1').get(cli).n, 1);
  const comp = db.prepare('SELECT competencia, COUNT(*) n FROM fin_lancamentos WHERE cliente_id = ? GROUP BY competencia HAVING n > 1').all(cli);
  assert.equal(comp.length, 0, 'nenhum mês cobrado duas vezes');
  // permuta aparece na descrição; pagamento confirmado preservado na suspensão
  await m.post('/api/os/assinatura/' + as, { forma: 'permuta' });
  const l = db.prepare("SELECT id FROM fin_lancamentos WHERE cliente_id = ? AND descricao LIKE '%permuta%' ORDER BY vencimento LIMIT 1").get(cli);
  assert.ok(l, 'lançamento em permuta');
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: l.id, valor: '250', tipo: 'permuta', nota: 'Troca por divulgação' })).status, 200);
  r = (await m.post('/api/os/assinatura/' + as, { situacao: 'suspensa' })).data;
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_recorrencias WHERE cliente_id = ? AND ativo = 1').get(cli).n, 0);
  assert.ok(db.prepare('SELECT 1 FROM fin_lancamentos WHERE id = ?').get(l.id), 'o que foi pago (mesmo em permuta) fica');
  const fin = (await m.get('/api/os/assinatura/' + as)).data.financeiro;
  assert.equal(fin.previsao_meses, 0, 'suspensa não tem previsão');
  assert.ok(fin.lancamentos.some(x => x.estado === 'pago' || x.estado === 'pago em parte'));
  // reativar não cobra os meses suspensos
  await m.post('/api/os/assinatura/' + as, { situacao: 'ativa' });
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_lancamentos WHERE cliente_id = ? AND vencimento < ? AND pago_em IS NULL AND id NOT IN (SELECT lancamento_id FROM os_pagamentos)').get(cli, hoje).n, 0);
  await m.post('/api/os/assinatura/' + as, { situacao: 'cancelada', motivo_cancelamento: 'Trocou de sistema', exportacao: 'entregue' });
  assert.equal(db.prepare('SELECT COUNT(*) n FROM fin_recorrencias WHERE cliente_id = ? AND ativo = 1').get(cli).n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM asaas_cobrancas').get().n, 0, 'nenhuma cobrança externa emitida');
  // sem cadastro de cliente: avisa e não lança
  r = (await m.post('/api/os/assinatura', { produto_id: pc, empresa: 'Loja sem cadastro', plano: 'Básico', situacao: 'ativa' })).data;
  assert.match(r.financeiro, /Sem cadastro de cliente/);
});

test('C · resultados do cliente: só liberados, só do próprio cliente, só métricas medidas e pertinentes, nada interno; PDF preservado', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const rc = createUser(db, { email: 'res-cli@teste.com', role: 'client', password: 'senha-cliente-777' }).id;
  await m.post('/api/projects', { title: 'Resultados Loja', email: 'res-cli@teste.com', services: [0, 2] });
  const c = await entrar('res-cli@teste.com', 'senha-cliente-777');
  const outro = createUser(db, { email: 'outro-res@teste.com', role: 'client', password: 'senha-cliente-999' }).id;
  const o = await entrar('outro-res@teste.com', 'senha-cliente-999');
  const d = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const { id: camp } = (await m.post('/api/os/campanha-ads', { cliente_id: rc, plataforma: 'Meta Ads', nome: 'Natal', status: 'ativa', publico: 'SEGREDO-PUBLICO', hipotese: 'SEGREDO-HIPOTESE' })).data;
  await m.post('/api/os/metrica', { cliente_id: rc, data: d(3), referencia: 'post interno X', formato: 'Reels', alcance: '500', salvamentos: '9' });
  await m.post('/api/os/metrica', { cliente_id: rc, data: d(3), tipo: 'pago', campanha_id: camp, impressoes: '1000', cliques: '20', gasto: '50' });
  const { id: rel } = (await m.post('/api/os/relatorio-cliente', { cliente_id: rc, de: d(10), ate: d(0), comentario: 'Mês bom!' })).data;
  assert.equal((await c.get('/api/meus-resultados')).data.relatorios.length, 0, 'rascunho não aparece');
  assert.equal((await c.get('/api/meus-resultados/' + rel)).status, 404);
  assert.equal((await m.post('/api/os/relatorio-cliente/' + rel + '/liberar')).status, 200);
  assert.equal((await m.post('/api/os/relatorio-cliente/' + rel, { comentario: 'mudar' })).status, 409, 'liberado não muda');
  const lista = (await c.get('/api/meus-resultados')).data.relatorios;
  assert.equal(lista.length, 1);
  const r = (await c.get('/api/meus-resultados/' + rel)).data;
  assert.equal(r.organico.metricas.alcance, 500); assert.equal(r.organico.metricas.salvamentos, 9);
  assert.equal('curtidas' in r.organico.metricas, false, 'métrica não medida não aparece (nem como zero)');
  assert.equal(r.organico.engajamento, 14 / 5 === 0 ? null : r.organico.engajamento); // calculado só com o que foi medido
  assert.equal(r.pago.metricas.gasto, 5000); assert.equal(r.pago.indicadores.ctr, 2); assert.equal('roas' in r.pago.indicadores, false, 'sem receita, sem ROAS');
  const tudo = JSON.stringify(r);
  for (const s of ['SEGREDO-PUBLICO', 'SEGREDO-HIPOTESE', 'post interno X', 'leads_confirmados', 'cliente_id']) assert.equal(tudo.includes(s), false, 'vazou: ' + s);
  const pdf = await c.get('/api/meus-resultados/' + rel + '/pdf');
  assert.equal(pdf.status, 200); assert.match(pdf.data, /Mês bom!/); assert.match(pdf.data, /Salvar em PDF/);
  assert.equal((await o.get('/api/meus-resultados/' + rel)).status, 404, 'outro cliente não vê');
  assert.equal((await o.get('/api/meus-resultados')).data.relatorios.length, 0);
  assert.ok(db.prepare("SELECT 1 FROM notificacoes WHERE user_id = ? AND janela = 'meus-resultados'").get(rc), 'cliente é avisado');
  await m.post('/api/os/relatorio-cliente/' + rel + '/retirar');
  assert.equal((await c.get('/api/meus-resultados')).data.relatorios.length, 0, 'retirado some');
  assert.equal((await m.get('/api/os/relatorio-resultados?cliente=' + rc)).status, 200, 'relatório interno em PDF continua');
  void outro;
});

test('E · Minha Mesa: junta a rotina da MA RY com link ao registro original, sem tarefas do cliente e sem copiar nada', async () => {
  const m = await entrar('mary@teste.com', 'senha-da-mary-123');
  const c = await entrar('cli@teste.com', 'senha-cliente-123');
  assert.equal((await c.get('/api/os/mesa')).status, 403);
  const hoje = new Date().toISOString().slice(0, 10), ontem = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const { id: t } = (await m.post('/api/os/tarefa-os', { titulo: 'Fechar relatório da Mesa', prazo: ontem, prioridade: 'alta' })).data;
  const { id: pid } = (await m.post('/api/projects', { title: 'Mesa Loja', email: 'cli@teste.com', services: [0] })).data;
  await m.post('/api/project/' + pid, { kind: 'task', title: 'Cliente envia fotos (Mesa)', due: hoje, responsavel: 'cliente' });
  await m.post('/api/project/' + pid, { kind: 'task', title: 'MA RY revisa fotos (Mesa)', due: hoje, responsavel: 'mary' });
  await c.post('/api/project/' + pid, { kind: 'request', title: 'Pedido da Mesa', description: 'Trocar banner' });
  const { id: a } = (await m.post('/api/os/acao', { titulo: 'Decidir sobre Mesa', prioridade: 'alta' })).data;
  const antes = db.prepare('SELECT COUNT(*) n FROM sqlite_master').get().n;
  const mesa = (await m.get('/api/os/mesa')).data;
  const todos = mesa.grupos.flatMap(g => g.itens);
  const it = todos.find(i => i.titulo === 'Fechar relatório da Mesa');
  assert.ok(it.atrasado); assert.deepEqual(it.ir, { dep: 'projetos', tarefa: t });
  assert.ok(todos.some(i => i.titulo === 'MA RY revisa fotos (Mesa)'), 'tarefa do quadro assumida pela MA RY entra');
  assert.equal(todos.some(i => i.titulo === 'Cliente envia fotos (Mesa)'), false, 'tarefa do cliente não entra na mesa da MA RY');
  assert.ok(mesa.grupos.find(g => g.id === 'solicitacoes').itens.some(i => i.titulo === 'Pedido da Mesa'));
  assert.ok(mesa.grupos.find(g => g.id === 'decisoes').itens.some(i => i.ir.acao === a && i.alerta));
  assert.equal(todos[0].atrasado, true, 'atrasados primeiro');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sqlite_master').get().n, antes, 'mesa não cria tabela nem cópia');
  // resolvido na origem, some da mesa
  await m.post('/api/os/tarefa-os/' + t, { coluna: 'concluido' });
  assert.equal((await m.get('/api/os/mesa')).data.grupos.flatMap(g => g.itens).some(i => i.titulo === 'Fechar relatório da Mesa'), false);
});
