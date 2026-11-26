// Coordenação entre os agentes do MA RY OS (Nena, Nany, Nana e Mary):
// tarefas estruturadas entre agentes, memória separada por agente e registro de execuções.
import { newId, now, audit } from './db.js';
import { fail } from './http.js';

export const AGENTES = {
  nena: { nome: 'Nena', papel: 'Atendimento público e comercial', acesso: 'publico' },
  nany: { nome: 'Nany', papel: 'Atendimento interno dos clientes', acesso: 'cliente' },
  nana: { nome: 'Nana', papel: 'Secretária executiva e coordenadora operacional', acesso: 'admin' },
  mary: { nome: 'Mary', papel: 'Alter ego digital e diretora criativa', acesso: 'admin' },
};
// Quem pode abrir tarefa para quem (comunicação só por tarefas estruturadas).
const PODE_ENVIAR = { nena: ['nana'], nany: ['nana'], nana: ['nana', 'mary'], mary: ['mary', 'nana'], fundadora: ['nana', 'mary'], sistema: ['nana'] };
export const SITUACOES = ['aberta', 'em_andamento', 'aguardando_fundadora', 'concluida', 'cancelada'];
export const PRIORIDADES = ['baixa', 'normal', 'alta', 'urgente'];
const clip = (v, max) => String(v ?? '').trim().slice(0, max);

