// MA RY OS — Estúdio criativo (Fase 3): brand kit, referências, bancos de imagem e audiovisual, personagens, templates,
// copy, roteiros, campanhas, versões, gerador de prompts, licenças e portfólio.
// Regras: imagem e audiovisual só com licença informada; licença "sem" ou vencida bloqueia aprovação e portfólio;
// referência é só inspiração interna; aprovado fica travado (muda só por nova versão); portfólio exige autorização escrita.
// A Mary (agente) apoia a direção criativa por tarefa, mas quem aprova é sempre a fundadora.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson, sendFile } from './http.js';
import { saveUpload, uploadPath, MB, IMAGES, AUDIO } from './storage.js';
import { cityPerfil } from './city.js';

export const TIPOS_ESTUDIO = [
  ['brandkit', 'Brand Kit', '🎨'], ['referencia', 'Referências', '📌'], ['imagem', 'Banco de imagens', '🖼️'], ['audiovisual', 'Banco audiovisual', '🎬'],
  ['personagem', 'Personagens', '🧚'], ['template', 'Templates', '🧩'], ['copy', 'Copywriting', '✍️'], ['roteiro', 'Roteiros', '🎞️'],
  ['campanha', 'Campanhas', '🚀'], ['prompt', 'Prompts', '🪄'],
];
export const LICENCAS = { propria: 'Criação própria (MA RY)', cliente: 'Material do cliente, com autorização', licenciada: 'Banco/licença paga', livre: 'Uso livre (licença aberta)', sem: 'Sem licença confirmada' };
const TIPOS = TIPOS_ESTUDIO.map(t => t[0]);
const PRECISA_LICENCA = ['imagem', 'audiovisual'];
const SUBTIPOS = { copy: ['headline', 'legenda', 'slogan', 'campanha'], roteiro: ['reels', 'anúncio', 'institucional'] };
const STATUS = ['rascunho', 'revisao', 'aprovado', 'arquivado'];
const ARQUIVOS = [...IMAGES, 'image/gif', 'application/pdf', ...AUDIO];
const GAVETAS_FATO = ['fatos', 'importados', 'comprovados', 'preferencias'];
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const lista = (v, max = 20) => (Array.isArray(v) ? v : String(v ?? '').split(/[\n,]/)).map(s => String(s).trim()).filter(Boolean).slice(0, max).map(s => s.slice(0, 120));
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const hoje = () => new Date().toISOString().slice(0, 10);

