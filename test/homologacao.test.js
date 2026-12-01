// Homologação operacional (auditoria de 30/11/2026): quatro jornadas empresariais completas, pela API,
// num banco isolado e temporário (nada de produção). Da entrada comercial ao encerramento.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';

let server, db, base, dataDir;
const SENHA = 'senha-de-homologacao-1';
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'homolog-'));
  const checarSite = async u => ({ em: new Date().toISOString(), status: 200, ms: 90, ok: true, erro: '', ssl_vence: '2027-06-01' });
  ({ server, db } = createApp({ dataDir, checarSite }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@homolog.local', role: 'admin', password: SENHA });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agente() {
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
async function entrar(email) { const a = agente(); assert.equal((await a.post('/api/login', { email, password: SENHA })).status, 200, 'login ' + email); return a; }
const projeto = pid => JSON.parse(db.prepare('SELECT data FROM projects WHERE id = ?').get(pid).data);
const hoje = () => new Date().toISOString().slice(0, 10), mes = () => hoje().slice(0, 7);
async function entregar(m, pid, nome, previous) { // MA RY publica uma entrega, revisa e libera para o cliente
  const fd = new FormData(); fd.set('delivery', '1'); if (previous) fd.set('previous', previous);
  fd.set('file', new Blob([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')], { type: 'image/png' }), nome);
  assert.equal((await m.post('/api/upload/' + pid, fd)).status, 200, 'upload da entrega');
  const f = projeto(pid).files.filter(x => x.delivery).at(-1);
  await m.post('/api/project/' + pid, { kind: 'delivery_gate', file: f.id, action: 'review' });
  await m.post('/api/project/' + pid, { kind: 'delivery_gate', file: f.id, action: 'approve' });
  return f.id;
}
async function fecharVenda(m, nome, email, servico) {
  const { id: lid } = (await m.post('/api/os/lead', { nome, contato: email, origem: 'Indicação', valorEstimado: '2000' })).data;
  if (!(await m.get('/api/os/servicos')).data.items.some(s => s.nome === servico.nome)) await m.post('/api/os/servicos', servico);
  const sid = (await m.get('/api/os/servicos')).data.items.find(s => s.nome === servico.nome).id;
  const { id: prop } = (await m.post('/api/os/proposta', { lead_id: lid, validade: '2099-12-31', itens: [{ servico_id: sid, valor: servico.preco_base, recorrente: servico.modalidade === 'Mensalidade' }] })).data;
  await m.post('/api/os/proposta/' + prop, { acao: 'enviada' });
  assert.equal((await m.post('/api/os/proposta/' + prop, { acao: 'aceita' })).status, 200);
  assert.equal((await m.get('/api/os/lead/' + lid)).data.lead.stage, 'Fechado');
  return lid;
}

test('jornada 1 · social media: venda → projeto → inteligência → pauta → entrega com revisão → publicação → resultado → financeiro → atendimento → encerramento', async () => {
  const m = await entrar('mary@homolog.local');
  await fecharVenda(m, 'Café Aurora', 'cafe@homolog.local', { nome: 'Gestão de Instagram', categoria: 'Social media', modalidade: 'Mensalidade', preco_base: '2000' });
  assert.ok(db.prepare("SELECT 1 FROM tarefas_agentes WHERE tipo = 'proposta_aceita'").get(), 'Nana recebe a contratação');
  const cli = createUser(db, { email: 'cafe@homolog.local', name: 'Café Aurora', role: 'client', password: SENHA }).id; // cliente aceitou o convite
  const c = await entrar('cafe@homolog.local');
  const { id: pid } = (await m.post('/api/projects', { title: 'Social Café Aurora', email: 'cafe@homolog.local', services: [0] })).data;
  await m.post('/api/project/' + pid, { kind: 'contract_meta', start: mes() + '-01', summary: 'Social media mensal', revisoes: 1 });
  await m.post('/api/project/' + pid, { kind: 'contract_rule', title: 'Posts no feed', cadence: 'monthly', quantity: 4, dueDay: 28 });
  // inteligência: sem briefing não inventa; persona validada vira pauta por ação aprovada
  const intel = (await m.get('/api/os/inteligencia/' + cli)).data;
  assert.equal(intel.lacunas.length, 15); assert.ok(intel.diagnosticos.every(d => d.pontos === null));
  const { id: per } = (await m.post('/api/os/inteligencia/' + cli + '/item', { tipo: 'persona', titulo: 'Júlia, home office', status: 'informado' })).data;
  await m.post('/api/os/intel-item/' + per + '/validar', { nota: 'Confirmado na reunião de kickoff' });
  const { id: ac } = (await m.post('/api/os/acao', { origem_tipo: 'intel', origem_ref: per, recomendacao: 'Série "café para quem trabalha em casa"' })).data;
  await m.post('/api/os/acao/' + ac + '/aceitar', {});
  const conv = (await m.post('/api/os/acao/' + ac + '/converter', { tipo: 'conteudo', formato: 'Carrossel', pilar: 'Rotina' })).data;
  const cid = conv.vinculo_id;
  assert.equal(db.prepare('SELECT projeto_id FROM os_conteudos WHERE id = ?').get(cid).projeto_id, pid);
  const rid = projeto(pid).contract.rules[0].id;
  await m.post('/api/os/conteudo/' + cid, { regra_id: rid, data: hoje(), etapa: 'arte' });
  // entrega v1 → cliente pede ajuste (precisa comentar) → v2 → aprova
  const f1 = await entregar(m, pid, 'carrossel-v1.png');
  assert.equal((await c.post('/api/project/' + pid, { kind: 'review', file: f1, decision: 'Ajuste solicitado' })).status, 400);
  assert.equal((await c.post('/api/project/' + pid, { kind: 'review', file: f1, decision: 'Ajuste solicitado', comment: 'Trocar a foto' })).status, 200);
  assert.equal((await c.post('/api/project/' + pid, { kind: 'review', file: f1, decision: 'Aprovado' })).status, 409, 'decisão não se repete');
  const f2 = await entregar(m, pid, 'carrossel-v2.png', f1);
  await m.post('/api/os/conteudo/' + cid, { arquivo_id: f2 });
  assert.equal((await m.post('/api/os/conteudo/' + cid, { etapa: 'agendado' })).status, 400, 'silêncio não é aprovação');
  assert.equal((await c.post('/api/project/' + pid, { kind: 'review', file: f2, decision: 'Aprovado' })).status, 200);
  await m.post('/api/os/conteudo/' + cid, { etapa: 'agendado' });
  assert.equal((await m.post('/api/os/conteudo/' + cid, { etapa: 'publicado', link_publicado: 'https://instagram.com/p/aurora' })).status, 200);
  assert.equal(projeto(pid).contract.checks.length, 1, 'publicação registra a entrega do contrato');
  // resultado ligado à publicação herda formato e pilar
  await m.post('/api/os/metrica', { conteudo_id: cid, data: hoje(), alcance: '1800', curtidas: '120', salvamentos: '40' });
  const res = (await m.get('/api/os/resultados?cliente=' + cli)).data;
  assert.equal(res.organico.totais.alcance, 1800); assert.equal(res.registros[0].formato, 'Carrossel'); assert.equal(res.registros[0].pilar, 'Rotina');
  // financeiro: mensalidade gera cobrança; parcial não quita; quitação registra
  const rr = await m.post('/api/financeiro/recorrencia', { cliente_id: cli, projeto_id: pid, descricao: 'Mensalidade social', valor: '2000', dia_vencimento: 5, inicio: mes() + '-01' });
  assert.equal(rr.status, 200, JSON.stringify(rr.data));
  const lanc = db.prepare("SELECT id FROM fin_lancamentos WHERE cliente_id = ? AND descricao LIKE 'Mensalidade social%' ORDER BY vencimento LIMIT 1").get(cli).id;
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: lanc, valor: '500', forma: 'Pix' })).data.quitado, false);
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: lanc, valor: '1500', forma: 'Pix' })).data.quitado, true);
  // atendimento: solicitação do cliente vira chamado uma vez; satisfação
  await c.post('/api/project/' + pid, { kind: 'request', title: 'Post extra', description: 'Queria um post do Natal' });
  const cx = (await m.get('/api/os/atendimento')).data.caixa.find(i => i.clienteId === cli && i.origem === 'solicitacao');
  const ch = (await m.post('/api/os/chamado', { origem: 'solicitacao', origem_ref: cx.ref, titulo: 'Post extra de Natal', tipo: 'alteracao', cliente_id: cli })).data;
  assert.equal((await m.post('/api/os/chamado', { origem: 'solicitacao', origem_ref: cx.ref, titulo: 'Post extra de Natal', tipo: 'alteracao', cliente_id: cli })).status, 409, 'não vira chamado duas vezes');
  await m.post('/api/os/chamado/' + ch.id, { status: 'resolvido', respondido: true });
  await m.post('/api/os/nps', { cliente_id: cli, nota: 9 });
  // dossiê consolidado enxerga tudo, lendo cada departamento
  const ficha = (await m.get('/api/os/cliente/' + cli)).data.dossie;
  assert.ok(ficha.estrategia.personas.length === 1 && ficha.estrategia.acoes[0].vinculo_tipo === 'conteudo');
  assert.ok(ficha.execucao.entregas.some(e => e.aprovada || e.versao === 2));
  assert.equal(ficha.resultados.registros[0].n, 1); assert.equal(ficha.relacionamento.nps[0].nota, 9);
  // encerramento: fim da recorrência apaga só previsões futuras não pagas; o pago fica
  const rec = db.prepare('SELECT id FROM fin_recorrencias WHERE cliente_id = ?').get(cli).id;
  await m.post('/api/financeiro/encerrar-recorrencia/' + rec);
  assert.ok(db.prepare('SELECT pago_em FROM fin_lancamentos WHERE id = ?').get(lanc).pago_em, 'pagamento preservado');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM fin_lancamentos WHERE recorrencia_id = ? AND pago_em IS NULL AND vencimento > ?").get(rec, hoje()).n, 0);
  // o cliente nunca vê o que é interno
  const vis = JSON.stringify((await c.get('/api/project/' + pid)).data);
  for (const segredo of ['Confirmado na reunião', 'Série "café', 'baseada_em_hipotese', 'avaliacao']) assert.equal(vis.includes(segredo), false, 'vazou: ' + segredo);
  assert.equal((await c.get('/api/os/cliente/' + cli)).status, 403);
});