export function createCoordenacao(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tarefas_agentes (
      id TEXT PRIMARY KEY, de TEXT NOT NULL, para TEXT NOT NULL, tipo TEXT NOT NULL, titulo TEXT NOT NULL, descricao TEXT NOT NULL DEFAULT '',
      prioridade TEXT NOT NULL DEFAULT 'normal', situacao TEXT NOT NULL DEFAULT 'aberta', projeto_id TEXT, cliente_id TEXT, atendimento_id TEXT, lead_id TEXT,
      historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS tarefas_agentes_para ON tarefas_agentes(para, situacao);
    CREATE TABLE IF NOT EXISTS memoria_agentes (
      id TEXT PRIMARY KEY, agente TEXT NOT NULL, tipo TEXT NOT NULL, titulo TEXT NOT NULL, conteudo TEXT NOT NULL, origem TEXT NOT NULL DEFAULT '', criado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS execucoes_agentes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, agente TEXT NOT NULL, ferramenta TEXT NOT NULL, resumo TEXT NOT NULL DEFAULT '', ok INTEGER NOT NULL,
      resultado TEXT NOT NULL DEFAULT '', atendimento_id TEXT, usuario_id TEXT, em TEXT NOT NULL);
  `);

  const parse = r => r && { ...r, historico: JSON.parse(r.historico) };

  return {
    criarTarefa({ de, para, tipo, titulo, descricao = '', prioridade = 'normal', projetoId = null, clienteId = null, atendimentoId = null, leadId = null }) {
      if (!PODE_ENVIAR[de]?.includes(para)) fail(403, `${AGENTES[de]?.nome || de} não pode enviar tarefas para ${AGENTES[para]?.nome || para}.`);
      const t = clip(titulo, 160); if (!t) fail(400, 'A tarefa precisa de um título.');
      // evita tarefa repetida: a mesma tarefa ainda aberta para o mesmo agente e projeto não é criada de novo
      const igual = db.prepare("SELECT id FROM tarefas_agentes WHERE para = ? AND tipo = ? AND titulo = ? AND COALESCE(projeto_id, '') = ? AND COALESCE(cliente_id, '') = ? AND situacao NOT IN ('concluida', 'cancelada')").get(para, clip(tipo, 40) || 'geral', t, projetoId || '', clienteId || '');
      if (igual) return igual.id;
      const id = newId(), at = now();
      const historico = [{ em: at, por: de, evento: 'Tarefa criada' }];
      db.prepare(`INSERT INTO tarefas_agentes (id, de, para, tipo, titulo, descricao, prioridade, projeto_id, cliente_id, atendimento_id, lead_id, historico, criado, atualizado)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, de, para, clip(tipo, 40) || 'geral', t, clip(descricao, 4000), PRIORIDADES.includes(prioridade) ? prioridade : 'normal',
        projetoId, clienteId, atendimentoId, leadId, JSON.stringify(historico), at, at);
      audit(db, null, `tarefa_${de}_para_${para}`, id);
      return id;
    },
    listarTarefas({ para, situacao, limite = 50 } = {}) {
      const where = [], args = [];
      if (para && para !== 'todas') { where.push('para = ?'); args.push(para); }
      if (situacao === 'abertas') where.push("situacao NOT IN ('concluida','cancelada')");
      else if (SITUACOES.includes(situacao)) { where.push('situacao = ?'); args.push(situacao); }
      return db.prepare(`SELECT * FROM tarefas_agentes ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
        ORDER BY CASE prioridade WHEN 'urgente' THEN 0 WHEN 'alta' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END, criado DESC LIMIT ?`).all(...args, Math.min(200, limite)).map(parse);
    },
    tarefa: id => parse(db.prepare('SELECT * FROM tarefas_agentes WHERE id = ?').get(String(id))),
    /** Atualiza a situação. Agentes só mexem nas próprias tarefas; a fundadora mexe em todas. */
    atualizarTarefa(id, { situacao, nota = '', por }) {
      const t = parse(db.prepare('SELECT * FROM tarefas_agentes WHERE id = ?').get(String(id)));
      if (!t) fail(404, 'Tarefa não encontrada.');
      if (por !== 'fundadora' && t.para !== por) fail(403, 'Esta tarefa é de outro agente.');
      if (situacao && !SITUACOES.includes(situacao)) fail(400, 'Situação inválida.');
      const evento = [situacao ? 'Situação: ' + situacao.replace('_', ' ') : '', clip(nota, 1000)].filter(Boolean).join(' · ') || 'Atualizada';
      t.historico.push({ em: now(), por, evento });
      db.prepare('UPDATE tarefas_agentes SET situacao = ?, historico = ?, atualizado = ? WHERE id = ?').run(situacao || t.situacao, JSON.stringify(t.historico), now(), t.id);
      audit(db, null, 'tarefa_atualizada_por_' + por, t.id);
      return true;
    },

    // ---------- Memória separada por agente ----------
    lembrar(agente, { tipo, titulo, conteudo, origem = '' }) {
      const ti = clip(titulo, 160), co = clip(conteudo, 6000);
      if (!ti || !co) fail(400, 'Memória precisa de título e conteúdo.');
      const id = newId();
      db.prepare('INSERT INTO memoria_agentes (id, agente, tipo, titulo, conteudo, origem, criado) VALUES (?,?,?,?,?,?,?)').run(id, agente, clip(tipo, 40) || 'nota', ti, co, clip(origem, 200), now());
      return id;
    },
    consultarMemoria(agente, { busca = '', tipo = '', limite = 20 } = {}) {
      const like = '%' + clip(busca, 80).replace(/[%_]/g, '') + '%';
      return db.prepare(`SELECT id, tipo, titulo, conteudo, criado FROM memoria_agentes WHERE agente = ? AND (? = '' OR tipo = ?) AND (titulo LIKE ? OR conteudo LIKE ?) ORDER BY criado DESC LIMIT ?`)
        .all(agente, tipo, tipo, like, like, Math.min(50, limite));
    },
    esquecer(agente, id) { return db.prepare('DELETE FROM memoria_agentes WHERE id = ? AND agente = ?').run(String(id), agente).changes > 0; },
    memoriaCompleta: agente => db.prepare('SELECT id, tipo, titulo, conteudo, criado FROM memoria_agentes WHERE agente = ? ORDER BY tipo, criado DESC').all(agente),

    // ---------- Registro de execuções ----------
    registrar({ agente, ferramenta, entrada, ok, resultado, atendimentoId, usuarioId }) {
      db.prepare('INSERT INTO execucoes_agentes (agente, ferramenta, resumo, ok, resultado, atendimento_id, usuario_id, em) VALUES (?,?,?,?,?,?,?,?)')
        .run(agente, ferramenta, clip(JSON.stringify(entrada ?? {}), 600), ok ? 1 : 0, clip(resultado, 600), atendimentoId || null, usuarioId || null, now());
    },
    execucoes: ({ agente, limite = 100 } = {}) => db.prepare(`SELECT * FROM execucoes_agentes ${agente ? 'WHERE agente = ?' : ''} ORDER BY id DESC LIMIT ?`).all(...(agente ? [agente, limite] : [limite])),
  };
}
