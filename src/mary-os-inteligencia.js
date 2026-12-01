// MA RY OS — Inteligência de dados (Fase 2, §4): transforma o briefing da The Mary City em dado estruturado e reutilizável.
// Banco de inteligência (15 usos administrativos), lacunas e contradições, diagnósticos de maturidade calculados das respostas,
// SWOT, personas, dores/desejos/objeções, concorrentes, jornada e oportunidades de novos serviços.
// Toda informação tem origem, data, responsável e status. Hipótese nunca vira fato sozinha: sugestão do sistema (ou de IA)
// nasce como hipótese e só a fundadora valida, com registro de quem e quando.
import { newId, now, audit } from './db.js';
import { fail, readBody, sendJson, sendHtml } from './http.js';
import { cityPerfil } from './city.js';

// informação do briefing → uso administrativo (tabela do §4); classificado pela chave semântica da pergunta
export const CATEGORIAS = [
  ['publico', 'Público-alvo', 'Personas, segmentação e campanhas', /^publico\.(?!objecoes|dores|desejos)/],
  ['concorrentes', 'Concorrentes', 'Monitoramento e benchmarking', /^(concorrencia\.|saas\.concorrentes)/],
  ['produtos', 'Produtos e serviços', 'Calendário editorial, catálogo e site', /^(oferta\.(?!meses)|info\.produtos|loja\.qtd|alimentacao\.cardapio|beleza\.servicos|agenda\.servicos|imob\.tipos|moda\.colecoes|empresa\.modelo)/],
  ['ticket', 'Ticket médio', 'Estratégia comercial e campanhas', /^financeiro\.(ticket_medio|margem|volume)/],
  ['objecoes', 'Principais objeções', 'Copywriting e treinamento das IAs', /^(publico\.objecoes|publico\.desconfianca|perda\.motivos|comercial\.dificuldades)/],
  ['faq', 'Perguntas frequentes', 'Base de conhecimento do atendimento', /^conteudo\.duvidas/],
  ['horarios', 'Horários de funcionamento', 'Site, atendimento e automações', /^(empresa\.(abre|fecha|dias|horario_especial)|agenda\.disponibilidade)/],
  ['identidade', 'Identidade visual', 'Biblioteca criativa e geração de peças', /^(visual\.|voz\.)/],
  ['objetivos', 'Objetivos comerciais', 'Metas e indicadores', /^(metas\.|objetivo\.|financeiro\.(faturamento_meta|prazo_meta)|indicadores\.)/],
  ['processos', 'Processos manuais', 'Diagnóstico de automação', /^(ops\.(?!ferramentas)|automacao\.)/],
  ['sistemas', 'Sistemas existentes', 'Arquitetura de integração', /^(ops\.ferramentas|sistema\.|web\.(plataforma|integracoes|site_atual)|loja\.integracoes)/],
  ['reclamacoes', 'Reclamações recorrentes', 'Diagnóstico de experiência do consumidor', /^(atendimento\.reclamacoes|crise\.|expectativas\.frustradas|reputacao\.)/],
  ['sazonalidade', 'Sazonalidade', 'Campanhas e calendário comercial', /^(calendario\.|oferta\.meses|alimentacao\.pico)/],
  ['capacidade', 'Capacidade de atendimento', 'Planejamento de aquisição', /^(operacao\.capacidade|equipe\.|alimentacao\.lugares|agenda\.profissionais)/],
  ['diferenciais', 'Diferenciais', 'Posicionamento e argumentação de vendas', /^(mercado\.diferenciais|marca\.(proposito|lembrada_por|valores))/],
];
export const TIPOS_INTEL = [['forca', 'SWOT · Força'], ['fraqueza', 'SWOT · Fraqueza'], ['oportunidade', 'SWOT · Oportunidade'], ['ameaca', 'SWOT · Ameaça'], ['persona', 'Persona'], ['dor', 'Dor'], ['desejo', 'Desejo'], ['objecao', 'Objeção'], ['concorrente', 'Concorrente'], ['jornada', 'Etapa da jornada'], ['servico', 'Oportunidade de novo serviço'], ['nota', 'Observação estratégica']];
const STATUS = ['hipotese', 'informado', 'validado', 'descartado'];
// o que vem do briefing vira item, mantendo a natureza da gaveta (hipótese do empresário continua hipótese)
const DO_BRIEFING = { 'swot.forcas': 'forca', 'swot.fraquezas': 'fraqueza', 'swot.oportunidades': 'oportunidade', 'swot.ameacas': 'ameaca', 'publico.dores': 'dor', 'publico.desejos': 'desejo', 'publico.objecoes': 'objecao', 'concorrencia.diretos': 'concorrente', 'concorrencia.indiretos': 'concorrente', 'concorrencia.digitais': 'concorrente' };
// diagnóstico de maturidade: critérios objetivos sobre as respostas (sem resposta não conta nem a favor nem contra)
const DIAGNOSTICOS = {
  digital: ['Maturidade digital', [['Tem site próprio', 'web.site_atual'], ['Está em redes sociais', 'digital.redes'], ['Publica com frequência', 'digital.frequencia'], ['Acompanha métricas', 'metricas.acesso'], ['Já anuncia ou quer anunciar', 'trafego.anunciar'], ['Tem domínio próprio', 'web.dominio']]],
  comercial: ['Maturidade comercial', [['Tem processo de venda definido', 'comercial.processo'], ['Sabe quantos leads recebe', 'comercial.leads_mes'], ['Conhece a taxa de conversão', 'comercial.conversao'], ['Conhece o custo de aquisição', 'comercial.cac'], ['Faz follow-up', 'vendas.followup'], ['Tem pós-venda', 'relacionamento.posvenda'], ['Conhece o ticket médio', 'financeiro.ticket_medio']]],
  marca: ['Diagnóstico de marca', [['Tem identidade visual', 'visual.tem_identidade'], ['Propósito definido', 'marca.proposito'], ['Valores definidos', 'marca.valores'], ['Personalidade definida', 'marca.personalidade'], ['Tom de voz definido', 'voz.estilo'], ['Sabe como quer ser percebida', 'marca.percepcao_desejada'], ['Marca registrada', 'empresa.marca_registrada']]],
  tecnologia: ['Diagnóstico tecnológico', [['Usa ferramentas de gestão', 'ops.ferramentas'], ['Não depende só de planilhas', 'ops.planilhas', true], ['Tem integrações entre sistemas', 'sistema.integracoes'], ['Informação não se perde', 'ops.perda_info', true], ['Interesse em IA/automação', 'ia.interesse']]],
};
const NEG = /^(nao|não|nenhum|nenhuma|nunca|nao_sei|nao_definido|nao_aplica|prefiro_nao|sem|false|0)$/i;
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const texto = v => Array.isArray(v) ? v.map(texto).filter(Boolean).join(', ') : v && typeof v === 'object' ? Object.values(v).map(texto).filter(Boolean).join(', ') : String(v ?? '');
const statusDaGaveta = g => (g === 'comprovados' ? 'validado' : ['hipoteses', 'interpretacoes'].includes(g) ? 'hipotese' : 'informado');