test('jornada 2 · site: venda → dados do cliente → protótipo → lançamento só com checklist → monitoramento → renovação → alteração', async () => {
  const m = await entrar('mary@homolog.local');
  await fecharVenda(m, 'Doces da Bia', 'bia@homolog.local', { nome: 'Site institucional', categoria: 'Sites', modalidade: 'Projeto pontual', preco_base: '4500' });
  const cli = createUser(db, { email: 'bia@homolog.local', name: 'Doces da Bia', role: 'client', password: SENHA }).id;
  const { id: pid } = (await m.post('/api/projects', { title: 'Site Doces da Bia', email: 'bia@homolog.local', services: [3] })).data;
  const venc = new Date(Date.now() + 15 * 864e5).toISOString().slice(0, 10);
  const { id: s } = (await m.post('/api/os/site', { nome: 'Doces da Bia', cliente_id: cli, tipo: 'Institucional', url: 'https://docesdabia.com.br', dominio_vence: venc, dados_cliente: { Objetivo: 'Encomendas pelo WhatsApp' } })).data;
  // automação interna: falta de dados vira pendência de onboarding (uma vez)
  await m.post('/api/os/rotina/onboarding', { modo: 'executar' });
  await m.post('/api/os/rotina/onboarding/rodar'); await m.post('/api/os/rotina/onboarding/rodar');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM os_tarefas WHERE titulo = 'Pedir dados ao cliente: Doces da Bia'").get().n, 1);
  assert.equal((await m.post('/api/os/site/' + s, { situacao: 'entregue' })).status, 409, 'sem protótipo/checklist não vai ao ar');
  const ck = (await m.get('/api/os/site/' + s)).data.checklist.map(i => ({ ...i, ok: true }));
  assert.equal((await m.post('/api/os/site/' + s, { prototipo: 'aprovado', checklist: ck, situacao: 'mantido', suporte_ate: '2027-12-31', restauracao_testada: hoje() })).status, 200);
  assert.equal((await m.post('/api/os/site/' + s + '/verificar')).data.ok, true);
  assert.equal((await m.post('/api/os/dev/renovacoes')).data.criadas, 1);
  assert.equal((await m.post('/api/os/dev/renovacoes')).data.criadas, 0, 'ação repetida não duplica');
  await m.post('/api/os/site/' + s + '/alteracao', { texto: 'Trocar foto da home' });
  assert.equal((await m.get('/api/os/site/' + s)).data.alteracoes.length, 1);
  // pagamento pontual
  await m.post('/api/financeiro/lancamento', { tipo: 'receber', cliente_id: cli, projeto_id: pid, descricao: 'Site', valor: '4500', vencimento: hoje() });
  const l = db.prepare("SELECT id FROM fin_lancamentos WHERE cliente_id = ? AND descricao = 'Site'").get(cli).id;
  assert.equal((await m.post('/api/os/pagamento', { lancamento_id: l, valor: '4500', forma: 'Pix' })).data.quitado, true);
  const d = (await m.get('/api/os/cliente/' + cli)).data.dossie;
  assert.equal(d.tecnologia.sites[0].situacao, 'mantido'); assert.equal(d.servicos.projetos[0].titulo, 'Site Doces da Bia');
  // isolamento: a cliente do site não vê o projeto do café
  const b = await entrar('bia@homolog.local');
  const outro = db.prepare("SELECT id FROM projects WHERE title = 'Social Café Aurora'").get();
  if (outro) { assert.notEqual((await b.get('/api/project/' + outro.id)).status, 200); assert.notEqual((await b.get('/api/academia/' + outro.id)).status, 200); assert.notEqual((await b.get('/api/cinema/' + outro.id)).status, 200); }
});

