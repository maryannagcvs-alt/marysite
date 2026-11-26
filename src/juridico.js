// Central Jurídica e Contratual da MA RY.
// Biblioteca de modelos (estados, versões e histórico), geração de documentos a partir da ficha do cliente e do CRM,
// assinatura de contratos (tipo A, sempre com evidência), aceites de termos (tipo B, por caixa nunca pré-marcada),
// autorização de portfólio, registro imutável de aceites e ligação do contrato assinado com a operação.
// Só acrescenta: tabelas novas com CREATE TABLE IF NOT EXISTS; não altera dados das tabelas existentes,
// exceto ao aplicar à operação um contrato assinado (regras do projeto e recorrência no financeiro).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson, sendHtml, sendFile } from './http.js';
import { saveUpload, uploadPath, MB } from './storage.js';
import { porExtenso } from './arquivo.js';
import { toCents } from './negocios.js';
import { loadProject, saveProject } from './projects.js';

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sha256 = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const fmtData = d => (isDate(d) ? new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');
const fmtHora = iso => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'long', timeStyle: 'medium' });
const brl = cents => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const onlyDigits = v => String(v ?? '').replace(/\D/g, '');
const json = (v, padrao) => { try { return v ? JSON.parse(v) : padrao; } catch { return padrao; } };

export const ESTADOS_MODELO = { rascunho: 'Rascunho', em_revisao_juridica: 'Em revisão jurídica', aprovado: 'Aprovado para uso', arquivado: 'Arquivado' };
const TRANSICOES = { rascunho: ['em_revisao_juridica', 'arquivado'], em_revisao_juridica: ['aprovado', 'rascunho', 'arquivado'], aprovado: ['em_revisao_juridica', 'arquivado'], arquivado: ['rascunho'] };
export const ESTADOS_DOC = {
  rascunho: 'Rascunho (campos pendentes)', pronto: 'Pronto para enviar', aguardando_aceite: 'Aguardando aceite do cliente', respondido: 'Respondido pelo cliente',
  assinatura_pendente: 'Assinatura pendente', assinatura_em_conferencia: 'Arquivo assinado recebido · em conferência pela MA RY', assinado: 'Assinado (evidência registrada)',
  substituido: 'Substituído por nova versão', cancelado: 'Cancelado',
};
export const DECISOES = {
  ciencia: 'Ciência registrada', concordancia: 'Concordância registrada', autorizacao: 'Autorização registrada', solicitacao: 'Solicitação registrada',
  autorizo: 'Autorizo', nao_autorizo: 'Não autorizo', retirada: 'Autorização retirada',
  assinatura_enviada: 'Arquivo assinado enviado pelo cliente', assinatura_registrada: 'Assinatura registrada com evidência', correcao: 'Correção de registro',
};
const CLASSES = { necessaria: 'Legalmente necessária', recomendada: 'Comercialmente recomendada', opcional: 'Opcional' };
const OPERACAO = ['posts_mes', 'stories_mes', 'revisoes', 'plano', 'valor', 'dia_vencimento', 'inicio', 'prazo_meses'];
const VAZIO_PERMITIDO = ['contratante.representacao'];
const ENVIADOS = ['aguardando_aceite', 'respondido', 'assinatura_pendente', 'assinatura_em_conferencia', 'assinado', 'substituido'];

/** Separa o cabeçalho JSON (entre linhas ---) do corpo da minuta. */
export function lerModelo(texto) {
  const m = /^﻿?---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n/.exec(texto);
  if (!m) return null;
  return { meta: JSON.parse(m[1]), corpo: texto.slice(m[0].length) };
}

/** Troca {{bloco:nome}} pelo texto de blocos/nome.md. */
export function expandirBlocos(corpo, dirBlocos, prof = 0) {
  return corpo.replace(/\{\{bloco:([a-z0-9-]+)\}\}/g, (_, nome) => {
    if (prof > 3) throw new Error('Blocos aninhados demais: ' + nome);
    const f = path.join(dirBlocos, nome + '.md');
    if (!fs.existsSync(f)) throw new Error('Bloco não encontrado: ' + nome);
    return expandirBlocos(fs.readFileSync(f, 'utf8').trim(), dirBlocos, prof + 1);
  });
}

/** Valores padrão escritos no texto: {{campo|padrão}}. */
export function padroesDoTexto(fonte) {
  const out = {};
  for (const m of fonte.matchAll(/\{\{([a-z_]+\.[a-z_]+)(?:\|([^}]*))?\}\}/g)) if (!(m[1] in out) || m[2] !== undefined) out[m[1]] = m[2] ?? out[m[1]] ?? null;
  return out;
}

