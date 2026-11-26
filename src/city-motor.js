// Motor central de perguntas da MA RY City.
// Funções puras: recebem perguntas, respostas e o contexto do projeto e devolvem a jornada.
// Nada aqui usa IA: seleção, filtros, ramificações, progresso e contradições são lógica comum.

export const SERVICOS = ['social', 'design', 'campanhas', 'site', 'sistemas'];
export const SERVICOS_NOMES = ['Conteúdo e redes sociais', 'Identidade visual e design', 'Campanhas e anúncios', 'Site ou landing page', 'Software e automação'];

export const TIPOS = {
  image: 'Seleção visual por imagens', cards: 'Cartões ilustrados', single: 'Seleção única', multi: 'Seleção múltipla',
  compare: 'Comparação entre alternativas', ranking: 'Ordenação por prioridade', scale: 'Escala interativa',
  slider: 'Controle deslizante', sliders: 'Controles deslizantes (pares)', swipe: 'Não gostei · Gostei · Amei',
  matrix: 'Detalhar itens escolhidos', flow: 'Fluxo em etapas', records: 'Cadastro de vários itens',
  date: 'Data', time: 'Horário', number: 'Número', money: 'Valor em reais', short: 'Resposta curta',
  long: 'Resposta longa', url: 'Link', list: 'Lista curta', file: 'Arquivo'
};
// Ordem de preferência da fundadora: seleção antes da digitação.
export const ORDEM_TIPOS = ['image', 'cards', 'single', 'multi', 'compare', 'ranking', 'scale', 'slider', 'sliders', 'swipe', 'matrix', 'flow', 'records', 'date', 'time', 'number', 'money', 'list', 'url', 'short', 'long', 'file'];
const SELECAO = new Set(['image', 'cards', 'single', 'multi']);
const LEGADO = { features: 'multi', preference: 'single', conversation: 'long' };

export const ESPECIAIS = {
  outro: { label: 'Outro — especificar', efeito: 'resposta', emoji: '✍️' },
  nao_sei: { label: 'Não sei responder', efeito: 'lacuna', emoji: '🤷' },
  nao_definido: { label: 'Ainda não definido', efeito: 'decisao', emoji: '⏳' },
  nao_aplica: { label: 'Não se aplica', efeito: 'fora', emoji: '🚫' },
  prefiro_nao: { label: 'Prefiro não informar', efeito: 'reservado', emoji: '🔒' },
  orientacao: { label: 'Preciso de orientação da MA RY', efeito: 'orientacao', emoji: '🧭' }
};
export const EVIDENCIAS = {
  acho: 'Hipótese do empresário', observo: 'Percepção do dia a dia', dados: 'Tenho dados ou relatórios',
  comprovado: 'Comprovado pela MA RY', importado: 'Informação importada'
};
export const NATUREZAS = { fato: 'Fato', preferencia: 'Preferência', hipotese: 'Hipótese', percepcao: 'Percepção' };
export const SENSIBILIDADE = { publica: 'Pública', interna: 'Interna', confidencial: 'Confidencial', financeira: 'Financeira' };

const vazio = v => v === null || v === undefined || (typeof v === 'string' && !v.trim()) ||
  (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);

/** Uma resposta conta como dada quando tem valor ou uma opção especial (o cliente não é obrigado a inventar). */
export function respondida(a) {
  if (!a) return false;
  if (a.special) return a.special !== 'outro' || Boolean(String(a.other || '').trim()) || !vazio(a.value);
  return !vazio(a.value);
}

