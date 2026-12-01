// MA RY OS — Desenvolvimento (Fase 4): sites e e-commerce (§10) + SaaS e desenvolvimento (§11).
// Separa o PRODUTO (módulos, planos, backlog, releases) da IMPLANTAÇÃO de cada empresa assinante (plano, licença, versão instalada).
// Regras: site só vai ao ar com protótipo aprovado e checklist de lançamento completo; release só vai para produção sem item
// aberto daquela versão; incidente crítico avisa a Nana; vencimentos viram pendência só quando a fundadora pede.
// Senhas não ficam aqui (use OAuth ou um cofre de credenciais): o servidor recusa texto com cara de senha.
import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';

export const SITE_TIPOS = ['Institucional', 'Loja virtual', 'Catálogo', 'Captação (landing page)', 'Blog', 'Sistema web'];
export const SITE_SITUACOES = [['desenvolvimento', 'Em desenvolvimento'], ['homologacao', 'Em homologação'], ['mantido', 'No ar · mantido pela MA RY'], ['entregue', 'No ar · entregue ao cliente'], ['pausado', 'Pausado']];
export const AREAS_SITE = ['Objetivo', 'Marca', 'Estrutura', 'Conteúdo', 'Comercial', 'Operação', 'Pagamentos', 'Tecnologia', 'Jurídico', 'Marketing'];
export const CHECKLIST_LANCAMENTO = ['Domínio apontado', 'SSL ativo', 'Formulários e botões testados', 'Política de privacidade e termos publicados', 'SEO básico (títulos, descrições, sitemap)', 'Analytics/pixel configurados', 'Acessibilidade básica revisada', 'Desempenho no celular revisado', 'Backup configurado', 'Cliente aprovou a versão final'];
export const PRODUTO_SITUACOES = [['a_definir', 'A definir'], ['ideia', 'Ideia'], ['desenvolvimento', 'Em desenvolvimento'], ['beta', 'Beta'], ['ativo', 'Ativo'], ['descontinuado', 'Descontinuado']];
export const ASSINATURA_SITUACOES = [['implantacao', 'Em implantação'], ['ativa', 'Ativa'], ['suspensa', 'Suspensa'], ['cancelada', 'Cancelada']];
export const DEV_TIPOS = [['backlog', 'Backlog'], ['bug', 'Bug'], ['requisito', 'Requisito'], ['teste', 'Teste'], ['divida', 'Dívida técnica'], ['incidente', 'Incidente'], ['documentacao', 'Documentação'], ['infra', 'Infraestrutura']];
const DEV_SITUACOES = ['aberto', 'andamento', 'resolvido', 'fechado'];
const SEVERIDADES = ['baixa', 'media', 'alta', 'critica'];
const EXPORTACAO = ['entregue', 'recusada', 'nao_solicitada'];
// portfólio tecnológico citado na especificação (só nome e finalidade; nada de números inventados)
const PORTFOLIO_INICIAL = [['PortexCondo', 'Gestão condominial'], ['PortexLite', 'Operação e controle condominial'], ['PortexTV', 'Comunicação e sinalização digital'], ['Sentinella', 'Controle de acesso e tags'], ['Zekoo', 'Gestão para o mercado pet'], ['Comanda OS', 'Gestão de estabelecimentos alimentícios']];

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const data = v => { const s = str(v, 10); if (!s) return null; if (!isDate(s)) fail(400, 'Data inválida.'); return s; };
const hoje = () => new Date().toISOString().slice(0, 10);
const br = d => String(d).split('-').reverse().join('/');
const emDias = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const cents = v => { const s = String(v ?? '').trim(); if (!s) return 0; const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); if (!Number.isFinite(n) || n < 0) fail(400, 'Valor inválido.'); return Math.round(n * 100); };
const int = v => { const n = parseInt(v, 10); return Number.isInteger(n) && n >= 0 ? n : null; };
const url = (v, campo = 'Endereço') => { const s = str(v, 300); if (s && !/^https?:\/\/[^\s]+$/i.test(s)) fail(400, campo + ' precisa começar com https://'); return s; };
const lista = (v, max = 60) => (Array.isArray(v) ? v : String(v ?? '').split('\n')).map(x => String(x).trim()).filter(Boolean).slice(0, max).map(x => x.slice(0, 200));
const SENHA = /\b(senha|password|passwd|pwd|token|api[_ -]?key|secret)\s*[:=]/i;
function semSenha(...textos) { for (const t of textos) if (SENHA.test(String(t || ''))) fail(400, 'Não guarde senhas, tokens ou chaves aqui. Use a conexão autorizada (OAuth) ou um cofre de credenciais e anote só onde a credencial está.'); }

/** Testa um site de verdade: HTTP (status e tempo) e validade do certificado. Recusa endereços internos. */
async function checarSiteReal(endereco) {
  const u = new URL(endereco);
  if (u.protocol !== 'https:') fail(400, 'Só dá para monitorar endereço https.');
  const ips = await dns.lookup(u.hostname, { all: true }).catch(() => fail(400, 'Não encontrei esse domínio.'));
  const interno = ip => net.isIPv4(ip) ? /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) : /^(::1|fc|fd|fe80)/i.test(ip);
  if (ips.some(a => interno(a.address))) fail(400, 'Endereço interno não pode ser monitorado.');
  const t0 = Date.now();
  let status = 0, erro = '';
  try { const r = await fetch(u, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(8000) }); status = r.status; } catch (e) { erro = e.name === 'TimeoutError' ? 'não respondeu em 8 s' : 'falha de conexão'; }
  const ms = Date.now() - t0;
  const ssl = await new Promise(res => {
    const s = tls.connect({ host: u.hostname, port: 443, servername: u.hostname, timeout: 8000 }, () => { const c = s.getPeerCertificate(); s.end(); res(c?.valid_to ? new Date(c.valid_to).toISOString().slice(0, 10) : null); });
    s.on('error', () => res(null)); s.on('timeout', () => { s.destroy(); res(null); });
  });
  return { em: now(), status, ms, ok: status >= 200 && status < 400, erro, ssl_vence: ssl };
}