/** Cláusulas opcionais do texto ([opcional:chave] Título). */
export function opcionaisDoTexto(fonte) {
  return [...fonte.matchAll(/^## \[opcional:([a-z0-9_]+)\] (.+)$/gm)].map(m => ({ chave: m[1], titulo: m[2].trim() }));
}

const formatarValor = v => {
  const itens = String(v).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  return itens.length > 1 ? `<span class="lista">${itens.map((x, i) => `<span>${i + 1}) ${esc(x)}</span>`).join('')}</span>` : esc(itens[0] ?? String(v).trim());
};

/** Converte a minuta (já com os blocos) em HTML numerado, preenchendo os campos. Campo vazio vira [PREENCHER]. */
export function renderizar(fonte, valores = {}, { omitir = [], rotulos = {} } = {}) {
  const pendentes = new Set();
  const ph = txt => txt.replace(/\{\{([a-z_]+\.[a-z_]+)(?:\|([^}]*))?\}\}/g, (_, k, def) => {
    const v = valores[k];
    const vazio = v === undefined || v === null || (String(v).trim() === '' && !VAZIO_PERMITIDO.includes(k));
    if (!vazio) return formatarValor(v);
    if (def !== undefined) return def;
    pendentes.add(k);
    return `<span class="preencher">[PREENCHER: ${esc(rotulos[k] || k)}]</span>`;
  });
  const inline = s => ph(esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'));
  const out = []; let n = 0, m = 0, dentro = false, pular = false, olAberto = false;
  const fecharOl = () => { if (olAberto) { out.push('</ol>'); olAberto = false; } };
  const fecharSec = () => { fecharOl(); if (dentro) { out.push('</section>'); dentro = false; } };
  for (const raw of String(fonte).split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    const sec = /^## \[(necessaria|recomendada|opcional)(?::([a-z0-9_]+))?\] (.+)$/.exec(line);
    if (sec) {
      fecharSec();
      const [, classe, chave, titulo] = sec;
      pular = classe === 'opcional' && omitir.includes(chave);
      if (pular) continue;
      n++; m = 0; dentro = true;
      out.push(`<section class="clausula" data-classe="${classe}"${chave ? ` data-chave="${chave}"` : ''}><h2>CLÁUSULA ${n} — ${esc(titulo.toUpperCase())} <span class="classe-clausula">${CLASSES[classe]}</span></h2>`);
      continue;
    }
    if (pular) continue;
    if (/^# /.test(line)) { fecharSec(); out.push(`<h1>${inline(line.slice(2))}</h1>`); continue; }
    if (/^ {2}- /.test(line)) { if (!olAberto) { out.push('<ol type="a" class="alineas">'); olAberto = true; } out.push(`<li>${inline(line.slice(4))}</li>`); continue; }
    fecharOl();
    if (/^- /.test(line)) { m++; out.push(`<p class="item">${dentro ? `<span class="num">${n}.${m}.</span> ` : ''}${inline(line.slice(2))}</p>`); continue; }
    if (line === '{{assinaturas}}') { out.push(ph('<div class="assinaturas"><div><span class="linha"></span><strong>{{contratada.nome}}</strong><small>CONTRATADA</small></div><div><span class="linha"></span><strong>{{contratante.nome}}</strong><small>CONTRATANTE</small></div></div>')); continue; }
    if (line === '{{aceite}}') { out.push('<div class="aceite-eletronico"><strong>Aceite eletrônico.</strong> Este documento é aceito na Área do Cliente da MA RY por caixa de seleção própria, que nunca vem marcada. O registro do aceite (usuário, data, hora, versão e cópia integral deste texto) fica disponível ao(à) CLIENTE em "Documentos e Autorizações".</div>'); continue; }
    if (line === '{{local_data}}') { out.push(`<p class="contrato-data">${ph('{{contrato.cidade}}, {{contrato.data}}.')}</p>`); continue; }
    if (!line.trim()) continue;
    out.push(`<p class="livre">${inline(line)}</p>`);
  }
  fecharSec();
  return { html: out.join('\n'), pendentes: [...pendentes] };
}

export function createJuridico({ db, dataDir, contratosDir, arquivo, negocios, coord }) {
  const dir = path.join(contratosDir, 'biblioteca'), blocos = path.join(dir, 'blocos');
  db.exec(`
    CREATE TABLE IF NOT EXISTS jur_modelos (
      id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, nome TEXT NOT NULL, categoria TEXT NOT NULL, tipo TEXT NOT NULL CHECK (tipo IN ('A','B')),
      declaracao TEXT, descricao TEXT NOT NULL DEFAULT '', estado TEXT NOT NULL, versao_atual TEXT NOT NULL, versao_atual_id TEXT NOT NULL,
      criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jur_modelo_versoes (
      id TEXT PRIMARY KEY, modelo_id TEXT NOT NULL, versao TEXT NOT NULL, fonte TEXT NOT NULL, hash TEXT NOT NULL, meta TEXT NOT NULL,
      material INTEGER NOT NULL DEFAULT 1, nota TEXT NOT NULL DEFAULT '', criado TEXT NOT NULL, criado_por TEXT, UNIQUE (modelo_id, versao));
    CREATE TABLE IF NOT EXISTS jur_historico (
      id TEXT PRIMARY KEY, modelo_id TEXT NOT NULL, evento TEXT NOT NULL, de TEXT, para TEXT, versao TEXT, nota TEXT NOT NULL DEFAULT '', por TEXT, em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jur_documentos (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL, modelo_id TEXT NOT NULL, versao_id TEXT NOT NULL, versao TEXT NOT NULL, tipo TEXT NOT NULL,
      titulo TEXT NOT NULL, html TEXT NOT NULL, hash TEXT NOT NULL, parametros TEXT NOT NULL DEFAULT '{}', omitidas TEXT NOT NULL DEFAULT '[]',
      pendentes TEXT NOT NULL DEFAULT '[]', operacao TEXT, estado TEXT NOT NULL, projeto_id TEXT, referencia_id TEXT, anterior_id TEXT,
      criado TEXT NOT NULL, criado_por TEXT, enviado_em TEXT, assinatura_upload_id TEXT, assinatura_cliente_em TEXT,
      assinatura_registrada_em TEXT, assinatura_registrada_por TEXT, assinatura_evidencia TEXT, aplicado_em TEXT, aplicado_info TEXT);
    CREATE TABLE IF NOT EXISTS jur_eventos (
      id TEXT PRIMARY KEY, documento_id TEXT NOT NULL, cliente_id TEXT NOT NULL, user_id TEXT, user_email TEXT, papel TEXT NOT NULL,
      modelo_slug TEXT NOT NULL, titulo TEXT NOT NULL, versao TEXT NOT NULL, hash_texto TEXT NOT NULL, texto TEXT NOT NULL,
      decisao TEXT NOT NULL, declaracao TEXT NOT NULL, detalhes TEXT NOT NULL DEFAULT '{}', corrige_id TEXT, ip TEXT, user_agent TEXT,
      em TEXT NOT NULL, anterior_hash TEXT, hash_evento TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jur_obrigacoes (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL, projeto_id TEXT NOT NULL, documento_id TEXT NOT NULL, chave TEXT NOT NULL,
      valor TEXT NOT NULL, vigente_desde TEXT NOT NULL, criado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS jur_documentos_cliente ON jur_documentos(cliente_id, estado);
    CREATE INDEX IF NOT EXISTS jur_eventos_documento ON jur_eventos(documento_id);
    CREATE INDEX IF NOT EXISTS jur_eventos_cliente ON jur_eventos(cliente_id);
    CREATE INDEX IF NOT EXISTS jur_obrigacoes_projeto ON jur_obrigacoes(projeto_id, chave);
    CREATE TRIGGER IF NOT EXISTS jur_eventos_imutavel_upd BEFORE UPDATE ON jur_eventos BEGIN SELECT RAISE(ABORT, 'Registro de aceite é imutável: registre um evento de correção.'); END;
    CREATE TRIGGER IF NOT EXISTS jur_eventos_imutavel_del BEFORE DELETE ON jur_eventos BEGIN SELECT RAISE(ABORT, 'Registro de aceite é imutável: registre um evento de correção.'); END;
    CREATE TRIGGER IF NOT EXISTS jur_versoes_imutavel_upd BEFORE UPDATE ON jur_modelo_versoes BEGIN SELECT RAISE(ABORT, 'Versão de modelo é imutável: crie uma nova versão.'); END;
    CREATE TRIGGER IF NOT EXISTS jur_versoes_imutavel_del BEFORE DELETE ON jur_modelo_versoes BEGIN SELECT RAISE(ABORT, 'Versão de modelo é imutável.'); END;
  `);

  const campos = json(fs.existsSync(path.join(dir, 'campos.json')) ? fs.readFileSync(path.join(dir, 'campos.json'), 'utf8') : '', {});
  const rotulo = k => campos[k]?.[0] || k.split('.').pop().replace(/_/g, ' ');
  const rotulos = new Proxy({}, { get: (_, k) => rotulo(String(k)) });

  // ---------- modelos ----------
  const modelo = id => db.prepare('SELECT * FROM jur_modelos WHERE id = ? OR slug = ?').get(String(id), String(id));
  const versao = id => db.prepare('SELECT * FROM jur_modelo_versoes WHERE id = ?').get(String(id));
  function historico(modeloId, evento, { de = null, para = null, versao: v = null, nota = '', por = null } = {}) {
    db.prepare('INSERT INTO jur_historico (id, modelo_id, evento, de, para, versao, nota, por, em) VALUES (?,?,?,?,?,?,?,?,?)').run(newId(), modeloId, evento, de, para, v, str(nota, 1000), por, now());
  }
  function inserirVersao(modeloId, v, fonte, meta, material, nota, por) {
    const id = newId();
    db.prepare('INSERT INTO jur_modelo_versoes (id, modelo_id, versao, fonte, hash, meta, material, nota, criado, criado_por) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(id, modeloId, v, fonte, sha256(fonte), JSON.stringify(meta), material ? 1 : 0, str(nota, 1000), now(), por);
    return id;
  }
  function validarMeta(meta) {
    if (!meta?.slug || !/^[a-z0-9-]+$/.test(meta.slug)) throw new Error('Modelo sem slug válido.');
    if (!['A', 'B'].includes(meta.tipo)) throw new Error('Tipo do modelo deve ser A ou B: ' + meta.slug);
    if (meta.tipo === 'B' && !['ciencia', 'concordancia', 'autorizacao', 'solicitacao'].includes(meta.declaracao)) throw new Error('Termo tipo B precisa de declaração: ' + meta.slug);
  }
  /** Coloca na biblioteca os modelos novos da pasta (sempre como "Em revisão jurídica"). Não mexe nos que já existem. */
  function sincronizar() {
    if (!fs.existsSync(dir)) return 0;
    let novos = 0;
    for (const arq of fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
      const lido = lerModelo(fs.readFileSync(path.join(dir, arq), 'utf8')); if (!lido) continue;
      validarMeta(lido.meta);
      if (db.prepare('SELECT 1 FROM jur_modelos WHERE slug = ?').get(lido.meta.slug)) continue;
      const fonte = expandirBlocos(lido.corpo, blocos), id = newId(), t = now(), v = String(lido.meta.versao || '1.0');
      db.prepare('INSERT INTO jur_modelos (id, slug, nome, categoria, tipo, declaracao, descricao, estado, versao_atual, versao_atual_id, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, lido.meta.slug, str(lido.meta.nome, 200), str(lido.meta.categoria, 40) || 'complementar', lido.meta.tipo, lido.meta.declaracao || null, str(lido.meta.descricao, 1000), 'em_revisao_juridica', v, 'pendente', t, t);
      const vid = inserirVersao(id, v, fonte, lido.meta, true, 'Versão inicial da biblioteca de minutas', null);
      db.prepare('UPDATE jur_modelos SET versao_atual_id = ? WHERE id = ?').run(vid, id);
      historico(id, 'criado', { para: 'em_revisao_juridica', versao: v, nota: 'Importado de contratos/biblioteca/' + arq + '. Aguarda revisão jurídica humana.' });
      novos++;
    }
    return novos;
  }
  const metaAtual = m => json(versao(m.versao_atual_id)?.meta, {});
  function proximaVersao(m) {
    const usadas = db.prepare('SELECT versao FROM jur_modelo_versoes WHERE modelo_id = ?').all(m.id).map(r => r.versao);
    let [maior, menor] = String(m.versao_atual).split('.').map(Number); if (!Number.isFinite(menor)) menor = 0;
    let v; do { menor++; v = `${maior}.${menor}`; } while (usadas.includes(v));
    return v;
  }

  // ---------- configurações jurídicas (sábado, encarregado, fornecedores) ----------
  const config = () => json(db.prepare("SELECT valor FROM configuracoes WHERE chave = 'juridico'").get()?.valor, {});

  // ---------- valores para os campos ----------
  const docLabel = (doc, tipo) => { const dg = onlyDigits(doc); return dg ? (tipo === 'pf' || dg.length === 11 ? 'CPF nº ' : 'CNPJ nº ') + doc : ''; };
  const endereco = x => [x.endereco, x.cidade && x.uf ? `${x.cidade}/${x.uf}` : x.cidade, x.cep ? 'CEP ' + x.cep : ''].filter(Boolean).join(', ');
  const cidadeUf = e => (e.cidade ? e.cidade + (e.uf ? '/' + e.uf : '') : '');
  function leadDoCliente(clienteId) {
    const email = db.prepare('SELECT email FROM users WHERE id = ?').get(clienteId)?.email?.toLowerCase();
    if (!email) return null;
    return db.prepare('SELECT data FROM leads ORDER BY created_at DESC').all().map(r => json(r.data, {})).find(l => String(l.contact || '').toLowerCase().includes(email)) || null;
  }
  function valoresPara(clienteId, p = {}, referencia = null) {
    const e = arquivo.empresa() || {}, f = arquivo.ficha(clienteId) || {}, cfg = config();
    const v = {
      'contratada.nome': e.nome, 'contratada.documento': docLabel(e.documento, e.tipo), 'contratada.endereco': endereco(e), 'contratada.email': e.email,
      'contratante.nome': f.nome, 'contratante.documento': docLabel(f.documento, f.tipo), 'contratante.endereco': endereco(f), 'contratante.email': f.email, 'contratante.telefone': f.telefone,
      'contratante.representacao': f.tipo === 'pf' ? '' : f.representante ? `, neste ato representada por ${f.representante}${f.representante_cpf ? ', CPF nº ' + f.representante_cpf : ''}` : undefined,
      'empresa.atendimento_sabado': cfg.atendimento_sabado, 'empresa.encarregado': cfg.encarregado, 'empresa.fornecedores_dados': cfg.fornecedores_dados,
      'contrato.data': fmtData(hoje()), 'contrato.cidade': str(p.cidade, 120) || cidadeUf(e), 'contrato.foro': str(p.foro, 120) || cidadeUf(e),
    };
    for (const [k, val] of Object.entries(p)) {
      if (!/^[a-z_]+$/.test(k) || ['cidade', 'foro', 'valor', 'valor_extenso'].includes(k)) continue;
      const s = str(val, 6000); if (!s) continue;
      v['contrato.' + k] = isDate(s) ? fmtData(s) : s;
    }
    if (str(p.valor, 40)) { const c = toCents(p.valor); v['contrato.valor'] = brl(c); v['contrato.valor_extenso'] = porExtenso(c); }
    if (referencia) v['contrato.contrato_principal'] = `${referencia.titulo}, emitido em ${fmtData(referencia.criado.slice(0, 10))} (registro ${referencia.id.slice(0, 8)})`;
    return v;
  }
  function validarParametros(p) {
    const out = {};
    for (const [k, val] of Object.entries(p || {})) if (/^[a-z_]{1,60}$/.test(k)) out[k] = str(val, 6000);
    for (const [k, min, max] of [['dia_vencimento', 1, 28], ['revisoes', 0, 20], ['posts_mes', 0, 300], ['stories_mes', 0, 600], ['prazo_meses', 1, 120], ['prazo_aprovacao_dias', 1, 30], ['aviso_previo_dias', 0, 180]])
      if (out[k] !== undefined && out[k] !== '') { const n = Number(out[k]); if (!Number.isInteger(n) || n < min || n > max) fail(400, `${rotulo('contrato.' + k)}: use um número inteiro de ${min} a ${max}.`); }
    for (const k of ['inicio', 'data_efeito', 'suspensao_inicio', 'suspensao_fim', 'data_encerramento', 'data_entrega']) if (out[k] && !isDate(out[k])) fail(400, `${rotulo('contrato.' + k)}: data inválida.`);
    if (out.valor) toCents(out.valor);
    return out;
  }
  function operacaoDe(meta, p) {
    const o = {};
    for (const k of meta.operacao || []) {
      if (!OPERACAO.includes(k) || p[k] === undefined || p[k] === '') continue;
      if (k === 'valor') o.valor = toCents(p.valor);
      else if (k === 'plano') o.plano = str(p.plano, 120);
      else if (k === 'inicio') o.inicio = p.inicio;
      else o[k] = Number(p[k]);
    }
    if (isDate(p.data_efeito)) o.data_efeito = p.data_efeito;
    return Object.keys(o).length ? o : null;
  }

  // ---------- documentos ----------
  const doc = id => db.prepare('SELECT * FROM jur_documentos WHERE id = ?').get(String(id));
  function gerar({ clienteId, modeloId, parametros = {}, omitir = [], projetoId = null, referenciaId = null, por = null, salvar = true, anteriorId = null }) {
    const m = modelo(modeloId); if (!m) fail(404, 'Modelo não encontrado.');
    if (m.estado === 'arquivado') fail(409, 'Este modelo está arquivado.');
    const cli = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(clienteId)); if (!cli) fail(400, 'Escolha o cliente.');
    const projeto = projetoId ? db.prepare('SELECT id FROM projects WHERE id = ? AND client_id = ? AND sample = 0').get(String(projetoId), cli.id) : null;
    if (projetoId && !projeto) fail(400, 'Este projeto não pertence ao cliente.');
    const referencia = referenciaId ? db.prepare('SELECT * FROM jur_documentos WHERE id = ? AND cliente_id = ?').get(String(referenciaId), cli.id) : null;
    if (referenciaId && !referencia) fail(400, 'Contrato de referência não encontrado para este cliente.');
    const p = validarParametros(parametros);
    const v = versao(m.versao_atual_id), meta = json(v.meta, {});
    const omit = (Array.isArray(omitir) ? omitir : []).filter(x => /^[a-z0-9_]+$/.test(x)).slice(0, 20);
    const r = renderizar(v.fonte, valoresPara(cli.id, p, referencia), { omitir: omit, rotulos });
    // Condições operacionais: o que foi informado ou, se vazio, o padrão numérico escrito no texto (ex.: revisões|2).
    const padroes = padroesDoTexto(v.fonte), pOp = { ...p };
    for (const k of meta.operacao || []) if ((pOp[k] === undefined || pOp[k] === '') && /^\d+$/.test(String(padroes['contrato.' + k] ?? ''))) pOp[k] = padroes['contrato.' + k];
    const operacao = m.tipo === 'A' ? operacaoDe(meta, pOp) : null;
    const titulo = str(p.titulo, 200) || meta.nome || m.nome;
    if (!salvar) return { html: r.html, pendentes: r.pendentes.map(k => ({ chave: k, rotulo: rotulo(k) })), operacao, modeloAprovado: m.estado === 'aprovado' };
    const id = newId();
    db.prepare(`INSERT INTO jur_documentos (id, cliente_id, modelo_id, versao_id, versao, tipo, titulo, html, hash, parametros, omitidas, pendentes, operacao, estado, projeto_id, referencia_id, anterior_id, criado, criado_por)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, cli.id, m.id, v.id, v.versao, m.tipo, titulo, r.html, sha256(r.html), JSON.stringify(p), JSON.stringify(omit),
      JSON.stringify(r.pendentes), operacao ? JSON.stringify(operacao) : null, r.pendentes.length ? 'rascunho' : 'pronto', projeto?.id || null, referencia?.id || null, anteriorId, now(), por);
    return { id, pendentes: r.pendentes.map(k => ({ chave: k, rotulo: rotulo(k) })), estado: r.pendentes.length ? 'rascunho' : 'pronto' };
  }
  function enviar(d, por) {
    const m = modelo(d.modelo_id);
    if (!['rascunho', 'pronto'].includes(d.estado)) fail(409, 'Este documento já foi enviado ou encerrado.');
    if (m.estado !== 'aprovado') fail(409, `Só modelo "Aprovado para uso" pode ser enviado. Este modelo está "${ESTADOS_MODELO[m.estado]}".`);
    if (d.versao_id !== m.versao_atual_id) fail(409, 'O modelo mudou de versão depois da geração. Gere o documento de novo.');
    if (json(d.pendentes, []).length || /\[PREENCHER:/.test(d.html)) fail(409, 'Ainda há campos pendentes. Complete a ficha do cliente, os Dados da MA RY, as configurações jurídicas ou os parâmetros e gere de novo.');
    const estado = d.tipo === 'A' ? 'assinatura_pendente' : 'aguardando_aceite';
    db.prepare('UPDATE jur_documentos SET estado = ?, enviado_em = ? WHERE id = ?').run(estado, now(), d.id);
    negocios?.notify(d.cliente_id, { titulo: d.tipo === 'A' ? 'Documento para assinar: ' + d.titulo : 'Documento para ler e responder: ' + d.titulo, texto: 'Abra "Documentos e Autorizações" na sua Área do Cliente.', janela: 'documentos-autorizacoes' });
    audit(db, por, 'juridico_documento_enviado', d.id);
  }

  // ---------- registro imutável de eventos ----------
  function registrarEvento({ d, user, decisao, declaracao, detalhes = {}, corrigeId = null, ctx }) {
    const m = modelo(d.modelo_id);
    const anterior = db.prepare('SELECT hash_evento FROM jur_eventos ORDER BY rowid DESC LIMIT 1').get();
    const e = {
      id: newId(), documento_id: d.id, cliente_id: d.cliente_id, user_id: user?.id || null, user_email: user?.email || null, papel: user?.role || 'sistema',
      modelo_slug: m.slug, titulo: d.titulo, versao: d.versao, hash_texto: d.hash, texto: d.html, decisao, declaracao,
      detalhes: JSON.stringify(detalhes), corrige_id: corrigeId, ip: str(ctx?.ip, 80) || null, user_agent: str(ctx?.req?.headers['user-agent'], 300) || null,
      em: now(), anterior_hash: anterior?.hash_evento || null,
    };
    e.hash_evento = sha256(JSON.stringify([e.anterior_hash, e.id, e.documento_id, e.cliente_id, e.user_id, e.versao, e.hash_texto, e.decisao, e.declaracao, e.detalhes, e.corrige_id, e.em]));
    db.prepare(`INSERT INTO jur_eventos (id, documento_id, cliente_id, user_id, user_email, papel, modelo_slug, titulo, versao, hash_texto, texto, decisao, declaracao, detalhes, corrige_id, ip, user_agent, em, anterior_hash, hash_evento)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(...Object.values(e).slice(0, 19), e.hash_evento);
    return e;
  }
  const eventosDoc = docId => db.prepare('SELECT id, documento_id, user_email, papel, versao, hash_texto, decisao, declaracao, detalhes, corrige_id, em, hash_evento FROM jur_eventos WHERE documento_id = ? ORDER BY rowid').all(docId).map(e => ({ ...e, detalhes: json(e.detalhes, {}), nome: DECISOES[e.decisao] || e.decisao }));
  const validos = evs => { const anulados = new Set(evs.filter(e => e.decisao === 'correcao' && e.corrige_id).map(e => e.corrige_id)); return evs.filter(e => e.decisao !== 'correcao' && !anulados.has(e.id)); };
  function declaracaoPara(m, versaoTxt, decisao) {
    const nome = `"${m.nome}" (versão ${versaoTxt})`;
    return {
      ciencia: `Declaro que li integralmente o documento ${nome} e estou ciente do seu conteúdo.`,
      concordancia: `Declaro que li integralmente o documento ${nome} e concordo com os seus termos.`,
      autorizacao: `Declaro que li integralmente o documento ${nome} e autorizo o que nele está descrito.`,
      solicitacao: `Declaro que li o documento ${nome} e confirmo a solicitação nele descrita.`,
      autorizo: `Li o ${nome} e AUTORIZO a reprodução e a divulgação somente dos materiais e nos canais que marquei.`,
      nao_autorizo: `Li o ${nome} e NÃO AUTORIZO a reprodução e a divulgação de conteúdo para portfólio e promoção da MA RY.`,
      retirada: `Retiro a autorização de reprodução e divulgação que dei no ${nome}.`,
    }[decisao];
  }

  // ---------- situação ----------
  function situacao(d) {
    const m = modelo(d.modelo_id), meta = json(versao(d.versao_id)?.meta, {});
    const evs = eventosDoc(d.id), ok = validos(evs);
    const portfolio = Boolean(meta.portfolio);
    let texto = ESTADOS_DOC[d.estado] || d.estado, decisao = null;
    if (d.tipo === 'B') {
      const ult = ok.filter(e => !['assinatura_enviada', 'assinatura_registrada'].includes(e.decisao)).at(-1);
      if (ult) { decisao = ult.decisao; texto = `${DECISOES[ult.decisao]} em ${fmtHora(ult.em)}`; }
    }
    return { estado: d.estado, texto, decisao, portfolio, declaracao: m.declaracao, eventos: evs, materiais: meta.materiais || [], canais: meta.canais || [] };
  }
  function portfolioDo(clienteId) {
    const docs = db.prepare("SELECT d.* FROM jur_documentos d JOIN jur_modelos m ON m.id = d.modelo_id WHERE d.cliente_id = ? AND m.slug = 'autorizacao-portfolio' AND d.estado IN ('aguardando_aceite','respondido','substituido') ORDER BY d.criado").all(clienteId);
    if (!docs.length) return { status: 'nao_enviado', texto: 'Termo ainda não enviado' };
    const evs = validos(docs.flatMap(d => eventosDoc(d.id))).filter(e => ['autorizo', 'nao_autorizo', 'retirada'].includes(e.decisao)).sort((a, b) => a.em.localeCompare(b.em));
    const ult = evs.at(-1), atual = docs.at(-1);
    const reaceite = Boolean(ult && atual.estado === 'aguardando_aceite' && ult.documento_id !== atual.id);
    if (!ult) return { status: 'sem_resposta', texto: 'Aguardando resposta do cliente', documento_id: atual.id };
    const st = { autorizo: 'autoriza', nao_autorizo: 'nao_autoriza', retirada: 'retirou' }[ult.decisao];
    const nomes = { autoriza: 'Autoriza', nao_autoriza: 'Não autoriza', retirou: 'Retirou a autorização' };
    return { status: st, texto: nomes[st] + ' · ' + fmtHora(ult.em), em: ult.em, versao: ult.versao, materiais: ult.detalhes.materiais || [], canais: ult.detalhes.canais || [], evento_id: ult.id, documento_id: ult.documento_id, reaceite_pendente: reaceite };
  }

  // ---------- operação: obrigações vigentes, aplicação e trava ----------
  function obrigacoesVigentes(projetoId) {
    const out = {};
    for (const r of db.prepare('SELECT * FROM jur_obrigacoes WHERE projeto_id = ? ORDER BY criado').all(projetoId)) out[r.chave] = { valor: json(r.valor, r.valor), documento_id: r.documento_id, desde: r.vigente_desde };
    return out;
  }
  function addMeses(data, meses) { const [y, m, d] = data.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1 + meses, d)); dt.setUTCDate(dt.getUTCDate() - 1); return dt.toISOString().slice(0, 10); }
  function diaAnterior(data) { const dt = new Date(data + 'T12:00:00Z'); dt.setUTCDate(dt.getUTCDate() - 1); return dt.toISOString().slice(0, 10); }
  function aplicar(d, user) {
    if (d.tipo !== 'A' || d.estado !== 'assinado') fail(409, 'Só contrato ou aditivo assinado, com evidência registrada, pode ser ligado à operação.');
    if (d.aplicado_em) fail(409, 'Este documento já foi aplicado à operação.');
    const op = json(d.operacao, null); if (!op) fail(409, 'Este documento não tem condições operacionais (quantidades, revisões, valores ou plano).');
    if (!d.projeto_id) fail(409, 'Este documento não está ligado a um projeto. Gere de novo escolhendo o projeto.');
    const p = loadProject(db, d.projeto_id); if (!p || p.row.client_id !== d.cliente_id) fail(409, 'Projeto não encontrado para este cliente.');
    const efeito = op.data_efeito || op.inicio || hoje();
    const vig = obrigacoesVigentes(p.row.id), dd = p.data, resumo = [];
    dd.contract ||= { summary: '', start: '', end: '', rules: [], checks: [] };
    dd.contract.rules ||= [];
    if (op.revisoes !== undefined) { dd.contract.revisoes = op.revisoes; resumo.push(`revisões por entrega: ${op.revisoes}`); }
    for (const [k, nome] of [['posts_mes', 'Publicações no feed'], ['stories_mes', 'Stories']]) {
      if (op[k] === undefined) continue;
      for (const r of dd.contract.rules) if (r.juridico === k && r.active !== false) r.active = false;
      if (op[k] > 0) dd.contract.rules.push({ id: newId(), title: `${nome} (contrato)`, cadence: 'monthly', quantity: op[k], dueDay: 28, dueDate: '', active: true, juridico: k, documento: d.id });
      resumo.push(`${nome.toLowerCase()} por mês: ${op[k]}`);
    }
    if (op.inicio && !dd.contract.start) dd.contract.start = op.inicio;
    if (op.inicio && op.prazo_meses) dd.contract.end = addMeses(op.inicio, op.prazo_meses);
    if (op.plano) resumo.push('plano: ' + op.plano);
    dd.contract.juridico = { documento_id: d.id, titulo: d.titulo, aplicado_em: now() };
    dd.history ||= [];
    dd.history.push({ at: now(), actor: 'MA RY', event: `Condições do documento assinado "${d.titulo}" aplicadas pela Central Jurídica${resumo.length ? ': ' + resumo.join('; ') : ''}` });
    saveProject(db, p.row.id, dd);
    // Financeiro: recorrência mensal (encerra a anterior do contrato a partir da data de efeito, sem tocar no que foi pago).
    let recorrencia = null;
    const dia = op.dia_vencimento ?? vig.dia_vencimento?.valor;
    const valor = op.valor ?? (op.dia_vencimento !== undefined ? vig.valor?.valor : undefined);
    if (valor !== undefined && dia) {
      const anterior = vig.recorrencia_id?.valor;
      if (anterior) {
        db.prepare('UPDATE fin_recorrencias SET ativo = 0, fim = ? WHERE id = ? AND ativo = 1').run(diaAnterior(efeito), anterior);
        db.prepare('DELETE FROM fin_lancamentos WHERE recorrencia_id = ? AND pago_em IS NULL AND vencimento >= ?').run(anterior, efeito);
      }
      recorrencia = newId();
      db.prepare('INSERT INTO fin_recorrencias (id, cliente_id, projeto_id, descricao, valor, dia_vencimento, inicio, fim, criado) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(recorrencia, d.cliente_id, p.row.id, str(d.titulo, 160), valor, dia, efeito, null, now());
      resumo.push(`mensalidade ${brl(valor)} com vencimento dia ${dia}`);
    }
    const t = now();
    const ins = db.prepare('INSERT INTO jur_obrigacoes (id, cliente_id, projeto_id, documento_id, chave, valor, vigente_desde, criado) VALUES (?,?,?,?,?,?,?,?)');
    for (const k of OPERACAO) if (op[k] !== undefined) ins.run(newId(), d.cliente_id, p.row.id, d.id, k, JSON.stringify(op[k]), efeito, t);
    if (recorrencia) ins.run(newId(), d.cliente_id, p.row.id, d.id, 'recorrencia_id', JSON.stringify(recorrencia), efeito, t);
    if (recorrencia && op.dia_vencimento === undefined) ins.run(newId(), d.cliente_id, p.row.id, d.id, 'dia_vencimento', JSON.stringify(dia), efeito, t);
    db.prepare('UPDATE jur_documentos SET aplicado_em = ?, aplicado_info = ? WHERE id = ?').run(t, JSON.stringify({ resumo, recorrencia, efeito }), d.id);
    audit(db, user.id, 'juridico_aplicado_operacao', d.id);
    return { resumo, efeito };
  }
  /** Projetos ligados a contrato assinado: quantidades e limite de revisões só mudam por aditivo. */
  function verificarAcaoProjeto(p, b) {
    const ligado = p?.data?.contract?.juridico; if (!ligado || !b) return;
    if (b.kind === 'contract_rule') fail(409, `Este projeto segue o contrato "${ligado.titulo}". Novos compromissos de entrega só entram por aditivo, na Central Jurídica.`);
    if (b.kind === 'contract_meta' && b.revisoes !== undefined && b.revisoes !== '' && Number(b.revisoes) !== p.data.contract.revisoes)
      fail(409, `O limite de revisões vem do contrato "${ligado.titulo}" (${p.data.contract.revisoes}). Para mudar, faça um aditivo na Central Jurídica.`);
  }
  function contadorRevisoes(p) {
    const limite = Number.isInteger(p.data.contract?.revisoes) ? p.data.contract.revisoes : null;
    return (p.data.files || []).filter(f => f.delivery && !f.superseded).map(f => {
      const usadas = (f.version || 1) - 1;
      return { id: f.id, nome: f.name, versao: f.version || 1, usadas, limite, restantes: limite === null ? null : Math.max(0, limite - usadas), status: f.status || 'Em revisão', fora: Boolean(f.extraRevision) };
    });
  }

  // ---------- páginas (documento e comprovante) ----------
  function pagina(titulo, barra, corpo, { baixar = false, nome = 'documento' } = {}) {
    const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title><link rel="stylesheet" href="/assets/contrato.css"><link rel="stylesheet" href="/assets/juridico.css"><body class="contrato">${baixar ? '' : `<div class="contrato-barra no-print"><button onclick="print()">Salvar em PDF / imprimir</button><span>${barra}</span></div>`}<main class="contrato-folha">${corpo}</main></body></html>`;
    return { html, headers: baixar ? { 'Content-Disposition': `attachment; filename="${nome.replace(/[^a-z0-9-]+/gi, '-').slice(0, 80)}.html"` } : {} };
  }
  function barraDoc(d) {
    if (d.estado === 'assinado') return `Assinado: evidência registrada pela MA RY em ${esc(fmtHora(d.assinatura_registrada_em))}.`;
    if (d.tipo === 'A') return d.estado === 'assinatura_em_conferencia' ? 'Arquivo assinado recebido. A MA RY está conferindo as assinaturas: o documento ainda não consta como assinado.' : 'ASSINATURA PENDENTE. Para assinar: salve em PDF, assine em gov.br/assinatura e envie o arquivo assinado em "Documentos e Autorizações".';
    return 'Documento para aceite eletrônico em "Documentos e Autorizações". Versão ' + esc(d.versao) + '.';
  }
  function comprovanteHtml(e) {
    const det = json(e.detalhes, {});
    const linhas = [['Documento', e.titulo], ['Versão do modelo', e.versao], ['Decisão', DECISOES[e.decisao] || e.decisao], ['Declaração registrada', e.declaracao],
      ...(det.materiais?.length ? [['Materiais autorizados', det.materiais.join('; ')]] : []), ...(det.canais?.length ? [['Canais autorizados', det.canais.join('; ')]] : []),
      ...(det.leitura ? [['Confirmação de leitura', 'Sim, em caixa separada']] : []), ...(det.metodo ? [['Método de assinatura', det.metodo]] : []), ...(det.validacao ? [['Conferência da assinatura', det.validacao]] : []),
      ...(det.arquivo_hash ? [['SHA-256 do arquivo assinado', det.arquivo_hash]] : []), ...(det.nota ? [['Observação', det.nota]] : []), ...(e.corrige_id ? [['Corrige o registro', e.corrige_id]] : []),
      ['Usuário', `${e.user_email || '—'} (${e.papel})`], ['Data e hora', fmtHora(e.em) + ' (horário de Brasília)'], ['Registro (id do evento)', e.id], ['Endereço IP', e.ip || '—'], ['Navegador', e.user_agent || '—'],
      ['SHA-256 do texto', e.hash_texto], ['SHA-256 do evento', e.hash_evento], ['SHA-256 do evento anterior', e.anterior_hash || '—']];
    return `<h1>COMPROVANTE DE REGISTRO</h1><p class="livre">Registro imutável da Área do Cliente da MA RY. Correções são feitas por novo registro, sem apagar este.</p><table class="jur-comprovante">${linhas.map(([a, b]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</table><h2 class="jur-copia">Cópia integral do texto na versão registrada</h2><div class="jur-texto-copia">${e.texto}</div>`;
  }

  // ---------- rotas ----------
  async function handle(ctx, route) {
    if (route !== 'juridico') return false;
    const { req, res, user, url, method } = ctx;
    const ok = data => sendJson(res, 200, data);
    if (!user) fail(401, 'Sua sessão terminou. Entre novamente.');
    const admin = user.role === 'admin';
    const needAdmin = () => { if (!admin) fail(403, 'Acesso restrito à MA RY.'); };
    const [a, b, c] = url.pathname.split('/').filter(Boolean).slice(2);
    const body = () => readBody(req);
    const docVisivel = id => { const d = doc(id); if (!d || (!admin && (d.cliente_id !== user.id || !ENVIADOS.includes(d.estado)))) fail(404, 'Documento não encontrado.'); return d; };

    // ----- biblioteca de modelos -----
    if (a === 'modelos' && !b && method === 'GET') {
      needAdmin();
      const contagem = db.prepare('SELECT modelo_id, COUNT(*) n FROM jur_documentos GROUP BY modelo_id').all().reduce((o, r) => ({ ...o, [r.modelo_id]: r.n }), {});
      return ok({ estados: ESTADOS_MODELO, transicoes: TRANSICOES, items: db.prepare('SELECT * FROM jur_modelos ORDER BY categoria, nome').all().map(m => ({ ...m, documentos: contagem[m.id] || 0 })) });
    }
    if (a === 'sincronizar' && method === 'POST') { needAdmin(); const n = sincronizar(); audit(db, user.id, 'juridico_biblioteca_sincronizada', String(n)); return ok({ novos: n }); }
    if (a === 'modelos' && b) {
      needAdmin();
      const m = modelo(b); if (!m) fail(404, 'Modelo não encontrado.');
      if (!c && method === 'GET') {
        const v = versao(m.versao_atual_id), meta = json(v.meta, {});
        const prev = renderizar(v.fonte, {}, { rotulos });
        const padroes = padroesDoTexto(v.fonte);
        return ok({
          modelo: m, meta, estados: ESTADOS_MODELO, transicoes: TRANSICOES[m.estado],
          versoes: db.prepare('SELECT id, versao, hash, material, nota, criado, criado_por FROM jur_modelo_versoes WHERE modelo_id = ? ORDER BY criado DESC').all(m.id),
          historico: db.prepare('SELECT h.*, u.email FROM jur_historico h LEFT JOIN users u ON u.id = h.por WHERE modelo_id = ? ORDER BY em DESC').all(m.id),
          html: prev.html, campos: Object.keys(padroes).map(k => ({ chave: k, rotulo: rotulo(k), tipo: campos[k]?.[1] || 'texto', origem: campos[k]?.[2] || (k.startsWith('contrato.') ? 'parametro' : k.split('.')[0]), padrao: padroes[k] })),
          opcionais: opcionaisDoTexto(v.fonte), fonte: v.fonte,
          classes: Object.fromEntries(Object.keys(CLASSES).map(k => [k, (v.fonte.match(new RegExp(`^## \\[${k}`, 'gm')) || []).length])),
        });
      }
      // Pré-visualização do modelo como documento (sem cliente: campos em amarelo; com cliente: dados da ficha e da MA RY).
      if (c === 'previa' && method === 'GET') {
        const cid = url.searchParams.get('cliente');
        const cli = cid ? db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(cid)) : null;
        if (cid && !cli) fail(404, 'Cliente não encontrado.');
        const v = versao(m.versao_atual_id);
        const omitir = String(url.searchParams.get('omitir') || '').split(',').filter(x => /^[a-z0-9_]+$/.test(x));
        const r = renderizar(v.fonte, cli ? valoresPara(cli.id, {}) : {}, { rotulos, omitir });
        if (url.searchParams.get('formato') === 'json') return ok({ html: r.html, pendentes: r.pendentes.map(k => ({ chave: k, rotulo: rotulo(k) })), opcionais: opcionaisDoTexto(v.fonte), modelo: { id: m.id, nome: m.nome, versao: m.versao_atual, estado: m.estado, estadoNome: ESTADOS_MODELO[m.estado], tipo: m.tipo } });
        const classes = url.searchParams.get('classes') === '1';
        const pg = pagina('Prévia · ' + m.nome, `PRÉVIA: não é um documento enviado. Modelo versão ${esc(m.versao_atual)} (${esc(ESTADOS_MODELO[m.estado])}). Campos em amarelo ainda não têm dado.`, `<p class="jur-selo no-print">Prévia</p><div class="${classes ? 'jur-classes' : ''}">${r.html}</div>`);
        sendHtml(res, 200, pg.html, pg.headers); return true;
      }
      if (c === 'estado' && method === 'POST') {
        const bb = await body(); const para = String(bb.estado || '');
        if (!TRANSICOES[m.estado]?.includes(para)) fail(409, `Não é possível passar de "${ESTADOS_MODELO[m.estado]}" para "${ESTADOS_MODELO[para] || para}".`);
        if (para === 'aprovado' && !str(bb.nota, 1000)) fail(400, 'Para aprovar, escreva uma observação (por exemplo: revisado e aprovado pela fundadora).');
        db.prepare('UPDATE jur_modelos SET estado = ?, atualizado = ? WHERE id = ?').run(para, now(), m.id);
        historico(m.id, 'estado', { de: m.estado, para, versao: m.versao_atual, nota: bb.nota, por: user.id });
        audit(db, user.id, 'juridico_modelo_estado', `${m.slug}: ${m.estado} → ${para}`);
        return ok({ ok: true });
      }
      if (c === 'editar' && method === 'POST') {
        const bb = await body(); const nome = str(bb.nome, 200) || m.nome, descricao = str(bb.descricao, 1000), categoria = ['principal', 'complementar', 'termo', 'politica'].includes(bb.categoria) ? bb.categoria : m.categoria;
        db.prepare('UPDATE jur_modelos SET nome = ?, descricao = ?, categoria = ?, atualizado = ? WHERE id = ?').run(nome, descricao, categoria, now(), m.id);
        historico(m.id, 'dados_editados', { versao: m.versao_atual, nota: `Nome: ${nome} · Categoria: ${categoria}`, por: user.id });
        return ok({ ok: true });
      }
      if (c === 'versao' && method === 'POST') {
        const bb = await body();
        let fonte, meta = metaAtual(m);
        if (bb.do_arquivo) {
          const arq = path.join(dir, m.slug + '.md'); if (!fs.existsSync(arq)) fail(404, 'Arquivo do modelo não encontrado na biblioteca.');
          const lido = lerModelo(fs.readFileSync(arq, 'utf8')); validarMeta(lido.meta); meta = lido.meta;
          fonte = expandirBlocos(lido.corpo, blocos);
        } else {
          fonte = String(bb.fonte ?? '').replace(/\r\n/g, '\n').slice(0, 400000);
          if (!/^# /m.test(fonte) || !/^## \[/m.test(fonte)) fail(400, 'O texto precisa ter título (# ...) e cláusulas (## [necessaria] ...).');
          if (/\{\{bloco:/.test(fonte)) fonte = expandirBlocos(fonte, blocos);
        }
        if (sha256(fonte) === versao(m.versao_atual_id).hash) fail(409, 'O texto é igual ao da versão atual. Nada foi criado.');
        const v = proximaVersao(m), material = bb.material !== false && bb.material !== 'false' && bb.material !== '0';
        const vid = inserirVersao(m.id, v, fonte, meta, material, bb.nota, user.id);
        db.prepare("UPDATE jur_modelos SET versao_atual = ?, versao_atual_id = ?, estado = 'em_revisao_juridica', atualizado = ? WHERE id = ?").run(v, vid, now(), m.id);
        historico(m.id, 'nova_versao', { de: m.estado, para: 'em_revisao_juridica', versao: v, nota: (material ? 'Mudança material (pede novo aceite). ' : 'Mudança não material. ') + str(bb.nota, 800), por: user.id });
        audit(db, user.id, 'juridico_modelo_versao', `${m.slug} ${v}`);
        return ok({ versao: v });
      }
      if (c === 'reaceite') {
        if (m.tipo !== 'B') fail(409, 'Novo aceite em massa vale só para termos e políticas (tipo B). Contratos assinados mudam por aditivo.');
        const vAtual = versao(m.versao_atual_id);
        const docs = db.prepare("SELECT * FROM jur_documentos WHERE modelo_id = ? AND estado IN ('respondido','aguardando_aceite') ORDER BY criado").all(m.id);
        const porCliente = {}; for (const d of docs) porCliente[d.cliente_id] = d;
        const alvo = Object.values(porCliente).filter(d => d.versao_id !== m.versao_atual_id && (vAtual.material === 1));
        if (method === 'GET') return ok({ items: alvo.map(d => ({ documento_id: d.id, cliente_id: d.cliente_id, email: db.prepare('SELECT email FROM users WHERE id = ?').get(d.cliente_id)?.email, versao: d.versao })) });
        if (m.estado !== 'aprovado') fail(409, 'Aprove a nova versão antes de pedir novo aceite.');
        const criados = [];
        for (const d of alvo) {
          const g = gerar({ clienteId: d.cliente_id, modeloId: m.id, parametros: json(d.parametros, {}), omitir: json(d.omitidas, []), projetoId: d.projeto_id, referenciaId: d.referencia_id, por: user.id, anteriorId: d.id });
          if (g.estado === 'pronto') { enviar(doc(g.id), user.id); db.prepare("UPDATE jur_documentos SET estado = 'substituido' WHERE id = ? AND estado = 'aguardando_aceite'").run(d.id); }
          criados.push({ cliente_id: d.cliente_id, documento_id: g.id, estado: doc(g.id).estado, pendentes: g.pendentes });
        }
        audit(db, user.id, 'juridico_reaceite', `${m.slug}: ${criados.length}`);
        return ok({ items: criados });
      }
    }

    // ----- configurações jurídicas -----
    if (a === 'config') {
      needAdmin();
      if (method === 'GET') return ok(config());
      const bb = await body(); const cfg = { atendimento_sabado: str(bb.atendimento_sabado, 200), encarregado: str(bb.encarregado, 300), fornecedores_dados: str(bb.fornecedores_dados, 2000) };
      db.prepare("INSERT INTO configuracoes (chave, valor) VALUES ('juridico', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").run(JSON.stringify(cfg));
      audit(db, user.id, 'juridico_config'); return ok({ ok: true });
    }

    // ----- geração -----
    if (a === 'sugestoes' && method === 'GET') {
      needAdmin();
      const cid = String(url.searchParams.get('cliente') || '');
      const f = arquivo.ficha(cid) || {}, lead = leadDoCliente(cid), e = arquivo.empresa() || {};
      const faltaFicha = ['nome', 'documento', 'endereco', 'cidade', 'email'].filter(k => !f[k]).concat(f.tipo !== 'pf' && !f.representante ? ['representante'] : []);
      const faltaEmpresa = ['nome', 'documento', 'endereco', 'cidade', 'email'].filter(k => !e[k]);
      const cfg = config(), faltaConfig = ['atendimento_sabado', 'encarregado', 'fornecedores_dados'].filter(k => !cfg[k]);
      const projetos = db.prepare('SELECT id, title FROM projects WHERE client_id = ? AND sample = 0').all(cid);
      const principais = db.prepare("SELECT id, titulo, estado, criado FROM jur_documentos WHERE cliente_id = ? AND tipo = 'A' AND estado NOT IN ('cancelado') ORDER BY criado DESC").all(cid);
      const sugestoes = {};
      if (lead?.proposal) sugestoes.escopo = { valor: lead.proposal, origem: 'CRM (proposta)' };
      if (lead?.business) sugestoes.servico = { valor: lead.business, origem: 'CRM (negócio)' };
      return ok({ faltaFicha, faltaEmpresa, faltaConfig, crm: lead ? { nome: lead.name, negocio: lead.business, proposta: lead.proposal } : null, sugestoes, projetos, principais });
    }
    if ((a === 'previa' || a === 'gerar') && method === 'POST') {
      needAdmin();
      const bb = await body();
      const r = gerar({ clienteId: bb.cliente_id, modeloId: bb.modelo_id, parametros: bb.parametros, omitir: bb.omitir, projetoId: bb.projeto_id || null, referenciaId: bb.referencia_id || null, por: user.id, salvar: a === 'gerar' });
      if (a === 'gerar') audit(db, user.id, 'juridico_documento_gerado', r.id);
      return ok(r);
    }

    // ----- documentos -----
    if (a === 'documentos' && !b && method === 'GET') {
      needAdmin();
      const cid = url.searchParams.get('cliente');
      const rows = db.prepare(`SELECT d.id, d.cliente_id, d.titulo, d.tipo, d.versao, d.estado, d.criado, d.enviado_em, d.projeto_id, d.operacao, d.aplicado_em, d.pendentes, m.slug, m.estado AS modelo_estado, u.email
        FROM jur_documentos d JOIN jur_modelos m ON m.id = d.modelo_id JOIN users u ON u.id = d.cliente_id ${cid ? 'WHERE d.cliente_id = ?' : ''} ORDER BY d.criado DESC LIMIT 500`).all(...(cid ? [cid] : []));
      return ok({ estados: ESTADOS_DOC, items: rows.map(d => ({ ...d, pendentes: json(d.pendentes, []).map(k => rotulo(k)), operacao: json(d.operacao, null), situacao: situacao(doc(d.id)).texto })) });
    }
    if (a === 'meus' && method === 'GET') {
      const rows = db.prepare(`SELECT d.* FROM jur_documentos d WHERE d.cliente_id = ? AND d.estado IN (${ENVIADOS.map(() => '?').join(',')}) ORDER BY d.enviado_em DESC`).all(user.id, ...ENVIADOS);
      return ok({
        items: rows.map(d => { const s = situacao(d), m = modelo(d.modelo_id); return { id: d.id, titulo: d.titulo, tipo: d.tipo, versao: d.versao, estado: d.estado, estadoNome: ESTADOS_DOC[d.estado], enviado_em: d.enviado_em, hash: d.hash, categoria: m.categoria, declaracaoTipo: m.declaracao, declaracao: d.tipo === 'B' && !s.portfolio ? declaracaoPara(m, d.versao, m.declaracao) : null, portfolio: s.portfolio, situacao: s.texto, decisao: s.decisao, materiais: s.materiais, canais: s.canais, declaracoesPortfolio: s.portfolio ? { autorizo: declaracaoPara(m, d.versao, 'autorizo'), nao_autorizo: declaracaoPara(m, d.versao, 'nao_autorizo'), retirada: declaracaoPara(m, d.versao, 'retirada') } : null, eventos: s.eventos.map(e => ({ id: e.id, nome: e.nome, decisao: e.decisao, em: e.em, versao: e.versao, detalhes: e.detalhes, corrige_id: e.corrige_id })), assinado_arquivo: Boolean(d.assinatura_upload_id) }; }),
        portfolio: portfolioDo(user.id),
      });
    }
    if (a === 'documentos' && b) {
      const d = docVisivel(b);
      if (c === 'imprimir' && method === 'GET') {
        const baixar = url.searchParams.get('baixar') === '1';
        const pg = pagina(d.titulo, barraDoc(d), `${d.estado === 'assinado' ? '' : d.tipo === 'A' ? '<p class="jur-selo no-print">Assinatura pendente</p>' : ''}${d.html}<p class="jur-rodape">Versão do modelo: ${esc(d.versao)} · SHA-256 do texto: ${esc(d.hash)} · Registro ${esc(d.id)}</p>`, { baixar, nome: d.titulo });
        if (!admin) audit(db, user.id, 'juridico_documento_visualizado', d.id);
        sendHtml(res, 200, pg.html, pg.headers); return true;
      }
      if (c === 'texto' && method === 'GET') return ok({ html: d.html, hash: d.hash, versao: d.versao, titulo: d.titulo });
      if (c === 'eventos' && method === 'GET') return ok({ items: eventosDoc(d.id) });
      if (c === 'arquivo-assinado' && method === 'GET') {
        if (!d.assinatura_upload_id) fail(404, 'Arquivo não encontrado.');
        const row = db.prepare('SELECT * FROM uploads WHERE id = ?').get(d.assinatura_upload_id);
        return sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true });
      }
      if (method !== 'POST') fail(404, 'Endereço não encontrado.');
      if (c === 'enviar') { needAdmin(); enviar(d, user.id); return ok({ ok: true }); }
      if (c === 'cancelar') {
        needAdmin(); if (['assinado', 'respondido', 'substituido', 'cancelado'].includes(d.estado)) fail(409, 'Documento assinado ou respondido não é cancelado: registre um aditivo, uma correção ou um novo documento.');
        db.prepare("UPDATE jur_documentos SET estado = 'cancelado' WHERE id = ?").run(d.id); audit(db, user.id, 'juridico_documento_cancelado', d.id); return ok({ ok: true });
      }
      if (c === 'aceite') {
        if (admin) fail(403, 'Só o cliente registra o aceite.');
        if (d.tipo !== 'B') fail(409, 'Contrato principal não é aceito por caixa de seleção: precisa de assinatura eletrônica.');
        const m = modelo(d.modelo_id), meta = json(versao(d.versao_id).meta, {}), bb = await body();
        if (bb.hash !== d.hash) fail(409, 'O texto que você leu não é a versão atual deste documento. Recarregue a página e leia de novo.');
        if (meta.portfolio) {
          if (!['aguardando_aceite', 'respondido'].includes(d.estado)) fail(409, 'Este termo não está disponível para resposta.');
          if (bb.leitura !== true) fail(400, 'Marque a caixa confirmando que leu o termo.');
          if (!['autorizo', 'nao_autorizo'].includes(bb.decisao)) fail(400, 'Escolha "Autorizo" ou "Não autorizo".');
          let det = { leitura: true };
          if (bb.decisao === 'autorizo') {
            const mats = (Array.isArray(bb.materiais) ? bb.materiais : []).filter(x => meta.materiais.includes(x));
            const cans = (Array.isArray(bb.canais) ? bb.canais : []).filter(x => meta.canais.includes(x));
            if (!mats.length || !cans.length) fail(400, 'Para autorizar, marque ao menos um material e um canal. Nada vem marcado: você escolhe o que autoriza.');
            det = { ...det, materiais: mats, canais: cans };
          }
          const e = registrarEvento({ d, user, decisao: bb.decisao, declaracao: declaracaoPara(m, d.versao, bb.decisao), detalhes: det, ctx });
          db.prepare("UPDATE jur_documentos SET estado = 'respondido' WHERE id = ?").run(d.id);
          negocios?.notifyAdmins({ titulo: `Portfólio: ${DECISOES[bb.decisao]}`, texto: user.email, janela: 'juridico' });
          audit(db, user.id, 'juridico_portfolio_' + bb.decisao, d.id);
          return ok({ evento: e.id });
        }
        if (d.estado !== 'aguardando_aceite') fail(409, 'Este documento já foi respondido ou não está disponível.');
        if (bb.marcado !== true) fail(400, 'Marque a caixa de declaração para registrar.');
        const e = registrarEvento({ d, user, decisao: m.declaracao, declaracao: declaracaoPara(m, d.versao, m.declaracao), detalhes: { caixa_marcada: true }, ctx });
        db.prepare("UPDATE jur_documentos SET estado = 'respondido' WHERE id = ?").run(d.id);
        if (d.anterior_id) db.prepare("UPDATE jur_documentos SET estado = 'substituido' WHERE id = ? AND estado IN ('respondido','aguardando_aceite')").run(d.anterior_id);
        negocios?.notifyAdmins({ titulo: `${DECISOES[m.declaracao]}: ${d.titulo}`, texto: user.email, janela: 'juridico' });
        if (m.declaracao === 'solicitacao') coord?.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'solicitacao_juridica', titulo: `Analisar: ${d.titulo}`, descricao: 'Solicitação registrada pelo cliente na Central Jurídica. Responder em até 5 dias úteis.', clienteId: user.id });
        audit(db, user.id, 'juridico_aceite', d.id);
        return ok({ evento: e.id });
      }
      if (c === 'retirar') {
        if (admin) fail(403, 'A retirada é feita pelo cliente. Se ele pedir por e-mail, registre uma correção com a observação.');
        const meta = json(versao(d.versao_id).meta, {}); if (!meta.portfolio) fail(409, 'Este documento não tem autorização para retirar.');
        const st = portfolioDo(user.id); if (st.status !== 'autoriza') fail(409, 'Não há autorização ativa para retirar.');
        const e = registrarEvento({ d, user, decisao: 'retirada', declaracao: declaracaoPara(modelo(d.modelo_id), d.versao, 'retirada'), detalhes: { retira_evento: st.evento_id }, ctx });
        negocios?.notifyAdmins({ titulo: 'Portfólio: autorização retirada', texto: user.email + ' · remover divulgações em até 10 dias úteis', janela: 'juridico' });
        coord?.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'portfolio_retirado', titulo: 'Remover divulgações de portfólio: ' + user.email, descricao: 'O cliente retirou a autorização. Remover dos canais da MA RY em até 10 dias úteis.', prioridade: 'alta', clienteId: user.id });
        audit(db, user.id, 'juridico_portfolio_retirada', d.id);
        return ok({ evento: e.id });
      }
      if (c === 'assinado') {
        if (admin || d.tipo !== 'A' || !['assinatura_pendente', 'assinatura_em_conferencia'].includes(d.estado)) fail(409, 'Documento não disponível para envio de assinatura.');
        const bb = await readBody(req, 11 * MB); if (!bb.multipart) fail(400, 'Envie o PDF assinado.');
        const up = saveUpload(db, dataDir, { kind: 'documento', owner: user.id, file: bb.files.arquivo, allowed: ['application/pdf'], maxBytes: 10 * MB });
        const h = sha256(fs.readFileSync(uploadPath(dataDir, { kind: 'documento', id: up.id })));
        db.prepare("UPDATE jur_documentos SET assinatura_upload_id = ?, assinatura_cliente_em = ?, estado = 'assinatura_em_conferencia' WHERE id = ?").run(up.id, now(), d.id);
        registrarEvento({ d, user, decisao: 'assinatura_enviada', declaracao: 'Arquivo assinado enviado pelo cliente para conferência. Ainda não constitui registro de assinatura.', detalhes: { arquivo: up.name, arquivo_hash: h }, ctx });
        negocios?.notifyAdmins({ titulo: 'Arquivo assinado recebido: ' + d.titulo, texto: user.email + ' · conferir em validar.iti.gov.br', janela: 'juridico' });
        coord?.criarTarefa({ de: 'sistema', para: 'nana', tipo: 'contrato_assinado', titulo: 'Conferir assinatura e registrar evidência: ' + d.titulo, descricao: 'Validar o PDF em validar.iti.gov.br e registrar na Central Jurídica.', prioridade: 'alta', clienteId: user.id });
        return ok({ ok: true });
      }
      if (c === 'registrar-assinatura') {
        needAdmin();
        if (d.tipo !== 'A' || !['assinatura_pendente', 'assinatura_em_conferencia'].includes(d.estado)) fail(409, 'Este documento não está aguardando assinatura.');
        const bb = await readBody(req, 11 * MB); const f = bb.multipart ? bb.fields : bb;
        const metodo = str(f.metodo, 120), validacao = str(f.validacao, 1000);
        if (!metodo) fail(400, 'Informe o método de assinatura (por exemplo, gov.br avançada ou certificado ICP-Brasil).');
        if (validacao.length < 15) fail(400, 'Descreva a conferência feita (por exemplo: "validado em validar.iti.gov.br em 23/11/2026: assinaturas de X e Y válidas").');
        if (f.confirmo !== '1' && f.confirmo !== true) fail(400, 'Confirme que conferiu as assinaturas das duas partes.');
        let upId = d.assinatura_upload_id;
        if (bb.multipart && bb.files.arquivo?.data?.length) upId = saveUpload(db, dataDir, { kind: 'documento', owner: d.cliente_id, file: bb.files.arquivo, allowed: ['application/pdf'], maxBytes: 10 * MB }).id;
        if (!upId) fail(400, 'Sem evidência não há assinatura: envie o PDF assinado pelas partes.');
        const h = sha256(fs.readFileSync(uploadPath(dataDir, { kind: 'documento', id: upId })));
        const evid = { metodo, validacao, arquivo_hash: h, upload_id: upId };
        db.prepare("UPDATE jur_documentos SET assinatura_upload_id = ?, assinatura_registrada_em = ?, assinatura_registrada_por = ?, assinatura_evidencia = ?, estado = 'assinado' WHERE id = ?").run(upId, now(), user.id, JSON.stringify(evid), d.id);
        registrarEvento({ d, user, decisao: 'assinatura_registrada', declaracao: 'A MA RY registrou a assinatura das partes com base na evidência descrita.', detalhes: evid, ctx });
        negocios?.notify(d.cliente_id, { titulo: 'Assinatura registrada: ' + d.titulo, texto: 'O documento consta como assinado pelas partes.', janela: 'documentos-autorizacoes' });
        audit(db, user.id, 'juridico_assinatura_registrada', d.id);
        return ok({ ok: true });
      }
      if (c === 'aplicar') { needAdmin(); return ok(aplicar(d, user)); }
      if (c === 'correcao') {
        needAdmin();
        const bb = await body(); const alvo = db.prepare('SELECT * FROM jur_eventos WHERE id = ? AND documento_id = ?').get(String(bb.evento_id || ''), d.id);
        if (!alvo) fail(404, 'Registro não encontrado neste documento.');
        const nota = str(bb.nota, 1000); if (nota.length < 10) fail(400, 'Explique a correção (mínimo de 10 caracteres).');
        const e = registrarEvento({ d, user, decisao: 'correcao', declaracao: 'Correção registrada pela MA RY. O registro original permanece guardado.', detalhes: { nota }, corrigeId: alvo.id, ctx });
        audit(db, user.id, 'juridico_correcao', alvo.id);
        return ok({ evento: e.id });
      }
    }
    if (a === 'eventos' && b && c === 'comprovante' && method === 'GET') {
      const e = db.prepare('SELECT * FROM jur_eventos WHERE id = ?').get(String(b));
      if (!e || (!admin && e.cliente_id !== user.id)) fail(404, 'Comprovante não encontrado.');
      const pg = pagina('Comprovante · ' + e.titulo, 'Comprovante de registro. Guarde este arquivo.', comprovanteHtml(e), { baixar: url.searchParams.get('baixar') === '1', nome: 'comprovante-' + e.id.slice(0, 8) });
      sendHtml(res, 200, pg.html, pg.headers); return true;
    }
    if (a === 'eventos' && !b && method === 'GET') {
      const cid = admin ? url.searchParams.get('cliente') : user.id;
      const rows = db.prepare(`SELECT e.id, e.documento_id, e.cliente_id, e.user_email, e.papel, e.modelo_slug, e.titulo, e.versao, e.decisao, e.declaracao, e.detalhes, e.corrige_id, e.em, e.hash_evento, u.email AS cliente_email
        FROM jur_eventos e LEFT JOIN users u ON u.id = e.cliente_id ${cid ? 'WHERE e.cliente_id = ?' : ''} ORDER BY e.rowid DESC LIMIT 500`).all(...(cid ? [cid] : []));
      return ok({ items: rows.map(r => ({ ...r, detalhes: json(r.detalhes, {}), nome: DECISOES[r.decisao] || r.decisao })) });
    }
    if (a === 'cliente' && b && method === 'GET') {
      needAdmin();
      const docs = db.prepare('SELECT d.*, m.slug, m.categoria FROM jur_documentos d JOIN jur_modelos m ON m.id = d.modelo_id WHERE d.cliente_id = ? ORDER BY d.criado DESC').all(String(b));
      return ok({ portfolio: portfolioDo(String(b)), items: docs.map(d => ({ id: d.id, titulo: d.titulo, tipo: d.tipo, versao: d.versao, estado: d.estado, estadoNome: ESTADOS_DOC[d.estado], categoria: d.categoria, criado: d.criado, aplicado_em: d.aplicado_em, situacao: situacao(d).texto, eventos: eventosDoc(d.id).map(e => ({ id: e.id, nome: e.nome, em: e.em, user_email: e.user_email, corrige_id: e.corrige_id, detalhes: e.detalhes })) })) });
    }
    if (a === 'divulgacao' && method === 'GET') {
      needAdmin();
      const filtro = url.searchParams.get('filtro') || '';
      const clientes = db.prepare("SELECT u.id, u.email, f.nome FROM users u LEFT JOIN fichas f ON f.user_id = u.id WHERE u.role = 'client' ORDER BY COALESCE(f.nome, u.email)").all();
      const items = clientes.map(c2 => ({ cliente_id: c2.id, nome: c2.nome || c2.email, email: c2.email, ...portfolioDo(c2.id) })).filter(x => !filtro || x.status === filtro);
      return ok({ aviso: 'Nada é divulgado automaticamente. Esta lista só mostra o que cada cliente decidiu; a seleção e a publicação são manuais.', items });
    }
    if (a === 'operacao' && b && method === 'GET') {
      const p = loadProject(db, b); if (!p || (!admin && p.row.client_id !== user.id)) fail(404, 'Projeto não encontrado.');
      const vig = obrigacoesVigentes(p.row.id);
      return ok({ ligado: p.data.contract?.juridico || null, obrigacoes: Object.fromEntries(Object.entries(vig).filter(([k]) => k !== 'recorrencia_id').map(([k, v]) => [k, { ...v, valor: k === 'valor' ? brl(v.valor) : v.valor }])), revisoes: contadorRevisoes(p) });
    }
    fail(404, 'Endereço não encontrado.');
  }

  try { sincronizar(); } catch (err) { console.error('Central Jurídica: biblioteca não sincronizada:', err.message); }
  return { handle, verificarAcaoProjeto, sincronizar, portfolioDo, renderizar: (f, v, o) => renderizar(f, v, { rotulos, ...o }) };
}