/** Normaliza uma pergunta vinda do banco (aceita o formato antigo da primeira versão da City). */
export function normalizar(q) {
  const tipo = LEGADO[q.type] || q.type;
  const options = Array.isArray(q.options) ? q.options.map((o, i) => typeof o === 'string' ? { id: o, label: o } :
    { id: String(o.id ?? i), label: String(o.label ?? o.id ?? ''), emoji: o.emoji || '', image: o.image || '', desc: o.desc || '', group: o.group || '', ...(o.when ? { when: o.when } : {}) }) : [];
  return {
    ...q, type: tipo, options,
    key: q.key || q.id, category: q.category || '', subcategory: q.subcategory || '', intro: q.intro || '',
    min: Number.isInteger(q.min) ? q.min : 0, max: Number.isInteger(q.max) ? q.max : 0,
    segments: Array.isArray(q.segments) ? q.segments : [], services: Array.isArray(q.services) ? q.services : [0, 1, 2, 3, 4],
    condition: q.condition ?? null, depends: Array.isArray(q.depends) ? q.depends : [],
    branches: Array.isArray(q.branches) ? q.branches : [], followups: Array.isArray(q.followups) ? q.followups : [],
    guidance: q.guidance || q.help || '', examples: Array.isArray(q.examples) ? q.examples : [],
    weight: Number.isInteger(q.weight) ? q.weight : 3, sensitivity: q.sensitivity || 'interna', nature: q.nature || 'fato',
    specials: Array.isArray(q.specials) ? q.specials.filter(s => ESPECIAIS[s]) : [], askEvidence: Boolean(q.askEvidence),
    config: q.config && typeof q.config === 'object' ? q.config : {}, required: q.required !== false,
    journeys: Array.isArray(q.journeys) ? q.journeys : []
  };
}

/** Perfil empresarial central: chave semântica → resposta mais recente. Serve todos os estabelecimentos. */
export function perfil(perguntas, respostas) {
  const p = {};
  const porId = new Map(perguntas.map(q => [q.id, q]));
  for (const [id, a] of Object.entries(respostas)) {
    const q = porId.get(id);
    const key = a.key || q?.key;
    if (!key || !respondida(a)) continue;
    if (!p[key] || String(a.updatedAt || '') > String(p[key].updatedAt || '')) p[key] = { ...a, questionId: id, building: q?.building || a.building };
  }
  return p;
}

const lista = v => Array.isArray(v) ? v : v === null || v === undefined || v === '' ? [] : typeof v === 'object' ? Object.keys(v) : [v];

/**
 * Condições administráveis em JSON. Exemplos:
 * {"k":"empresa.momento","in":["planejando"]}  {"k":"conteudo.aparecer","eq":"nao"}
 * {"k":"conteudo.formatos","has":"reels"}  {"k":"x","answered":true}  {"k":"x","special":"nao_aplica"}
 * {"k":"financeiro.faturamento","gte":3}  {"svc":["site"]}  {"seg":["saude","advocacia"]}
 * {"all":[...]}  {"any":[...]}  {"not":{...}}
 */
export function avaliar(cond, ctx) {
  if (!cond) return true;
  if (Array.isArray(cond)) return cond.every(c => avaliar(c, ctx));
  if (cond.all) return cond.all.every(c => avaliar(c, ctx));
  if (cond.any) return cond.any.some(c => avaliar(c, ctx));
  if (cond.not) return !avaliar(cond.not, ctx);
  if (cond.svc) return lista(cond.svc).some(s => ctx.services.includes(typeof s === 'number' ? s : SERVICOS.indexOf(s)));
  if (cond.seg) return lista(cond.seg).includes(ctx.segmento);
  if (cond.question && 'equals' in cond) { // formato da primeira versão
    const a = ctx.porId[cond.question];
    return Array.isArray(a?.value) ? a.value.includes(cond.equals) : a?.value === cond.equals;
  }
  const a = ctx.perfil[cond.k];
  if ('answered' in cond) return Boolean(a && !['nao_aplica', 'prefiro_nao'].includes(a.special)) === Boolean(cond.answered);
  if ('special' in cond) return lista(cond.special).includes(a?.special);
  if (!a || a.special && a.special !== 'outro') return false; // "Não sei" não é "Não se aplica": não abre nem fecha ramos
  const v = a.value;
  if ('eq' in cond) return Array.isArray(v) ? v.includes(cond.eq) : v === cond.eq;
  if ('ne' in cond) return Array.isArray(v) ? !v.includes(cond.ne) : v !== cond.ne;
  if ('in' in cond) return lista(v).some(x => lista(cond.in).includes(x));
  if ('nin' in cond) return !lista(v).some(x => lista(cond.nin).includes(x));
  if ('has' in cond) return lista(v).includes(cond.has);
  if ('hasAny' in cond) return lista(v).some(x => lista(cond.hasAny).includes(x));
  if ('hasNone' in cond) return !lista(v).some(x => lista(cond.hasNone).includes(x));
  if ('gte' in cond) return Number(Array.isArray(v) ? v.length : v) >= cond.gte;
  if ('lte' in cond) return Number(Array.isArray(v) ? v.length : v) <= cond.lte;
  if ('count' in cond) return lista(v).length >= cond.count;
  return false;
}

