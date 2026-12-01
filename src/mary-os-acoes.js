// MA RY OS — Central de ações estratégicas (auditoria de 30/11/2026).
// Uma recomendação (vinda da Inteligência, de uma leitura de Resultados, de um alerta ou escrita à mão) passa por decisão
// da fundadora: aceitar, rejeitar, adiar ou converter em ação operacional no departamento certo. A conversão grava na
// entidade que já existe (tarefa, lead, conteúdo, requisito, criativo, base de conhecimento) — nada é duplicado —
// e guarda o vínculo. Hipótese pode virar ação, mas nunca vira conhecimento oficial nem fato cadastral sem validação.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';

export const STATUS_ACAO = [['proposta', 'Aguardando decisão'], ['aceita', 'Aceita'], ['adiada', 'Adiada'], ['rejeitada', 'Rejeitada'], ['convertida', 'Em execução'], ['concluida', 'Concluída']];
export const CONVERSOES = [
  ['tarefa', 'Tarefa em Projetos e tarefas'], ['lead', 'Oportunidade no Comercial'], ['conteudo', 'Pauta no Calendário editorial'], ['requisito', 'Requisito no Desenvolvimento (SaaS)'],
  ['criativo', 'Item no Estúdio criativo'], ['conhecimento', 'Base de conhecimento (interna)'],
];
const DEPS = ['comercial', 'calendario', 'projetos', 'estudio', 'desenvolvimento', 'automacoes', 'financeiro', 'atendimento', 'resultados', 'inteligencia', 'agentes'];
const AREA = { comercial: 'Comercial', calendario: 'Social media', estudio: 'Design', desenvolvimento: 'Desenvolvimento', automacoes: 'Automação', financeiro: 'Financeiro', resultados: 'Estratégia', inteligencia: 'Estratégia', atendimento: 'Operação', agentes: 'Operação', projetos: 'Operação' };
const PRIORIDADES = ['baixa', 'normal', 'alta', 'urgente'];
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));

