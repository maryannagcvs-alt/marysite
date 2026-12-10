// MA RY OS — Central de Administração (Fase 1: fundação), aberta de dentro da The Mary City.
// Só a administradora. Tudo aqui é lido do banco: nenhum número é inventado.
// Fonte única: identificação vem de `fichas`; respostas do briefing vêm da City (somente leitura aqui);
// os campos extras da ficha 360° ficam em `os_perfil`, cada um com origem, data, autor e se foi validado.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';
import { painelAdmin } from './painel-admin.js';
import { cityPerfil } from './city.js';
import { createComercial } from './mary-os-comercial.js';
import { createCalendario } from './mary-os-calendario.js';
import { createFinanceiroOs } from './mary-os-financeiro.js';
import { createAtendimentoOs } from './mary-os-atendimento.js';
import { createAsaas } from './asaas.js';
import { createProjetosOs } from './mary-os-projetos.js';
import { createEstudioOs } from './mary-os-estudio.js';
import { createDevOs } from './mary-os-dev.js';
import { createAutomacoesOs } from './mary-os-automacoes.js';
import { createResultadosOs } from './mary-os-resultados.js';
import { createInteligenciaOs } from './mary-os-inteligencia.js';
import { createAcoesOs } from './mary-os-acoes.js';
import { dossieCliente } from './mary-os-dossie.js';
import { mesa } from './mary-os-mesa.js';

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const cents = v => { const n = Math.round(Number(String(v ?? '').replace(/\./g, '').replace(',', '.')) * 100); return Number.isFinite(n) && n >= 0 ? n : 0; };
const hoje = () => new Date().toISOString().slice(0, 10);

// Categorias da ficha 360° (identificação, documentos, projetos e financeiro já existem em outros módulos e só são lidos)
export const CATEGORIAS = {
  contatos: { nome: 'Contatos', campos: ['WhatsApp', 'Responsáveis', 'Melhor horário'] },
  empresa: { nome: 'Perfil empresarial', campos: ['Segmento', 'Porte', 'Unidades', 'Colaboradores'] },
  comercial: { nome: 'Comercial', campos: ['Origem do lead', 'Serviços contratados', 'Condições especiais'] },
  estrategia: { nome: 'Estratégia', campos: ['Objetivos', 'Dores', 'Metas', 'Oportunidades'] },
  comunicacao: { nome: 'Comunicação', campos: ['Tom de voz', 'Preferências', 'Restrições', 'Posicionamento'] },
  digital: { nome: 'Presença digital', campos: ['Instagram', 'TikTok', 'Facebook', 'Site'] },
  tecnologia: { nome: 'Tecnologia', campos: ['Ferramentas', 'Integrações', 'Contas conectadas (sem senhas)'] },
  relacionamento: { nome: 'Relacionamento', campos: ['Feedbacks', 'Reclamações', 'Observações'] },
};
const CAT_SERVICO = ['Social media', 'Estratégia de marketing', 'Design', 'Sites', 'E-commerce', 'SaaS', 'Sistemas personalizados', 'Inteligência artificial', 'Automação', 'Tráfego pago', 'Consultoria', 'Mídia digital'];
const MODALIDADES = ['Mensalidade', 'Pacote', 'Projeto pontual', 'Assinatura', 'Licença', 'Implantação', 'Sessão', 'Sob encomenda'];
const NOTAS = ['', 'boa', 'regular', 'atenção'];