export function createDevOs(db, { coord, checarSite = checarSiteReal, gerarRecorrencias = () => {} } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_sites (
      id TEXT PRIMARY KEY, cliente_id TEXT REFERENCES users(id) ON DELETE SET NULL, nome TEXT NOT NULL, url TEXT NOT NULL DEFAULT '', tipo TEXT NOT NULL DEFAULT '',
      situacao TEXT NOT NULL DEFAULT 'desenvolvimento', homologacao_url TEXT NOT NULL DEFAULT '', dominio TEXT NOT NULL DEFAULT '', dominio_vence TEXT,
      hospedagem TEXT NOT NULL DEFAULT '', hospedagem_custo INTEGER NOT NULL DEFAULT 0, hospedagem_vence TEXT, ssl_vence TEXT,
      suporte_ate TEXT, suporte_horas_mes REAL, prototipo_link TEXT NOT NULL DEFAULT '', prototipo TEXT NOT NULL DEFAULT 'pendente',
      paginas TEXT NOT NULL DEFAULT '[]', integracoes TEXT NOT NULL DEFAULT '[]', checklist TEXT NOT NULL DEFAULT '[]', dados_cliente TEXT NOT NULL DEFAULT '{}',
      backup_ultimo TEXT, restauracao_testada TEXT, auditoria TEXT NOT NULL DEFAULT '{}', monitor TEXT NOT NULL DEFAULT '{}', alteracoes TEXT NOT NULL DEFAULT '[]',
      notas TEXT NOT NULL DEFAULT '', no_ar_em TEXT, historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS os_produtos (
      id TEXT PRIMARY KEY, nome TEXT NOT NULL UNIQUE, finalidade TEXT NOT NULL DEFAULT '', situacao TEXT NOT NULL DEFAULT 'a_definir', versao_atual TEXT NOT NULL DEFAULT '',
      tecnologias TEXT NOT NULL DEFAULT '', infraestrutura TEXT NOT NULL DEFAULT '', repositorio TEXT NOT NULL DEFAULT '', documentacao TEXT NOT NULL DEFAULT '',
      responsaveis TEXT NOT NULL DEFAULT '', custo_mensal INTEGER NOT NULL DEFAULT 0, modulos TEXT NOT NULL DEFAULT '[]', planos TEXT NOT NULL DEFAULT '[]',
      roadmap TEXT NOT NULL DEFAULT '', notas TEXT NOT NULL DEFAULT '', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS os_assinaturas (
      id TEXT PRIMARY KEY, produto_id TEXT NOT NULL REFERENCES os_produtos(id) ON DELETE CASCADE, cliente_id TEXT REFERENCES users(id) ON DELETE SET NULL, empresa TEXT NOT NULL,
      plano TEXT NOT NULL DEFAULT '', situacao TEXT NOT NULL DEFAULT 'implantacao', valor_mensal INTEGER NOT NULL DEFAULT 0, licenca_inicio TEXT, licenca_vence TEXT,
      versao_instalada TEXT NOT NULL DEFAULT '', usuarios INTEGER, unidades INTEGER, implantacao TEXT NOT NULL DEFAULT '[]', treinamento TEXT NOT NULL DEFAULT '',
      cancelamento TEXT NOT NULL DEFAULT '{}', notas TEXT NOT NULL DEFAULT '', historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_assinaturas_produto ON os_assinaturas(produto_id);
    CREATE TABLE IF NOT EXISTS os_dev_itens (
      id TEXT PRIMARY KEY, produto_id TEXT NOT NULL REFERENCES os_produtos(id) ON DELETE CASCADE, assinatura_id TEXT REFERENCES os_assinaturas(id) ON DELETE CASCADE,
      tipo TEXT NOT NULL, titulo TEXT NOT NULL, descricao TEXT NOT NULL DEFAULT '', criterios TEXT NOT NULL DEFAULT '', severidade TEXT NOT NULL DEFAULT 'media',
      situacao TEXT NOT NULL DEFAULT 'aberto', sprint TEXT NOT NULL DEFAULT '', versao_alvo TEXT NOT NULL DEFAULT '', resolvido_em TEXT, tarefa_nana TEXT,
      historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_dev_itens_produto ON os_dev_itens(produto_id, situacao);
    CREATE TABLE IF NOT EXISTS os_releases (
      id TEXT PRIMARY KEY, produto_id TEXT NOT NULL REFERENCES os_produtos(id) ON DELETE CASCADE, versao TEXT NOT NULL, notas TEXT NOT NULL DEFAULT '',
      homologacao_em TEXT, producao_em TEXT, rollback_em TEXT, criado TEXT NOT NULL, UNIQUE(produto_id, versao));
  `);
  // assinatura → Financeiro (01/12/2026): colunas novas, criadas uma vez
  { const cols = new Set(db.prepare('PRAGMA table_info(os_assinaturas)').all().map(c => c.name));
    for (const [c, def] of [['trechos', "TEXT NOT NULL DEFAULT '[]'"], ['desconto_mensal', 'INTEGER NOT NULL DEFAULT 0'], ['forma', "TEXT NOT NULL DEFAULT 'dinheiro'"], ['dia_vencimento', 'INTEGER NOT NULL DEFAULT 10'], ['recorrencia_id', 'TEXT']])
      if (!cols.has(c)) db.exec(`ALTER TABLE os_assinaturas ADD COLUMN ${c} ${def}`); }
  if (!db.prepare('SELECT COUNT(*) n FROM os_produtos').get().n) {
    const at = now(), ins = db.prepare('INSERT INTO os_produtos (id, nome, finalidade, criado, atualizado) VALUES (?,?,?,?,?)');
    for (const [n, f] of PORTFOLIO_INICIAL) ins.run(newId(), n, f, at, at);
  }
  const J = (r, ...ks) => r && Object.assign({}, r, ...ks.map(k => ({ [k]: JSON.parse(r[k]) })));
  const site = id => J(db.prepare('SELECT * FROM os_sites WHERE id = ?').get(String(id || '')), 'paginas', 'integracoes', 'checklist', 'dados_cliente', 'auditoria', 'monitor', 'alteracoes', 'historico') || fail(404, 'Site não encontrado.');
  const produto = id => J(db.prepare('SELECT * FROM os_produtos WHERE id = ?').get(String(id || '')), 'modulos', 'planos') || fail(404, 'Produto não encontrado.');
  const assinatura = id => J(db.prepare('SELECT * FROM os_assinaturas WHERE id = ?').get(String(id || '')), 'implantacao', 'cancelamento', 'historico') || fail(404, 'Assinatura não encontrada.');
  const item = id => J(db.prepare('SELECT * FROM os_dev_itens WHERE id = ?').get(String(id || '')), 'historico') || fail(404, 'Item não encontrado.');
  const nomes = () => new Map(db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) n FROM users WHERE role = 'client'").all().map(r => [r.id, r.n]));
  const cliente = v => { const c = str(v, 60) || null; if (c && !db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'client'").get(c)) fail(400, 'Cliente não encontrado.'); return c; };
  const hist = (h, evento) => JSON.stringify([...h, { em: now(), evento }].slice(-80));
  const checklistDe = (v, base) => { const l = Array.isArray(v) ? v.map(i => ({ t: str(i.t, 200), ok: Boolean(i.ok) })).filter(i => i.t).slice(0, 40) : base; return l; };

  // ---------- atenção: vencimentos, suporte, backup, protótipo, incidentes ----------
  function atencao() {
    const n = nomes(), a = [], h = hoje(), lim = emDias(30);
    const venc = (oque, quando, ref, nome, cli) => { if (!quando) return; if (quando < h) a.push({ nivel: 'alta', texto: `${oque} de ${nome} venceu em ${br(quando)}`, ref, tipo: 'site', vence: quando, cliente: cli }); else if (quando <= lim) a.push({ nivel: 'media', texto: `${oque} de ${nome} vence em ${br(quando)}`, ref, tipo: 'site', vence: quando, cliente: cli }); };
    for (const s of db.prepare("SELECT * FROM os_sites WHERE situacao != 'pausado'").all()) {
      const nome = s.nome + (s.cliente_id ? ' (' + (n.get(s.cliente_id) || '') + ')' : '');
      venc('Domínio', s.dominio_vence, s.id, nome, s.cliente_id); venc('SSL', s.ssl_vence, s.id, nome, s.cliente_id); venc('Hospedagem', s.hospedagem_vence, s.id, nome, s.cliente_id);
      if (s.situacao === 'mantido' && (!s.suporte_ate || s.suporte_ate < h)) a.push({ nivel: 'media', texto: `${nome} é mantido pela MA RY, mas o suporte contratado ${s.suporte_ate ? 'terminou em ' + br(s.suporte_ate) : 'não está registrado'}`, ref: s.id, tipo: 'site' });
      if (['mantido', 'entregue'].includes(s.situacao) && (!s.restauracao_testada || s.restauracao_testada < emDias(-90))) a.push({ nivel: 'media', texto: `${nome}: restauração de backup não testada nos últimos 90 dias`, ref: s.id, tipo: 'site' });
      const m = JSON.parse(s.monitor); if (m.em && !m.ok) a.push({ nivel: 'alta', texto: `${nome} estava fora do ar na última verificação (${m.erro || 'HTTP ' + m.status})`, ref: s.id, tipo: 'site' });
    }
    for (const x of db.prepare("SELECT a.*, p.nome produto FROM os_assinaturas a JOIN os_produtos p ON p.id = a.produto_id WHERE a.situacao IN ('ativa','implantacao') AND a.licenca_vence IS NOT NULL").all()) {
      if (x.licenca_vence < h) a.push({ nivel: 'alta', texto: `Licença ${x.produto} de ${x.empresa} venceu em ${br(x.licenca_vence)}`, ref: x.id, tipo: 'assinatura', vence: x.licenca_vence, cliente: x.cliente_id });
      else if (x.licenca_vence <= lim) a.push({ nivel: 'media', texto: `Licença ${x.produto} de ${x.empresa} vence em ${br(x.licenca_vence)}`, ref: x.id, tipo: 'assinatura', vence: x.licenca_vence, cliente: x.cliente_id });
    }
    for (const i of db.prepare("SELECT i.*, p.nome produto FROM os_dev_itens i JOIN os_produtos p ON p.id = i.produto_id WHERE i.situacao IN ('aberto','andamento') AND (i.tipo = 'incidente' OR (i.tipo = 'bug' AND i.severidade = 'critica'))").all())
      a.push({ nivel: 'alta', texto: `${i.tipo === 'incidente' ? 'Incidente' : 'Bug crítico'} aberto no ${i.produto}: ${i.titulo}`, ref: i.produto_id, tipo: 'produto' });
    return a.sort((x, y) => (x.nivel === 'alta' ? 0 : 1) - (y.nivel === 'alta' ? 0 : 1));
  }

  function painel() {
    const n = nomes();
    const sites = db.prepare('SELECT * FROM os_sites ORDER BY situacao, nome').all().map(s => {
      const ck = JSON.parse(s.checklist), dc = JSON.parse(s.dados_cliente);
      return { id: s.id, nome: s.nome, url: s.url, tipo: s.tipo, situacao: s.situacao, cliente: s.cliente_id ? n.get(s.cliente_id) || '' : 'MA RY', dominio_vence: s.dominio_vence, ssl_vence: s.ssl_vence,
        prototipo: s.prototipo, checklist: [ck.filter(i => i.ok).length, ck.length], pendencias_cliente: AREAS_SITE.filter(k => !str(dc[k]?.texto, 5)).length, monitor: JSON.parse(s.monitor), hospedagem_custo: s.hospedagem_custo };
    });
    const produtos = db.prepare('SELECT * FROM os_produtos ORDER BY nome').all().map(p => {
      const ass = db.prepare("SELECT situacao, valor_mensal FROM os_assinaturas WHERE produto_id = ?").all(p.id);
      const ab = db.prepare("SELECT tipo, severidade FROM os_dev_itens WHERE produto_id = ? AND situacao IN ('aberto','andamento')").all(p.id);
      return { id: p.id, nome: p.nome, finalidade: p.finalidade, situacao: p.situacao, versao_atual: p.versao_atual, custo_mensal: p.custo_mensal,
        assinantes: ass.filter(x => x.situacao === 'ativa').length, implantacao: ass.filter(x => x.situacao === 'implantacao').length,
        receita_mensal: ass.filter(x => x.situacao === 'ativa').reduce((t, x) => t + x.valor_mensal, 0), abertos: ab.length, bugs_criticos: ab.filter(x => (x.tipo === 'bug' && x.severidade === 'critica') || x.tipo === 'incidente').length };
    });
    const resumo = { sites_desenvolvimento: sites.filter(s => ['desenvolvimento', 'homologacao'].includes(s.situacao)).length, sites_mantidos: sites.filter(s => s.situacao === 'mantido').length, sites_entregues: sites.filter(s => s.situacao === 'entregue').length,
      assinantes: produtos.reduce((t, p) => t + p.assinantes, 0), receita_saas: produtos.reduce((t, p) => t + p.receita_mensal, 0), custo_hospedagem: sites.reduce((t, s) => t + s.hospedagem_custo, 0) + produtos.reduce((t, p) => t + p.custo_mensal, 0) };
    return { resumo, sites, produtos, atencao: atencao(), clientes: [...n].map(([id, nome]) => ({ id, nome })),
      opcoes: { site_tipos: SITE_TIPOS, site_situacoes: SITE_SITUACOES, areas_site: AREAS_SITE, produto_situacoes: PRODUTO_SITUACOES, assinatura_situacoes: ASSINATURA_SITUACOES, dev_tipos: DEV_TIPOS, severidades: SEVERIDADES } };
  }

  function detalheProduto(id) {
    const p = produto(id), n = nomes();
    const assinaturas = db.prepare('SELECT * FROM os_assinaturas WHERE produto_id = ? ORDER BY situacao, empresa').all(p.id).map(a => ({ ...J(a, 'implantacao', 'cancelamento', 'historico'), cliente: a.cliente_id ? n.get(a.cliente_id) || '' : '', financeiro: financeiroDa(a) }));
    const itens = db.prepare("SELECT * FROM os_dev_itens WHERE produto_id = ? ORDER BY situacao IN ('resolvido','fechado'), CASE severidade WHEN 'critica' THEN 0 WHEN 'alta' THEN 1 WHEN 'media' THEN 2 ELSE 3 END, criado DESC").all(p.id)
      .map(i => ({ ...J(i, 'historico'), empresa: i.assinatura_id ? assinaturas.find(a => a.id === i.assinatura_id)?.empresa || '' : '' }));
    const releases = db.prepare('SELECT * FROM os_releases WHERE produto_id = ? ORDER BY criado DESC').all(p.id)
      .map(r => ({ ...r, pendentes: itens.filter(i => i.versao_alvo === r.versao && !i.assinatura_id && !['resolvido', 'fechado'].includes(i.situacao)).map(i => i.titulo) }));
    return { ...p, assinaturas, itens, releases };
  }

  // ---------- regras de site ----------
  function salvarSite(b, atual) {
    const nome = str(b.nome ?? atual?.nome, 160); if (!nome) fail(400, 'Dê um nome ao site.');
    semSenha(b.notas, b.hospedagem, ...(lista(b.integracoes)));
    const situacao = str(b.situacao ?? atual?.situacao ?? 'desenvolvimento', 20);
    if (!SITE_SITUACOES.some(s => s[0] === situacao)) fail(400, 'Situação inválida.');
    const prototipo = str(b.prototipo ?? atual?.prototipo ?? 'pendente', 20); if (!['pendente', 'ajustes', 'aprovado'].includes(prototipo)) fail(400, 'Situação do protótipo inválida.');
    const checklist = checklistDe(b.checklist, atual?.checklist || CHECKLIST_LANCAMENTO.map(t => ({ t, ok: false })));
    const noAr = ['mantido', 'entregue'].includes(situacao);
    if (noAr && !(atual && ['mantido', 'entregue'].includes(atual.situacao))) {
      const falta = [];
      if (prototipo !== 'aprovado') falta.push('protótipo aprovado pelo cliente');
      const ck = checklist.filter(i => !i.ok); if (ck.length) falta.push(ck.length + ' item(ns) do checklist de lançamento (' + ck.slice(0, 3).map(i => i.t).join(', ') + (ck.length > 3 ? '…' : '') + ')');
      if (!url(b.url ?? atual?.url)) falta.push('endereço do site');
      if (falta.length) fail(409, 'Ainda não dá para colocar no ar. Falta: ' + falta.join('; ') + '.');
    }
    const dados = { ...(atual?.dados_cliente || {}) };
    if (b.dados_cliente && typeof b.dados_cliente === 'object') for (const k of AREAS_SITE) if (b.dados_cliente[k] !== undefined) { const t = str(b.dados_cliente[k], 3000); semSenha(t); dados[k] = { texto: t, em: now() }; }
    const auditoria = b.auditoria && typeof b.auditoria === 'object' ? { data: data(b.auditoria.data), acessibilidade: str(b.auditoria.acessibilidade, 300), desempenho: str(b.auditoria.desempenho, 300), visitas: str(b.auditoria.visitas, 300) } : atual?.auditoria || {};
    const v = {
      cliente_id: b.cliente_id !== undefined ? cliente(b.cliente_id) : atual?.cliente_id ?? null, nome, url: url(b.url ?? atual?.url), tipo: SITE_TIPOS.includes(b.tipo) ? b.tipo : atual?.tipo || '', situacao,
      homologacao_url: url(b.homologacao_url ?? atual?.homologacao_url, 'Endereço de homologação'), dominio: str(b.dominio ?? atual?.dominio, 200).toLowerCase(), dominio_vence: b.dominio_vence !== undefined ? data(b.dominio_vence) : atual?.dominio_vence ?? null,
      hospedagem: str(b.hospedagem ?? atual?.hospedagem, 200), hospedagem_custo: b.hospedagem_custo !== undefined ? cents(b.hospedagem_custo) : atual?.hospedagem_custo || 0, hospedagem_vence: b.hospedagem_vence !== undefined ? data(b.hospedagem_vence) : atual?.hospedagem_vence ?? null,
      ssl_vence: b.ssl_vence !== undefined ? data(b.ssl_vence) : atual?.ssl_vence ?? null, suporte_ate: b.suporte_ate !== undefined ? data(b.suporte_ate) : atual?.suporte_ate ?? null,
      suporte_horas_mes: b.suporte_horas_mes !== undefined ? (str(b.suporte_horas_mes, 6) ? Number(String(b.suporte_horas_mes).replace(',', '.')) || null : null) : atual?.suporte_horas_mes ?? null,
      prototipo_link: url(b.prototipo_link ?? atual?.prototipo_link, 'Link do protótipo'), prototipo, paginas: JSON.stringify(b.paginas !== undefined ? lista(b.paginas) : atual?.paginas || []),
      integracoes: JSON.stringify(b.integracoes !== undefined ? lista(b.integracoes) : atual?.integracoes || []), checklist: JSON.stringify(checklist), dados_cliente: JSON.stringify(dados),
      backup_ultimo: b.backup_ultimo !== undefined ? data(b.backup_ultimo) : atual?.backup_ultimo ?? null, restauracao_testada: b.restauracao_testada !== undefined ? data(b.restauracao_testada) : atual?.restauracao_testada ?? null,
      auditoria: JSON.stringify(auditoria), notas: b.notas !== undefined ? str(b.notas, 4000) : atual?.notas || '',
      no_ar_em: noAr ? atual?.no_ar_em || now() : atual?.no_ar_em ?? null,
    };
    const eventos = [];
    if (!atual) eventos.push('Site cadastrado');
    else { if (atual.situacao !== situacao) eventos.push('Situação: ' + SITE_SITUACOES.find(s => s[0] === situacao)[1]); if (atual.prototipo !== prototipo) eventos.push('Protótipo: ' + prototipo); }
    let h = atual?.historico || []; for (const e of eventos) h = JSON.parse(hist(h, e));
    const cols = Object.keys(v);
    if (atual) db.prepare(`UPDATE os_sites SET ${cols.map(c => c + '=?').join(', ')}, historico=?, atualizado=? WHERE id=?`).run(...cols.map(c => v[c]), JSON.stringify(h), now(), atual.id);
    else { const id = newId(); db.prepare(`INSERT INTO os_sites (${cols.join(', ')}, historico, criado, atualizado, id) VALUES (${cols.map(() => '?').join(',')},?,?,?,?)`).run(...cols.map(c => v[c]), JSON.stringify(h), now(), now(), id); return id; }
    return atual.id;
  }

  /** Pendências de renovação (só quando a fundadora pede): vira tarefa em Projetos e tarefas, sem repetir. */
  function gerarRenovacoes() {
    let criadas = 0;
    for (const a of atencao().filter(x => x.vence)) {
      const titulo = 'Renovar: ' + a.texto.replace(/ (venceu|vence) em .*/, '');
      if (db.prepare("SELECT 1 FROM os_tarefas WHERE titulo = ? AND coluna != 'concluido'").get(titulo)) continue;
      const at = now();
      db.prepare("INSERT INTO os_tarefas (id, titulo, area, cliente_id, prioridade, prazo, descricao, historico, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .run(newId(), titulo, 'Sites', a.cliente || null, a.nivel === 'alta' ? 'urgente' : 'alta', a.vence, a.texto + '. Gerado pelo departamento de Desenvolvimento.', JSON.stringify([{ em: at, por: 'sistema', evento: 'Criada a partir de um vencimento' }]), at, at);
      criadas++;
    }
    return criadas;
  }

  // ---------- assinatura → Financeiro (01/12/2026) ----------
  // A assinatura ativa vira UMA mensalidade (fin_recorrencias) do Financeiro que já existe; o Financeiro gera os lançamentos.
  // Mudou plano, valor, desconto, dia ou forma: fecha o trecho atual e abre outro (sem repetir mês e sem gerar meses passados).
  // Suspensa, cancelada, sem valor ou sem cadastro de cliente: fecha e apaga só previsões futuras sem pagamento nem cobrança. Nenhuma cobrança externa é emitida.
  const mesSeguinte = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10); };
  const SEM_MOVIMENTO = "pago_em IS NULL AND id NOT IN (SELECT lancamento_id FROM os_pagamentos) AND id NOT IN (SELECT lancamento_id FROM asaas_cobrancas WHERE status != 'DELETED')";
  const temTabela = t => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t));
  const semMov = () => temTabela('asaas_cobrancas') && temTabela('os_pagamentos') ? SEM_MOVIMENTO : 'pago_em IS NULL';
  function fecharTrecho(recId) {
    const h = hoje();
    db.prepare('UPDATE fin_recorrencias SET ativo = 0, fim = COALESCE(fim, ?) WHERE id = ? AND ativo = 1').run(h, recId);
    db.prepare(`DELETE FROM fin_lancamentos WHERE recorrencia_id = ? AND vencimento > ? AND ${semMov()}`).run(recId, h);
  }
  function sincronizarFinanceiro(aid) {
    const a = db.prepare('SELECT a.*, p.nome produto FROM os_assinaturas a JOIN os_produtos p ON p.id = a.produto_id WHERE a.id = ?').get(aid);
    const efetivo = Math.max(0, (a.valor_mensal || 0) - (a.desconto_mensal || 0));
    const rec = a.recorrencia_id ? db.prepare('SELECT * FROM fin_recorrencias WHERE id = ?').get(a.recorrencia_id) : null;
    const desc = `${a.produto}${a.plano ? ' · plano ' + a.plano : ''}${a.forma === 'permuta' ? ' (permuta)' : ''}`;
    const deve = a.situacao === 'ativa' && efetivo > 0 && Boolean(a.cliente_id);
    const igual = rec && rec.ativo && rec.valor === efetivo && rec.dia_vencimento === a.dia_vencimento && rec.descricao === desc && rec.cliente_id === a.cliente_id;
    if (deve && igual) { // só a vigência pode ter mudado
      if ((rec.fim || null) !== (a.licenca_vence || null)) {
        db.prepare('UPDATE fin_recorrencias SET fim = ? WHERE id = ?').run(a.licenca_vence || null, rec.id);
        if (a.licenca_vence) db.prepare(`DELETE FROM fin_lancamentos WHERE recorrencia_id = ? AND vencimento > ? AND ${semMov()}`).run(rec.id, a.licenca_vence);
        gerarRecorrencias(); return 'Vigência atualizada no Financeiro.';
      }
      return '';
    }
    let msg = '';
    if (rec && rec.ativo) { fecharTrecho(rec.id); msg = 'Mensalidade anterior encerrada no Financeiro (o que já foi pago ou cobrado fica).'; }
    if (!deve) {
      if (a.situacao === 'ativa' && efetivo > 0 && !a.cliente_id) return (msg ? msg + ' ' : '') + 'Sem cadastro de cliente: a assinatura não entra no Financeiro até ligar a empresa a um cliente.';
      return msg;
    }
    // começa hoje (nunca no passado); se o trecho anterior já tem lançamento neste mês, começa no mês seguinte
    const jaNoMes = rec && db.prepare('SELECT 1 FROM fin_lancamentos WHERE recorrencia_id = ? AND competencia = ?').get(rec.id, hoje().slice(0, 7));
    const inicio = jaNoMes ? mesSeguinte() : (a.licenca_inicio && a.licenca_inicio > hoje() ? a.licenca_inicio : hoje());
    if (a.licenca_vence && a.licenca_vence < inicio) return (msg ? msg + ' ' : '') + 'Vigência já terminou: nada a lançar.';
    const rid = newId();
    db.prepare('INSERT INTO fin_recorrencias (id, cliente_id, projeto_id, descricao, valor, dia_vencimento, inicio, fim, criado) VALUES (?,?,?,?,?,?,?,?,?)').run(rid, a.cliente_id, null, desc, efetivo, a.dia_vencimento, inicio, a.licenca_vence || null, now());
    const trechos = JSON.parse(a.trechos || '[]'); trechos.push(rid);
    db.prepare('UPDATE os_assinaturas SET recorrencia_id = ?, trechos = ? WHERE id = ?').run(rid, JSON.stringify(trechos), a.id);
    gerarRecorrencias();
    return (msg ? msg + ' ' : '') + 'Mensalidade de ' + (efetivo / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) + ' lançada no Financeiro a partir de ' + inicio.split('-').reverse().join('/') + '.';
  }
  /** Quatro estados, sem misturar: previsão (meses da vigência ainda não lançados), lançamento interno, cobrança externa e pagamento confirmado. */
  function financeiroDa(a) {
    const ids = JSON.parse(a.trechos || '[]');
    const lanc = ids.length ? db.prepare(`SELECT l.*, (SELECT COALESCE(SUM(valor),0) FROM os_pagamentos p WHERE p.lancamento_id = l.id) pago${temTabela('asaas_cobrancas') ? ", (SELECT status FROM asaas_cobrancas c WHERE c.lancamento_id = l.id AND c.status != 'DELETED' LIMIT 1) cobranca" : ''} FROM fin_lancamentos l WHERE l.recorrencia_id IN (${ids.map(() => '?').join(',')}) ORDER BY l.vencimento`).all(...ids) : [];
    const efetivo = Math.max(0, (a.valor_mensal || 0) - (a.desconto_mensal || 0));
    let meses = 0;
    if (a.situacao === 'ativa' && efetivo && a.cliente_id) {
      const d = new Date((lanc.at(-1)?.vencimento || hoje()) + 'T12:00:00Z');
      for (let i = 0; i < 12; i++) { d.setUTCMonth(d.getUTCMonth() + 1); if (a.licenca_vence && d.toISOString().slice(0, 10) > a.licenca_vence) break; meses++; }
    }
    return { efetivo, forma: a.forma, previsao_meses: meses, previsao_valor: meses * efetivo,
      lancamentos: lanc.map(l => ({ id: l.id, competencia: l.competencia, vencimento: l.vencimento, valor: l.valor, pago: l.pago_em ? l.valor : l.pago || 0,
        estado: l.pago_em ? 'pago' : l.pago ? 'pago em parte' : l.cobranca ? 'cobrança emitida (' + l.cobranca + ')' : l.vencimento < hoje() ? 'vencido' : 'lançado, a vencer' })) };
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user } = ctx;
    if (!['dev', 'site', 'produto', 'assinatura', 'dev-item', 'release'].includes(rota)) return false;
    const ok = d => sendJson(res, 200, d), post = req.method === 'POST';
    if (rota === 'dev' && !id && !post) return ok(painel());
    if (rota === 'dev' && id === 'renovacoes' && post) { const n = gerarRenovacoes(); audit(db, user.id, 'dev_renovacoes', String(n)); return ok({ criadas: n }); }

    if (rota === 'site') {
      if (!id && post) { const nid = salvarSite(await readBody(req), null); audit(db, user.id, 'site_criado', nid); return ok({ ok: true, id: nid }); }
      const s = site(id);
      if (!sub && !post) return ok({ ...s, cliente: s.cliente_id ? nomes().get(s.cliente_id) || '' : 'MA RY', areas: AREAS_SITE });
      if (!sub && post) { salvarSite(await readBody(req), s); return ok({ ok: true }); }
      if (sub === 'alteracao' && post) { // solicitação de alteração do cliente
        const b = await readBody(req); const t = str(b.texto, 1000); if (!t) fail(400, 'Descreva a alteração.');
        const al = s.alteracoes; if (b.indice !== undefined) { const i = al[Number(b.indice)]; if (!i) fail(404, 'Alteração não encontrada.'); i.feita = true; i.feita_em = now(); }
        else al.push({ texto: t, pedida_em: now(), feita: false });
        db.prepare('UPDATE os_sites SET alteracoes = ?, atualizado = ? WHERE id = ?').run(JSON.stringify(al.slice(-200)), now(), s.id); return ok({ ok: true });
      }
      if (sub === 'verificar' && post) { // monitoramento de disponibilidade e SSL, sob demanda
        if (!s.url) fail(400, 'Cadastre o endereço do site.');
        const m = await checarSite(s.url);
        db.prepare('UPDATE os_sites SET monitor = ?, ssl_vence = COALESCE(?, ssl_vence), historico = ?, atualizado = ? WHERE id = ?')
          .run(JSON.stringify(m), m.ssl_vence, hist(s.historico, m.ok ? `No ar (HTTP ${m.status}, ${m.ms} ms)` : `Fora do ar (${m.erro || 'HTTP ' + m.status})`), now(), s.id);
        return ok(m);
      }
    }

    if (rota === 'produto') {
      const campos = async atual => {
        const b = await readBody(req); semSenha(b.infraestrutura, b.notas, b.tecnologias);
        const nome = str(b.nome ?? atual?.nome, 80); if (!nome) fail(400, 'Dê um nome ao produto.');
        const dup = db.prepare('SELECT id FROM os_produtos WHERE lower(nome) = lower(?)').get(nome); if (dup && dup.id !== atual?.id) fail(409, 'Já existe um produto com esse nome.');
        const situacao = str(b.situacao ?? atual?.situacao ?? 'a_definir', 20); if (!PRODUTO_SITUACOES.some(s => s[0] === situacao)) fail(400, 'Situação inválida.');
        const planos = b.planos !== undefined ? (Array.isArray(b.planos) ? b.planos : []).map(p => ({ nome: str(p.nome, 60), preco: cents(p.preco), limites: str(p.limites, 300) })).filter(p => p.nome).slice(0, 12) : atual?.planos || [];
        return [nome, str(b.finalidade ?? atual?.finalidade, 300), situacao, str(b.versao_atual ?? atual?.versao_atual, 30), str(b.tecnologias ?? atual?.tecnologias, 500), str(b.infraestrutura ?? atual?.infraestrutura, 1000),
          url(b.repositorio ?? atual?.repositorio, 'Repositório'), url(b.documentacao ?? atual?.documentacao, 'Documentação'), str(b.responsaveis ?? atual?.responsaveis, 300),
          b.custo_mensal !== undefined ? cents(b.custo_mensal) : atual?.custo_mensal || 0, JSON.stringify(b.modulos !== undefined ? lista(b.modulos) : atual?.modulos || []), JSON.stringify(planos), str(b.roadmap ?? atual?.roadmap, 4000), str(b.notas ?? atual?.notas, 4000), now()];
      };
      const COLS = 'nome=?, finalidade=?, situacao=?, versao_atual=?, tecnologias=?, infraestrutura=?, repositorio=?, documentacao=?, responsaveis=?, custo_mensal=?, modulos=?, planos=?, roadmap=?, notas=?, atualizado=?';
      if (!id && post) { const nid = newId(); db.prepare(`INSERT INTO os_produtos (nome, finalidade, situacao, versao_atual, tecnologias, infraestrutura, repositorio, documentacao, responsaveis, custo_mensal, modulos, planos, roadmap, notas, atualizado, criado, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(...await campos(null), now(), nid); return ok({ ok: true, id: nid }); }
      const p = produto(id);
      if (!sub && !post) return ok(detalheProduto(p.id));
      if (!sub && post) { db.prepare(`UPDATE os_produtos SET ${COLS} WHERE id = ?`).run(...await campos(p), p.id); return ok({ ok: true }); }
    }

    if (rota === 'assinatura') {
      const b = post ? await readBody(req) : {};
      const at = id ? assinatura(id) : null;
      if (id && !post) return ok({ ...at, financeiro: financeiroDa(at) });
      if (!post) fail(404, 'Endereço não encontrado.');
      const p = produto(b.produto_id ?? at?.produto_id);
      semSenha(b.notas, b.treinamento);
      const empresa = str(b.empresa ?? at?.empresa, 160) || (b.cliente_id ? nomes().get(b.cliente_id) : ''); if (!empresa) fail(400, 'Informe a empresa assinante.');
      const situacao = str(b.situacao ?? at?.situacao ?? 'implantacao', 20); if (!ASSINATURA_SITUACOES.some(s => s[0] === situacao)) fail(400, 'Situação inválida.');
      const plano = str(b.plano ?? at?.plano, 60);
      if (plano && p.planos.length && !p.planos.some(x => x.nome === plano)) fail(400, 'Esse plano não existe no ' + p.nome + '.');
      let cancelamento = at?.cancelamento || {};
      if (situacao === 'cancelada' && at?.situacao !== 'cancelada') {
        const motivo = str(b.motivo_cancelamento, 500), exp = str(b.exportacao, 20);
        if (!motivo) fail(400, 'Registre o motivo do cancelamento.');
        if (!EXPORTACAO.includes(exp)) fail(400, 'Informe a exportação dos dados do cliente (entregue, recusada ou não solicitada).');
        cancelamento = { motivo, exportacao: exp, em: now(), acessos_revogados: Boolean(b.acessos_revogados) };
      }
      const implantacao = checklistDe(b.implantacao, at?.implantacao || ['Dados importados/migrados', 'Configuração inicial', 'Usuários criados', 'Treinamento feito', 'Cliente validou'].map(t => ({ t, ok: false })));
      if (situacao === 'ativa' && at?.situacao === 'implantacao' && implantacao.some(i => !i.ok)) fail(409, 'Conclua o checklist de implantação antes de ativar.');
      const v = [p.id, b.cliente_id !== undefined ? cliente(b.cliente_id) : at?.cliente_id ?? null, empresa, plano, situacao, b.valor_mensal !== undefined ? cents(b.valor_mensal) : at?.valor_mensal || 0,
        b.licenca_inicio !== undefined ? data(b.licenca_inicio) : at?.licenca_inicio ?? null, b.licenca_vence !== undefined ? data(b.licenca_vence) : at?.licenca_vence ?? null,
        str(b.versao_instalada ?? at?.versao_instalada, 30), b.usuarios !== undefined ? int(b.usuarios) : at?.usuarios ?? null, b.unidades !== undefined ? int(b.unidades) : at?.unidades ?? null,
        JSON.stringify(implantacao), str(b.treinamento ?? at?.treinamento, 2000), JSON.stringify(cancelamento), str(b.notas ?? at?.notas, 4000)];
      const evento = !at ? 'Assinatura cadastrada' : at.situacao !== situacao ? 'Situação: ' + ASSINATURA_SITUACOES.find(s => s[0] === situacao)[1] : at.versao_instalada !== v[8] ? 'Versão instalada: ' + v[8] : 'Editada';
      // plano trocado sem valor informado: usa o preço do plano
      if (plano && (plano !== at?.plano || !v[5]) && (b.valor_mensal === undefined || String(b.valor_mensal).trim() === '')) { const pp = p.planos.find(x => x.nome === plano); if (pp?.preco) v[5] = pp.preco; }
      const fin = { desconto_mensal: b.desconto_mensal !== undefined ? cents(b.desconto_mensal) : at?.desconto_mensal || 0, forma: b.forma !== undefined ? (b.forma === 'permuta' ? 'permuta' : 'dinheiro') : at?.forma || 'dinheiro',
        dia_vencimento: b.dia_vencimento !== undefined ? Math.min(28, Math.max(1, parseInt(b.dia_vencimento, 10) || 10)) : at?.dia_vencimento || 10 };
      if (fin.desconto_mensal > v[5]) fail(400, 'O desconto é maior que a mensalidade.');
      if (at) db.prepare('UPDATE os_assinaturas SET produto_id=?, cliente_id=?, empresa=?, plano=?, situacao=?, valor_mensal=?, licenca_inicio=?, licenca_vence=?, versao_instalada=?, usuarios=?, unidades=?, implantacao=?, treinamento=?, cancelamento=?, notas=?, historico=?, atualizado=? WHERE id=?').run(...v, hist(at.historico, evento), now(), at.id);
      const aid = at?.id || newId();
      if (!at) db.prepare('INSERT INTO os_assinaturas (produto_id, cliente_id, empresa, plano, situacao, valor_mensal, licenca_inicio, licenca_vence, versao_instalada, usuarios, unidades, implantacao, treinamento, cancelamento, notas, historico, criado, atualizado, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(...v, hist([], evento), now(), now(), aid);
      db.prepare('UPDATE os_assinaturas SET desconto_mensal = ?, forma = ?, dia_vencimento = ? WHERE id = ?').run(fin.desconto_mensal, fin.forma, fin.dia_vencimento, aid);
      const financeiro = sincronizarFinanceiro(aid);
      if (financeiro) { const h = JSON.parse(db.prepare('SELECT historico FROM os_assinaturas WHERE id = ?').get(aid).historico); db.prepare('UPDATE os_assinaturas SET historico = ? WHERE id = ?').run(hist(h, financeiro), aid); }
      return ok({ ok: true, id: aid, financeiro });
    }

    if (rota === 'dev-item' && post) {
      const b = await readBody(req);
      const at = id ? item(id) : null;
      const p = produto(b.produto_id ?? at?.produto_id);
      const tipo = str(b.tipo ?? at?.tipo, 20); if (!DEV_TIPOS.some(t => t[0] === tipo)) fail(400, 'Escolha o tipo.');
      const titulo = str(b.titulo ?? at?.titulo, 200); if (!titulo) fail(400, 'Dê um título.');
      semSenha(b.descricao, b.titulo);
      const ass = b.assinatura_id !== undefined ? str(b.assinatura_id, 60) || null : at?.assinatura_id ?? null;
      // produto × implantação: item de um cliente precisa ser de uma assinatura deste mesmo produto
      if (ass && !db.prepare('SELECT 1 FROM os_assinaturas WHERE id = ? AND produto_id = ?').get(ass, p.id)) fail(400, 'Essa empresa não assina o ' + p.nome + '.');
      const severidade = str(b.severidade ?? at?.severidade ?? 'media', 10); if (!SEVERIDADES.includes(severidade)) fail(400, 'Severidade inválida.');
      const situacao = str(b.situacao ?? at?.situacao ?? 'aberto', 20); if (!DEV_SITUACOES.includes(situacao)) fail(400, 'Situação inválida.');
      if (['resolvido', 'fechado'].includes(situacao) && tipo === 'requisito' && !str(b.criterios ?? at?.criterios, 10)) fail(409, 'Requisito só fecha com critérios de aceite escritos.');
      const v = [p.id, ass, tipo, titulo, str(b.descricao ?? at?.descricao, 6000), str(b.criterios ?? at?.criterios, 3000), severidade, situacao, str(b.sprint ?? at?.sprint, 40), str(b.versao_alvo ?? at?.versao_alvo, 30),
        ['resolvido', 'fechado'].includes(situacao) ? at?.resolvido_em || now() : null];
      let tarefa = at?.tarefa_nana || null;
      if (!tarefa && situacao !== 'fechado' && situacao !== 'resolvido' && (tipo === 'incidente' || (tipo === 'bug' && severidade === 'critica')) && coord) // incidente: registra e avisa a Nana
        tarefa = coord.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'incidente', prioridade: 'urgente', titulo: `${tipo === 'incidente' ? 'Incidente' : 'Bug crítico'} no ${p.nome}: ${titulo}`.slice(0, 160), descricao: 'Registrado no departamento de Desenvolvimento da Central. Avise a fundadora e os clientes afetados se ela pedir.' });
      const evento = !at ? 'Registrado' : at.situacao !== situacao ? 'Situação: ' + situacao : 'Editado';
      if (at) { db.prepare('UPDATE os_dev_itens SET produto_id=?, assinatura_id=?, tipo=?, titulo=?, descricao=?, criterios=?, severidade=?, situacao=?, sprint=?, versao_alvo=?, resolvido_em=?, tarefa_nana=?, historico=?, atualizado=? WHERE id=?').run(...v, tarefa, hist(at.historico, evento), now(), at.id); return ok({ ok: true, tarefa }); }
      const nid = newId(); db.prepare('INSERT INTO os_dev_itens (produto_id, assinatura_id, tipo, titulo, descricao, criterios, severidade, situacao, sprint, versao_alvo, resolvido_em, tarefa_nana, historico, criado, atualizado, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(...v, tarefa, hist([], evento), now(), now(), nid);
      return ok({ ok: true, id: nid, tarefa });
    }

    if (rota === 'release' && post) {
      const b = await readBody(req);
      if (!id) {
        const p = produto(b.produto_id); const versao = str(b.versao, 30); if (!/^[\w.\-]{1,30}$/.test(versao)) fail(400, 'Versão inválida (ex.: 1.4.0).');
        if (db.prepare('SELECT 1 FROM os_releases WHERE produto_id = ? AND versao = ?').get(p.id, versao)) fail(409, 'Essa versão já existe.');
        const nid = newId(); db.prepare('INSERT INTO os_releases (id, produto_id, versao, notas, criado) VALUES (?,?,?,?,?)').run(nid, p.id, versao, str(b.notas, 6000), now()); return ok({ ok: true, id: nid });
      }
      const r = db.prepare('SELECT * FROM os_releases WHERE id = ?').get(id) || fail(404, 'Versão não encontrada.');
      const acao = str(b.acao, 20);
      if (acao === 'homologacao') db.prepare('UPDATE os_releases SET homologacao_em = ? WHERE id = ?').run(now(), r.id);
      else if (acao === 'producao') {
        if (!r.homologacao_em) fail(409, 'Publique em homologação antes de produção.');
        const abertos = db.prepare("SELECT titulo FROM os_dev_itens WHERE produto_id = ? AND versao_alvo = ? AND assinatura_id IS NULL AND situacao NOT IN ('resolvido','fechado')").all(r.produto_id, r.versao);
        if (abertos.length) fail(409, `Ainda há ${abertos.length} item(ns) aberto(s) da versão ${r.versao}: ${abertos.slice(0, 3).map(x => x.titulo).join(', ')}.`);
        db.prepare('UPDATE os_releases SET producao_em = ?, rollback_em = NULL WHERE id = ?').run(now(), r.id);
        db.prepare('UPDATE os_produtos SET versao_atual = ?, atualizado = ? WHERE id = ?').run(r.versao, now(), r.produto_id);
      } else if (acao === 'rollback') {
        if (!r.producao_em) fail(409, 'Essa versão não está em produção.');
        db.prepare('UPDATE os_releases SET rollback_em = ? WHERE id = ?').run(now(), r.id);
        const ant = db.prepare('SELECT versao FROM os_releases WHERE produto_id = ? AND producao_em IS NOT NULL AND rollback_em IS NULL AND id != ? ORDER BY producao_em DESC LIMIT 1').get(r.produto_id, r.id);
        db.prepare('UPDATE os_produtos SET versao_atual = ?, atualizado = ? WHERE id = ?').run(ant?.versao || '', now(), r.produto_id);
      } else fail(400, 'Ação inválida.');
      audit(db, user.id, 'release_' + acao, r.id); return ok({ ok: true });
    }
    fail(404, 'Endereço não encontrado.');
  }
  return { handle, atencao, gerarRenovacoes };
}