/** Valida a sintaxe de uma condição (para o admin não salvar regra quebrada). */
export function condicaoValida(cond, depth = 0) {
  if (cond === null || cond === undefined) return true;
  if (depth > 6 || typeof cond !== 'object') return false;
  if (Array.isArray(cond)) return cond.every(c => condicaoValida(c, depth + 1));
  const ops = ['all', 'any', 'not', 'svc', 'seg', 'k', 'question'];
  if (!Object.keys(cond).some(k => ops.includes(k))) return false;
  if (cond.all) return Array.isArray(cond.all) && cond.all.every(c => condicaoValida(c, depth + 1));
  if (cond.any) return Array.isArray(cond.any) && cond.any.every(c => condicaoValida(c, depth + 1));
  if (cond.not) return condicaoValida(cond.not, depth + 1);
  if (cond.k) return typeof cond.k === 'string' && ['eq', 'ne', 'in', 'nin', 'has', 'hasAny', 'hasNone', 'gte', 'lte', 'count', 'answered', 'special'].some(op => op in cond);
  return true;
}

/** Perguntas que dependem de uma chave marcada como "Não se aplica"/"Prefiro não informar" saem da jornada. */
function bloqueadaPorDependencia(q, ctx) {
  return q.depends.some(k => { const a = ctx.perfil[k]; return !a || ['nao_aplica', 'prefiro_nao'].includes(a.special); });
}

/**
 * Monta a jornada de um projeto: quais perguntas aparecem, em que ordem, e quais já estão respondidas por outra
 * pergunta com a mesma chave semântica (não repete pergunta).
 */
export function jornada(perguntasCruas, respostas, { services = [], mode = 'rapido', buildings = [] } = {}) {
  const perguntas = perguntasCruas.map(normalizar);
  const p = perfil(perguntas, respostas);
  const segmento = p['empresa.segmento']?.value || '';
  const ctx = { perfil: p, services, segmento, porId: respostas };
  const ordemPredios = new Map(buildings.map((b, i) => [b.id, i]));
  // ramificações declaradas no "pai": {if: condição, show:[ids]} → o filho só aparece com o ramo ativo
  const ramos = new Map();
  for (const q of perguntas) for (const b of q.branches) for (const id of lista(b.show)) {
    if (!ramos.has(id)) ramos.set(id, []);
    ramos.get(id).push({ pai: q.id, cond: b.if });
  }
  const paiDe = new Map();
  for (const q of perguntas) for (const id of q.followups) if (!paiDe.has(id)) paiDe.set(id, q.id);
  for (const [id, rs] of ramos) if (!paiDe.has(id)) paiDe.set(id, rs[0].pai);
  const predioAtivo = id => { const b = buildings.find(x => x.id === id); return !b || b.services.some(s => services.includes(s)); };

  const visiveis = perguntas.filter(q => {
    if (!predioAtivo(q.building)) return false;
    if (q.services.length && !q.services.some(s => services.includes(s))) return false;
    if (q.segments.length && !q.segments.includes(segmento)) return false;
    if (!avaliar(q.condition, ctx)) return false;
    if (bloqueadaPorDependencia(q, ctx)) return false;
    const rs = ramos.get(q.id);
    if (rs && !rs.some(r => avaliar(r.cond, ctx) && respondida(respostas[r.pai]))) return false;
    return true;
  });
  // ordem: estabelecimento → posição; perguntas complementares logo depois do pai
  visiveis.sort((a, b) => (ordemPredios.get(a.building) ?? 99) - (ordemPredios.get(b.building) ?? 99) || a.position - b.position);
  const ids = new Set(visiveis.map(q => q.id));
  const ordenadas = [], colocadas = new Set();
  const por = new Map(visiveis.map(q => [q.id, q]));
  const filhosDe = new Map();
  for (const q of visiveis) { const pai = paiDe.get(q.id); if (pai && ids.has(pai) && por.get(pai).building === q.building) { if (!filhosDe.has(pai)) filhosDe.set(pai, []); filhosDe.get(pai).push(q); } }
  const colocar = q => { if (colocadas.has(q.id)) return; colocadas.add(q.id); ordenadas.push(q); for (const f of filhosDe.get(q.id) || []) colocar(f); };
  for (const q of visiveis) { const pai = paiDe.get(q.id); if (pai && filhosDe.get(pai)?.includes(q)) continue; colocar(q); }
  for (const q of visiveis) colocar(q);

  // mesma chave semântica: só a primeira pergunta aparece; se já há resposta vinda de outro lugar, reutiliza
  const vistas = new Map();
  const resultado = [];
  for (const q of ordenadas) {
    const dono = vistas.get(q.key);
    if (dono) continue;
    vistas.set(q.key, q.id);
    const propria = respostas[q.id];
    const doPerfil = p[q.key];
    const reaproveitada = !respondida(propria) && doPerfil && doPerfil.questionId !== q.id ? { from: doPerfil.questionId, building: doPerfil.building } : null;
    const essencial = q.required && q.weight >= 4;
    const modo = mode === 'detalhado' || essencial || respondida(propria);
    resultado.push({ ...q, reused: reaproveitada, inMode: modo, essential: essencial });
  }
  return { perguntas: resultado, perfil: p, segmento };
}