// Departamentos do documento "MA RY OS — Central de Administração". `fase` segue o roadmap; `abrir` leva ao app que já existe.
export const DEPARTAMENTOS = [
  { id: 'visao', nome: 'Visão geral', icone: '🏛️', fase: 1, pronto: true },
  { id: 'mesa', nome: 'Minha Mesa', icone: '🗃️', fase: 1, pronto: true },
  { id: 'clientes', nome: 'Clientes', icone: '👥', fase: 1, pronto: true },
  { id: 'servicos', nome: 'Serviços e produtos', icone: '🧾', fase: 1, pronto: true },
  { id: 'comercial', nome: 'Comercial', icone: '🤝', fase: 2, pronto: true },
  { id: 'inteligencia', nome: 'Inteligência', icone: '🧠', fase: 2, pronto: true },
  { id: 'acoes', nome: 'Ações estratégicas', icone: '🎯', fase: 2, pronto: true },
  { id: 'marketing', nome: 'Marketing', icone: '📣', fase: 3, abrir: { app: 'insta' } },
  { id: 'calendario', nome: 'Calendário editorial', icone: '🗓️', fase: 3, pronto: true },
  { id: 'projetos', nome: 'Projetos e tarefas', icone: '🗂️', fase: 3, pronto: true },
  { id: 'estudio', nome: 'Estúdio criativo', icone: '🎨', fase: 3, pronto: true },
  { id: 'desenvolvimento', nome: 'Desenvolvimento', icone: '💻', fase: 4, pronto: true },
  { id: 'automacoes', nome: 'Automações', icone: '⚙️', fase: 4, pronto: true },
  { id: 'agentes', nome: 'Agentes de IA', icone: '🤖', fase: 5, abrir: { janela: 'tarefas' } },
  { id: 'financeiro', nome: 'Financeiro', icone: '💰', fase: 2, pronto: true },
  { id: 'documentos', nome: 'Documentos', icone: '📁', fase: 1, abrir: { janela: 'arquivo' } },
  { id: 'atendimento', nome: 'Atendimento', icone: '💬', fase: 3, pronto: true },
  { id: 'resultados', nome: 'Resultados', icone: '📈', fase: 5, pronto: true },
  { id: 'universo', nome: 'Universo MA RY', icone: '✨', fase: 6, abrir: { janela: 'winks' } },
  { id: 'conhecimento', nome: 'Conhecimento', icone: '📚', fase: 5, abrir: { janela: 'conhecimento' } },
  { id: 'seguranca', nome: 'Segurança', icone: '🔒', fase: 1, nota: 'Acesso só da administradora, checado no servidor. Sessões abertas: menu Iniciar › Segurança da conta.' },
  { id: 'configuracoes', nome: 'Configurações', icone: '🛠️', fase: 1, pronto: true },
];