export function createInteligenciaOs(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS os_intel_itens (
      id TEXT PRIMARY KEY, cliente_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, tipo TEXT NOT NULL, titulo TEXT NOT NULL, texto TEXT NOT NULL DEFAULT '',
      dados TEXT NOT NULL DEFAULT '{}', origem TEXT NOT NULL DEFAULT 'fundadora', referencia TEXT NOT NULL DEFAULT '', responsavel TEXT NOT NULL DEFAULT 'Mary',
      status TEXT NOT NULL DEFAULT 'hipotese', validado_em TEXT, validado_nota TEXT NOT NULL DEFAULT '', historico TEXT NOT NULL DEFAULT '[]', criado TEXT NOT NULL, atualizado TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS os_intel_cliente ON os_intel_itens(cliente_id, tipo);
    CREATE TABLE IF NOT EXISTS os_intel_diag (cliente_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, dimensao TEXT NOT NULL, nota TEXT NOT NULL DEFAULT '', comentario TEXT NOT NULL DEFAULT '', em TEXT NOT NULL, PRIMARY KEY (cliente_id, dimensao));
  `);
  const nomes = () => new Map(db.prepare("SELECT id, COALESCE(NULLIF(name,''), email) n FROM users WHERE role = 'client'").all().map(r => [r.id, r.n]));
  const cliente = id => { const c = str(id, 60); if (!db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'client'").get(c)) fail(404, 'Cliente não encontrado.'); return c; };
  const linha = r => r && { ...r, dados: JSON.parse(r.dados), historico: JSON.parse(r.historico) };
  const hist = (h, evento) => JSON.stringify([...h, { em: now(), evento }].slice(-60));

  /** Respostas da City de todos os projetos reais do cliente, com chave, gaveta, origem e data. */
  function respostas(cli) {
    const out = []; let progresso = null, contradicoes = 0;
    for (const p of db.prepare('SELECT id, title FROM projects WHERE client_id = ? AND sample = 0 ORDER BY created_at DESC').all(cli)) {
      let per; try { per = cityPerfil(db, p.id); } catch { per = null; } if (!per) continue;
      progresso = progresso ?? per.progresso;
      for (const r of per.respostas) { if (r.gaveta === 'contradicoes') contradicoes++; if (r.gaveta === 'fora') continue; out.push({ ...r, projeto: p.title, texto: texto(r.resposta) }); }
    }
    return { itens: out, progresso, contradicoes };
  }

  function banco(cli) {
    const { itens, progresso, contradicoes } = respostas(cli), antigo = new Date(Date.now() - 180 * 864e5).toISOString();
    const cats = CATEGORIAS.map(([id, nome, uso, re]) => {
      const rs = itens.filter(r => r.chave && re.test(r.chave)).map(r => ({ pergunta: r.pergunta, resposta: r.texto, local: r.local, origem: r.origem, atualizado: r.atualizado, status: statusDaGaveta(r.gaveta), gaveta: r.gaveta, desatualizado: Boolean(r.atualizado && r.atualizado < antigo), especial: r.especial || '' }));
      return { id, nome, uso, respostas: rs, falta: !rs.some(r => r.resposta && !r.especial) };
    });
    return { categorias: cats, progresso, contradicoes, total: itens.length, desatualizadas: itens.filter(r => r.atualizado && r.atualizado < antigo).length, porChave: new Map(itens.filter(r => r.chave).map(r => [r.chave, r])) };
  }

  function diagnosticos(cli, porChave) {
    const notas = new Map(db.prepare('SELECT * FROM os_intel_diag WHERE cliente_id = ?').all(cli).map(r => [r.dimensao, r]));
    return Object.entries(DIAGNOSTICOS).map(([id, [nome, crit]]) => {
      const cs = crit.map(([rotulo, chave, inverso]) => {
        const r = porChave.get(chave); if (!r || !r.texto || r.especial) return { rotulo, situacao: 'sem resposta' };
        const negativo = NEG.test(r.texto.trim()) || /^(nao|não)\b/i.test(r.texto.trim());
        return { rotulo, situacao: (inverso ? negativo : !negativo) ? 'sim' : 'não', resposta: r.texto.slice(0, 160) };
      });
      const resp = cs.filter(c => c.situacao !== 'sem resposta'), sim = resp.filter(c => c.situacao === 'sim').length;
      const pontos = resp.length >= 3 ? Math.round(sim / resp.length * 100) : null;
      return { id, nome, criterios: cs, pontos, nivel: pontos === null ? 'dados insuficientes' : pontos < 40 ? 'inicial' : pontos < 70 ? 'em desenvolvimento' : 'estruturado',
        respondidos: resp.length, total: cs.length, avaliacao: notas.get(id) || null };
    });
  }

  /** Oportunidades de novos serviços por regras fixas, sempre como hipótese para a fundadora avaliar. */
  function oportunidades(porChave, b) {
    const t = k => porChave.get(k)?.texto || '', tem = k => { const v = t(k); return v && !NEG.test(v.trim()); }, nao = k => { const v = t(k).trim(); return v && (NEG.test(v) || /^(nao|não)\b/i.test(v)); };
    const o = [];
    if (tem('ops.planilhas') || tem('ops.gargalos') || tem('ops.atividades')) o.push(['Automação de processos', 'Há tarefas repetitivas, planilhas ou gargalos citados no briefing.']);
    if (nao('web.site_atual') || tem('web.problemas')) o.push(['Site ou loja virtual', nao('web.site_atual') ? 'A empresa não tem site próprio.' : 'O site atual tem problemas citados.']);
    if (tem('financeiro.orcamento_midia') && !tem('trafego.estrutura')) o.push(['Gestão de tráfego pago', 'Existe orçamento de mídia, mas sem estrutura de anúncios descrita.']);
    if (nao('visual.tem_identidade') || tem('visual.mudanca')) o.push(['Identidade visual / rebranding', 'Sem identidade visual ou com desejo de mudar.']);
    if (tem('conteudo.duvidas') || tem('atendimento.tempo_resposta')) o.push(['Atendimento com IA (chatbot)', 'Perguntas frequentes e tempo de resposta aparecem no briefing.']);
    if (tem('ia.interesse')) o.push(['Implantação de IA', 'O cliente demonstrou interesse em inteligência artificial.']);
    if (b.categorias.find(c => c.id === 'reclamacoes')?.respostas.some(r => r.resposta)) o.push(['Diagnóstico de experiência do cliente', 'Há reclamações recorrentes registradas.']);
    return o.map(([titulo, motivo]) => ({ titulo, motivo }));
  }

  function ficha(cli) {
    const n = nomes(), b = banco(cli);
    const itens = db.prepare("SELECT * FROM os_intel_itens WHERE cliente_id = ? ORDER BY status = 'descartado', tipo, criado DESC").all(cli).map(linha);
    const ops = oportunidades(b.porChave, b).map(o => ({ ...o, registrado: itens.some(i => i.tipo === 'servico' && i.titulo === o.titulo) }));
    return { cliente_id: cli, cliente: n.get(cli) || '', progresso: b.progresso, contradicoes: b.contradicoes, total_respostas: b.total, desatualizadas: b.desatualizadas,
      categorias: b.categorias, lacunas: b.categorias.filter(c => c.falta).map(c => c.nome), diagnosticos: diagnosticos(cli, b.porChave), itens, oportunidades: ops,
      importaveis: [...b.porChave.values()].filter(r => DO_BRIEFING[r.chave] && r.texto && !r.especial).length, tipos: TIPOS_INTEL };
  }

  function visao() {
    const n = nomes();
    return { clientes: [...n].map(([id, nome]) => {
      const b = banco(id), cont = db.prepare("SELECT COUNT(*) n, SUM(status = 'hipotese') h FROM os_intel_itens WHERE cliente_id = ? AND status != 'descartado'").get(id);
      return { id, nome, progresso: b.progresso, respostas: b.total, cobertura: Math.round(b.categorias.filter(c => !c.falta).length / CATEGORIAS.length * 100), lacunas: b.categorias.filter(c => c.falta).length, contradicoes: b.contradicoes, desatualizadas: b.desatualizadas, itens: cont.n, hipoteses: cont.h || 0 };
    }).sort((a, b) => b.respostas - a.respostas), categorias: CATEGORIAS.map(([id, nome, uso]) => ({ id, nome, uso })) };
  }

  function criarItem(cli, b, origem) {
    const tipo = str(b.tipo, 20); if (!TIPOS_INTEL.some(t => t[0] === tipo)) fail(400, 'Escolha o tipo.');
    const titulo = str(b.titulo, 200); if (!titulo) fail(400, 'Dê um título.');
    if (db.prepare("SELECT 1 FROM os_intel_itens WHERE cliente_id = ? AND tipo = ? AND lower(titulo) = lower(?) AND status != 'descartado'").get(cli, tipo, titulo)) return null;
    // a fundadora pode registrar como informado/validado; o que vem de sugestão (sistema ou IA) nasce hipótese
    let status = str(b.status, 20) || 'hipotese'; if (!STATUS.includes(status) || status === 'descartado') fail(400, 'Status inválido.');
    if (['sugestao', 'ia'].includes(origem)) status = 'hipotese';
    const dados = tipo === 'persona' ? Object.fromEntries(['idade', 'contexto', 'dores', 'desejos', 'objecoes', 'canais', 'gatilhos'].map(k => [k, str(b[k], 1000)])) : {};
    const id = newId(), at = now();
    db.prepare('INSERT INTO os_intel_itens (id, cliente_id, tipo, titulo, texto, dados, origem, referencia, responsavel, status, validado_em, historico, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(id, cli, tipo, titulo, str(b.texto, 4000), JSON.stringify(dados), origem, str(b.referencia, 300), str(b.responsavel, 80) || (origem === 'fundadora' ? 'Mary' : origem === 'city' ? 'Cliente (The Mary City)' : 'Sistema'),
        status, status === 'validado' ? at : null, JSON.stringify([{ em: at, evento: `Criado (${origem}) como ${status}` }]), at, at);
    return id;
  }

  function relatorio(cli) {
    const f = ficha(cli), porTipo = t => f.itens.filter(i => i.tipo === t && i.status !== 'descartado');
    const lista = (t, l) => l.length ? `<h3>${esc(t)}</h3><ul>${l.map(i => `<li><b>${esc(i.titulo)}</b>${i.texto ? ' — ' + esc(i.texto) : ''} <small>(${esc(i.status)}, ${esc(i.origem)})</small></li>`).join('')}</ul>` : '';
    return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Diagnóstico · ${esc(f.cliente)}</title>
<style>body{font:15px/1.5 Tahoma,Verdana,sans-serif;color:#4a0b35;max-width:900px;margin:0 auto;padding:24px}h1{color:#fb0790;margin:0}h2{border-bottom:3px solid #ffd1ea;padding-bottom:4px;margin-top:26px}.sw{display:grid;grid-template-columns:1fr 1fr;gap:10px}.sw div{border:2px solid #ffd1ea;border-radius:10px;padding:8px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #f3c7a5;padding:5px;text-align:left;vertical-align:top}small{color:#8a5a72}@media print{.no-print{display:none}}</style>
<div class="no-print"><button onclick="print()">Salvar em PDF / imprimir</button></div><h1>Diagnóstico empresarial</h1><p><b>${esc(f.cliente)}</b> · briefing ${f.progresso?.percent ?? '—'}${typeof f.progresso?.percent === 'number' ? '%' : ''} · ${f.total_respostas} respostas · ${new Date().toLocaleDateString('pt-BR')}</p>
<h2>Maturidade</h2><table>${f.diagnosticos.map(d => `<tr><td><b>${esc(d.nome)}</b><br><small>${d.respondidos} de ${d.total} critérios respondidos</small></td><td>${d.pontos === null ? 'dados insuficientes' : d.pontos + '/100 · ' + esc(d.nivel)}${d.avaliacao?.nota ? `<br><small>Avaliação da MA RY: ${esc(d.avaliacao.nota)} — ${esc(d.avaliacao.comentario)}</small>` : ''}</td></tr>`).join('')}</table>
<h2>SWOT</h2><div class="sw">${[['forca', 'Forças'], ['fraqueza', 'Fraquezas'], ['oportunidade', 'Oportunidades'], ['ameaca', 'Ameaças']].map(([t, n]) => `<div><b>${n}</b><ul>${porTipo(t).map(i => `<li>${esc(i.titulo)}${i.status === 'hipotese' ? ' <small>(hipótese)</small>' : ''}</li>`).join('') || '<li><small>—</small></li>'}</ul></div>`).join('')}</div>
<h2>Público</h2>${lista('Personas', porTipo('persona'))}${lista('Dores', porTipo('dor'))}${lista('Desejos', porTipo('desejo'))}${lista('Objeções', porTipo('objecao'))}${lista('Jornada', porTipo('jornada'))}
<h2>Mercado</h2>${lista('Concorrentes', porTipo('concorrente'))}${lista('Oportunidades de novos serviços', porTipo('servico'))}${lista('Observações estratégicas', porTipo('nota'))}
<h2>Informações faltantes</h2><p>${f.lacunas.length ? esc(f.lacunas.join(', ')) : 'Nenhuma categoria sem resposta.'}${f.contradicoes ? ` · ${f.contradicoes} contradição(ões) no briefing.` : ''}</p>
<p><small>Hipóteses estão marcadas e não são fatos cadastrais. Dados do briefing da The Mary City e registros da MA RY.</small></p></html>`;
  }

  async function handle(ctx, rota, id, sub) {
    const { req, res, user } = ctx;
    if (!['inteligencia', 'intel-item'].includes(rota)) return false;
    const ok = d => sendJson(res, 200, d), post = req.method === 'POST';
    if (rota === 'inteligencia' && !id && !post) return ok(visao());
    if (rota === 'inteligencia' && id) {
      const cli = cliente(id);
      if (!sub && !post) { const f = ficha(cli); return ok(f); }
      if (sub === 'relatorio' && !post) { sendHtml(res, 200, relatorio(cli)); return; }
      if (sub === 'importar' && post) { // traz SWOT, dores, desejos, objeções e concorrentes do briefing, sem repetir, mantendo a natureza da resposta
        const b = banco(cli); let n = 0;
        for (const r of b.porChave.values()) {
          const tipo = DO_BRIEFING[r.chave]; if (!tipo || !r.texto || r.especial) continue;
          const partes = r.texto.split(/\s*[,;\n]\s*/).map(s => s.trim()).filter(s => s.length > 1).slice(0, 15);
          for (const p of partes) if (criarItem(cli, { tipo, titulo: p, status: statusDaGaveta(r.gaveta), referencia: r.pergunta, responsavel: 'Cliente (The Mary City)' }, 'city')) n++;
        }
        audit(db, user.id, 'intel_importado', cli + ':' + n); return ok({ importados: n });
      }
      if (sub === 'oportunidade' && post) { const b = await readBody(req); const o = oportunidades(banco(cli).porChave, banco(cli)).find(x => x.titulo === b.titulo) || fail(404, 'Oportunidade não encontrada.');
        return ok({ id: criarItem(cli, { tipo: 'servico', titulo: o.titulo, texto: o.motivo }, 'sugestao') }); }
      if (sub === 'diagnostico' && post) { const b = await readBody(req); if (!DIAGNOSTICOS[b.dimensao]) fail(400, 'Diagnóstico inválido.');
        db.prepare('INSERT INTO os_intel_diag (cliente_id, dimensao, nota, comentario, em) VALUES (?,?,?,?,?) ON CONFLICT(cliente_id, dimensao) DO UPDATE SET nota=excluded.nota, comentario=excluded.comentario, em=excluded.em').run(cli, b.dimensao, str(b.nota, 40), str(b.comentario, 1000), now()); return ok({ ok: true }); }
      if (sub === 'item' && post) { const nid = criarItem(cli, await readBody(req), 'fundadora'); if (!nid) fail(409, 'Já existe um item igual.'); return ok({ ok: true, id: nid }); }
    }
    if (rota === 'intel-item' && id && post) {
      const it = linha(db.prepare('SELECT * FROM os_intel_itens WHERE id = ?').get(id)) || fail(404, 'Item não encontrado.');
      const b = await readBody(req);
      if (sub === 'validar') { // só a fundadora, com nota de como confirmou
        const nota = str(b.nota, 500); if (nota.length < 3) fail(400, 'Diga como confirmou (ex.: "cliente confirmou na reunião de 12/11").');
        db.prepare("UPDATE os_intel_itens SET status = 'validado', validado_em = ?, validado_nota = ?, historico = ?, atualizado = ? WHERE id = ?").run(now(), nota, hist(it.historico, 'Validado pela fundadora: ' + nota), now(), it.id);
        audit(db, user.id, 'intel_validado', it.id); return ok({ ok: true });
      }
      if (sub === 'descartar') { db.prepare("UPDATE os_intel_itens SET status = 'descartado', historico = ?, atualizado = ? WHERE id = ?").run(hist(it.historico, 'Descartado'), now(), it.id); return ok({ ok: true }); }
      if (!sub) { // editar texto não muda o status; mudar o conteúdo de um validado volta para informado
        const titulo = str(b.titulo ?? it.titulo, 200); if (!titulo) fail(400, 'Dê um título.');
        const mudou = titulo !== it.titulo || str(b.texto ?? it.texto, 4000) !== it.texto;
        const dados = it.tipo === 'persona' ? Object.fromEntries(['idade', 'contexto', 'dores', 'desejos', 'objecoes', 'canais', 'gatilhos'].map(k => [k, str(b[k] ?? it.dados[k], 1000)])) : it.dados;
        const status = mudou && it.status === 'validado' ? 'informado' : it.status;
        db.prepare('UPDATE os_intel_itens SET titulo = ?, texto = ?, dados = ?, status = ?, historico = ?, atualizado = ? WHERE id = ?').run(titulo, str(b.texto ?? it.texto, 4000), JSON.stringify(dados), status, hist(it.historico, mudou && status !== it.status ? 'Editado: precisa validar de novo' : 'Editado'), now(), it.id);
        return ok({ ok: true });
      }
    }
    fail(404, 'Endereço não encontrado.');
  }
  return { handle };
}