const SEGUNDOS = { image: 8, cards: 8, single: 6, multi: 10, compare: 10, ranking: 18, scale: 6, slider: 6, sliders: 20, swipe: 25, matrix: 40, flow: 30, records: 60, date: 8, time: 6, number: 8, money: 10, list: 25, url: 15, short: 20, long: 60, file: 30 };

/** Progresso real: só conta o que se aplica à jornada (e ao modo) do cliente. */
export function progresso(lista, respostas, buildings = []) {
  const doModo = lista.filter(q => q.inMode);
  const conta = q => respondida(respostas[q.id]) || Boolean(q.reused);
  const necessarias = doModo.filter(q => q.required);
  const feitas = necessarias.filter(conta).length;
  const restantes = doModo.filter(q => !conta(q));
  const segundos = restantes.reduce((s, q) => s + (SEGUNDOS[q.type] || 15), 0);
  const porPredio = {};
  for (const b of buildings) {
    const qs = doModo.filter(q => q.building === b.id), nec = qs.filter(q => q.required);
    porPredio[b.id] = { total: qs.length, required: nec.length, done: nec.filter(conta).length, answered: qs.filter(conta).length, extra: lista.filter(q => q.building === b.id && !q.inMode).length };
  }
  return { done: feitas, total: necessarias.length, percent: necessarias.length ? Math.round(feitas / necessarias.length * 100) : 0,
    remaining: restantes.length, minutes: Math.max(0, Math.ceil(segundos / 60)), byBuilding: porPredio };
}

