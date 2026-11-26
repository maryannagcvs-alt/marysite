// Arquivo digital do cliente: ficha cadastral, dados da MA RY, contratos gerados dos modelos,
// Contas e Integrações, pastas (01–11), pendências e busca. Área interna separada do portal.
import fs from 'node:fs';
import path from 'node:path';
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson, sendHtml, sendFile } from './http.js';
import { saveUpload, uploadPath, MB } from './storage.js';
import { PASTAS, PASTA_IDS, ESTADOS, esperados, INTERNOS, ACESSO_ESTADOS, PLATAFORMAS_SUGERIDAS, SERVICO_POR_INDICE } from './catalogo.js';
import { toCents } from './negocios.js';

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const onlyDigits = v => String(v ?? '').replace(/\D/g, '');
const fmtData = d => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const brl = cents => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Valor por extenso em reais (até 999 milhões). */
export function porExtenso(cents) {
  const u = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const d = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const c = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const ate999 = n => {
    if (n === 0) return ''; if (n === 100) return 'cem';
    const parts = []; const h = Math.floor(n / 100), r = n % 100;
    if (h) parts.push(c[h]);
    if (r) parts.push(r < 20 ? u[r] : d[Math.floor(r / 10)] + (r % 10 ? ' e ' + u[r % 10] : ''));
    return parts.join(' e ');
  };
  const inteiro = Math.floor(cents / 100), cent = cents % 100;
  const mi = Math.floor(inteiro / 1e6), mil = Math.floor((inteiro % 1e6) / 1000), resto = inteiro % 1000;
  const blocos = [];
  if (mi) blocos.push(ate999(mi) + (mi === 1 ? ' milhão' : ' milhões'));
  if (mil) blocos.push(mil === 1 ? 'mil' : ate999(mil) + ' mil');
  if (resto) blocos.push(ate999(resto));
  let reais = blocos.length > 1 && resto && (resto < 100 || resto % 100 === 0) ? blocos.slice(0, -1).join(' ') + ' e ' + blocos.at(-1) : blocos.join(' ');
  if (inteiro && !resto && !mil && mi) reais += ' de';
  const txt = [];
  if (inteiro) txt.push(reais + (inteiro === 1 ? ' real' : ' reais'));
  if (cent) txt.push(ate999(cent) + (cent === 1 ? ' centavo' : ' centavos'));
  return txt.join(' e ') || 'zero real';
}