export function createMaryOs(db, { coord, asaasFetch, dataDir, checarSite, gerarRecorrencias } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_perfil (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, dados TEXT NOT NULL DEFAULT '{}', avaliacao TEXT NOT NULL DEFAULT '{}', atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS os_marcas (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, tipo TEXT NOT NULL, nome TEXT NOT NULL,
      documento TEXT NOT NULL DEFAULT '', segmento TEXT NOT NULL DEFAULT '', cidade TEXT NOT NULL DEFAULT '', criado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_marcas_user ON os_marcas(user_id);
    CREATE TABLE IF NOT EXISTS os_servicos (
      id TEXT PRIMARY KEY, nome TEXT NOT NULL, categoria TEXT NOT NULL, modalidade TEXT NOT NULL, preco_base INTEGER NOT NULL DEFAULT 0, custo INTEGER NOT NULL DEFAULT 0,
      prazo_dias INTEGER, escopo TEXT NOT NULL DEFAULT '', entregaveis TEXT NOT NULL DEFAULT '', revisoes INTEGER, modelo_contrato TEXT NOT NULL DEFAULT '',
      checklist TEXT NOT NULL DEFAULT '[]', ativo INTEGER NOT NULL DEFAULT 1, criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS os_config (chave TEXT PRIMARY KEY, valor TEXT NOT NULL, atualizado TEXT NOT NULL);
  `);
  const comercial = createComercial(db, { coord });
  const calendarioEd = createCalendario(db);
  const finOs = createFinanceiroOs(db);
  const atendOs = createAtendimentoOs(db, { coord });
  const asaas = createAsaas(db, { fetchImpl: asaasFetch });
  const projOs = createProjetosOs(db);
  const estudioOs = createEstudioOs(db, { coord, dataDir });
  const devOs = createDevOs(db, { coord, gerarRecorrencias, ...(checarSite ? { checarSite } : {}) });
  const autoOs = createAutomacoesOs(db, { coord, devOs, finOs, atendOs, agendar: true });
  const resOs = createResultadosOs(db);
  const intelOs = createInteligenciaOs(db);
  const acoesOs = createAcoesOs(db);
  const tem = t => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t));
  const config = (k, d = '') => db.prepare('SELECT valor FROM os_config WHERE chave = ?').get(k)?.valor ?? d;
  const perfil = uid => { const r = db.prepare('SELECT dados, avaliacao FROM os_perfil WHERE user_id = ?').get(uid); return { dados: JSON.parse(r?.dados || '{}'), avaliacao: JSON.parse(r?.avaliacao || '{}') }; };
  const salvarPerfil = (uid, p) => db.prepare('INSERT INTO os_perfil (user_id, dados, avaliacao, atualizado) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET dados=excluded.dados, avaliacao=excluded.avaliacao, atualizado=excluded.atualizado')
    .run(uid, JSON.stringify(p.dados), JSON.stringify(p.avaliacao), now());
  const cliente = id => db.prepare("SELECT id, email, name, created_at FROM users WHERE id = ? AND role = 'client'").get(String(id || '')) || fail(404, 'Cliente não encontrado.');

  function visao() {
    const mes = hoje().slice(0, 7);
    const fin = tem('fin_lancamentos');
    const um = (sql, ...a) => fin ? db.prepare(sql).get(...a) : { n: 0, s: 0 };
    const recebido = um("SELECT COUNT(*) n, COALESCE(SUM(valor),0) s FROM fin_lancamentos WHERE tipo='receber' AND substr(pago_em,1,7) = ?", mes);
    const previsto = um("SELECT COUNT(*) n, COALESCE(SUM(valor),0) s FROM fin_lancamentos WHERE tipo='receber' AND substr(vencimento,1,7) = ?", mes);
    const recorrente = tem('fin_recorrencias') ? db.prepare("SELECT COUNT(*) n, COALESCE(SUM(valor),0) s FROM fin_recorrencias WHERE ativo = 1 AND (fim IS NULL OR fim >= ?)").get(hoje()) : { n: 0, s: 0 };
    const clientesAtivos = db.prepare(`SELECT COUNT(DISTINCT u.id) n FROM users u JOIN projects p ON p.client_id = u.id AND p.sample = 0 WHERE u.role = 'client'
      ${tem('fichas') ? 'AND COALESCE((SELECT ativo FROM fichas f WHERE f.user_id = u.id), 1) = 1' : ''}`).get().n;
    const leads = db.prepare('SELECT data FROM leads').all().map(r => { try { return JSON.parse(r.data); } catch { return {}; } });
    const funil = ['Novo', 'Qualificado', 'Contato iniciado', 'Reunião', 'Proposta', 'Fechado', 'Perdido'].map(e => ({ etapa: e, total: leads.filter(l => l.stage === e).length }));
    const meta = Number(config('meta_mensal', '0')) || 0;
    const com = comercial.funil().indicadores, fr = finOs.painel(mes).resumo;
    return {
      geradoEm: now(), mes,
      indicadores: {
        recebidoMes: fr.recebidoDinheiro, permutaMes: fr.recebidoPermuta, previstoMes: previsto.s, recorrente: recorrente.s, recorrencias: recorrente.n, clientesAtivos,
        propostasAbertas: com.propostasAbertas, receitaPotencial: com.receitaPotencial, meta, percentualMeta: meta ? Math.round(fr.recebidoDinheiro / meta * 100) : null,
      },
      funil, atencao: painelAdmin(db).widgets, departamentos: DEPARTAMENTOS,
      servicosAtivos: db.prepare('SELECT COUNT(*) n FROM os_servicos WHERE ativo = 1').get().n,
    };
  }

  function listaClientes() {
    const recs = tem('fin_recorrencias') ? db.prepare("SELECT cliente_id, SUM(valor) s FROM fin_recorrencias WHERE ativo = 1 GROUP BY cliente_id").all() : [];
    const mens = new Map(recs.map(r => [r.cliente_id, r.s]));
    const vencidos = tem('fin_lancamentos') ? new Map(db.prepare("SELECT cliente_id, COUNT(*) n FROM fin_lancamentos WHERE tipo='receber' AND pago_em IS NULL AND vencimento < ? GROUP BY cliente_id").all(hoje()).map(r => [r.cliente_id, r.n])) : new Map();
    return db.prepare(`SELECT u.id, u.email, u.name, u.created_at, ${tem('fichas') ? "f.nome AS ficha_nome, f.ativo, f.documento" : "'' AS ficha_nome, 1 AS ativo, '' AS documento"},
        (SELECT COUNT(*) FROM projects p WHERE p.client_id = u.id AND p.sample = 0) AS projetos,
        (SELECT COUNT(*) FROM os_marcas m WHERE m.user_id = u.id) AS marcas
      FROM users u ${tem('fichas') ? 'LEFT JOIN fichas f ON f.user_id = u.id' : ''} WHERE u.role = 'client' ORDER BY ${tem('fichas') ? "COALESCE(NULLIF(f.nome,''), u.name, u.email)" : 'u.email'}`)
      .all().map(r => ({ id: r.id, nome: r.ficha_nome || r.name || r.email, email: r.email, documento: r.documento || '', ativo: r.ativo !== 0, projetos: r.projetos, marcas: r.marcas,
        mensalidade: mens.get(r.id) || 0, vencidos: vencidos.get(r.id) || 0, desde: r.created_at }));
  }

  function ficha(uid) {
    const u = cliente(uid);
    const ident = tem('fichas') ? db.prepare('SELECT * FROM fichas WHERE user_id = ?').get(uid) || null : null;
    const p = perfil(uid);
    const projetos = db.prepare('SELECT id, title, data, created_at FROM projects WHERE client_id = ? AND sample = 0 ORDER BY created_at DESC').all(uid).map(r => {
      let d = {}; try { d = JSON.parse(r.data); } catch {}
      return { id: r.id, titulo: r.title, servicos: d.services || [], status: d.status || '', criado: r.created_at };
    });
    // respostas do briefing (The Mary City): só leitura, com origem e data, exatamente como o cliente respondeu
    const briefing = projetos.map(pr => { try { return { projeto: pr.titulo, projetoId: pr.id, ...cityPerfil(db, pr.id) }; } catch { return null; } }).filter(Boolean);
    const docs = tem('documentos') ? db.prepare("SELECT id, titulo, tipo, COALESCE(estado,'') estado, versao, enviado_em FROM documentos WHERE cliente_id = ? AND COALESCE(substituido,0) = 0 ORDER BY enviado_em DESC LIMIT 50").all(uid) : [];
    const fin = tem('fin_lancamentos') ? db.prepare("SELECT COALESCE(SUM(CASE WHEN pago_em IS NOT NULL THEN valor END),0) recebido, COALESCE(SUM(CASE WHEN pago_em IS NULL AND vencimento < ? THEN valor END),0) vencido, COALESCE(SUM(CASE WHEN pago_em IS NULL AND vencimento >= ? THEN valor END),0) aVencer FROM fin_lancamentos WHERE tipo='receber' AND cliente_id = ?").get(hoje(), hoje(), uid) : {};
    const recorrencias = tem('fin_recorrencias') ? db.prepare('SELECT descricao, valor, dia_vencimento, inicio, fim, ativo FROM fin_recorrencias WHERE cliente_id = ? ORDER BY criado DESC').all(uid) : [];
    const leads = db.prepare('SELECT data FROM leads').all().map(r => { try { return JSON.parse(r.data); } catch { return {}; } })
      .filter(l => l.cliente_id === uid).map(l => ({ id: l.id, nome: l.name, empresa: l.business, etapa: l.stage, origem: l.source }));
    return {
      cliente: { id: u.id, email: u.email, nome: ident?.nome || u.name || u.email, desde: u.created_at }, identificacao: ident,
      categorias: CATEGORIAS, dados: p.dados, avaliacao: p.avaliacao,
      marcas: db.prepare('SELECT id, tipo, nome, documento, segmento, cidade FROM os_marcas WHERE user_id = ? ORDER BY criado').all(uid),
      projetos: projetos.map(({ id, titulo, servicos, status, criado }) => ({ id, titulo, servicos, status, criado })), briefing, documentos: docs,
      financeiro: { ...fin, recorrencias }, leads,
      dossie: dossieCliente(db, uid, u.email), // consolidado: só lê as entidades de cada departamento
    };
  }

  /** Integrações externas: só diz se existe configuração (nunca mostra chave). Sem credencial, nada é sincronizado nem simulado. */
  function integracoes() {
    const env = k => Boolean(process.env[k]);
    const google = tem('integracoes') ? Boolean(db.prepare("SELECT 1 FROM integracoes WHERE nome = 'google'").get()) : false;
    return [
      { nome: 'Asaas (boleto e Pix)', estado: env('ASAAS_API_KEY') ? ((process.env.ASAAS_AMBIENTE || 'sandbox') === 'producao' ? 'ativa (produção)' : 'ativa (teste)') : 'pendente', falta: env('ASAAS_API_KEY') ? (env('ASAAS_WEBHOOK_TOKEN') ? '' : 'ASAAS_WEBHOOK_TOKEN (baixa automática)') : 'ASAAS_API_KEY, ASAAS_AMBIENTE e ASAAS_WEBHOOK_TOKEN no servidor', usa: 'Financeiro' },
      { nome: 'IA das agentes (' + (env('OPENAI_API_KEY') ? 'OpenAI' : 'Anthropic') + ')', estado: env('OPENAI_API_KEY') || env('ANTHROPIC_API_KEY') ? (process.env.ASSISTENTES_LIGADAS === '1' ? 'chave configurada, ligadas' : 'chave configurada, desligadas (ASSISTENTES_LIGADAS=1 liga)') : 'pendente', falta: env('OPENAI_API_KEY') || env('ANTHROPIC_API_KEY') ? (process.env.ASSISTENTES_LIGADAS === '1' ? '' : 'ASSISTENTES_LIGADAS=1') : 'OPENAI_API_KEY no servidor', usa: 'Nena, Nany, Nana e Mary' },
      { nome: 'Google Agenda', estado: google ? 'conectada' : env('GOOGLE_CLIENT_ID') ? 'pronta para conectar' : 'pendente', falta: google ? '' : env('GOOGLE_CLIENT_ID') ? 'conectar pela Agenda (OAuth)' : 'GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET', usa: 'Nena (agendar), Nana' },
      { nome: 'GIPHY', estado: env('GIPHY_KEY') ? 'chave configurada' : 'pendente', falta: env('GIPHY_KEY') ? '' : 'GIPHY_KEY', usa: 'Recados' },
      { nome: 'Instagram (métricas)', estado: 'não implementada', falta: 'app aprovado na Meta + conexão OAuth da conta do cliente; até lá, importar CSV em Resultados', usa: 'Resultados' },
      { nome: 'Meta Ads', estado: 'não implementada', falta: 'app na Meta com Marketing API + OAuth; até lá, importar CSV', usa: 'Resultados (tráfego pago)' },
      { nome: 'Google Ads', estado: 'não implementada', falta: 'developer token + OAuth; até lá, importar CSV', usa: 'Resultados (tráfego pago)' },
      { nome: 'Ferramentas de automação (n8n, Make, Zapier…)', estado: 'pronta', falta: 'gerar o token em cada automação', usa: 'Automações (registro de execuções)' },
    ];
  }

  async function handle(ctx) {
    const { req, res, user, url } = ctx;
    if (!url.pathname.startsWith('/api/os/')) return false;
    if (!user) fail(401, 'Sua sessão terminou. Entre novamente.');
    if (user.role !== 'admin') fail(403, 'Acesso restrito à MA RY.');
    const [, , , rota, id, sub] = url.pathname.split('/');
    const ok = d => sendJson(res, 200, d);
    const post = req.method === 'POST';

    if (rota === 'visao' && !post) return ok(visao());
    if (rota === 'mesa' && !post) return ok(mesa(db)); // só leitura; cada item aponta para o registro original
    if (rota === 'clientes' && !post) return ok({ items: listaClientes() });
    if (rota === 'cliente' && id && !sub && !post) return ok(ficha(id));
    if (rota === 'cliente' && id && sub === 'campo' && post) {
      cliente(id); const b = await readBody(req);
      const cat = String(b.categoria || ''); if (!CATEGORIAS[cat]) fail(400, 'Categoria inválida.');
      const campo = str(b.campo, 80); if (!campo) fail(400, 'Informe o nome do campo.');
      const p = perfil(id); p.dados[cat] ||= {};
      const valor = str(b.valor, 2000);
      if (!valor) delete p.dados[cat][campo];
      else p.dados[cat][campo] = { valor, origem: str(b.origem, 60) || 'MA RY (manual)', atualizado: now(), por: user.email, validado: b.validado === true || b.validado === '1' };
      salvarPerfil(id, p); audit(db, user.id, 'os_ficha_campo', id + ' ' + cat + '.' + campo);
      return ok({ ok: true });
    }
    if (rota === 'cliente' && id && sub === 'avaliacao' && post) {
      cliente(id); const b = await readBody(req); const p = perfil(id);
      p.avaliacao = { relacionamento: NOTAS.includes(b.relacionamento) ? b.relacionamento : '', pontualidade: NOTAS.includes(b.pontualidade) ? b.pontualidade : '',
        aprovacao: NOTAS.includes(b.aprovacao) ? b.aprovacao : '', rentabilidade: NOTAS.includes(b.rentabilidade) ? b.rentabilidade : '', nota: str(b.nota, 2000), atualizado: now() };
      salvarPerfil(id, p); audit(db, user.id, 'os_avaliacao', id);
      return ok({ ok: true });
    }
    if (rota === 'cliente' && id && sub === 'marca' && post) {
      cliente(id); const b = await readBody(req);
      if (b.remover) { db.prepare('DELETE FROM os_marcas WHERE id = ? AND user_id = ?').run(String(b.remover), id); audit(db, user.id, 'os_marca_removida', id); return ok({ ok: true }); }
      const nome = str(b.nome, 140); if (!nome) fail(400, 'Informe o nome.');
      const tipo = ['empresa', 'marca', 'unidade'].includes(b.tipo) ? b.tipo : 'marca';
      const dup = db.prepare('SELECT 1 FROM os_marcas WHERE user_id = ? AND lower(nome) = lower(?) AND tipo = ?').get(id, nome, tipo);
      if (dup) fail(409, 'Já existe com esse nome.');
      db.prepare('INSERT INTO os_marcas (id, user_id, tipo, nome, documento, segmento, cidade, criado) VALUES (?,?,?,?,?,?,?,?)')
        .run(newId(), id, tipo, nome, str(b.documento, 30), str(b.segmento, 80), str(b.cidade, 80), now());
      audit(db, user.id, 'os_marca_criada', id);
      return ok({ ok: true });
    }
    if (rota === 'servicos' && !post) return ok({ items: db.prepare('SELECT * FROM os_servicos ORDER BY ativo DESC, categoria, nome').all().map(s => ({ ...s, checklist: JSON.parse(s.checklist) })), categorias: CAT_SERVICO, modalidades: MODALIDADES });
    if (rota === 'servicos' && post) {
      const b = await readBody(req);
      const atual = id ? db.prepare('SELECT * FROM os_servicos WHERE id = ?').get(id) || fail(404, 'Serviço não encontrado.') : null;
      if (atual && (b.acao === 'ativar' || b.acao === 'desativar')) {
        db.prepare('UPDATE os_servicos SET ativo = ?, atualizado = ? WHERE id = ?').run(b.acao === 'ativar' ? 1 : 0, now(), id);
        audit(db, user.id, 'os_servico_' + b.acao, id); return ok({ ok: true });
      }
      const nome = str(b.nome, 140); if (!nome) fail(400, 'Informe o nome do serviço.');
      if (!CAT_SERVICO.includes(b.categoria)) fail(400, 'Escolha a categoria.');
      if (!MODALIDADES.includes(b.modalidade)) fail(400, 'Escolha a modalidade.');
      const dup = db.prepare('SELECT id FROM os_servicos WHERE lower(nome) = lower(?) AND modalidade = ?').get(nome, b.modalidade);
      if (dup && dup.id !== id) fail(409, 'Já existe um serviço com esse nome e modalidade.');
      const int = v => { const n = parseInt(v, 10); return Number.isInteger(n) && n >= 0 ? n : null; };
      const checklist = JSON.stringify(String(b.checklist || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 50).map(s => s.slice(0, 200)));
      const v = [nome, b.categoria, b.modalidade, cents(b.preco_base), cents(b.custo), int(b.prazo_dias), str(b.escopo, 4000), str(b.entregaveis, 4000), int(b.revisoes), str(b.modelo_contrato, 200), checklist, now()];
      if (atual) db.prepare('UPDATE os_servicos SET nome=?, categoria=?, modalidade=?, preco_base=?, custo=?, prazo_dias=?, escopo=?, entregaveis=?, revisoes=?, modelo_contrato=?, checklist=?, atualizado=? WHERE id=?').run(...v, id);
      else db.prepare('INSERT INTO os_servicos (nome, categoria, modalidade, preco_base, custo, prazo_dias, escopo, entregaveis, revisoes, modelo_contrato, checklist, atualizado, criado, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(...v, now(), newId());
      audit(db, user.id, atual ? 'os_servico_editado' : 'os_servico_criado', nome);
      return ok({ ok: true });
    }
    if (rota === 'config' && !post) return ok({ meta_mensal: Number(config('meta_mensal', '0')) || 0, integracoes: integracoes() });
    if (rota === 'config' && post) {
      const b = await readBody(req);
      db.prepare('INSERT INTO os_config (chave, valor, atualizado) VALUES (?,?,?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, atualizado=excluded.atualizado').run('meta_mensal', String(cents(b.meta_mensal)), now());
      audit(db, user.id, 'os_meta', String(cents(b.meta_mensal)));
      return ok({ ok: true });
    }
    if (await comercial.handle(ctx, rota, id, sub) !== false) return;
    if (await calendarioEd.handle(ctx, rota, id) !== false) return;
    if (await finOs.handle(ctx, rota, id, sub) !== false) return;
    if (await atendOs.handle(ctx, rota, id, sub) !== false) return;
    if (await asaas.handleAdmin(ctx, rota, id, sub) !== false) return;
    if (await projOs.handle(ctx, rota, id, sub) !== false) return;
    if (await estudioOs.handle(ctx, rota, id, sub) !== false) return;
    if (await devOs.handle(ctx, rota, id, sub) !== false) return;
    if (await autoOs.handle(ctx, rota, id, sub) !== false) return;
    if (await resOs.handle(ctx, rota, id, sub) !== false) return;
    if (await intelOs.handle(ctx, rota, id, sub) !== false) return;
    if (await acoesOs.handle(ctx, rota, id, sub) !== false) return;
    fail(404, 'Endereço não encontrado.');
  }
  return { handle, visao, ficha, asaasWebhook: asaas.handleWebhook, asaasLink: asaas.linkPagamento, automacaoWebhook: autoOs.webhook, resultadosCliente: resOs.handleCliente };
}