/** Valida e limpa uma resposta conforme o tipo. Lança Error com mensagem amigável. */
export function validarResposta(q, value, special = null, other = '') {
  const erro = m => { const e = new Error(m); e.status = 400; throw e; };
  const txt = (v, max = 1000) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
  if (special) {
    if (!ESPECIAIS[special]) erro('Opção inválida.');
    if (q.specials.length && !q.specials.includes(special) && special !== 'outro') erro('Esta opção não está disponível nesta pergunta.');
    if (special === 'outro' && !txt(other)) erro('Escreva qual é a outra opção.');
  }
  const ids = new Set(q.options.map(o => o.id));
  const opc = v => { if (typeof v !== 'string' || (ids.size && !ids.has(v))) erro('Escolha uma opção válida.'); return v; };
  if (vazio(value)) return special ? (SELECAO.has(q.type) && q.type === 'multi' ? [] : null) : null;
  switch (q.type) {
    case 'single': case 'image': case 'cards':
      if (Array.isArray(value)) { // cartões com várias escolhas
        if (q.type === 'single' || q.max <= 1) erro('Escolha uma opção só.');
        if (value.length > 40) erro('Muitas escolhas.');
        const v = [...new Set(value.map(opc))];
        if (q.max && v.length > q.max) erro(`Escolha no máximo ${q.max}.`);
        return v;
      }
      return opc(value);
    case 'multi': {
      if (!Array.isArray(value) || value.length > 60) erro('Resposta inválida.');
      const v = [...new Set(value.map(opc))];
      if (q.max && v.length > q.max) erro(`Escolha no máximo ${q.max}.`);
      return v;
    }
    case 'ranking': case 'flow': {
      if (!Array.isArray(value) || value.length > 40) erro('Resposta inválida.');
      return [...new Set(value.map(v => q.type === 'flow' && typeof v === 'string' && v.startsWith('+') ? '+' + txt(v.slice(1), 120) : (q.config.from ? txt(v, 200) : opc(v))))].filter(Boolean);
    }
    case 'compare': {
      if (typeof value !== 'object' || Array.isArray(value)) erro('Resposta inválida.');
      const pares = q.config.pairs || [];
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        const par = pares.find(p => p.id === k);
        if (!par || !['a', 'b', 'ambos', 'nenhum'].includes(v)) erro('Comparação inválida.');
        out[k] = v;
      }
      return out;
    }
    case 'scale': case 'slider': case 'number': case 'money': {
      const n = Number(String(value).replace(/\./g, '').replace(',', '.'));
      const min = q.config.min ?? (q.type === 'scale' ? 1 : 0), max = q.config.max ?? (q.type === 'scale' ? 5 : 1e12);
      if (!Number.isFinite(n) || n < min || n > max) erro(q.type === 'money' ? 'Informe um valor válido.' : `Escolha um valor entre ${min} e ${max}.`);
      return q.type === 'money' ? Math.round(n * 100) / 100 : n;
    }
    case 'sliders': {
      if (typeof value !== 'object' || Array.isArray(value)) erro('Resposta inválida.');
      const itens = new Set((q.config.items || []).map(i => i.id));
      const out = {};
      for (const [k, v] of Object.entries(value)) { const n = Number(v); if (!itens.has(k) || !Number.isFinite(n) || n < 0 || n > 100) erro('Valor inválido.'); out[k] = Math.round(n); }
      return out;
    }
    case 'swipe': {
      if (typeof value !== 'object' || Array.isArray(value)) erro('Resposta inválida.');
      const motivos = new Set((q.config.reasons || []).map(r => r.id ?? r));
      const out = {};
      for (const [k, v] of Object.entries(value)) {
        opc(k);
        if (!v || !['nao', 'gostei', 'amei'].includes(v.r)) erro('Reação inválida.');
        out[k] = { r: v.r, why: lista(v.why).filter(m => motivos.has(m)).slice(0, 8) };
      }
      return out;
    }
    case 'matrix': {
      if (typeof value !== 'object' || Array.isArray(value)) erro('Resposta inválida.');
      const cols = q.config.columns || [];
      const out = {};
      for (const [linha, celulas] of Object.entries(value).slice(0, 30)) {
        if (typeof celulas !== 'object') erro('Resposta inválida.');
        const l = {};
        for (const c of cols) {
          const v = celulas[c.id];
          if (vazio(v)) continue;
          if (c.options) { if (!c.options.some(o => (o.id ?? o) === v)) erro('Escolha uma opção válida.'); l[c.id] = v; }
          else l[c.id] = txt(v, 300);
        }
        out[txt(linha, 120)] = l;
      }
      return out;
    }
    case 'records': {
      if (!Array.isArray(value) || value.length > 200) erro('Resposta inválida.');
      const campos = q.config.fields || [];
      return value.map(r => {
        const o = {};
        for (const f of campos) {
          const v = r?.[f.id];
          if (vazio(v)) continue;
          if (f.options) { if (!f.options.some(x => (x.id ?? x) === v)) erro(`Opção inválida em ${f.label}.`); o[f.id] = v; }
          else if (f.type === 'number' || f.type === 'money') { const n = Number(String(v).replace(',', '.')); if (!Number.isFinite(n)) erro(`Número inválido em ${f.label}.`); o[f.id] = n; }
          else o[f.id] = txt(v, 400);
        }
        return o;
      }).filter(o => Object.keys(o).length);
    }
    case 'date': { const v = txt(value, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) erro('Informe uma data válida.'); return v; }
    case 'time': { const v = txt(value, 5); if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) erro('Informe um horário válido.'); return v; }
    case 'url': {
      const v = txt(value, 500); let u; try { u = new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v); } catch { /* inválido */ }
      if (!u || !['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) erro('Informe um link válido.');
      return u.href;
    }
    case 'list': {
      const v = (Array.isArray(value) ? value : String(value).split('\n')).map(x => txt(x, 300)).filter(Boolean);
      if (v.length > 50) erro('Lista longa demais.');
      return [...new Set(v)];
    }
    case 'file': { const v = txt(value, 200); if (!v.startsWith('upload:')) erro('Anexo inválido.'); return v; }
    case 'long': return txt(value, 4000);
    default: return txt(value, 1000);
  }
}

