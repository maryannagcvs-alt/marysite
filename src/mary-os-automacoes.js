// MA RY OS — Automações (Fase 4).
// 1) Automações entregues aos clientes (§12): mapeamento do processo, gatilho/condições/ações, integrações, custo, erros,
//    economia de tempo (antes × depois) e monitoramento. Ferramentas externas (n8n, Make, Zapier…) registram cada execução
//    por um endereço com token próprio; falha que pede intervenção humana aparece no painel.
// 2) Rotinas internas da MA RY (§22): cada regra começa DESLIGADA, tem modo "só sugerir" ou "executar" e limite de itens por rodada.
//    Decisões financeiras ficam travadas em "só sugerir". Nada é cobrado, publicado ou alterado em contrato por aqui.
import crypto from 'node:crypto';
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson } from './http.js';

export const AUTO_SITUACOES = [['mapeamento', 'Mapeando o processo'], ['proposta', 'Proposta'], ['desenvolvimento', 'Em desenvolvimento'], ['teste', 'Em teste'], ['ativa', 'Ativa'], ['pausada', 'Pausada'], ['desativada', 'Desativada']];
const SENSIBILIDADE = ['baixa', 'pessoais', 'sensiveis', 'financeiros'];
const FREQ_MES = { dia: 22, semana: 4.33, mes: 1 };
// regras internas (§22). `travada`: só pode sugerir. `onde`: já acontece em outro módulo (informativo).
export const ROTINAS = [
  { id: 'tarefas_atrasadas', quando: 'Uma tarefa estiver atrasada', faz: 'Sobe a prioridade para alta e emite alerta' },
  { id: 'renovacoes', quando: 'Um domínio, SSL, hospedagem ou licença estiver perto de vencer', faz: 'Cria pendência de renovação em Projetos e tarefas' },
  { id: 'onboarding', quando: 'Faltar informação do cliente para um site', faz: 'Cria pendência de onboarding (pedir os dados ao cliente)' },
  { id: 'automacao_falhou', quando: 'Uma automação de cliente falhar e pedir intervenção', faz: 'Cria tarefa para você verificar' },
  { id: 'cobranca', quando: 'Uma mensalidade vencer sem pagamento', faz: 'Lista para você decidir a cobrança', travada: 'Decisão financeira: só sugere. Boleto e Pix saem pelo Asaas quando você gerar.' },
  { id: 'risco', quando: 'Um cliente demonstrar insatisfação', faz: 'Sinaliza risco de cancelamento', travada: 'Relacionamento: só sinaliza, a conversa é sua.' },
];
export const JA_ACONTECE = [
  ['Uma proposta for aceita', 'Inicia a contratação e cria tarefa para a Nana', 'Comercial'],
  ['Um conteúdo for publicado', 'Registra a entrega do contrato e avança o Insta em Movimento', 'Calendário editorial'],
  ['Um SaaS apresentar falha', 'Registra o incidente e cria tarefa urgente para a Nana', 'Desenvolvimento'],
  ['Uma tarefa recorrente for concluída', 'Cria a próxima ocorrência uma única vez', 'Projetos e tarefas'],
  ['O Asaas confirmar um pagamento', 'Registra o pagamento e a taxa no Financeiro', 'Financeiro'],
  ['Um chamado chegar', 'Vira tarefa da Nana ou oportunidade no CRM, quando você manda', 'Atendimento'],
];
export const DEPENDE_IA = ['Nena qualificar um lead → atualizar o CRM', 'Reunião agendada → resumo comercial', 'Solicitação pela Nany → classificar e encaminhar', 'Campanha terminar → consolidar resultados'];

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const lista = v => (Array.isArray(v) ? v : String(v ?? '').split('\n')).map(x => String(x).trim()).filter(Boolean).slice(0, 40).map(x => x.slice(0, 300));
const num = v => { const s = String(v ?? '').trim(); if (!s) return null; const n = Number(s.replace(',', '.')); return Number.isFinite(n) && n >= 0 && n < 1e6 ? n : fail(400, 'Número inválido.'); };
const cents = v => { const s = String(v ?? '').trim(); if (!s) return 0; const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); if (!Number.isFinite(n) || n < 0) fail(400, 'Valor inválido.'); return Math.round(n * 100); };
const hoje = () => new Date().toISOString().slice(0, 10);
const hash = t => crypto.createHash('sha256').update(String(t)).digest('hex');
const SENHA = /\b(senha|password|passwd|pwd|token|api[_ -]?key|secret)\s*[:=]/i;