export function createAcoesOs(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_acoes (
      id TEXT PRIMARY KEY, cliente_id TEXT REFERENCES users(id) ON DELETE SET NULL, titulo TEXT NOT NULL, origem_tipo TEXT NOT NULL DEFAULT 'manual', origem_ref TEXT,
      origem_texto TEXT NOT NULL DEFAULT '', baseada_em_hipotese INTEGER NOT NULL DEFAULT 0, problema TEXT NOT NULL DEFAULT '', oportunidade TEXT NOT NULL DEFAULT '', evidencia TEXT NOT NULL DEFAULT '',
      recomendacao TEXT NOT NULL DEFAULT '', departamento TEXT NOT NULL DEFAULT 'projetos', servico TEXT NOT NULL DEFAULT '', prioridade TEXT NOT NULL DEFAULT 'normal',
      status TEXT NOT NULL DEFAULT 'proposta', decisao TEXT NOT NULL DEFAULT '', decidido_em TEXT, adiada_ate TEXT, vinculo_tipo TEXT, vinculo_id TEXT, resultado TEXT NOT NULL DEFAULT '',
      historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_acoes_status ON os_acoes(status, cliente_id);
  `);
  const nomes = () => new Map(db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) n FROM users WHERE role = 'client'").all().map(r => [r.id, r.n]));
  const linha = r => r && { ...r, historico: JSON.parse(r.historico) };
  const acao = id => linha(db.prepare('SELECT * FROM os_acoes WHERE id = ?').get(String(id || ''))) || fail(404, 'Ação não encontrada.');
  const hist = (h, evento) => JSON.stringify([...h, { em: now(), evento }].slice(-80));
  const muda = (a, campos, evento) => {
    const ks = Object.keys(campos);
    db.prepare(`UPDATE os_acoes SET ${ks.map(k => k + ' = ?').join(', ')}, historico = ?, atualizado = ? WHERE id = ?`).run(...ks.map(k => campos[k]), hist(a.historico, evento), now(), a.id);
  };

  /** Prefill a partir de um item da Inteligência: mantém a evidência e a natureza (hipótese continua marcada). */
  function deIntel(ref) {
    const i = db.prepare('SELECT * FROM os_intel_itens WHERE id = ?').get(String(ref || '')) || fail(404, 'Item da Inteligência não encontrado.');
    const dep = { servico: 'comercial', persona: 'calendario', dor: 'calendario', desejo: 'calendario', objecao: 'comercial', concorrente: 'inteligencia', forca: 'comercial', fraqueza: 'projetos', oportunidade: 'comercial', ameaca: 'inteligencia' }[i.tipo] || 'projetos';
    return { cliente_id: i.cliente_id, titulo: i.tipo === 'servico' ? 'Oferecer: ' + i.titulo : i.titulo, origem_texto: `${i.tipo}: ${i.titulo}${i.texto ? ' — ' + i.texto : ''}`, evidencia: `${i.origem === 'city' ? 'Briefing da The Mary City' : i.origem === 'sugestao' ? 'Regra do sistema' : 'Registro da MA RY'}${i.referencia ? ' · ' + i.referencia : ''} (${i.status})`,
      baseada_em_hipotese: i.status === 'hipotese' ? 1 : 0, departamento: dep, oportunidade: i.tipo === 'servico' ? i.titulo : '', problema: ['dor', 'fraqueza', 'ameaca', 'objecao'].includes(i.tipo) ? i.titulo : '' };
  }

  function criar(b) {
    let base = {};
    const tipo = ['intel', 'resultado', 'alerta', 'manual'].includes(b.origem_tipo) ? b.origem_tipo : 'manual';
    if (tipo === 'intel') {
      base = deIntel(b.origem_ref);
      const ja = db.prepare("SELECT id FROM os_acoes WHERE origem_tipo = 'intel' AND origem_ref = ? AND status NOT IN ('rejeitada','concluida')").get(str(b.origem_ref, 60));
      if (ja) return { id: ja.id, repetida: true };
    }
    const v = {
      cliente_id: str(b.cliente_id ?? base.cliente_id ?? '', 60) || null, titulo: str(b.titulo || base.titulo, 200), origem_tipo: tipo, origem_ref: str(b.origem_ref, 120) || null,
      origem_texto: str(b.origem_texto || base.origem_texto, 2000), baseada_em_hipotese: b.baseada_em_hipotese !== undefined ? (b.baseada_em_hipotese ? 1 : 0) : base.baseada_em_hipotese || 0,
      problema: str(b.problema ?? base.problema, 2000), oportunidade: str(b.oportunidade ?? base.oportunidade, 2000), evidencia: str(b.evidencia || base.evidencia, 2000), recomendacao: str(b.recomendacao, 3000),
      departamento: DEPS.includes(b.departamento) ? b.departamento : base.departamento || 'projetos', servico: str(b.servico, 160), prioridade: PRIORIDADES.includes(b.prioridade) ? b.prioridade : 'normal',
    };
    if (!v.titulo) fail(400, 'Dê um título à ação.');
    if (v.cliente_id && !db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'client'").get(v.cliente_id)) fail(400, 'Cliente não encontrado.');
    const id = newId(), ks = Object.keys(v);
    db.prepare(`INSERT INTO os_acoes (${ks.join(', ')}, historico, criado, atualizado, id) VALUES (${ks.map(() => '?').join(',')},?,?,?,?)`).run(...ks.map(k => v[k]), JSON.stringify([{ em: now(), evento: 'Recomendação registrada (' + tipo + ')' }]), now(), now(), id);
    return { id };
  }

  /** Converte numa entidade operacional que já existe. Uma vez só. */
  function converter(a, b) {
    if (a.vinculo_id) fail(409, 'Esta ação já foi convertida.');
    if (['rejeitada', 'concluida'].includes(a.status)) fail(409, 'Ação encerrada.');
    const tipo = str(b.tipo, 20); if (!CONVERSOES.some(c => c[0] === tipo)) fail(400, 'Escolha em que a ação vira.');
    const at = now(), texto = [a.recomendacao, a.problema && 'Problema: ' + a.problema, a.oportunidade && 'Oportunidade: ' + a.oportunidade, a.evidencia && 'Evidência: ' + a.evidencia, a.baseada_em_hipotese ? '⚠ Baseada em hipótese (não confirmada).' : ''].filter(Boolean).join('\n');
    let vid;
    if (tipo === 'tarefa') {
      vid = newId();
      db.prepare('INSERT INTO os_tarefas (id, titulo, area, cliente_id, prioridade, prazo, descricao, historico, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .run(vid, a.titulo, AREA[a.departamento] || 'Operação', a.cliente_id, a.prioridade, isDate(b.prazo) ? b.prazo : null, texto, JSON.stringify([{ em: at, por: 'Mary', evento: 'Criada a partir de uma ação estratégica' }]), at, at);
    } else if (tipo === 'lead') {
      const u = a.cliente_id ? db.prepare('SELECT email, name FROM users WHERE id = ?').get(a.cliente_id) : null;
      const contato = u?.email || str(b.contato, 254);
      const aberto = (contato || a.cliente_id) && db.prepare('SELECT id, data FROM leads').all().map(r => JSON.parse(r.data)).find(l => (a.cliente_id ? l.cliente_id === a.cliente_id : (l.contact || '').toLowerCase() === contato.toLowerCase()) && !['Fechado', 'Perdido'].includes(l.stage));
      if (aberto) { // já existe negociação aberta: anexa ao histórico em vez de duplicar
        aberto.history = [...(aberto.history || []), { at, event: 'Nova oportunidade (ação estratégica): ' + a.titulo }];
        db.prepare('UPDATE leads SET data = ? WHERE id = ?').run(JSON.stringify(aberto), aberto.id); vid = aberto.id;
      } else {
        const l = { id: newId(), name: u?.name || str(b.nome, 140) || a.titulo, business: '', source: 'Ação estratégica', contact: contato, evidence: a.evidencia, notes: texto, nextAction: a.titulo, meeting: '', proposal: '', nextDate: '', stage: 'Novo',
          history: [{ at, event: 'Criado a partir de uma ação estratégica' }], valorEstimado: 0, qualificacao: {}, cliente_id: a.cliente_id || null };
        db.prepare('INSERT INTO leads (id, data, created_at) VALUES (?, ?, ?)').run(l.id, JSON.stringify(l), at); vid = l.id;
      }
    } else if (tipo === 'conteudo') {
      const proj = db.prepare('SELECT id FROM projects WHERE client_id = ? AND sample = 0 AND id = COALESCE(?, id) ORDER BY created_at DESC').get(a.cliente_id, str(b.projeto_id, 60) || null) || fail(400, 'O cliente precisa de um projeto para receber a pauta.');
      vid = newId();
      db.prepare("INSERT INTO os_conteudos (id, projeto_id, data, formato, etapa, dados, historico, criado, atualizado) VALUES (?,?,?,?, 'ideia', ?, ?, ?, ?)")
        .run(vid, proj.id, isDate(b.data) ? b.data : null, ['Post', 'Carrossel', 'Reels', 'Stories', 'Vídeo'].includes(b.formato) ? b.formato : 'Post', JSON.stringify({ titulo: a.titulo, origem_acao: a.id, pilar: str(b.pilar, 120), objetivo: str(a.recomendacao || a.oportunidade, 500), referencias: a.evidencia.slice(0, 2000) }), JSON.stringify([{ em: at, evento: 'Pauta criada a partir de uma ação estratégica' }]), at, at);
    } else if (tipo === 'requisito') {
      const prod = db.prepare('SELECT id FROM os_produtos WHERE id = ?').get(str(b.produto_id, 60)) || fail(400, 'Escolha o produto.');
      vid = newId();
      db.prepare("INSERT INTO os_dev_itens (id, produto_id, tipo, titulo, descricao, severidade, situacao, historico, criado, atualizado) VALUES (?,?, 'requisito', ?, ?, 'media', 'aberto', ?, ?, ?)")
        .run(vid, prod.id, a.titulo, texto, JSON.stringify([{ em: at, evento: 'Criado a partir de uma ação estratégica' }]), at, at);
    } else if (tipo === 'criativo') {
      const t = ['campanha', 'copy', 'roteiro', 'referencia', 'brandkit', 'personagem', 'template'].includes(b.tipo_criativo) ? b.tipo_criativo : 'campanha';
      vid = newId();
      db.prepare('INSERT INTO os_criativos (id, tipo, cliente_id, titulo, texto, grupo_id, historico, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(vid, t, a.cliente_id, a.titulo, texto, vid, JSON.stringify([{ em: at, evento: 'Criado a partir de uma ação estratégica' }]), at, at);
    } else if (tipo === 'conhecimento') {
      if (a.baseada_em_hipotese) fail(409, 'Hipótese não entra na base de conhecimento. Valide a informação na Inteligência antes.');
      vid = newId();
      db.prepare('INSERT INTO conhecimento (id, titulo, categoria, conteudo, publico, ordem, updated_at) VALUES (?,?,?,?,0,0,?)').run(vid, a.titulo, 'Estratégia', texto || a.titulo, at); // interna: publicar é decisão separada
    }
    muda(a, { status: 'convertida', vinculo_tipo: tipo, vinculo_id: vid, decidido_em: a.decidido_em || at }, 'Convertida em ' + CONVERSOES.find(c => c[0] === tipo)[1]);
    return vid;
  }

  function painel(f) {
    const n = nomes(), hoje = new Date().toISOString().slice(0, 10);
    let rs = db.prepare('SELECT * FROM os_acoes ORDER BY CASE status WHEN \'proposta\' THEN 0 WHEN \'aceita\' THEN 1 WHEN \'convertida\' THEN 2 WHEN \'adiada\' THEN 3 ELSE 4 END, CASE prioridade WHEN \'urgente\' THEN 0 WHEN \'alta\' THEN 1 WHEN \'normal\' THEN 2 ELSE 3 END, criado DESC').all().map(linha);
    if (f.cliente) rs = rs.filter(a => a.cliente_id === f.cliente);
    if (f.status) rs = rs.filter(a => a.status === f.status);
    return { acoes: rs.map(a => ({ ...a, cliente: a.cliente_id ? n.get(a.cliente_id) || '' : 'MA RY', voltou: a.status === 'adiada' && a.adiada_ate && a.adiada_ate <= hoje })),
      contagem: Object.fromEntries(STATUS_ACAO.map(([k]) => [k, db.prepare('SELECT COUNT(*) n FROM os_acoes WHERE status = ?').get(k).n])),
      status: STATUS_ACAO, conversoes: CONVERSOES, departamentos: DEPS, clientes: [...n].map(([id, nome]) => ({ id, nome })),
      produtos: db.prepare('SELECT id, nome FROM os_produtos ORDER BY nome').all() };
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user, url } = ctx;
    if (rota !== 'acoes' && rota !== 'acao') return false;
    const ok = d => sendJson(res, 200, d), post = req.method === 'POST';
    if (rota === 'acoes' && !post) return ok(painel({ cliente: str(url.searchParams.get('cliente'), 60), status: str(url.searchParams.get('status'), 20) }));
    if (rota === 'acao' && !id && post) { const r = criar(await readBody(req)); audit(db, user.id, 'acao_criada', r.id); return ok(r); }
    const a = acao(id);
    if (!post) return ok(a);
    const b = await readBody(req);
    if (sub === 'aceitar') { if (a.status !== 'proposta' && a.status !== 'adiada') fail(409, 'Só dá para aceitar o que aguarda decisão.'); muda(a, { status: 'aceita', decisao: str(b.decisao, 1000), decidido_em: now() }, 'Aceita' + (b.decisao ? ': ' + str(b.decisao, 200) : '')); }
    else if (sub === 'rejeitar') { const m = str(b.decisao, 1000); if (!m) fail(400, 'Diga o motivo da rejeição.'); if (['convertida', 'concluida'].includes(a.status)) fail(409, 'Ação já em execução.'); muda(a, { status: 'rejeitada', decisao: m, decidido_em: now() }, 'Rejeitada: ' + m.slice(0, 200)); }
    else if (sub === 'adiar') { if (!isDate(b.ate)) fail(400, 'Escolha até quando adiar.'); if (['convertida', 'concluida', 'rejeitada'].includes(a.status)) fail(409, 'Não dá para adiar esta ação.'); muda(a, { status: 'adiada', adiada_ate: b.ate, decisao: str(b.decisao, 1000) }, 'Adiada até ' + b.ate.split('-').reverse().join('/')); }
    else if (sub === 'converter') { const vid = converter(a, b); audit(db, user.id, 'acao_convertida', a.id + ':' + vid); return ok({ ok: true, vinculo_id: vid }); }
    else if (sub === 'concluir') { const r = str(b.resultado, 3000); if (!r) fail(400, 'Registre o resultado obtido.'); muda(a, { status: 'concluida', resultado: r }, 'Concluída: ' + r.slice(0, 200)); }
    else if (!sub) { if (['concluida', 'rejeitada'].includes(a.status)) fail(409, 'Ação encerrada.'); const c = {}; for (const k of ['titulo', 'problema', 'oportunidade', 'evidencia', 'recomendacao', 'servico']) if (b[k] !== undefined) c[k] = str(b[k], k === 'titulo' ? 200 : 3000); if (DEPS.includes(b.departamento)) c.departamento = b.departamento; if (PRIORIDADES.includes(b.prioridade)) c.prioridade = b.prioridade; if (c.titulo === '') fail(400, 'Dê um título.'); if (Object.keys(c).length) muda(a, c, 'Editada'); }
    else fail(404, 'Endereço não encontrado.');
    return ok({ ok: true });
  }
  return { handle };
}