/** Link de pagamento do Asaas (boleto/Pix) ainda em aberto para a cobrança; null se não houver. */
function linkAsaasDe(db, id) {
  try { return db.prepare("SELECT invoice_url FROM asaas_cobrancas WHERE lancamento_id = ? AND pagamento_registrado = 0 AND status IN ('PENDING','OVERDUE','AWAITING_RISK_ANALYSIS')").get(id)?.invoice_url || null; } catch { return null; }
}
export function createArquivo({ db, dataDir, contratosDir, negocios, coord }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS fichas (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, tipo TEXT NOT NULL DEFAULT 'pj', nome TEXT NOT NULL DEFAULT '', documento TEXT NOT NULL DEFAULT '',
      endereco TEXT NOT NULL DEFAULT '', cidade TEXT NOT NULL DEFAULT '', uf TEXT NOT NULL DEFAULT '', cep TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
      telefone TEXT NOT NULL DEFAULT '', representante TEXT NOT NULL DEFAULT '', representante_cpf TEXT NOT NULL DEFAULT '', email_faturamento TEXT NOT NULL DEFAULT '',
      ativo INTEGER NOT NULL DEFAULT 1, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS configuracoes (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS acessos (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, plataforma TEXT NOT NULL, identificador TEXT NOT NULL DEFAULT '',
      link TEXT NOT NULL DEFAULT '', finalidade TEXT NOT NULL DEFAULT '', estado TEXT NOT NULL DEFAULT 'pendente', observacao TEXT NOT NULL DEFAULT '', atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS docs_internos (
      id TEXT PRIMARY KEY, cliente_id TEXT, tipo TEXT NOT NULL, titulo TEXT NOT NULL, conteudo TEXT NOT NULL DEFAULT '', upload_id TEXT, criado TEXT NOT NULL);
  `);
  // Novas colunas na tabela de documentos (pasta, serviço, estado, contrato gerado e versão assinada).
  const cols = db.prepare('PRAGMA table_info(documentos)').all().map(c => c.name);
  for (const [c, def] of [['pasta', "TEXT NOT NULL DEFAULT '02'"], ['chave', "TEXT NOT NULL DEFAULT ''"], ['estado', "TEXT NOT NULL DEFAULT 'final'"], ['conteudo_html', 'TEXT'], ['assinado_upload_id', 'TEXT'], ['origem', "TEXT NOT NULL DEFAULT 'mary'"]]) {
    if (!cols.includes(c)) db.exec(`ALTER TABLE documentos ADD COLUMN ${c} ${def}`);
  }

  const ficha = userId => db.prepare('SELECT * FROM fichas WHERE user_id = ?').get(userId) || null;
  const empresa = () => { const r = db.prepare("SELECT valor FROM configuracoes WHERE chave = 'empresa'").get(); return r ? JSON.parse(r.valor) : {}; };
  const projectsOf = clienteId => db.prepare('SELECT id, title, data FROM projects WHERE client_id = ? AND sample = 0').all(clienteId).map(r => ({ id: r.id, title: r.title, d: JSON.parse(r.data) }));
  const servicosOf = clienteId => [...new Set(projectsOf(clienteId).flatMap(p => p.d.services || []))];
  const fichaCompleta = f => Boolean(f && f.nome && f.documento && f.endereco && f.cidade && f.email && (f.tipo === 'pf' || f.representante));

  function salvarFicha(userId, b, porAdmin) {
    const atual = ficha(userId) || {};
    // O cliente atualiza contatos e endereço; nome, documento e tipo ficam com a MA RY depois do contrato.
    const temContrato = db.prepare("SELECT 1 FROM documentos WHERE cliente_id = ? AND chave = 'contrato' AND estado IN ('aguardando_assinatura','assinado_cliente','assinado')").get(userId);
    const livres = ['endereco', 'cidade', 'uf', 'cep', 'email', 'telefone', 'representante', 'representante_cpf', 'email_faturamento'];
    const campos = porAdmin || !temContrato ? ['tipo', 'nome', 'documento', ...livres] : livres;
    const n = { ...{ tipo: 'pj', nome: '', documento: '', endereco: '', cidade: '', uf: '', cep: '', email: '', telefone: '', representante: '', representante_cpf: '', email_faturamento: '' }, ...atual };
    for (const c of campos) if (b[c] !== undefined) n[c] = str(b[c], c === 'endereco' ? 240 : 140);
    n.tipo = n.tipo === 'pf' ? 'pf' : 'pj';
    if (n.documento && ![11, 14].includes(onlyDigits(n.documento).length)) fail(400, 'CPF deve ter 11 dígitos e CNPJ, 14.');
    if (n.uf) n.uf = n.uf.toUpperCase().slice(0, 2);
    db.prepare(`INSERT INTO fichas (user_id, tipo, nome, documento, endereco, cidade, uf, cep, email, telefone, representante, representante_cpf, email_faturamento, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET tipo=excluded.tipo, nome=excluded.nome, documento=excluded.documento, endereco=excluded.endereco, cidade=excluded.cidade, uf=excluded.uf, cep=excluded.cep, email=excluded.email, telefone=excluded.telefone, representante=excluded.representante, representante_cpf=excluded.representante_cpf, email_faturamento=excluded.email_faturamento, atualizado=excluded.atualizado`)
      .run(userId, n.tipo, n.nome, n.documento, n.endereco, n.cidade, n.uf, n.cep, n.email, n.telefone, n.representante, n.representante_cpf, n.email_faturamento, now());
    audit(db, null, porAdmin ? 'ficha_atualizada_admin' : 'ficha_atualizada_cliente', userId);
  }

  // ---------- Contrato a partir do modelo ----------
  function gerarContrato(clienteId, modelo, p) {
    const file = path.join(contratosDir, 'modelos', modelo === 'solucoes' ? 'solucoes.html' : 'social-media.html');
    const tpl = fs.readFileSync(file, 'utf8');
    const f = ficha(clienteId) || {}, e = empresa();
    const docLabel = (doc, tipo) => { const dg = onlyDigits(doc); return dg ? (tipo === 'pf' || dg.length === 11 ? 'CPF nº ' : 'CNPJ nº ') + doc : ''; };
    const endereco = x => [x.endereco, x.cidade && x.uf ? `${x.cidade}/${x.uf}` : x.cidade, x.cep ? 'CEP ' + x.cep : ''].filter(Boolean).join(', ');
    const lista = t => { const items = String(t || '').split('\n').map(s => s.trim()).filter(Boolean); return items.length ? '<ol>' + items.map(i => `<li>${esc(i)}</li>`).join('') + '</ol>' : ''; };
    const valor = p.valor !== undefined && p.valor !== '' ? toCents(p.valor) : null;
    const v = {
      'contratada.nome': e.nome, 'contratada.documento': docLabel(e.documento, e.tipo), 'contratada.endereco': endereco(e), 'contratada.email': e.email,
      'contratante.nome': f.nome, 'contratante.documento': docLabel(f.documento, f.tipo), 'contratante.endereco': endereco(f), 'contratante.email': f.email, 'contratante.telefone': f.telefone,
      'contrato.valor': valor !== null ? brl(valor) : '', 'contrato.valor_extenso': valor !== null ? porExtenso(valor) : '',
      'contrato.dia_vencimento': p.dia_vencimento, 'contrato.forma_pagamento': p.forma_pagamento || 'Pix', 'contrato.condicoes_pagamento': p.condicoes_pagamento,
      'contrato.inicio': fmtData(p.inicio), 'contrato.prazo_meses': p.prazo_meses, 'contrato.revisoes': p.revisoes ?? '2', 'contrato.prazo_aprovacao_dias': p.prazo_aprovacao_dias || '2',
      'contrato.aviso_previo_dias': p.aviso_previo_dias || '30', 'contrato.prazo_entrega': p.prazo_entrega, 'contrato.garantia_dias': p.garantia_dias || '90',
      'contrato.foro': p.foro || e.cidade, 'contrato.cidade': p.cidade || e.cidade, 'contrato.data': fmtData(new Date().toISOString().slice(0, 10)),
    };
    const html = tpl
      .replace('{{contrato.escopo}}', () => lista(p.escopo) || '<p class="preencher">[PREENCHER: escopo contratado]</p>')
      .replace('{{contrato.nao_incluso}}', () => lista(p.nao_incluso) || '<ol><li>Verba de anúncios pagos, produção audiovisual externa, impressão, domínio, hospedagem e licenças de terceiros.</li></ol>')
      .replace('{{contratante.representacao}}', () => f.tipo === 'pj' && f.representante ? `, neste ato representada por ${esc(f.representante)}${f.representante_cpf ? ', CPF nº ' + esc(f.representante_cpf) : ''}` : f.tipo === 'pj' ? ', neste ato representada por <span class="preencher">[PREENCHER: representante legal]</span>' : '')
      .replace(/\{\{([a-z_.]+)\}\}/g, (_, k) => { const val = v[k]; return val !== undefined && val !== null && String(val).trim() !== '' ? esc(val) : `<span class="preencher">[PREENCHER: ${esc(k.split('.').pop().replace(/_/g, ' '))}]</span>`; });
    const faltando = (html.match(/\[PREENCHER: [^\]]+\]/g) || []).map(s => s.slice(12, -1));
    return { html, faltando: [...new Set(faltando)], valor };
  }

  // ---------- Arquivo (pastas) do cliente ----------
  function arquivo(clienteId, comoAdmin) {
    const docs = db.prepare(`SELECT id, projeto_id, tipo, titulo, visibilidade, versao, enviado_em, visualizado_em, confirmado_em, substituido, pasta, chave, estado, assinado_upload_id, upload_id, conteudo_html IS NOT NULL AS gerado
      FROM documentos WHERE cliente_id = ? ${comoAdmin ? '' : "AND visibilidade != 'privado' AND estado != 'em_elaboracao'"} ORDER BY enviado_em DESC`).all(clienteId);
    const itens = Object.fromEntries(PASTA_IDS.map(id => [id, []]));
    for (const d of docs) itens[PASTA_IDS.includes(d.pasta) ? d.pasta : '02'].push({ fonte: 'documento', id: d.id, titulo: d.titulo, estado: ESTADOS[d.estado] || d.estado, versao: d.versao, substituido: Boolean(d.substituido), data: d.enviado_em, pedeConfirmacao: d.visibilidade === 'confirmacao' && !d.confirmado_em, gerado: Boolean(d.gerado), assinado: Boolean(d.assinado_upload_id), interno: d.visibilidade === 'privado' });
    const f = ficha(clienteId);
    if (f) itens['01'].push({ fonte: 'ficha', id: 'ficha', titulo: 'Ficha cadastral', estado: fichaCompleta(f) ? 'Completa' : 'Incompleta', data: f.atualizado });
    for (const p of projectsOf(clienteId)) {
      if (p.d.submitted || Object.keys(p.d.answers || {}).length) itens['03'].push({ fonte: 'briefing', id: p.id, titulo: 'Briefing · ' + p.title, estado: p.d.submitted ? 'Enviado' : 'Rascunho', data: null });
      if (p.d.alignment) itens['04'].push({ fonte: 'alinhamento', id: p.id, titulo: 'Alinhamento · ' + p.title, estado: p.d.confirmed ? 'Confirmado' : 'Aguardando confirmação', data: null });
      for (const file of p.d.files) {
        if (!comoAdmin && file.delivery && file.workflow && !file.workflow.approvedAt) continue;
        // O que o cliente não aprovou vai para a Lixeira dele (a MA RY continua vendo para fazer o ajuste).
        if (!comoAdmin && file.delivery && file.status === 'Ajuste solicitado' && !file.lixeiraCliente?.restaurado) continue;
        const base = { fonte: 'arquivo', projeto: p.id, id: file.id, titulo: file.name, data: file.at, link: file.link || null };
        if (!file.delivery) itens['05'].push({ ...base, estado: file.category === 'logo' ? 'Logo' : file.link ? 'Link' : 'Material do cliente' });
        else if (['Aprovado', 'Destaque'].includes(file.status) && !file.superseded) itens['11'].push({ ...base, estado: 'Aprovado · v' + (file.version || 1) });
        else itens['07'].push({ ...base, estado: (file.status || 'Em revisão') + ' · v' + (file.version || 1) + (file.extraRevision ? ' · fora do escopo' : '') + (file.superseded ? ' · substituída' : '') });
      }
      for (const r of p.d.requests) itens['10'].push({ fonte: 'solicitacao', id: r.id, projeto: p.id, titulo: r.title, estado: r.status, data: r.at });
    }
    for (const l of db.prepare("SELECT id, descricao, valor, vencimento, pago_em, comprovante_id FROM fin_lancamentos WHERE tipo = 'receber' AND cliente_id = ? ORDER BY vencimento DESC LIMIT 60").all(clienteId))
      itens['09'].push({ fonte: 'financeiro', id: l.id, titulo: l.descricao + ' · ' + brl(l.valor), estado: l.pago_em ? 'Pago' : l.vencimento < new Date().toISOString().slice(0, 10) ? 'Vencido' : 'Pendente', data: l.vencimento, comprovante: Boolean(l.comprovante_id), pagar: l.pago_em ? null : linkAsaasDe(db, l.id) });
    return PASTAS.map(p => ({ ...p, itens: itens[p.id] }));
  }

  // ---------- Pendências ----------
  function pendencias(clienteId, comoAdmin) {
    const out = []; const add = (quem, titulo, janela, pasta) => out.push({ quem, titulo, janela, pasta });
    const f = ficha(clienteId);
    if (!fichaCompleta(f)) add('cliente', 'Completar a ficha cadastral', 'arquivo', '01');
    const docs = db.prepare("SELECT * FROM documentos WHERE cliente_id = ? AND substituido = 0").all(clienteId);
    const has = chave => docs.some(d => d.chave === chave && d.estado !== 'em_elaboracao');
    for (const d of docs) {
      if (d.estado === 'aguardando_assinatura') add('cliente', `Assinar no gov.br e enviar: ${d.titulo}`, 'arquivo', d.pasta);
      else if (d.visibilidade === 'confirmacao' && !d.confirmado_em && d.estado !== 'em_elaboracao') add('cliente', `Confirmar recebimento: ${d.titulo}`, 'arquivo', d.pasta);
      if (comoAdmin && d.estado === 'assinado_cliente') add('mary', `Conferir assinatura e assinar: ${d.titulo}`, 'contratos', d.pasta);
      if (comoAdmin && d.estado === 'em_elaboracao') add('mary', `Finalizar e enviar: ${d.titulo}`, 'contratos', d.pasta);
    }
    for (const p of projectsOf(clienteId)) {
      if (!p.d.submitted) add('cliente', 'Enviar o briefing · ' + p.title, 'briefing', '03');
      if (p.d.alignment && !p.d.confirmed) add('cliente', 'Confirmar o alinhamento · ' + p.title, 'overview', '04');
      const aguardando = p.d.files.filter(x => x.delivery && x.workflow?.approvedAt && !x.status && !x.superseded);
      if (aguardando.length) add('cliente', `Aprovar ${aguardando.length} entrega(s) · ${p.title}`, 'aprovacoes', '07');
      if (comoAdmin) {
        const internas = p.d.files.filter(x => x.delivery && x.workflow && !x.workflow.approvedAt && !x.superseded);
        if (internas.length) add('mary', `Revisar e liberar ${internas.length} entrega(s) · ${p.title}`, 'projects', '07');
        const ajustes = p.d.files.filter(x => x.status === 'Ajuste solicitado' && !p.d.files.some(n => n.previous === x.id));
        if (ajustes.length) add('mary', `Enviar nova versão de ${ajustes.length} entrega(s) com ajuste · ${p.title}`, 'projects', '07');
      }
      if (!p.d.files.some(x => !x.delivery) && (p.d.services || []).some(i => [0, 1, 2].includes(i))) add('cliente', 'Enviar logo e materiais da marca · ' + p.title, 'materiais', '05');
    }
    for (const a of db.prepare("SELECT * FROM acessos WHERE cliente_id = ? AND estado IN ('pendente','aguardando_autorizacao','acesso_insuficiente')").all(clienteId))
      add('cliente', `${a.estado === 'acesso_insuficiente' ? 'Ajustar permissão' : 'Autorizar acesso'}: ${a.plataforma}`, 'acessos', 'acessos');
    if (comoAdmin) {
      for (const d of esperados(servicosOf(clienteId)).filter(d => d.quem === 'mary' && d.quando === 'sempre' && d.chave !== 'encerramento'))
        if (!has(d.chave)) add('mary', `Produzir: ${d.nome}`, 'contratos', d.pasta);
      for (const l of db.prepare("SELECT descricao FROM fin_lancamentos WHERE tipo = 'receber' AND cliente_id = ? AND pago_em IS NULL AND vencimento < ?").all(clienteId, new Date().toISOString().slice(0, 10)))
        add('mary', 'Pagamento vencido: ' + l.descricao, 'financeiro', '09');
    }
    return out;
  }

  function buscar(clienteId, termo, comoAdmin) {
    const q = str(termo, 80).toLowerCase(); if (q.length < 2) return [];
    return arquivo(clienteId, comoAdmin).flatMap(p => p.itens.filter(i => (i.titulo + ' ' + (i.estado || '')).toLowerCase().includes(q)).map(i => ({ ...i, pasta: p.id, pastaNome: p.nome })));
  }

  // ---------- Rotas ----------
  async function handle(ctx, route, id, sub) {
    const { req, res, user, url, method } = ctx;
    const ok = data => sendJson(res, 200, data);
    const needUser = () => { if (!user) fail(401, 'Sua sessão terminou. Entre novamente.'); };
    const needAdmin = () => { needUser(); if (user.role !== 'admin') fail(403, 'Acesso restrito à MA RY.'); };
    const isAdmin = user?.role === 'admin';
    // Cliente alvo: o próprio cliente, ou o escolhido pela administração.
    const alvo = () => {
      if (!isAdmin) return user.id;
      const c = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(url.searchParams.get('cliente') || ''));
      if (!c) fail(400, 'Escolha o cliente.'); return c.id;
    };

    if (route === 'empresa') {
      needAdmin();
      if (method === 'GET') return ok(empresa());
      const b = await readBody(req); const e = {};
      for (const k of ['tipo', 'nome', 'documento', 'endereco', 'cidade', 'uf', 'cep', 'email']) e[k] = str(b[k], k === 'endereco' ? 240 : 140);
      if (e.documento && ![11, 14].includes(onlyDigits(e.documento).length)) fail(400, 'CPF deve ter 11 dígitos e CNPJ, 14.');
      db.prepare("INSERT INTO configuracoes (chave, valor) VALUES ('empresa', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").run(JSON.stringify(e));
      audit(db, user.id, 'empresa_atualizada'); return ok({ ok: true });
    }
    if (route === 'clientes') {
      needAdmin();
      if (method === 'GET' && !id) return ok({ items: db.prepare("SELECT u.id, u.email, u.name, u.password_hash IS NOT NULL AS ativou, f.nome, f.documento, f.ativo FROM users u LEFT JOIN fichas f ON f.user_id = u.id WHERE u.role = 'client' ORDER BY COALESCE(f.nome, u.email)").all().map(c => ({ ...c, pendencias: pendencias(c.id, true).length })) });
      if (sub === 'ativo' && method === 'POST') { const b = await readBody(req); const at = b.ativo ? 1 : 0; if (!ficha(id)) salvarFicha(id, {}, true); db.prepare('UPDATE fichas SET ativo = ? WHERE user_id = ?').run(at, id); if (!at) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id); audit(db, user.id, at ? 'cliente_ativado' : 'cliente_desativado', id); return ok({ ok: true }); }
    }
    if (route === 'ficha') {
      needUser();
      const cid = alvo();
      if (method === 'GET') return ok({ ficha: ficha(cid), completa: fichaCompleta(ficha(cid)) });
      salvarFicha(cid, await readBody(req), isAdmin);
      if (!isAdmin) negocios?.notifyAdmins({ titulo: 'Ficha cadastral atualizada pelo cliente', texto: user.email, janela: 'clientes' });
      return ok({ ok: true });
    }
    if (route === 'arquivo') {
      needUser(); const cid = alvo();
      if (id === 'busca') return ok({ items: buscar(cid, url.searchParams.get('q'), isAdmin) });
      return ok({ pastas: arquivo(cid, isAdmin), pendencias: pendencias(cid, isAdmin), esperados: isAdmin ? esperados(servicosOf(cid)) : undefined });
    }
    if (route === 'pendencias') {
      needUser();
      if (isAdmin && !url.searchParams.get('cliente')) return ok({ items: db.prepare("SELECT u.id, u.email, f.nome FROM users u LEFT JOIN fichas f ON f.user_id = u.id WHERE u.role = 'client' AND COALESCE(f.ativo, 1) = 1").all().map(c => ({ cliente: c.nome || c.email, cliente_id: c.id, itens: pendencias(c.id, true) })).filter(c => c.itens.length) });
      return ok({ items: pendencias(alvo(), isAdmin) });
    }
    if (route === 'acessos') {
      needUser(); const cid = alvo();
      if (method === 'GET') {
        const items = db.prepare('SELECT * FROM acessos WHERE cliente_id = ? ORDER BY plataforma').all(cid);
        const sugestoes = [...new Set(servicosOf(cid).map(i => SERVICO_POR_INDICE[i]))].flatMap(s => PLATAFORMAS_SUGERIDAS[s] || []).filter(([pl]) => !items.some(i => i.plataforma === pl));
        return ok({ items, estados: ACESSO_ESTADOS, sugestoes });
      }
      const b = await readBody(req);
      if (Object.keys(b).some(k => /senha|password|token|secret|chave/i.test(k))) fail(400, 'Não envie senhas, tokens ou chaves. Use convites e permissões oficiais.');
      const estado = ACESSO_ESTADOS[b.estado] ? b.estado : 'pendente';
      if (!isAdmin && ['conectado'].includes(estado)) fail(403, 'Quem confirma a conexão é a MA RY, depois de verificar o acesso.');
      let link = str(b.link, 300); if (link && !/^https?:\/\//i.test(link)) fail(400, 'Use um link http ou https.');
      if (id && sub === 'excluir') { if (!db.prepare('SELECT 1 FROM acessos WHERE id = ? AND cliente_id = ?').get(id, cid)) fail(404, 'Conta não encontrada.'); ctx.lixeira.mover({ tipo: 'acesso', titulo: r => r.plataforma + (r.identificador ? ' · ' + r.identificador : ''), tabela: 'acessos', id, donoId: user.role === 'admin' ? null : user.id, por: user.id }); return ok({ ok: true }); }
      if (id) {
        const a = db.prepare('SELECT * FROM acessos WHERE id = ? AND cliente_id = ?').get(id, cid); if (!a) fail(404, 'Acesso não encontrado.');
        db.prepare('UPDATE acessos SET identificador = ?, link = ?, finalidade = ?, estado = ?, observacao = ?, atualizado = ? WHERE id = ?').run(str(b.identificador ?? a.identificador, 140), link || a.link, str(b.finalidade ?? a.finalidade, 240), estado, str(b.observacao ?? a.observacao, 500), now(), a.id);
      } else {
        const pl = str(b.plataforma, 80); if (!pl) fail(400, 'Informe a plataforma.');
        db.prepare('INSERT INTO acessos (id, cliente_id, plataforma, identificador, link, finalidade, estado, observacao, atualizado) VALUES (?,?,?,?,?,?,?,?,?)').run(newId(), cid, pl, str(b.identificador, 140), link, str(b.finalidade, 240), estado, str(b.observacao, 500), now());
      }
      if (!isAdmin) negocios?.notifyAdmins({ titulo: 'Contas e Integrações atualizadas', texto: user.email, janela: 'clientes' });
      audit(db, user.id, 'acesso_atualizado', cid); return ok({ ok: true });
    }
    if (route === 'contratos') {
      needAdmin();
      if (id === 'previa' && method === 'POST') { const b = await readBody(req); const c = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id || '')); if (!c) fail(400, 'Escolha o cliente.'); const g = gerarContrato(c.id, b.modelo, b); return ok({ html: g.html, faltando: g.faltando }); }
      if (id === 'gerar' && method === 'POST') {
        const b = await readBody(req);
        const c = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id || '')); if (!c) fail(400, 'Escolha o cliente.');
        const g = gerarContrato(c.id, b.modelo, b);
        const projeto = b.projeto_id ? db.prepare('SELECT id FROM projects WHERE id = ? AND client_id = ?').get(b.projeto_id, c.id) : null;
        const anterior = db.prepare("SELECT * FROM documentos WHERE cliente_id = ? AND chave = 'contrato' AND substituido = 0 ORDER BY enviado_em DESC").get(c.id);
        const docId = newId();
        db.prepare(`INSERT INTO documentos (id, cliente_id, projeto_id, tipo, titulo, visibilidade, versao, anterior_id, upload_id, enviado_em, pasta, chave, estado, conteudo_html, origem)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(docId, c.id, projeto?.id || null, 'contrato', str(b.titulo, 160) || (b.modelo === 'solucoes' ? 'Contrato de soluções digitais' : 'Contrato de gestão de redes sociais'), 'confirmacao', anterior ? anterior.versao + 1 : 1, anterior?.id || null, '', now(), '02', 'contrato', 'em_elaboracao', g.html, 'mary');
        if (anterior) db.prepare('UPDATE documentos SET substituido = 1 WHERE id = ?').run(anterior.id);
        audit(db, user.id, 'contrato_gerado', docId);
        return ok({ id: docId, faltando: g.faltando });
      }
      if (id && sub === 'enviar' && method === 'POST') {
        const d = db.prepare("SELECT * FROM documentos WHERE id = ? AND chave = 'contrato'").get(id); if (!d) fail(404, 'Contrato não encontrado.');
        if (d.conteudo_html && /\[PREENCHER:/.test(d.conteudo_html)) fail(409, 'Ainda há campos [PREENCHER] no contrato. Complete a ficha, os dados da MA RY ou os parâmetros e gere de novo.');
        db.prepare("UPDATE documentos SET estado = 'aguardando_assinatura', enviado_em = ? WHERE id = ?").run(now(), d.id);
        negocios?.notify(d.cliente_id, { titulo: 'Seu contrato está pronto para assinar', texto: 'Baixe o PDF, assine pelo gov.br e envie de volta na pasta Contratos.', janela: 'arquivo' });
        audit(db, user.id, 'contrato_enviado', d.id); return ok({ ok: true });
      }
      if (id && sub === 'assinado-final' && method === 'POST') {
        const d = db.prepare("SELECT * FROM documentos WHERE id = ? AND chave = 'contrato'").get(id); if (!d) fail(404, 'Contrato não encontrado.');
        const b = await readBody(req, 11 * MB); if (!b.multipart) fail(400, 'Envie o PDF assinado.');
        const up = saveUpload(db, dataDir, { kind: 'documento', owner: d.cliente_id, file: b.files.arquivo, allowed: ['application/pdf'], maxBytes: 10 * MB });
        db.prepare("UPDATE documentos SET assinado_upload_id = ?, estado = 'assinado' WHERE id = ?").run(up.id, d.id);
        negocios?.notify(d.cliente_id, { titulo: 'Contrato assinado pelas duas partes', texto: d.titulo, janela: 'arquivo' });
        audit(db, user.id, 'contrato_assinado_final', d.id); return ok({ ok: true });
      }
    }
    if (route === 'documentos' && id && sub === 'imprimir') {
      needUser();
      const d = db.prepare('SELECT * FROM documentos WHERE id = ?').get(id);
      if (!d || !d.conteudo_html || (!isAdmin && (d.cliente_id !== user.id || d.estado === 'em_elaboracao'))) fail(404, 'Documento não encontrado.');
      if (!isAdmin && !d.visualizado_em) db.prepare('UPDATE documentos SET visualizado_em = ? WHERE id = ?').run(now(), d.id);
      sendHtml(res, 200, `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.titulo)}</title><link rel="stylesheet" href="/assets/contrato.css"><body class="contrato"><div class="contrato-barra no-print"><button onclick="print()">Salvar em PDF / imprimir</button><span>Para assinar: salve em PDF, assine em gov.br/assinatura e envie o arquivo assinado na Área do Cliente.</span></div><main class="contrato-folha">${d.conteudo_html}</main></body></html>`);
      return true;
    }
    if (route === 'documentos' && id && sub === 'assinado' && method === 'POST') {
      needUser();
      const d = db.prepare('SELECT * FROM documentos WHERE id = ?').get(id);
      if (!d || isAdmin || d.cliente_id !== user.id || d.estado !== 'aguardando_assinatura') fail(404, 'Contrato não disponível para assinatura.');
      const b = await readBody(req, 11 * MB); if (!b.multipart) fail(400, 'Envie o PDF assinado.');
      const up = saveUpload(db, dataDir, { kind: 'documento', owner: user.id, file: b.files.arquivo, allowed: ['application/pdf'], maxBytes: 10 * MB });
      db.prepare("UPDATE documentos SET assinado_upload_id = ?, estado = 'assinado_cliente', confirmado_em = COALESCE(confirmado_em, ?) WHERE id = ?").run(up.id, now(), d.id);
      negocios?.notifyAdmins({ titulo: 'Contrato assinado pelo cliente', texto: d.titulo + ' · ' + user.email, janela: 'contratos' });
      coord?.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'contrato_assinado', titulo: 'Conferir assinatura gov.br e assinar: ' + d.titulo, descricao: 'Valide em validar.iti.gov.br antes de assinar.', prioridade: 'alta', clienteId: user.id });
      audit(db, user.id, 'contrato_assinado_cliente', d.id); return ok({ ok: true });
    }
    if (route === 'documentos' && id && sub === 'arquivo-assinado') {
      needUser();
      const d = db.prepare('SELECT * FROM documentos WHERE id = ?').get(id);
      if (!d || !d.assinado_upload_id || (!isAdmin && d.cliente_id !== user.id)) fail(404, 'Arquivo não encontrado.');
      const row = db.prepare('SELECT * FROM uploads WHERE id = ?').get(d.assinado_upload_id);
      return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
    }
    if (route === 'internos') {
      needAdmin();
      if (method === 'GET') return ok({ tipos: INTERNOS, items: db.prepare('SELECT d.*, u.email FROM docs_internos d LEFT JOIN users u ON u.id = d.cliente_id ORDER BY d.criado DESC LIMIT 200').all() });
      const b = await readBody(req);
      if (id && sub === 'excluir') { ctx.lixeira.mover({ tipo: 'interno', titulo: r => r.titulo, tabela: 'docs_internos', id, por: user.id }); return ok({ ok: true }); }
      if (!INTERNOS[b.tipo]) fail(400, 'Tipo inválido.');
      db.prepare('INSERT INTO docs_internos (id, cliente_id, tipo, titulo, conteudo, criado) VALUES (?,?,?,?,?,?)').run(newId(), str(b.cliente_id, 60) || null, b.tipo, str(b.titulo, 160) || INTERNOS[b.tipo].nome, str(b.conteudo, 10000), now());
      audit(db, user.id, 'doc_interno_criado', b.tipo); return ok({ ok: true });
    }
    return false;
  }

  return { handle, arquivo, pendencias, buscar, ficha, fichaCompleta, gerarContrato, empresa, servicosOf, internosPara: agente => db.prepare('SELECT tipo, titulo, conteudo, criado FROM docs_internos ORDER BY criado DESC LIMIT 50').all().filter(d => INTERNOS[d.tipo]?.acesso.includes(agente)) };
}
