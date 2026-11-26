// MA RY OS — Gestão de projetos e produtividade (Fase 3): tarefas universais de todos os departamentos.
// Kanban (A fazer → Em execução → Em aprovação → Concluído), subtarefas, dependências, checklist como critério de conclusão,
// tempo estimado × gasto (o gasto alimenta a rentabilidade do Financeiro), recorrência sem gerar repetido e capacidade semanal.
// As tarefas das agentes (Nana/Mary) continuam no módulo delas; aqui é o trabalho da MA RY.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';

export const COLUNAS = [['afazer', 'A fazer'], ['execucao', 'Em execução'], ['aprovacao', 'Em aprovação'], ['concluido', 'Concluído']];
export const AREAS = ['Social media', 'Design', 'Estratégia', 'Sites', 'E-commerce', 'Desenvolvimento', 'Automação', 'Tráfego pago', 'Comercial', 'Financeiro', 'Operação'];
const COLS = COLUNAS.map(c => c[0]);
const PRIORIDADES = ['baixa', 'normal', 'alta', 'urgente'];
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
const hoje = () => new Date().toISOString().slice(0, 10);
const num = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n >= 0 && n <= 1000 ? Math.round(n * 100) / 100 : null; };
const mondayOf = iso => { const x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
const somaDias = (iso, n) => { const x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const somaMes = iso => { const [a, m, d] = iso.split('-').map(Number); const ult = new Date(Date.UTC(a, m + 1, 0)).getUTCDate(); return new Date(Date.UTC(a, m, Math.min(d, ult))).toISOString().slice(0, 10); };

export function createProjetosOs(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_tarefas (
      id TEXT PRIMARY KEY, titulo TEXT NOT NULL, area TEXT NOT NULL DEFAULT '', cliente_id TEXT REFERENCES users(id) ON DELETE SET NULL, projeto_id TEXT, servico_id TEXT,
      coluna TEXT NOT NULL DEFAULT 'afazer', prioridade TEXT NOT NULL DEFAULT 'normal', responsavel TEXT NOT NULL DEFAULT 'Mary', inicio TEXT, prazo TEXT,
      estimado_h REAL, gasto_h REAL NOT NULL DEFAULT 0, depende_de TEXT NOT NULL DEFAULT '[]', checklist TEXT NOT NULL DEFAULT '[]', criterios TEXT NOT NULL DEFAULT '', descricao TEXT NOT NULL DEFAULT '',
      pai_id TEXT REFERENCES os_tarefas(id) ON DELETE CASCADE, recorrencia TEXT NOT NULL DEFAULT '', proxima_id TEXT, historico TEXT NOT NULL DEFAULT '[]', concluido_em TEXT, criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_tarefas_coluna ON os_tarefas(coluna, prazo);
    CREATE INDEX IF NOT EXISTS os_tarefas_pai ON os_tarefas(pai_id);
  `);
  const linha = r => r && { ...r, depende_de: JSON.parse(r.depende_de), checklist: JSON.parse(r.checklist), historico: JSON.parse(r.historico) };
  const tarefa = id => linha(db.prepare('SELECT * FROM os_tarefas WHERE id = ?').get(String(id || ''))) || fail(404, 'Tarefa não encontrada.');
  const config = (k, d) => { try { return db.prepare('SELECT valor FROM os_config WHERE chave = ?').get(k)?.valor ?? d; } catch { return d; } };

  /** O que impede concluir: dependências, subtarefas e checklist (critério de conclusão). */
  function bloqueios(t) {
    const b = [];
    for (const d of t.depende_de) { const x = db.prepare('SELECT titulo, coluna FROM os_tarefas WHERE id = ?').get(d); if (x && x.coluna !== 'concluido') b.push('depende de "' + x.titulo + '"'); }
    const subs = db.prepare("SELECT COUNT(*) n FROM os_tarefas WHERE pai_id = ? AND coluna != 'concluido'").get(t.id).n;
    if (subs) b.push(subs + ' subtarefa(s) em aberto');
    const falta = t.checklist.filter(i => !i.ok).length;
    if (falta) b.push(falta + ' item(ns) do checklist sem marcar');
    return b;
  }

  function quadro(filtro) {
    const nomes = new Map(db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) n FROM users WHERE role = 'client'").all().map(r => [r.id, r.n]));
    const projetos = new Map(db.prepare('SELECT id, title FROM projects').all().map(r => [r.id, r.title]));
    let ts = db.prepare("SELECT * FROM os_tarefas WHERE coluna != 'concluido' OR concluido_em > ? ORDER BY CASE prioridade WHEN 'urgente' THEN 0 WHEN 'alta' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END, COALESCE(prazo, '9999')")
      .all(new Date(Date.now() - 30 * 864e5).toISOString()).map(linha);
    if (filtro.cliente) ts = ts.filter(t => t.cliente_id === filtro.cliente);
    if (filtro.area) ts = ts.filter(t => t.area === filtro.area);
    if (filtro.responsavel) ts = ts.filter(t => t.responsavel === filtro.responsavel);
    const subsDe = new Map();
    for (const t of ts) if (t.pai_id) subsDe.set(t.pai_id, (subsDe.get(t.pai_id) || 0) + 1);
    const itens = ts.map(t => ({ id: t.id, titulo: t.titulo, area: t.area, coluna: t.coluna, prioridade: t.prioridade, responsavel: t.responsavel, prazo: t.prazo, inicio: t.inicio,
      cliente: nomes.get(t.cliente_id) || '', cliente_id: t.cliente_id, projeto: projetos.get(t.projeto_id) || '', estimado_h: t.estimado_h, gasto_h: t.gasto_h, pai_id: t.pai_id,
      subtarefas: subsDe.get(t.id) || 0, checklist: [t.checklist.filter(i => i.ok).length, t.checklist.length], recorrencia: t.recorrencia,
      atrasada: Boolean(t.prazo && t.prazo < hoje() && t.coluna !== 'concluido'), estourou: Boolean(t.estimado_h && t.gasto_h > t.estimado_h), bloqueada: t.coluna !== 'concluido' && t.depende_de.length ? bloqueios({ ...t, checklist: [] }).some(x => x.startsWith('depende')) : false }));
    // capacidade: horas que ainda faltam (estimado − gasto) das tarefas abertas, pela semana do prazo
    const cap = Number(config('capacidade_semanal_h', '40')) || 40, seg = mondayOf(hoje()), semanas = [];
    for (let i = 0; i < 6; i++) {
      const ini = somaDias(seg, i * 7), fim = somaDias(ini, 6);
      const doPeriodo = itens.filter(t => t.coluna !== 'concluido' && t.prazo && (i === 0 ? t.prazo <= fim : t.prazo >= ini && t.prazo <= fim));
      const h = doPeriodo.reduce((s, t) => s + Math.max(0, (t.estimado_h || 0) - (t.gasto_h || 0)), 0);
      semanas.push({ inicio: ini, fim, horas: Math.round(h * 10) / 10, tarefas: doPeriodo.length, semEstimativa: doPeriodo.filter(t => !t.estimado_h).length, capacidade: cap, sobrecarga: h > cap });
    }
    return { colunas: COLUNAS, areas: AREAS, prioridades: PRIORIDADES, itens, capacidade: cap, semanas,
      responsaveis: [...new Set(['Mary', ...itens.map(t => t.responsavel)])], resumo: { abertas: itens.filter(t => t.coluna !== 'concluido').length, atrasadas: itens.filter(t => t.atrasada).length, estouradas: itens.filter(t => t.estourou && t.coluna !== 'concluido').length } };
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user, url } = ctx;
    const ok = d => sendJson(res, 200, d), post = req.method === 'POST';
    if (rota === 'tarefas-os' && !post) return ok(quadro({ cliente: url.searchParams.get('cliente') || '', area: url.searchParams.get('area') || '', responsavel: url.searchParams.get('responsavel') || '' }));
    if (rota === 'tarefa-os' && id && !post) { const t = tarefa(id); return ok({ ...t, bloqueios: bloqueios(t), subtarefas: db.prepare('SELECT id, titulo, coluna FROM os_tarefas WHERE pai_id = ? ORDER BY criado').all(t.id) }); }
    if (!post || !['tarefa-os', 'capacidade'].includes(rota)) return false;
    const b = await readBody(req);
    if (rota === 'capacidade') { const h = num(b.horas); if (!h || h > 168) fail(400, 'Horas por semana inválidas.'); db.prepare("INSERT INTO os_config (chave, valor, atualizado) VALUES ('capacidade_semanal_h', ?, ?) ON CONFLICT(chave) DO UPDATE SET valor=excluded.valor, atualizado=excluded.atualizado").run(String(h), now()); return ok({ ok: true }); }
    const agora = now();
    if (id && sub === 'tempo') {
      const t = tarefa(id), h = num(b.horas); if (!h) fail(400, 'Informe as horas.');
      db.prepare('UPDATE os_tarefas SET gasto_h = gasto_h + ?, historico = ?, atualizado = ? WHERE id = ?').run(h, JSON.stringify([...t.historico, { em: agora, por: user.email, evento: `+${h}h registradas${str(b.nota, 200) ? ' · ' + str(b.nota, 200) : ''}` }].slice(-200)), agora, t.id);
      // o tempo do cliente alimenta a rentabilidade do Financeiro
      if (t.cliente_id) try { db.prepare('INSERT INTO os_horas (id, cliente_id, mes, horas, nota, criado) VALUES (?,?,?,?,?,?)').run(newId(), t.cliente_id, hoje().slice(0, 7), h, 'Tarefa: ' + t.titulo.slice(0, 120), agora); } catch {}
      return ok({ ok: true });
    }
    const t = id ? tarefa(id) : { id: newId(), historico: [], checklist: [], depende_de: [], gasto_h: 0, coluna: 'afazer', criado: agora, responsavel: 'Mary', prioridade: 'normal' };
    const h = [...t.historico];
    if (b.titulo !== undefined) { t.titulo = str(b.titulo, 200); }
    if (!t.titulo) fail(400, 'Dê um título à tarefa.');
    if (b.area !== undefined) t.area = AREAS.includes(b.area) ? b.area : '';
    if (b.cliente_id !== undefined) t.cliente_id = b.cliente_id ? db.prepare("SELECT id FROM users WHERE id = ? AND role = 'client'").get(String(b.cliente_id))?.id || fail(400, 'Cliente inválido.') : null;
    if (b.projeto_id !== undefined) t.projeto_id = b.projeto_id ? db.prepare('SELECT id FROM projects WHERE id = ?').get(String(b.projeto_id))?.id || fail(400, 'Projeto inválido.') : null;
    if (b.prioridade !== undefined) t.prioridade = PRIORIDADES.includes(b.prioridade) ? b.prioridade : 'normal';
    if (b.responsavel !== undefined) t.responsavel = str(b.responsavel, 80) || 'Mary';
    for (const k of ['inicio', 'prazo']) if (b[k] !== undefined) t[k] = isDate(b[k]) ? b[k] : null;
    if (t.inicio && t.prazo && t.inicio > t.prazo) fail(400, 'O início é depois do prazo.');
    if (b.estimado_h !== undefined) t.estimado_h = b.estimado_h === '' ? null : num(b.estimado_h);
    for (const k of ['criterios', 'descricao']) if (b[k] !== undefined) t[k] = str(b[k], 4000);
    if (b.recorrencia !== undefined) t.recorrencia = ['semanal', 'mensal'].includes(b.recorrencia) ? b.recorrencia : '';
    if (b.checklist !== undefined) t.checklist = (Array.isArray(b.checklist) ? b.checklist : []).slice(0, 60).map(i => ({ t: str(i.t, 200), ok: Boolean(i.ok) })).filter(i => i.t);
    if (b.pai_id !== undefined && !id) t.pai_id = b.pai_id ? tarefa(b.pai_id).id : null;
    if (b.depende_de !== undefined) {
      const ids = [...new Set((Array.isArray(b.depende_de) ? b.depende_de : []).map(String))].filter(x => x !== t.id);
      for (const d of ids) { tarefa(d); if (JSON.parse(db.prepare('SELECT depende_de FROM os_tarefas WHERE id = ?').get(d).depende_de).includes(t.id)) fail(400, 'Dependência circular.'); }
      t.depende_de = ids;
    }
    let criadaProxima = null;
    if (b.coluna !== undefined && b.coluna !== t.coluna) {
      if (!COLS.includes(b.coluna)) fail(400, 'Coluna inválida.');
      if (b.coluna === 'execucao' && id) { const dep = bloqueios({ ...t, checklist: [] }).filter(x => x.startsWith('depende')); if (dep.length) fail(400, 'Ainda não dá para começar: ' + dep.join('; ') + '.'); }
      if (b.coluna === 'concluido') { const bl = id ? bloqueios(t) : t.checklist.some(i => !i.ok) ? ['checklist incompleto'] : []; if (bl.length) fail(400, 'Ainda não dá para concluir: ' + bl.join('; ') + '.'); t.concluido_em = agora; }
      else t.concluido_em = null;
      h.push({ em: agora, por: user.email, evento: 'Coluna: ' + COLUNAS.find(c => c[0] === b.coluna)[1] });
      t.coluna = b.coluna;
      // recorrência: ao concluir, cria a próxima uma única vez
      if (t.coluna === 'concluido' && t.recorrencia && !t.proxima_id && t.prazo) {
        const prox = { id: newId(), prazo: t.recorrencia === 'semanal' ? somaDias(t.prazo, 7) : somaMes(t.prazo) };
        db.prepare(`INSERT INTO os_tarefas (id, titulo, area, cliente_id, projeto_id, servico_id, coluna, prioridade, responsavel, prazo, estimado_h, checklist, criterios, descricao, recorrencia, historico, criado, atualizado)
          VALUES (?,?,?,?,?,?, 'afazer', ?,?,?,?,?,?,?,?,?,?,?)`).run(prox.id, t.titulo, t.area || '', t.cliente_id || null, t.projeto_id || null, t.servico_id || null, t.prioridade, t.responsavel, prox.prazo, t.estimado_h ?? null,
          JSON.stringify(t.checklist.map(i => ({ t: i.t, ok: false }))), t.criterios || '', t.descricao || '', t.recorrencia, JSON.stringify([{ em: agora, por: 'sistema', evento: 'Criada pela recorrência ' + t.recorrencia }]), agora, agora);
        t.proxima_id = prox.id; criadaProxima = prox; h.push({ em: agora, por: 'sistema', evento: 'Próxima ocorrência criada para ' + prox.prazo.split('-').reverse().join('/') });
      }
    }
    if (!id) h.push({ em: agora, por: user.email, evento: 'Tarefa criada' });
    else if (b.coluna === undefined) h.push({ em: agora, por: user.email, evento: 'Editada' });
    const v = [t.titulo, t.area || '', t.cliente_id || null, t.projeto_id || null, t.coluna, t.prioridade, t.responsavel, t.inicio || null, t.prazo || null, t.estimado_h ?? null, JSON.stringify(t.depende_de), JSON.stringify(t.checklist), t.criterios || '', t.descricao || '', t.recorrencia || '', t.proxima_id || null, JSON.stringify(h.slice(-200)), t.concluido_em || null, agora];
    if (id) db.prepare('UPDATE os_tarefas SET titulo=?, area=?, cliente_id=?, projeto_id=?, coluna=?, prioridade=?, responsavel=?, inicio=?, prazo=?, estimado_h=?, depende_de=?, checklist=?, criterios=?, descricao=?, recorrencia=?, proxima_id=?, historico=?, concluido_em=?, atualizado=? WHERE id=?').run(...v, t.id);
    else db.prepare('INSERT INTO os_tarefas (titulo, area, cliente_id, projeto_id, coluna, prioridade, responsavel, inicio, prazo, estimado_h, depende_de, checklist, criterios, descricao, recorrencia, proxima_id, historico, concluido_em, atualizado, id, pai_id, criado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(...v, t.id, t.pai_id || null, t.criado);
    audit(db, user.id, id ? 'os_tarefa_editada' : 'os_tarefa_criada', t.id);
    return ok({ id: t.id, proxima: criadaProxima });
  }
  return { handle, quadro };
}