test('jornada 3 · SaaS: assinatura com plano → implantação → ativa → item da implantação × produto → incidente → versão → cancelamento com exportação', async () => {
  const m = await entrar('mary@homolog.local');
  const cli = createUser(db, { email: 'pet@homolog.local', name: 'Pet Feliz', role: 'client', password: SENHA }).id;
  const p = (await m.get('/api/os/dev')).data;
  const zk = p.produtos.find(x => x.nome === 'Zekoo').id;
  await m.post('/api/os/produto/' + zk, { situacao: 'ativo', planos: [{ nome: 'Loja', preco: '199', limites: '1 unidade' }] });
  assert.equal((await m.post('/api/os/assinatura', { produto_id: zk, cliente_id: cli, plano: 'Inexistente' })).status, 400);
  const { id: as } = (await m.post('/api/os/assinatura', { produto_id: zk, cliente_id: cli, plano: 'Loja', valor_mensal: '199', licenca_vence: '2027-11-30' })).data;
  assert.equal((await m.post('/api/os/assinatura/' + as, { situacao: 'ativa' })).status, 409);
  const impl = (await m.get('/api/os/assinatura/' + as)).data.implantacao.map(i => ({ ...i, ok: true }));
  await m.post('/api/os/assinatura/' + as, { situacao: 'ativa', implantacao: impl, versao_instalada: '1.0.0' });
  await m.post('/api/os/dev-item', { produto_id: zk, assinatura_id: as, tipo: 'backlog', titulo: 'Importar estoque da Pet Feliz', versao_alvo: '1.1.0' });
  const { id: bug } = (await m.post('/api/os/dev-item', { produto_id: zk, tipo: 'bug', titulo: 'Caixa trava', severidade: 'alta', versao_alvo: '1.1.0' })).data;
  const inc = (await m.post('/api/os/dev-item', { produto_id: zk, tipo: 'incidente', titulo: 'Fora do ar 10 min', severidade: 'critica' })).data;
  assert.equal(db.prepare('SELECT para FROM tarefas_agentes WHERE id = ?').get(inc.tarefa).para, 'nana');
  const { id: rel } = (await m.post('/api/os/release', { produto_id: zk, versao: '1.1.0' })).data;
  await m.post('/api/os/release/' + rel, { acao: 'homologacao' });
  assert.equal((await m.post('/api/os/release/' + rel, { acao: 'producao' })).status, 409);
  await m.post('/api/os/dev-item/' + bug, { situacao: 'resolvido' });
  assert.equal((await m.post('/api/os/release/' + rel, { acao: 'producao' })).status, 200, 'item de implantação não trava o produto');
  assert.equal((await m.post('/api/os/assinatura/' + as, { situacao: 'cancelada', motivo_cancelamento: 'Fechou a loja' })).status, 400);
  assert.equal((await m.post('/api/os/assinatura/' + as, { situacao: 'cancelada', motivo_cancelamento: 'Fechou a loja', exportacao: 'entregue', acessos_revogados: true })).status, 200);
  const d = (await m.get('/api/os/cliente/' + cli)).data.dossie;
  assert.equal(d.tecnologia.assinaturas[0].situacao, 'cancelada');
});