export function createAutomacoesOs(db, { coord, devOs, finOs, atendOs, agendar = false } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_automacoes (
      id TEXT PRIMARY KEY, cliente_id TEXT REFERENCES users(id) ON DELETE SET NULL, nome TEXT NOT NULL, situacao TEXT NOT NULL DEFAULT 'mapeamento',
      processo TEXT NOT NULL DEFAULT '', tarefa_repetitiva TEXT NOT NULL DEFAULT '', frequencia_qtd REAL, frequencia_por TEXT NOT NULL DEFAULT 'semana',
      minutos_antes REAL, minutos_depois REAL, sistemas TEXT NOT NULL DEFAULT '[]', responsavel TEXT NOT NULL DEFAULT '', excecoes TEXT NOT NULL DEFAULT '',
      dados TEXT NOT NULL DEFAULT '', sensibilidade TEXT NOT NULL DEFAULT 'baixa', gatilho TEXT NOT NULL DEFAULT '', condicoes TEXT NOT NULL DEFAULT '[]', acoes TEXT NOT NULL DEFAULT '[]',
      ferramenta TEXT NOT NULL DEFAULT '', custo_mensal INTEGER NOT NULL DEFAULT 0, erros TEXT NOT NULL DEFAULT '', token_hash TEXT, notas TEXT NOT NULL DEFAULT '',
      historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS os_automacao_execucoes (
      id TEXT PRIMARY KEY, automacao_id TEXT NOT NULL REFERENCES os_automacoes(id) ON DELETE CASCADE, em TEXT NOT NULL, ok INTEGER NOT NULL,
      mensagem TEXT NOT NULL DEFAULT '', afetados TEXT NOT NULL DEFAULT '', intervencao INTEGER NOT NULL DEFAULT 0, resolvida_em TEXT, origem TEXT NOT NULL DEFAULT 'manual');
    CREATE INDEX IF NOT EXISTS os_auto_exec ON os_automacao_execucoes(automacao_id, em);
    CREATE TABLE IF NOT EXISTS os_rotinas (id TEXT PRIMARY KEY, ativa INTEGER NOT NULL DEFAULT 0, modo TEXT NOT NULL DEFAULT 'sugerir', limite INTEGER NOT NULL DEFAULT 10, ultima TEXT, resultado TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS os_rotinas_log (id TEXT PRIMARY KEY, rotina TEXT NOT NULL, em TEXT NOT NULL, modo TEXT NOT NULL, origem TEXT NOT NULL, itens TEXT NOT NULL DEFAULT '[]');
  `);
  for (const r of ROTINAS) db.prepare('INSERT OR IGNORE INTO os_rotinas (id) VALUES (?)').run(r.id);

  const J = (r, ...ks) => r && Object.assign({}, r, ...ks.map(k => ({ [k]: JSON.parse(r[k]) })));
  const auto = id => J(db.prepare('SELECT * FROM os_automacoes WHERE id = ?').get(String(id || '')), 'sistemas', 'condicoes', 'acoes', 'historico') || fail(404, 'Automação não encontrada.');
  const nomes = () => new Map(db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) n FROM users WHERE role = 'client'").all().map(r => [r.id, r.n]));
  const hist = (h, evento) => JSON.stringify([...h, { em: now(), evento }].slice(-80));
  /** Economia: (antes − depois) × vezes por mês, em horas. Só calcula com os três números informados. */
  const economia = a => (a.frequencia_qtd && a.minutos_antes != null && a.minutos_depois != null) ? Math.round((a.minutos_antes - a.minutos_depois) * a.frequencia_qtd * (FREQ_MES[a.frequencia_por] || 1) / 60 * 10) / 10 : null;

  function monitor(a) {
    const ex = db.prepare('SELECT * FROM os_automacao_execucoes WHERE automacao_id = ? ORDER BY em DESC LIMIT 200').all(a.id);
    const ult30 = ex.filter(e => e.em > new Date(Date.now() - 30 * 864e5).toISOString());
    return { execucoes_30d: ult30.length, falhas_30d: ult30.filter(e => !e.ok).length, sucesso: ult30.length ? Math.round(ult30.filter(e => e.ok).length / ult30.length * 100) : null,
      ultima: ex[0] || null, intervencoes: ex.filter(e => e.intervencao && !e.resolvida_em).length };
  }

  function painel() {
    const n = nomes();
    const autos = db.prepare('SELECT * FROM os_automacoes ORDER BY situacao, nome').all().map(r => J(r, 'sistemas', 'condicoes', 'acoes', 'historico')).map(a => ({
      id: a.id, nome: a.nome, cliente: a.cliente_id ? n.get(a.cliente_id) || '' : 'MA RY', situacao: a.situacao, ferramenta: a.ferramenta, custo_mensal: a.custo_mensal, economia_h_mes: economia(a), monitor: monitor(a) }));
    const intervencoes = db.prepare(`SELECT e.*, a.nome FROM os_automacao_execucoes e JOIN os_automacoes a ON a.id = e.automacao_id WHERE e.intervencao = 1 AND e.resolvida_em IS NULL ORDER BY e.em DESC LIMIT 50`).all();
    const ativas = autos.filter(a => a.situacao === 'ativa');
    const rotinas = ROTINAS.map(r => ({ ...r, ...db.prepare('SELECT * FROM os_rotinas WHERE id = ?').get(r.id) }));
    return { automacoes: autos, intervencoes, rotinas, ja_acontece: JA_ACONTECE, depende_ia: DEPENDE_IA,
      log: db.prepare('SELECT * FROM os_rotinas_log ORDER BY em DESC LIMIT 30').all().map(l => ({ ...l, itens: JSON.parse(l.itens) })),
      resumo: { ativas: ativas.length, economia_h_mes: Math.round(ativas.reduce((t, a) => t + (a.economia_h_mes || 0), 0) * 10) / 10, custo_mensal: ativas.reduce((t, a) => t + a.custo_mensal, 0),
        falhas_30d: autos.reduce((t, a) => t + a.monitor.falhas_30d, 0), intervencoes: intervencoes.length },
      opcoes: { situacoes: AUTO_SITUACOES, sensibilidade: SENSIBILIDADE }, clientes: [...n].map(([id, nome]) => ({ id, nome })) };
  }

  // ---------- rotinas internas ----------
  const tarefaUnica = (titulo, { area, cliente_id = null, prioridade = 'alta', prazo = null, descricao = '' }) => {
    if (db.prepare("SELECT 1 FROM os_tarefas WHERE titulo = ? AND coluna != 'concluido'").get(titulo)) return false;
    const at = now();
    db.prepare('INSERT INTO os_tarefas (id, titulo, area, cliente_id, prioridade, prazo, descricao, historico, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(newId(), titulo, area, cliente_id, prioridade, prazo, descricao, JSON.stringify([{ em: at, por: 'sistema', evento: 'Criada por uma rotina automática' }]), at, at);
    return true;
  };
  const verificadores = {
    tarefas_atrasadas(executar, limite) {
      const ts = db.prepare("SELECT id, titulo, prioridade, prazo, historico FROM os_tarefas WHERE coluna != 'concluido' AND prazo < ? ORDER BY prazo LIMIT ?").all(hoje(), limite);
      return ts.map(t => {
        let feito = false;
        if (executar && ['baixa', 'normal'].includes(t.prioridade)) {
          const h = JSON.parse(t.historico); h.push({ em: now(), por: 'sistema', evento: 'Prioridade subiu para alta (atrasada)' });
          db.prepare("UPDATE os_tarefas SET prioridade = 'alta', historico = ?, atualizado = ? WHERE id = ?").run(JSON.stringify(h.slice(-80)), now(), t.id); feito = true;
        }
        return { texto: `"${t.titulo}" atrasada desde ${t.prazo.split('-').reverse().join('/')}`, feito };
      });
    },
    renovacoes(executar, limite) {
      const itens = (devOs?.atencao() || []).filter(a => a.vence).slice(0, limite);
      if (executar && itens.length) devOs.gerarRenovacoes();
      return itens.map(a => ({ texto: a.texto, feito: executar }));
    },
    onboarding(executar, limite) {
      const n = nomes(), out = [];
      for (const s of db.prepare("SELECT id, nome, cliente_id, dados_cliente FROM os_sites WHERE situacao IN ('desenvolvimento','homologacao') AND cliente_id IS NOT NULL").all()) {
        const dc = JSON.parse(s.dados_cliente);
        const falta = ['Objetivo', 'Marca', 'Estrutura', 'Conteúdo', 'Comercial', 'Operação', 'Pagamentos', 'Tecnologia', 'Jurídico', 'Marketing'].filter(k => !String(dc[k]?.texto || '').trim());
        if (!falta.length) continue;
        const titulo = `Pedir dados ao cliente: ${s.nome}`;
        out.push({ texto: `${s.nome} (${n.get(s.cliente_id) || ''}): faltam ${falta.join(', ')}`, feito: executar && tarefaUnica(titulo, { area: 'Sites', cliente_id: s.cliente_id, descricao: 'Faltam: ' + falta.join(', ') + '. Pedir pela Área do Cliente.' }) });
        if (out.length >= limite) break;
      }
      return out;
    },
    automacao_falhou(executar, limite) {
      return db.prepare(`SELECT e.*, a.nome, a.cliente_id FROM os_automacao_execucoes e JOIN os_automacoes a ON a.id = e.automacao_id WHERE e.intervencao = 1 AND e.resolvida_em IS NULL ORDER BY e.em DESC LIMIT ?`).all(limite)
        .map(e => ({ texto: `${e.nome}: ${e.mensagem || 'falhou'}${e.afetados ? ' · afetados: ' + e.afetados : ''}`, feito: executar && tarefaUnica(`Verificar automação: ${e.nome}`, { area: 'Automação', cliente_id: e.cliente_id, prioridade: 'urgente', descricao: e.mensagem }) }));
    },
    cobranca(_executar, limite) {
      const p = finOs?.painel(hoje().slice(0, 7)); const reais = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      return (p?.inadimplencia || []).slice(0, limite).map(c => ({ texto: `${c.cliente || 'Sem cliente'}: ${reais(c.total)} em atraso (${c.itens} cobrança(s), até ${c.maiorAtraso} dia(s))`, feito: false }));
    },
    risco(_executar, limite) {
      return (atendOs?.painel().risco || []).slice(0, limite).map(r => ({ texto: `${r.cliente}: ${r.sinais} sinal(is) de insatisfação (reclamações em 90 dias ou NPS até 6)`, feito: false }));
    },
  };
  function rodar(id, origem = 'manual') {
    const def = ROTINAS.find(r => r.id === id) || fail(404, 'Rotina não encontrada.');
    const cfg = db.prepare('SELECT * FROM os_rotinas WHERE id = ?').get(id);
    const executar = cfg.modo === 'executar' && !def.travada;
    const itens = verificadores[id](executar, cfg.limite);
    const resultado = itens.length ? `${itens.length} item(ns)${executar ? ', ' + itens.filter(i => i.feito).length + ' com ação' : ' sugerido(s)'}` : 'nada encontrado';
    db.prepare('UPDATE os_rotinas SET ultima = ?, resultado = ? WHERE id = ?').run(now(), resultado, id);
    db.prepare('INSERT INTO os_rotinas_log (id, rotina, em, modo, origem, itens) VALUES (?,?,?,?,?,?)').run(newId(), id, now(), executar ? 'executar' : 'sugerir', origem, JSON.stringify(itens));
    db.prepare('DELETE FROM os_rotinas_log WHERE id NOT IN (SELECT id FROM os_rotinas_log ORDER BY em DESC LIMIT 500)').run();
    return { itens, executar, resultado };
  }
  function rodarAtivas(origem) { const out = {}; for (const r of db.prepare('SELECT id FROM os_rotinas WHERE ativa = 1').all()) { try { out[r.id] = rodar(r.id, origem).resultado; } catch (e) { out[r.id] = 'erro: ' + e.message; } } return out; }
  if (agendar) { const t = setInterval(() => rodarAtivas('agendada'), 6 * 3600e3); t.unref?.(); }

  function salvar(b, atual) {
    const nome = str(b.nome ?? atual?.nome, 160); if (!nome) fail(400, 'Dê um nome à automação.');
    for (const t of [b.processo, b.notas, b.erros, b.gatilho, ...lista(b.acoes), ...lista(b.condicoes), ...lista(b.sistemas)]) if (SENHA.test(String(t || ''))) fail(400, 'Não guarde senhas, tokens ou chaves aqui. Use a conexão autorizada (OAuth) ou um cofre de credenciais.');
    const cli = b.cliente_id !== undefined ? (str(b.cliente_id, 60) || null) : atual?.cliente_id ?? null;
    if (cli && !db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'client'").get(cli)) fail(400, 'Cliente não encontrado.');
    const situacao = str(b.situacao ?? atual?.situacao ?? 'mapeamento', 20); if (!AUTO_SITUACOES.some(s => s[0] === situacao)) fail(400, 'Situação inválida.');
    const sens = str(b.sensibilidade ?? atual?.sensibilidade ?? 'baixa', 20); if (!SENSIBILIDADE.includes(sens)) fail(400, 'Sensibilidade inválida.');
    const v = {
      cliente_id: cli, nome, situacao, processo: str(b.processo ?? atual?.processo, 4000), tarefa_repetitiva: str(b.tarefa_repetitiva ?? atual?.tarefa_repetitiva, 1000),
      frequencia_qtd: b.frequencia_qtd !== undefined ? num(b.frequencia_qtd) : atual?.frequencia_qtd ?? null, frequencia_por: FREQ_MES[b.frequencia_por] ? b.frequencia_por : atual?.frequencia_por || 'semana',
      minutos_antes: b.minutos_antes !== undefined ? num(b.minutos_antes) : atual?.minutos_antes ?? null, minutos_depois: b.minutos_depois !== undefined ? num(b.minutos_depois) : atual?.minutos_depois ?? null,
      sistemas: JSON.stringify(b.sistemas !== undefined ? lista(b.sistemas) : atual?.sistemas || []), responsavel: str(b.responsavel ?? atual?.responsavel, 160), excecoes: str(b.excecoes ?? atual?.excecoes, 2000),
      dados: str(b.dados ?? atual?.dados, 1000), sensibilidade: sens, gatilho: str(b.gatilho ?? atual?.gatilho, 500), condicoes: JSON.stringify(b.condicoes !== undefined ? lista(b.condicoes) : atual?.condicoes || []),
      acoes: JSON.stringify(b.acoes !== undefined ? lista(b.acoes) : atual?.acoes || []), ferramenta: str(b.ferramenta ?? atual?.ferramenta, 80), custo_mensal: b.custo_mensal !== undefined ? cents(b.custo_mensal) : atual?.custo_mensal || 0,
      erros: str(b.erros ?? atual?.erros, 2000), notas: str(b.notas ?? atual?.notas, 4000),
    };
    // ativar exige o mínimo para operar com segurança: gatilho, ações, tratamento de erro e responsável; dados sensíveis pedem a descrição dos dados
    if (situacao === 'ativa' && atual?.situacao !== 'ativa') {
      const falta = [!v.gatilho && 'gatilho', JSON.parse(v.acoes).length === 0 && 'ações', !v.erros && 'tratamento de erros', !v.responsavel && 'responsável', sens !== 'baixa' && !v.dados && 'quais dados são usados'].filter(Boolean);
      if (falta.length) fail(409, 'Para ativar, preencha: ' + falta.join(', ') + '.');
    }
    const cols = Object.keys(v);
    const evento = !atual ? 'Cadastrada' : atual.situacao !== situacao ? 'Situação: ' + AUTO_SITUACOES.find(s => s[0] === situacao)[1] : 'Editada';
    if (atual) { db.prepare(`UPDATE os_automacoes SET ${cols.map(c => c + '=?').join(', ')}, historico=?, atualizado=? WHERE id=?`).run(...cols.map(c => v[c]), hist(atual.historico, evento), now(), atual.id); return atual.id; }
    const id = newId(); db.prepare(`INSERT INTO os_automacoes (${cols.join(', ')}, historico, criado, atualizado, id) VALUES (${cols.map(() => '?').join(',')},?,?,?,?)`).run(...cols.map(c => v[c]), hist([], evento), now(), now(), id);
    return id;
  }
  function registrar(a, b, origem) {
    const ok = b.ok === true || b.ok === 'true' || b.ok === 1, intervencao = !ok && (b.intervencao === undefined ? true : Boolean(b.intervencao) && b.intervencao !== 'false');
    db.prepare('INSERT INTO os_automacao_execucoes (id, automacao_id, em, ok, mensagem, afetados, intervencao, origem) VALUES (?,?,?,?,?,?,?,?)')
      .run(newId(), a.id, now(), ok ? 1 : 0, str(b.mensagem, 1000), str(b.afetados, 1000), intervencao ? 1 : 0, origem);
    db.prepare('DELETE FROM os_automacao_execucoes WHERE automacao_id = ? AND id NOT IN (SELECT id FROM os_automacao_execucoes WHERE automacao_id = ? ORDER BY em DESC LIMIT 2000)').run(a.id, a.id);
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user } = ctx;
    if (!['automacoes', 'automacao', 'rotina'].includes(rota)) return false;
    const ok = d => sendJson(res, 200, d), post = req.method === 'POST';
    if (rota === 'automacoes' && !post) return ok(painel());
    if (rota === 'automacao') {
      if (!id && post) { const nid = salvar(await readBody(req), null); audit(db, user.id, 'automacao_criada', nid); return ok({ ok: true, id: nid }); }
      const a = auto(id);
      if (!sub && !post) return ok({ ...a, token_hash: undefined, tem_token: Boolean(a.token_hash), economia_h_mes: economia(a), monitor: monitor(a),
        execucoes: db.prepare('SELECT * FROM os_automacao_execucoes WHERE automacao_id = ? ORDER BY em DESC LIMIT 40').all(a.id) });
      if (!post) fail(404, 'Endereço não encontrado.');
      if (!sub) { salvar(await readBody(req), a); return ok({ ok: true }); }
      if (sub === 'token') { // gera um token novo; o anterior deixa de valer. Só é mostrado agora.
        const t = 'mary_' + crypto.randomBytes(24).toString('base64url');
        db.prepare('UPDATE os_automacoes SET token_hash = ?, historico = ?, atualizado = ? WHERE id = ?').run(hash(t), hist(a.historico, 'Token de registro gerado'), now(), a.id);
        audit(db, user.id, 'automacao_token', a.id);
        return ok({ token: t, endereco: '/api/automacoes/' + a.id + '/execucao' });
      }
      if (sub === 'execucao') { registrar(a, await readBody(req), 'manual'); return ok({ ok: true }); }
      if (sub === 'resolver') { const b = await readBody(req); db.prepare('UPDATE os_automacao_execucoes SET resolvida_em = ? WHERE id = ? AND automacao_id = ?').run(now(), str(b.execucao_id, 60), a.id); return ok({ ok: true }); }
    }
    if (rota === 'rotina' && id && post) {
      const def = ROTINAS.find(r => r.id === id) || fail(404, 'Rotina não encontrada.');
      if (sub === 'rodar') { const r = rodar(id, 'manual'); audit(db, user.id, 'rotina_rodada', id); return ok(r); }
      const b = await readBody(req);
      const modo = b.modo !== undefined ? str(b.modo, 10) : null;
      if (modo && !['sugerir', 'executar'].includes(modo)) fail(400, 'Modo inválido.');
      if (modo === 'executar' && def.travada) fail(409, def.travada);
      const limite = b.limite !== undefined ? Math.max(1, Math.min(50, parseInt(b.limite, 10) || 10)) : null;
      db.prepare('UPDATE os_rotinas SET ativa = COALESCE(?, ativa), modo = COALESCE(?, modo), limite = COALESCE(?, limite) WHERE id = ?').run(b.ativa === undefined ? null : (b.ativa ? 1 : 0), modo, limite, id);
      audit(db, user.id, 'rotina_config', id + ':' + JSON.stringify(b).slice(0, 80)); return ok({ ok: true });
    }
    fail(404, 'Endereço não encontrado.');
  }

  /** Endereço público para ferramentas externas registrarem execuções: POST /api/automacoes/:id/execucao com o cabeçalho Authorization: Bearer <token>. */
  async function webhook(ctx) {
    const { req, res, url } = ctx;
    const m = /^\/api\/automacoes\/([\w-]+)\/execucao$/.exec(url.pathname); if (!m) return false;
    if (req.method !== 'POST') fail(405, 'Use POST.');
    const a = db.prepare('SELECT id, token_hash FROM os_automacoes WHERE id = ?').get(m[1]);
    const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const okTok = a?.token_hash && t && crypto.timingSafeEqual(Buffer.from(hash(t)), Buffer.from(a.token_hash));
    if (!okTok) fail(401, 'Token inválido.');
    registrar(a, await readBody(req, 16 * 1024), 'webhook');
    sendJson(res, 200, { ok: true }); return true;
  }
  return { handle, webhook, rodarAtivas };
}