export function createEstudioOs(db, { coord, dataDir } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_criativos (
      id TEXT PRIMARY KEY, tipo TEXT NOT NULL, cliente_id TEXT REFERENCES users(id) ON DELETE SET NULL, titulo TEXT NOT NULL, texto TEXT NOT NULL DEFAULT '',
      dados TEXT NOT NULL DEFAULT '{}', tags TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', upload_id TEXT,
      licenca TEXT NOT NULL DEFAULT '', licenca_fonte TEXT NOT NULL DEFAULT '', licenca_validade TEXT, licenca_escopo TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'rascunho', aprovado_em TEXT, grupo_id TEXT NOT NULL, versao INTEGER NOT NULL DEFAULT 1, final INTEGER NOT NULL DEFAULT 0,
      portfolio INTEGER NOT NULL DEFAULT 0, portfolio_autorizacao TEXT NOT NULL DEFAULT '', portfolio_em TEXT,
      historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_criativos_tipo ON os_criativos(tipo, cliente_id);
    CREATE INDEX IF NOT EXISTS os_criativos_grupo ON os_criativos(grupo_id, versao);
  `);
  const linha = r => r && { ...r, dados: JSON.parse(r.dados), historico: JSON.parse(r.historico) };
  const item = id => linha(db.prepare('SELECT * FROM os_criativos WHERE id = ?').get(String(id || ''))) || fail(404, 'Item do estúdio não encontrado.');
  const nomes = () => new Map(db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) n FROM users WHERE role = 'client'").all().map(r => [r.id, r.n]));
  const hist = (it, evento) => JSON.stringify([...it.historico, { em: now(), evento }].slice(-60));

  /** Situação da licença: ok, falta, sem, vencida, vence (até 30 dias) ou interna (referência). */
  function licenca(it) {
    if (it.tipo === 'referencia') return 'interna';
    if (!it.licenca) return PRECISA_LICENCA.includes(it.tipo) ? 'falta' : 'ok';
    if (it.licenca === 'sem') return 'sem';
    if (it.licenca_validade && it.licenca_validade < hoje()) return 'vencida';
    if (it.licenca_validade && it.licenca_validade <= new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)) return 'vence';
    return 'ok';
  }
  const impedeUso = it => ({ falta: 'falta informar a licença', sem: 'está sem licença confirmada', vencida: 'está com a licença vencida', interna: 'é referência: serve só de inspiração interna' })[licenca(it)];

  function resumo(it, n) {
    return { id: it.id, tipo: it.tipo, titulo: it.titulo, cliente_id: it.cliente_id, cliente: it.cliente_id ? n.get(it.cliente_id) || '' : 'MA RY', status: it.status, versao: it.versao, final: Boolean(it.final),
      grupo_id: it.grupo_id, portfolio: Boolean(it.portfolio), licenca: it.licenca, situacao_licenca: licenca(it), licenca_validade: it.licenca_validade, tags: it.tags,
      subtipo: it.dados.subtipo || '', arquivo: it.upload_id ? db.prepare('SELECT name, type FROM uploads WHERE id = ?').get(it.upload_id) || null : null, link: it.link, atualizado: it.atualizado };
  }

  function painel(f) {
    const n = nomes();
    const todos = db.prepare('SELECT * FROM os_criativos ORDER BY atualizado DESC').all().map(linha);
    // por grupo, mostra a versão final (se houver) ou a mais recente
    const grupos = new Map();
    for (const it of todos) { const g = grupos.get(it.grupo_id) || []; g.push(it); grupos.set(it.grupo_id, g); }
    let vis = [...grupos.values()].map(g => ({ it: g.find(x => x.final) || g.reduce((a, b) => (b.versao > a.versao ? b : a)), versoes: g.length }));
    if (!f.arquivados) vis = vis.filter(v => v.it.status !== 'arquivado');
    const contagem = Object.fromEntries(TIPOS.map(t => [t, vis.filter(v => v.it.tipo === t).length]));
    if (f.tipo) vis = vis.filter(v => v.it.tipo === f.tipo);
    if (f.cliente) vis = vis.filter(v => (f.cliente === 'mary' ? !v.it.cliente_id : v.it.cliente_id === f.cliente));
    if (f.q) { const q = f.q.toLowerCase(); vis = vis.filter(v => (v.it.titulo + ' ' + v.it.tags + ' ' + v.it.texto).toLowerCase().includes(q)); }
    const ativos = todos.filter(x => x.status !== 'arquivado');
    return {
      tipos: TIPOS_ESTUDIO.map(([id, nome, icone]) => ({ id, nome, icone, total: contagem[id] })), licencas_tipos: LICENCAS, subtipos: SUBTIPOS,
      itens: vis.map(v => ({ ...resumo(v.it, n), versoes: v.versoes })),
      licencas: ativos.filter(x => ['falta', 'sem', 'vencida', 'vence'].includes(licenca(x))).map(x => resumo(x, n)),
      portfolio: ativos.filter(x => x.portfolio).map(x => ({ ...resumo(x, n), autorizacao: x.portfolio_autorizacao, portfolio_em: x.portfolio_em })),
      clientes: [...n].map(([id, nome]) => ({ id, nome })),
    };
  }

  function detalhe(id) {
    const it = item(id), n = nomes();
    const versoes = db.prepare('SELECT * FROM os_criativos WHERE grupo_id = ? ORDER BY versao DESC').all(it.grupo_id).map(linha).map(v => resumo(v, n));
    return { ...it, cliente: it.cliente_id ? n.get(it.cliente_id) || '' : 'MA RY', situacao_licenca: licenca(it), impede_uso: impedeUso(it) || '', versoes,
      arquivo: it.upload_id ? db.prepare('SELECT name, type, size FROM uploads WHERE id = ?').get(it.upload_id) || null : null };
  }

  function camposDe(b, tipo, base = {}) {
    const titulo = str(b.titulo ?? base.titulo, 160); if (!titulo) fail(400, 'Dê um título.');
    const cli = b.cliente_id !== undefined ? str(b.cliente_id, 60) || null : base.cliente_id ?? null;
    if (cli && !db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'client'").get(cli)) fail(400, 'Cliente não encontrado.');
    const lic = b.licenca !== undefined ? str(b.licenca, 20) : base.licenca || '';
    if (lic && !LICENCAS[lic]) fail(400, 'Tipo de licença inválido.');
    const validade = b.licenca_validade !== undefined ? (str(b.licenca_validade, 10) || null) : base.licenca_validade ?? null;
    if (validade && !isDate(validade)) fail(400, 'Validade da licença inválida.');
    const link = b.link !== undefined ? str(b.link, 500) : base.link || '';
    if (link && !/^https:\/\//i.test(link)) fail(400, 'O link precisa começar com https://');
    const dados = { ...(base.dados || {}) };
    if (b.cores !== undefined) dados.cores = lista(b.cores).filter(c => /^#[0-9a-f]{3,8}$/i.test(c));
    if (b.fontes !== undefined) dados.fontes = lista(b.fontes);
    for (const k of ['tom', 'formato', 'finalidade', 'elementos', 'publico']) if (b[k] !== undefined) dados[k] = str(b[k], 1000);
    if (b.subtipo !== undefined) { const s = str(b.subtipo, 30); if (s && SUBTIPOS[tipo] && !SUBTIPOS[tipo].includes(s)) fail(400, 'Subtipo inválido.'); dados.subtipo = s; }
    if (b.desdobramentos !== undefined) dados.desdobramentos = lista(b.desdobramentos, 50).filter(x => db.prepare('SELECT 1 FROM os_criativos WHERE id = ?').get(x));
    return { titulo, cliente_id: cli, texto: b.texto !== undefined ? str(b.texto, 20000) : base.texto || '', tags: b.tags !== undefined ? lista(b.tags).join(', ') : base.tags || '', link,
      licenca: lic, licenca_fonte: b.licenca_fonte !== undefined ? str(b.licenca_fonte, 300) : base.licenca_fonte || '', licenca_validade: validade,
      licenca_escopo: b.licenca_escopo !== undefined ? str(b.licenca_escopo, 500) : base.licenca_escopo || '', dados };
  }

  async function corpo(req) {
    const b = await readBody(req, 41 * MB);
    if (!b.multipart) return { b, file: null };
    return { b: b.fields, file: b.files.arquivo?.data?.length ? b.files.arquivo : null };
  }

  /** Prompt sem IA: junta brand kit aprovado (ou o mais recente) e só as respostas de fato da City. Hipóteses ficam de fora. */
  function gerarPrompt({ cliente_id, finalidade, formato, ferramenta, extra }) {
    const cli = str(cliente_id, 60) || null;
    const kit = linha(db.prepare("SELECT * FROM os_criativos WHERE tipo = 'brandkit' AND COALESCE(cliente_id,'') = ? AND status != 'arquivado' ORDER BY status = 'aprovado' DESC, final DESC, versao DESC LIMIT 1").get(cli || ''));
    const fatos = [];
    if (cli) for (const p of db.prepare('SELECT id FROM projects WHERE client_id = ? AND sample = 0 ORDER BY created_at DESC LIMIT 3').all(cli)) {
      let per; try { per = cityPerfil(db, p.id); } catch { per = null; }
      for (const r of per?.respostas || []) if (GAVETAS_FATO.includes(r.gaveta) && r.resposta && !r.especial && fatos.length < 12) fatos.push(`${r.pergunta}: ${typeof r.resposta === 'string' ? r.resposta : JSON.stringify(r.resposta)}`.slice(0, 240));
    }
    const nome = cli ? nomes().get(cli) || 'o cliente' : 'MA RY';
    const p = [`Crie ${str(formato, 80) || 'uma peça'} para ${nome}${finalidade ? ', com a finalidade de ' + str(finalidade, 300) : ''}.`];
    if (kit) {
      if (kit.dados.cores?.length) p.push('Paleta de cores: ' + kit.dados.cores.join(', ') + '.');
      if (kit.dados.fontes?.length) p.push('Tipografia: ' + kit.dados.fontes.join(', ') + '.');
      if (kit.dados.tom) p.push('Tom de voz: ' + kit.dados.tom + '.');
      if (kit.dados.elementos) p.push('Elementos gráficos: ' + kit.dados.elementos + '.');
    }
    if (fatos.length) p.push('Informações confirmadas pelo cliente:\n- ' + fatos.join('\n- '));
    if (extra) p.push(str(extra, 1000));
    p.push('Não use imagens, músicas ou marcas de terceiros sem licença. Evite aparência genérica de IA.');
    if (ferramenta) p.push('(Formato para ' + str(ferramenta, 60) + '.)');
    return { prompt: p.join('\n'), usou_brandkit: kit ? kit.titulo + ' v' + kit.versao + (kit.status === 'aprovado' ? '' : ' (ainda não aprovado)') : null, fatos: fatos.length };
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user, url } = ctx;
    if (rota !== 'estudio') return false;
    const ok = d => sendJson(res, 200, d), post = req.method === 'POST';
    if (!id && !post) return ok(painel({ tipo: url.searchParams.get('tipo') || '', cliente: url.searchParams.get('cliente') || '', q: str(url.searchParams.get('q'), 80), arquivados: url.searchParams.get('arquivados') === '1' }));
    if (id === 'prompt' && post) {
      const b = await readBody(req); const g = gerarPrompt(b);
      if (b.salvar) {
        const nid = newId(), at = now();
        db.prepare("INSERT INTO os_criativos (id, tipo, cliente_id, titulo, texto, dados, grupo_id, historico, criado, atualizado) VALUES (?, 'prompt', ?, ?, ?, ?, ?, ?, ?, ?)")
          .run(nid, str(b.cliente_id, 60) || null, str(b.titulo, 160) || 'Prompt: ' + (str(b.finalidade, 100) || 'sem finalidade'), g.prompt, JSON.stringify({ finalidade: str(b.finalidade, 300), formato: str(b.formato, 80) }), nid, JSON.stringify([{ em: at, evento: 'Gerado pelo gerador de prompts' }]), at, at);
        g.id = nid;
      }
      return ok(g);
    }
    if (!id && post) {
      const { b, file } = await corpo(req);
      const tipo = str(b.tipo, 20); if (!TIPOS.includes(tipo)) fail(400, 'Escolha o tipo.');
      const c = camposDe(b, tipo);
      if (PRECISA_LICENCA.includes(tipo) && !c.licenca) fail(400, 'Imagem e audiovisual só entram com a licença informada (pode ser "Sem licença confirmada", mas não fica em branco).');
      const up = file ? saveUpload(db, dataDir, { kind: 'estudio', owner: c.cliente_id, file, allowed: ARQUIVOS, maxBytes: 40 * MB }) : null;
      const nid = newId(), at = now();
      db.prepare(`INSERT INTO os_criativos (id, tipo, cliente_id, titulo, texto, dados, tags, link, upload_id, licenca, licenca_fonte, licenca_validade, licenca_escopo, grupo_id, historico, criado, atualizado)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(nid, tipo, c.cliente_id, c.titulo, c.texto, JSON.stringify(c.dados), c.tags, c.link, up?.id || null, c.licenca, c.licenca_fonte, c.licenca_validade, c.licenca_escopo, nid, JSON.stringify([{ em: at, evento: 'Criado' }]), at, at);
      audit(db, user.id, 'estudio_criado', tipo + ':' + nid);
      return ok({ ok: true, id: nid });
    }
    const it = item(id);
    if (!sub && !post) return ok(detalhe(id));
    if (sub === 'arquivo' && !post) {
      const row = it.upload_id && db.prepare('SELECT * FROM uploads WHERE id = ?').get(it.upload_id); if (!row) fail(404, 'Sem arquivo.');
      sendFile(req, res, uploadPath(dataDir, row), { type: row.type, name: row.name, inline: true, privateCache: true }); return;
    }
    if (!post) fail(404, 'Endereço não encontrado.');
    if (!sub) { // editar
      if (it.status === 'aprovado') fail(409, 'Este item está aprovado e travado. Para mudar, crie uma nova versão.');
      if (it.status === 'arquivado') fail(409, 'Item arquivado. Restaure antes de editar.');
      const { b, file } = await corpo(req); const c = camposDe(b, it.tipo, it);
      if (PRECISA_LICENCA.includes(it.tipo) && !c.licenca) fail(400, 'Informe a licença.');
      const up = file ? saveUpload(db, dataDir, { kind: 'estudio', owner: c.cliente_id, file, allowed: ARQUIVOS, maxBytes: 40 * MB }) : null;
      db.prepare('UPDATE os_criativos SET cliente_id=?, titulo=?, texto=?, dados=?, tags=?, link=?, upload_id=?, licenca=?, licenca_fonte=?, licenca_validade=?, licenca_escopo=?, historico=?, atualizado=? WHERE id=?')
        .run(c.cliente_id, c.titulo, c.texto, JSON.stringify(c.dados), c.tags, c.link, up?.id || it.upload_id, c.licenca, c.licenca_fonte, c.licenca_validade, c.licenca_escopo, hist(it, up ? 'Editado (arquivo novo)' : 'Editado'), now(), it.id);
      return ok({ ok: true });
    }
    if (sub === 'status') {
      const b = await readBody(req); const s = str(b.status, 20); if (!STATUS.includes(s)) fail(400, 'Situação inválida.');
      if (s === 'aprovado') { const imp = impedeUso(it); if (imp) fail(409, 'Não dá para aprovar: ' + imp + '.'); }
      if (it.status === 'aprovado' && s !== 'arquivado') fail(409, 'Aprovado fica travado. Crie uma nova versão para mudar.');
      const extra = s === 'arquivado' ? ', final = 0, portfolio = 0' : '';
      db.prepare(`UPDATE os_criativos SET status = ?, aprovado_em = ?, historico = ?, atualizado = ?${extra} WHERE id = ?`)
        .run(s, s === 'aprovado' ? now() : it.aprovado_em, hist(it, { rascunho: 'Voltou para rascunho', revisao: 'Enviado para revisão', aprovado: 'Aprovado pela fundadora', arquivado: 'Arquivado' }[s]), now(), it.id);
      audit(db, user.id, 'estudio_status_' + s, it.id); return ok({ ok: true });
    }
    if (sub === 'versao') { // nova versão: copia tudo, volta a rascunho
      const max = db.prepare('SELECT MAX(versao) v FROM os_criativos WHERE grupo_id = ?').get(it.grupo_id).v;
      const nid = newId(), at = now();
      db.prepare(`INSERT INTO os_criativos (id, tipo, cliente_id, titulo, texto, dados, tags, link, upload_id, licenca, licenca_fonte, licenca_validade, licenca_escopo, grupo_id, versao, historico, criado, atualizado)
        SELECT ?, tipo, cliente_id, titulo, texto, dados, tags, link, upload_id, licenca, licenca_fonte, licenca_validade, licenca_escopo, grupo_id, ?, ?, ?, ? FROM os_criativos WHERE id = ?`)
        .run(nid, max + 1, JSON.stringify([{ em: at, evento: 'Versão ' + (max + 1) + ' criada a partir da v' + it.versao }]), at, at, it.id);
      return ok({ ok: true, id: nid });
    }
    if (sub === 'final') {
      if (it.status !== 'aprovado') fail(409, 'Só uma versão aprovada pode ser a final.');
      db.prepare('UPDATE os_criativos SET final = 0 WHERE grupo_id = ?').run(it.grupo_id);
      db.prepare('UPDATE os_criativos SET final = 1, historico = ?, atualizado = ? WHERE id = ?').run(hist(it, 'Marcada como versão final'), now(), it.id);
      return ok({ ok: true });
    }
    if (sub === 'portfolio') {
      const b = await readBody(req);
      if (!b.incluir) { db.prepare('UPDATE os_criativos SET portfolio = 0, historico = ?, atualizado = ? WHERE id = ?').run(hist(it, 'Retirado do portfólio'), now(), it.id); return ok({ ok: true }); }
      if (it.status !== 'aprovado') fail(409, 'Só trabalho aprovado entra no portfólio.');
      const imp = impedeUso(it); if (imp) fail(409, 'Não pode ir para o portfólio: ' + imp + '.');
      const aut = str(b.autorizacao, 500);
      if (it.cliente_id && aut.length < 5) fail(400, 'Registre a autorização do cliente para divulgar (quem autorizou, como e quando).');
      db.prepare('UPDATE os_criativos SET portfolio = 1, portfolio_autorizacao = ?, portfolio_em = ?, historico = ?, atualizado = ? WHERE id = ?')
        .run(aut || 'Trabalho próprio da MA RY', now(), hist(it, 'Incluído no portfólio'), now(), it.id);
      audit(db, user.id, 'estudio_portfolio', it.id); return ok({ ok: true });
    }
    if (sub === 'mary') { // apoio da agente Mary: só tarefa; ela nunca aprova
      if (!coord) fail(503, 'Coordenação das agentes indisponível.');
      const b = await readBody(req); const pedido = str(b.pedido, 2000); if (!pedido) fail(400, 'Escreva o que você quer da Mary.');
      const tid = coord.criarTarefa({ de: 'fundadora', para: 'mary', tipo: 'direcao_criativa', titulo: 'Apoio criativo: ' + it.titulo, clienteId: it.cliente_id,
        descricao: `${pedido}\n\nItem do Estúdio criativo: ${it.titulo} (v${it.versao}, ${it.tipo}). A aprovação autoral final é da fundadora.` });
      db.prepare('UPDATE os_criativos SET historico = ?, atualizado = ? WHERE id = ?').run(hist(it, 'Pedido de apoio enviado à Mary'), now(), it.id);
      return ok({ ok: true, tarefa: tid });
    }
    fail(404, 'Endereço não encontrado.');
  }
  return { handle };
}
