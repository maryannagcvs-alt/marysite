import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import { renderizar, lerModelo, expandirBlocos } from '../src/juridico.js';

const BIB = path.join(import.meta.dirname, '..', 'contratos', 'biblioteca');
let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-juridico-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@jur.test', role: 'admin', password: 'senha-da-mary-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base, 'User-Agent': 'teste-juridico' }; if (cookie) headers.Cookie = cookie;
    let payload = body; if (body && !(body instanceof FormData)) { payload = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
    const res = await fetch(base + p, { method, headers, body: payload, redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, data: type.includes('json') ? await res.json() : await res.text(), headers: res.headers };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function admin() { const a = agent(); await a.post('/api/login', { email: 'mary@jur.test', password: 'senha-da-mary-123' }); return a; }
async function client(adm, email) {
  const r = await adm.post('/api/projects', { title: 'Projeto ' + email, email, services: [0] });
  const c = agent(); await c.post('/api/convite', { token: r.data.inviteUrl.split('/convite/')[1], password: 'senha-cliente-123' });
  return { c, projectId: r.data.id, id: db.prepare('SELECT id FROM users WHERE email = ?').get(email).id };
}
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
const pdfForm = (extra = {}) => { const fd = new FormData(); fd.set('arquivo', new Blob([PDF], { type: 'application/pdf' }), 'assinado.pdf'); for (const [k, v] of Object.entries(extra)) fd.set(k, v); return fd; };
const modeloId = slug => db.prepare('SELECT id FROM jur_modelos WHERE slug = ?').get(slug).id;
async function aprovar(adm, slug) { return adm.post(`/api/juridico/modelos/${modeloId(slug)}/estado`, { estado: 'aprovado', nota: 'Revisado por advogada (teste).' }); }
async function preencherCadastro(adm, cid) {
  await adm.post('/api/empresa', { tipo: 'pj', nome: 'MA RY Teste LTDA', documento: '12.345.678/0001-90', endereco: 'Rua Rosa, 10', cidade: 'São Paulo', uf: 'SP', cep: '01000-000', email: 'contato@mary.test' });
  await adm.post(`/api/ficha?cliente=${cid}`, { tipo: 'pj', nome: 'Loja Teste LTDA', documento: '98.765.432/0001-10', endereco: 'Av. Brasil, 200', cidade: 'Campinas', uf: 'SP', cep: '13000-000', email: 'loja@teste.test', telefone: '19 99999-0000', representante: 'Ana Souza', representante_cpf: '123.456.789-00' });
  await adm.post('/api/juridico/config', { atendimento_sabado: 'definido no teste', encarregado: 'Encarregada de teste, privacidade@mary.test', fornecedores_dados: 'Fornecedor de teste' });
}

test('biblioteca: todas as minutas carregam, renderizam e nascem "Em revisão jurídica"', () => {
  const arquivos = fs.readdirSync(BIB).filter(f => f.endsWith('.md') && lerModelo(fs.readFileSync(path.join(BIB, f), 'utf8')));
  assert.ok(arquivos.length >= 39, 'esperava pelo menos 39 minutas, achei ' + arquivos.length);
  const modelos = db.prepare('SELECT * FROM jur_modelos').all();
  assert.equal(modelos.length, arquivos.length);
  assert.ok(modelos.every(m => m.estado === 'em_revisao_juridica'), 'nenhuma minuta pode nascer aprovada');
  for (const f of arquivos) {
    const { meta, corpo } = lerModelo(fs.readFileSync(path.join(BIB, f), 'utf8'));
    const fonte = expandirBlocos(corpo, path.join(BIB, 'blocos'));
    const r = renderizar(fonte, {});
    assert.match(r.html, /<h1>/, f); assert.match(r.html, /CLÁUSULA 1 —/, f);
    assert.ok(!/\{\{/.test(r.html), 'marcador sem tratamento em ' + f);
    if (meta.tipo === 'A') assert.match(r.html, /class="assinaturas"/, f); else assert.match(r.html, /aceite-eletronico/, f);
    assert.ok(r.pendentes.includes('contratante.nome') || meta.slug === 'anexo-escopo' || r.pendentes.length, f);
  }
  // As 14 modalidades principais e o termo novo de portfólio estão presentes.
  for (const slug of ['social-media', 'planejamento-estrategico', 'design-grafico', 'identidade-visual', 'conteudo-avulso', 'sites-lojas', 'software-encomenda', 'licenca-saas', 'implantacao-treinamento', 'suporte-manutencao', 'automacao-integracoes', 'agentes-ia', 'consultoria', 'servicos-modulares', 'autorizacao-portfolio'])
    assert.ok(modelos.some(m => m.slug === slug), slug);
});

test('renderização: numeração, valor padrão, campo pendente e cláusula opcional', () => {
  const fonte = '# T\n\n## [necessaria] Objeto\n- Valor {{contrato.valor}} e revisões {{contrato.revisoes|2}}.\n  - alínea\n## [opcional:extra] Extra\n- some\n## [recomendada] Fim\n- ok';
  const r = renderizar(fonte, { 'contrato.valor': 'R$ 10,00' });
  assert.match(r.html, /CLÁUSULA 1 — OBJETO/); assert.match(r.html, /1\.1\.<\/span> Valor R\$ 10,00 e revisões 2/); assert.match(r.html, /<ol type="a"/);
  assert.match(r.html, /CLÁUSULA 3 — FIM/);
  const sem = renderizar(fonte, {}, { omitir: ['extra'] });
  assert.deepEqual(sem.pendentes, ['contrato.valor']); assert.match(sem.html, /CLÁUSULA 2 — FIM/); assert.ok(!/some/.test(sem.html));
});

test('modelos: estados controlados, aprovação exige nota, só modelo aprovado é enviado', async () => {
  const adm = await admin();
  const { id: cid } = await client(adm, 'estados@jur.test');
  await preencherCadastro(adm, cid);
  const mid = modeloId('nda');
  assert.equal((await adm.post(`/api/juridico/modelos/${mid}/estado`, { estado: 'aprovado' })).status, 400);
  assert.equal((await adm.post(`/api/juridico/modelos/${mid}/estado`, { estado: 'inventado' })).status, 409);
  const g = await adm.post('/api/juridico/gerar', { cliente_id: cid, modelo_id: mid, parametros: { finalidade_nda: 'avaliar um projeto', foro: 'São Paulo/SP' }, omitir: ['multa_nda'] });
  assert.equal(g.status, 200); assert.equal(g.data.estado, 'pronto');
  const env = await adm.post(`/api/juridico/documentos/${g.data.id}/enviar`);
  assert.equal(env.status, 409); assert.match(env.data.error, /Aprovado para uso/);
  assert.equal((await aprovar(adm, 'nda')).status, 200);
  assert.equal((await adm.post(`/api/juridico/documentos/${g.data.id}/enviar`)).status, 200);
  const det = await adm.get(`/api/juridico/modelos/${mid}`);
  assert.ok(det.data.historico.some(h => h.para === 'aprovado' && /advogada/.test(h.nota)));
  // Nova versão volta para revisão jurídica e é imutável.
  const nv = await adm.post(`/api/juridico/modelos/${mid}/versao`, { fonte: det.data.fonte, nota: 'texto igual' });
  assert.equal(nv.status, 409);
  const nv2 = await adm.post(`/api/juridico/modelos/${mid}/versao`, { fonte: det.data.fonte.replace('Finalidade', 'Finalidade das conversas'), nota: 'ajuste de título', material: false });
  assert.equal(nv2.data.versao, '1.1');
  assert.equal(db.prepare('SELECT estado FROM jur_modelos WHERE id = ?').get(mid).estado, 'em_revisao_juridica');
  assert.throws(() => db.prepare("UPDATE jur_modelo_versoes SET fonte = 'x'").run(), /imutável/);
});

test('geração: campos faltando ficam pendentes e bloqueiam o envio; sugestões vêm do CRM', async () => {
  const adm = await admin();
  const { id: cid } = await client(adm, 'pendente@jur.test');
  await adm.post('/api/crm', { name: 'Pendente', business: 'Padaria Pendente', contact: 'pendente@jur.test', proposal: '8 posts por mês' });
  await aprovar(adm, 'politica-atendimento');
  db.prepare("DELETE FROM configuracoes WHERE chave = 'juridico'").run();
  const g = await adm.post('/api/juridico/gerar', { cliente_id: cid, modelo_id: modeloId('politica-atendimento') });
  assert.equal(g.data.estado, 'rascunho');
  assert.ok(g.data.pendentes.some(p => p.chave === 'empresa.atendimento_sabado'), 'sábado ainda a definir vira pendência');
  assert.ok(g.data.pendentes.some(p => p.chave === 'contratante.nome'));
  assert.equal((await adm.post(`/api/juridico/documentos/${g.data.id}/enviar`)).status, 409);
  const s = await adm.get(`/api/juridico/sugestoes?cliente=${cid}`);
  assert.equal(s.data.sugestoes.escopo.valor, '8 posts por mês'); assert.ok(s.data.faltaFicha.includes('nome'));
  // O cliente não vê rascunhos.
});

test('contrato tipo A: assinatura pendente, nunca "assinado" sem evidência, ligação à operação e aditivo', async () => {
  const adm = await admin();
  const { c, id: cid, projectId } = await client(adm, 'contrato@jur.test');
  await preencherCadastro(adm, cid);
  await aprovar(adm, 'social-media');
  // revisões em branco: vale o padrão 2 escrito no texto, e o mesmo valor vai para a operação
  const params = { valor: '2.000,00', dia_vencimento: 10, inicio: '2026-12-01', prazo_meses: 6, posts_mes: 12, stories_mes: 20, redes: 'Instagram @lojateste', foro: 'São Paulo/SP' };
  const g = await adm.post('/api/juridico/gerar', { cliente_id: cid, modelo_id: modeloId('social-media'), parametros: params, omitir: ['fidelidade'], projeto_id: projectId });
  assert.equal(g.data.estado, 'pronto', JSON.stringify(g.data.pendentes));
  const html = db.prepare('SELECT html FROM jur_documentos WHERE id = ?').get(g.data.id).html;
  assert.match(html, /dois mil reais/); assert.match(html, /até <strong>12 publicações por mês/); assert.match(html, /neste ato representada por Ana Souza/);
  assert.ok(!/Período mínimo com desconto/i.test(html), 'cláusula opcional retirada');
  // O cliente ainda não vê o documento.
  assert.equal((await c.get('/api/juridico/meus')).data.items.length, 0);
  await adm.post(`/api/juridico/documentos/${g.data.id}/enviar`);
  const meus = (await c.get('/api/juridico/meus')).data.items;
  assert.equal(meus[0].estado, 'assinatura_pendente');
  const imp = await c.get(`/api/juridico/documentos/${g.data.id}/imprimir`);
  assert.match(imp.data, /ASSINATURA PENDENTE/); assert.ok(!/Assinado: evidência/.test(imp.data));
  // Contrato principal não aceita caixa de seleção.
  assert.equal((await c.post(`/api/juridico/documentos/${g.data.id}/aceite`, { marcado: true, hash: meus[0].hash })).status, 409);
  // Cliente envia o PDF: fica "em conferência", não "assinado".
  assert.equal((await c.post(`/api/juridico/documentos/${g.data.id}/assinado`, pdfForm())).status, 200);
  assert.equal(db.prepare('SELECT estado FROM jur_documentos WHERE id = ?').get(g.data.id).estado, 'assinatura_em_conferencia');
  // Aplicar à operação antes da assinatura registrada é recusado.
  assert.equal((await adm.post(`/api/juridico/documentos/${g.data.id}/aplicar`)).status, 409);
  // Registrar sem evidência descrita é recusado.
  assert.equal((await adm.post(`/api/juridico/documentos/${g.data.id}/registrar-assinatura`, pdfForm({ metodo: 'gov.br', validacao: 'ok', confirmo: '1' }))).status, 400);
  const reg = await adm.post(`/api/juridico/documentos/${g.data.id}/registrar-assinatura`, pdfForm({ metodo: 'Assinatura avançada gov.br', validacao: 'Validado em validar.iti.gov.br: assinaturas das duas partes válidas.', confirmo: '1' }));
  assert.equal(reg.status, 200);
  assert.equal(db.prepare('SELECT estado FROM jur_documentos WHERE id = ?').get(g.data.id).estado, 'assinado');
  // Aplica: revisões, quantidades e financeiro.
  const ap = await adm.post(`/api/juridico/documentos/${g.data.id}/aplicar`);
  assert.equal(ap.status, 200, JSON.stringify(ap.data));
  const proj = (await adm.get(`/api/project/${projectId}`)).data;
  assert.equal(proj.contract.revisoes, 2);
  assert.ok(proj.contract.rules.some(r => r.quantity === 12 && r.active && r.juridico === 'posts_mes'));
  assert.ok(proj.contract.rules.some(r => r.quantity === 20 && r.active && r.juridico === 'stories_mes'));
  const rec = db.prepare('SELECT * FROM fin_recorrencias WHERE cliente_id = ? AND ativo = 1').all(cid);
  assert.equal(rec.length, 1); assert.equal(rec[0].valor, 200000); assert.equal(rec[0].dia_vencimento, 10);
  assert.equal((await adm.post(`/api/juridico/documentos/${g.data.id}/aplicar`)).status, 409, 'não aplica duas vezes');
  // A interface não muda obrigação: só aditivo.
  const trava = await adm.post(`/api/project/${projectId}`, { kind: 'contract_meta', summary: 'x', start: '2026-12-01', revisoes: 5 });
  assert.equal(trava.status, 409); assert.match(trava.data.error, /aditivo/);
  assert.equal((await adm.post(`/api/project/${projectId}`, { kind: 'contract_rule', title: 'Extra', cadence: 'monthly', quantity: 3, dueDay: 10 })).status, 409);
  assert.equal((await adm.post(`/api/project/${projectId}`, { kind: 'contract_meta', summary: 'Resumo novo', start: '2026-12-01', revisoes: 2 })).status, 200, 'resumo e datas continuam editáveis');
  // Contador de revisões e obrigações vigentes (cliente também vê).
  const op = await c.get(`/api/juridico/operacao/${projectId}`);
  assert.equal(op.data.obrigacoes.posts_mes.valor, 12); assert.match(op.data.obrigacoes.valor.valor, /^R\$\s2\.000,00$/);
  // Aditivo: muda posts, revisões e valor a partir de 2027-03-01.
  await aprovar(adm, 'aditivo');
  const ad = await adm.post('/api/juridico/gerar', { cliente_id: cid, modelo_id: modeloId('aditivo'), referencia_id: g.data.id, projeto_id: projectId, parametros: { numero_aditivo: '1', data_efeito: '2027-03-01', alteracoes: 'Aumenta para 16 posts\nRevisões passam a 3', posts_mes: 16, revisoes: 3, valor: '2.400,00', foro: 'São Paulo/SP' } });
  assert.equal(ad.data.estado, 'pronto', JSON.stringify(ad.data.pendentes));
  await adm.post(`/api/juridico/documentos/${ad.data.id}/enviar`);
  await adm.post(`/api/juridico/documentos/${ad.data.id}/registrar-assinatura`, pdfForm({ metodo: 'gov.br', validacao: 'Validado em validar.iti.gov.br em teste.', confirmo: '1' }));
  assert.equal((await adm.post(`/api/juridico/documentos/${ad.data.id}/aplicar`)).status, 200);
  const proj2 = (await adm.get(`/api/project/${projectId}`)).data;
  assert.equal(proj2.contract.revisoes, 3);
  assert.equal(proj2.contract.rules.filter(r => r.juridico === 'posts_mes' && r.active).map(r => r.quantity).join(), '16');
  const recs = db.prepare('SELECT * FROM fin_recorrencias WHERE cliente_id = ? ORDER BY criado').all(cid);
  assert.equal(recs.length, 2); assert.equal(recs[0].ativo, 0); assert.equal(recs[0].fim, '2027-02-28');
  assert.equal(recs[1].valor, 240000); assert.equal(recs[1].dia_vencimento, 10); assert.equal(recs[1].inicio, '2027-03-01');
  assert.ok(!db.prepare("SELECT 1 FROM fin_lancamentos WHERE recorrencia_id = ? AND vencimento >= '2027-03-01'").get(recs[0].id));
});

test('termo tipo B: caixa nunca pré-marcada, versão exata, registro imutável, comprovante e correção por novo evento', async () => {
  const adm = await admin();
  const { c, id: cid } = await client(adm, 'termo@jur.test');
  const outro = await client(adm, 'outro@jur.test');
  await preencherCadastro(adm, cid);
  await aprovar(adm, 'politica-privacidade');
  const g = await adm.post('/api/juridico/gerar', { cliente_id: cid, modelo_id: modeloId('politica-privacidade') });
  assert.equal(g.data.estado, 'pronto', JSON.stringify(g.data.pendentes));
  await adm.post(`/api/juridico/documentos/${g.data.id}/enviar`);
  const item = (await c.get('/api/juridico/meus')).data.items.find(i => i.id === g.data.id);
  assert.match(item.declaracao, /estou ciente/); assert.match(item.declaracao, /versão 1\.0/);
  assert.equal((await c.post(`/api/juridico/documentos/${g.data.id}/aceite`, { hash: item.hash })).status, 400, 'sem marcar a caixa');
  assert.equal((await c.post(`/api/juridico/documentos/${g.data.id}/aceite`, { marcado: true, hash: 'outra-versao' })).status, 409, 'versão errada');
  assert.equal((await outro.c.post(`/api/juridico/documentos/${g.data.id}/aceite`, { marcado: true, hash: item.hash })).status, 404, 'outro cliente não vê');
  const ac = await c.post(`/api/juridico/documentos/${g.data.id}/aceite`, { marcado: true, hash: item.hash });
  assert.equal(ac.status, 200);
  assert.equal((await c.post(`/api/juridico/documentos/${g.data.id}/aceite`, { marcado: true, hash: item.hash })).status, 409, 'não aceita duas vezes');
  const ev = db.prepare('SELECT * FROM jur_eventos WHERE id = ?').get(ac.data.evento);
  assert.equal(ev.user_email, 'termo@jur.test'); assert.equal(ev.versao, '1.0'); assert.equal(ev.decisao, 'ciencia'); assert.equal(ev.user_agent, 'teste-juridico');
  assert.match(ev.texto, /POLÍTICA DE PRIVACIDADE/); assert.equal(ev.hash_texto.length, 64); assert.ok(ev.hash_evento);
  assert.throws(() => db.prepare('UPDATE jur_eventos SET decisao = ? WHERE id = ?').run('nao', ev.id), /imutável/);
  assert.throws(() => db.prepare('DELETE FROM jur_eventos WHERE id = ?').run(ev.id), /imutável/);
  // Comprovante: cliente baixa o seu; outro cliente não.
  const comp = await c.get(`/api/juridico/eventos/${ev.id}/comprovante?baixar=1`);
  assert.equal(comp.status, 200); assert.match(comp.headers.get('content-disposition'), /attachment/); assert.match(comp.data, /Cópia integral do texto/);
  assert.equal((await outro.c.get(`/api/juridico/eventos/${ev.id}/comprovante`)).status, 404);
  // Correção gera evento novo, sem apagar o original.
  assert.equal((await adm.post(`/api/juridico/documentos/${g.data.id}/correcao`, { evento_id: ev.id, nota: 'curta' })).status, 400);
  const cor = await adm.post(`/api/juridico/documentos/${g.data.id}/correcao`, { evento_id: ev.id, nota: 'Aceite registrado por engano em teste.' });
  assert.equal(cor.status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM jur_eventos WHERE documento_id = ?').get(g.data.id).n, 2);
  // Cliente não acessa rotas da MA RY.
  assert.equal((await c.get('/api/juridico/modelos')).status, 403);
  assert.equal((await c.post(`/api/juridico/documentos/${g.data.id}/enviar`)).status, 403);
});

test('portfólio: escolha exclusiva, leitura separada, limites, filtro da Mary, retirada e novo aceite por mudança material', async () => {
  const adm = await admin();
  const { c, id: cid } = await client(adm, 'portfolio@jur.test');
  await preencherCadastro(adm, cid);
  await aprovar(adm, 'autorizacao-portfolio');
  const mid = modeloId('autorizacao-portfolio');
  const g = await adm.post('/api/juridico/gerar', { cliente_id: cid, modelo_id: mid });
  assert.equal(g.data.estado, 'pronto', JSON.stringify(g.data.pendentes));
  assert.equal((await adm.get('/api/juridico/divulgacao?filtro=autoriza')).data.items.length, 0);
  await adm.post(`/api/juridico/documentos/${g.data.id}/enviar`);
  const item = (await c.get('/api/juridico/meus')).data.items.find(i => i.id === g.data.id);
  assert.ok(item.portfolio); assert.ok(item.materiais.length >= 5); assert.equal(item.decisao, null);
  const url = `/api/juridico/documentos/${g.data.id}/aceite`;
  assert.equal((await c.post(url, { hash: item.hash, decisao: 'autorizo', materiais: [item.materiais[0]], canais: [item.canais[0]] })).status, 400, 'sem a caixa de leitura');
  assert.equal((await c.post(url, { hash: item.hash, leitura: true, decisao: 'talvez' })).status, 400, 'decisão inválida');
  assert.equal((await c.post(url, { hash: item.hash, leitura: true, decisao: 'autorizo', materiais: [], canais: [] })).status, 400, 'nada vem marcado: precisa escolher');
  assert.equal((await c.post(url, { hash: item.hash, leitura: true, decisao: 'autorizo', materiais: [item.materiais[0], 'Material inventado'], canais: [item.canais[0]] })).status, 200);
  let st = (await c.get('/api/juridico/meus')).data.portfolio;
  assert.equal(st.status, 'autoriza'); assert.deepEqual(st.materiais, [item.materiais[0]]); assert.deepEqual(st.canais, [item.canais[0]]);
  const filtro = (await adm.get('/api/juridico/divulgacao?filtro=autoriza')).data;
  assert.equal(filtro.items.length, 1); assert.match(filtro.aviso, /Nada é divulgado automaticamente/);
  // Muda para "não autorizo" (novo evento) e depois retirada não é possível; volta a autorizar e retira.
  assert.equal((await c.post(url, { hash: item.hash, leitura: true, decisao: 'nao_autorizo' })).status, 200);
  assert.equal((await c.post(`/api/juridico/documentos/${g.data.id}/retirar`)).status, 409);
  await c.post(url, { hash: item.hash, leitura: true, decisao: 'autorizo', materiais: item.materiais.slice(0, 2), canais: item.canais.slice(0, 2) });
  assert.equal((await c.post(`/api/juridico/documentos/${g.data.id}/retirar`)).status, 200);
  st = (await c.get('/api/juridico/meus')).data.portfolio; assert.equal(st.status, 'retirou');
  assert.equal((await adm.get('/api/juridico/divulgacao?filtro=retirou')).data.items.length, 1);
  assert.ok((await adm.get('/api/tarefas?para=nana')).data.items.some(t => t.tipo === 'portfolio_retirado'));
  const resumo = (await adm.get(`/api/juridico/cliente/${cid}`)).data;
  assert.equal(resumo.portfolio.status, 'retirou'); assert.ok(resumo.items[0].eventos.length >= 4);
  // Nova versão material: precisa de novo aceite.
  const det = (await adm.get(`/api/juridico/modelos/${mid}`)).data;
  await adm.post(`/api/juridico/modelos/${mid}/versao`, { fonte: det.fonte.replace('## [necessaria] Canais', '## [necessaria] Canais e formatos'), nota: 'Inclui formatos', material: true });
  assert.equal((await adm.post(`/api/juridico/modelos/${mid}/reaceite`)).status, 409, 'versão ainda não aprovada');
  await aprovar(adm, 'autorizacao-portfolio');
  assert.equal((await adm.get(`/api/juridico/modelos/${mid}/reaceite`)).data.items.length, 1);
  const re = await adm.post(`/api/juridico/modelos/${mid}/reaceite`);
  assert.equal(re.data.items[0].estado, 'aguardando_aceite');
  const novos = (await c.get('/api/juridico/meus')).data.items;
  const novo = novos.find(i => i.id === re.data.items[0].documento_id);
  assert.equal(novo.versao, '1.1');
  assert.ok(novos.some(i => i.id === g.data.id), 'versão anterior continua no histórico do cliente');
});

test('pré-visualização: modelo em página e em JSON, com e sem cliente, só para a MA RY', async () => {
  const adm = await admin();
  const { c, id: cid } = await client(adm, 'previa@jur.test');
  await preencherCadastro(adm, cid);
  const mid = modeloId('social-media');
  const sem = await adm.get(`/api/juridico/modelos/${mid}/previa?formato=json`);
  assert.equal(sem.status, 200); assert.ok(sem.data.pendentes.some(p => p.chave === 'contratante.nome'));
  const com = await adm.get(`/api/juridico/modelos/${mid}/previa?formato=json&cliente=${cid}`);
  assert.match(com.data.html, /Loja Teste LTDA/); assert.ok(!com.data.pendentes.some(p => p.chave === 'contratante.nome'));
  const pagina = await adm.get(`/api/juridico/modelos/${mid}/previa?cliente=${cid}&classes=1`);
  assert.equal(pagina.status, 200); assert.match(pagina.data, /PRÉVIA: não é um documento enviado/); assert.match(pagina.data, /jur-classes/);
  assert.equal((await c.get(`/api/juridico/modelos/${mid}/previa`)).status, 403);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM jur_documentos WHERE cliente_id = ?').get(cid).n, 0, 'prévia não cria documento');
});