test('jornada 4 · múltiplos serviços com automação e IA: brand kit → prompt sem IA → automação com webhook → falha vira tarefa → IA pendente sem travar o resto', async () => {
  const m = await entrar('mary@homolog.local');
  const cli = createUser(db, { email: 'multi@homolog.local', name: 'Clínica Sorriso', role: 'client', password: SENHA }).id;
  await m.post('/api/projects', { title: 'Clínica Sorriso 360', email: 'multi@homolog.local', services: [0, 3, 4] });
  await m.post('/api/os/estudio', { tipo: 'brandkit', titulo: 'Kit Sorriso', cliente_id: cli, cores: '#00AACC', tom: 'acolhedor' });
  const pr = (await m.post('/api/os/estudio/prompt', { cliente_id: cli, finalidade: 'campanha de clareamento', formato: 'Reels' })).data;
  assert.match(pr.prompt, /#00AACC/); assert.match(pr.prompt, /acolhedor/);
  const { id: au } = (await m.post('/api/os/automacao', { nome: 'Confirmação de consulta', cliente_id: cli, sensibilidade: 'sensiveis', frequencia_qtd: '30', frequencia_por: 'dia', minutos_antes: '3', minutos_depois: '0' })).data;
  assert.equal((await m.post('/api/os/automacao/' + au, { situacao: 'ativa', gatilho: 'Consulta marcada', acoes: 'Enviar lembrete', erros: 'Avisar a recepção', responsavel: 'Mary' })).status, 409, 'dados sensíveis pedem descrição');
  await m.post('/api/os/automacao/' + au, { situacao: 'ativa', gatilho: 'Consulta marcada', acoes: 'Enviar lembrete', erros: 'Avisar a recepção', responsavel: 'Mary', dados: 'nome e horário do paciente' });
  const { token } = (await m.post('/api/os/automacao/' + au + '/token')).data;
  const r = await fetch(base + '/api/automacoes/' + au + '/execucao', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ ok: false, mensagem: 'WhatsApp desconectado', afetados: '12 lembretes' }) });
  assert.equal(r.status, 200);
  await m.post('/api/os/rotina/automacao_falhou', { modo: 'executar' });
  await m.post('/api/os/rotina/automacao_falhou/rodar');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM os_tarefas WHERE titulo = 'Verificar automação: Confirmação de consulta'").get().n, 1);
  // IA: sem chave, aparece como pendente e todo o resto continua funcionando
  const cfg = (await m.get('/api/os/config')).data.integracoes;
  const ia = cfg.find(i => /Anthropic/.test(i.nome));
  if (!process.env.ANTHROPIC_API_KEY) assert.match(ia.estado, /pendente/);
  assert.ok(cfg.find(i => i.nome === 'Instagram (métricas)').estado === 'não implementada', 'sem sincronização inventada');
  assert.equal(JSON.stringify(cfg).includes(process.env.ASAAS_API_KEY || '§§'), false, 'nunca mostra chave');
  const d = (await m.get('/api/os/cliente/' + cli)).data.dossie;
  assert.equal(d.tecnologia.automacoes[0].situacao, 'ativa'); assert.equal(d.identidade_visual.brandkits[0].titulo, 'Kit Sorriso');
  assert.deepEqual(d.servicos.projetos[0].servicos, [0, 3, 4]);
});