/** Texto legível de uma resposta (dossiê, exportação, histórico). */
export function textoResposta(q, a) {
  if (!a) return '';
  const nome = id => q?.options?.find(o => o.id === id)?.label || id;
  const partes = [];
  const v = a.value;
  if (!vazio(v)) {
    if (q?.type === 'swipe') partes.push(Object.entries(v).map(([k, r]) => `${nome(k)}: ${{ nao: 'não gostei', gostei: 'gostei', amei: 'amei' }[r.r]}${r.why?.length ? ' (' + r.why.join(', ') + ')' : ''}`).join('; '));
    else if (q?.type === 'sliders') partes.push((q.config.items || []).filter(i => i.id in v).map(i => `${i.left} ${100 - v[i.id]}% × ${v[i.id]}% ${i.right}`).join('; '));
    else if (q?.type === 'compare') partes.push((q.config.pairs || []).filter(p => p.id in v).map(p => `${p.a} × ${p.b}: ${{ a: p.a, b: p.b, ambos: 'os dois', nenhum: 'nenhum' }[v[p.id]]}`).join('; '));
    else if (q?.type === 'matrix') partes.push(Object.entries(v).map(([l, c]) => `${nome(l)} → ${Object.entries(c).map(([k, x]) => { const col = q.config.columns?.find(cc => cc.id === k); const op = col?.options?.find(o => (o.id ?? o) === x); return (col?.label || k) + ': ' + (op?.label || op || x); }).join(', ')}`).join('; '));
    else if (q?.type === 'records') partes.push(v.map(r => Object.entries(r).map(([k, x]) => { const f = q.config.fields?.find(ff => ff.id === k); const op = f?.options?.find(o => (o.id ?? o) === x); return (f?.label || k) + ': ' + (op?.label || op || x); }).join(', ')).join(' | '));
    else if (q?.type === 'money') partes.push(Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
    else if (q?.type === 'slider' && q.config.labels) partes.push(String(q.config.labels[Math.round(v / (q.config.max || 100) * (q.config.labels.length - 1))] || v) + (q.config.unit ? ' ' + q.config.unit : ''));
    else if (Array.isArray(v)) partes.push(v.map(x => String(x).startsWith('+') ? String(x).slice(1) : nome(x)).join(q?.type === 'ranking' || q?.type === 'flow' ? ' → ' : ', '));
    else partes.push(String(q?.options?.length ? nome(v) : v) + (q?.config?.unit && typeof v === 'number' ? ' ' + q.config.unit : ''));
  }
  if (a.special) partes.push(a.special === 'outro' ? 'Outro: ' + (a.other || '') : ESPECIAIS[a.special].label);
  else if (a.other) partes.push('Outro: ' + a.other);
  if (a.note) partes.push('Nas palavras do cliente: ' + a.note);
  return partes.filter(Boolean).join(' · ');
}

/** Regras automáticas (sem IA) que apontam contradições e sinais para o dossiê. */
export function contradicoes(regras, ctx) {
  return regras.filter(r => avaliar(r.when, ctx)).map(r => ({ id: r.id, kind: r.kind || 'contradicao', text: r.text, keys: r.keys || [] }));
}

/** Classifica cada resposta nas gavetas do dossiê. */
export function gaveta(q, a) {
  if (!a) return 'pendencias';
  if (a.special === 'nao_sei' || a.special === 'nao_definido' || a.special === 'orientacao') return 'pendencias';
  if (a.special === 'nao_aplica' || a.special === 'prefiro_nao') return 'fora';
  if (a.source === 'importado' || a.evidence === 'importado') return 'importados';
  if (a.evidence === 'comprovado') return 'comprovados';
  if (a.evidence === 'acho') return 'hipoteses';
  if (q?.nature === 'preferencia') return 'preferencias';
  if (q?.nature === 'hipotese' && a.evidence !== 'dados') return 'hipoteses';
  return 'fatos';
}

export function preencherTexto(texto, p, nomes = {}) {
  return String(texto || '').replace(/\{([\w.]+)\}/g, (_, k) => {
    const a = p[k];
    if (!a || vazio(a.value)) return nomes[k] || 'sua empresa';
    return Array.isArray(a.value) ? a.value.map(v => nomes[k + ':' + v] || v).join(', ') : String(nomes[k + ':' + a.value] || a.value);
  });
}
