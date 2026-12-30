// Adaptador: deixa a OpenAI (GPT) responder no mesmo formato que o resto do site já usa (o formato da API do Claude).
// Assim Nena, Nany, Nana, Mary e a Nany da The Mary City funcionam com a chave da OpenAI sem mudar prompts,
// ferramentas nem o histórico salvo das conversas. A chave fica só no servidor (variável OPENAI_API_KEY).
// Modelo: OPENAI_MODEL (padrão abaixo). Sem dependências: usa o fetch do Node.

// 28/12/2026: a OpenAI desligou gpt-5-mini e gpt-5 em 11/12/2026; trocados por modelos atuais e mais baratos.
export const OPENAI_MODELO_PADRAO = 'gpt-6-luna';
export const OPENAI_MODELO_SUPERIOR_PADRAO = 'gpt-6.1-terra'; // só para conversas complexas (objeção, negociação, texto longo)

// Preço em dólares por 1 milhão de tokens (entrada, entrada em cache, saída). Confira na OpenAI e ajuste em OPENAI_PRECOS (JSON) se mudar.
const PRECOS_PADRAO = { 'gpt-6-luna': [0.1, 0.01, 0.5], 'gpt-6.1-terra': [1, 0.05, 5], 'gpt-5-nano': [0.05, 0.005, 0.4], 'gpt-5-mini': [0.25, 0.025, 2], 'gpt-5': [1.25, 0.125, 10] };
export function custoUSD(modelo, entrada, cache, saida) {
  let precos = PRECOS_PADRAO; try { if (process.env.OPENAI_PRECOS) precos = { ...PRECOS_PADRAO, ...JSON.parse(process.env.OPENAI_PRECOS) }; } catch {}
  const chave = Object.keys(precos).filter(k => String(modelo).startsWith(k)).sort((a, b) => b.length - a.length)[0];
  if (!chave) return null;
  const [pe, pc, ps] = precos[chave];
  return ((Math.max(0, entrada - cache) * pe) + (cache * pc) + (saida * ps)) / 1e6;
}

export class ErroIA extends Error {
  constructor(status, message) { super(message); this.status = status; this.name = 'ErroIA'; }
}

const texto = c => typeof c === 'string' ? c : Array.isArray(c) ? c.filter(b => b?.type === 'text').map(b => b.text).join('\n') : String(c ?? '');

/** Converte system + messages do formato Claude para o formato de chat da OpenAI. */
export function paraOpenAI({ system, messages = [] }) {
  const out = [];
  const sys = texto(system);
  if (sys) out.push({ role: 'system', content: sys });
  for (const m of messages) {
    if (typeof m.content === 'string') { out.push({ role: m.role, content: m.content }); continue; }
    const blocos = Array.isArray(m.content) ? m.content : [];
    if (m.role === 'assistant') {
      const calls = blocos.filter(b => b.type === 'tool_use').map(b => ({ id: b.id, type: 'function', function: { name: b.name, arguments: JSON.stringify(b.input ?? {}) } }));
      const t = texto(blocos);
      if (!t && !calls.length) continue; // assistente sem texto nem ferramenta: a OpenAI recusa
      out.push({ role: 'assistant', content: t || null, ...(calls.length ? { tool_calls: calls } : {}) });
    } else {
      // resultados de ferramenta viram mensagens "tool"; o resto continua como mensagem da pessoa
      for (const b of blocos.filter(b => b.type === 'tool_result')) {
        out.push({ role: 'tool', tool_call_id: b.tool_use_id, content: (b.is_error ? '[erro] ' : '') + (typeof b.content === 'string' ? b.content : texto(b.content) || JSON.stringify(b.content ?? '')) });
      }
      const t = texto(blocos);
      if (t) out.push({ role: 'user', content: t });
    }
  }
  return out;
}

export const ferramentasParaOpenAI = (tools = []) => tools.filter(t => t?.name && t.input_schema).map(t => ({
  type: 'function',
  function: { name: t.name, description: t.description || '', parameters: t.input_schema }, // sem strict: as regras de validação da OpenAI são outras
}));

/** 29/12/2026: o GPT-6 às vezes escreve rascunho e versão final na mesma resposta. Fica só o primeiro de dois parágrafos quase iguais.
 *  Linhas curtas e itens de lista não entram na comparação. */
export function semRepetir(t) {
  const vistos = [];
  return String(t).split('\n').filter(linha => {
    if (linha.trim().length < 60 || /^\s*([-*•]|\d+[.)])\s/.test(linha)) return true;
    const p = new Set(linha.toLowerCase().match(/[\p{L}\d]{3,}/gu) || []);
    if (vistos.some(v => [...p].filter(x => v.has(x)).length / Math.min(p.size, v.size) >= 0.6)) return false;
    vistos.push(p); return true;
  }).join('\n').trim();
}

/** Converte a resposta da OpenAI de volta para { content, stop_reason } no formato Claude. */
export function deOpenAI(data) {
  const escolha = data?.choices?.[0] || {};
  const msg = escolha.message || {};
  const content = [];
  if (msg.content) content.push({ type: 'text', text: semRepetir(msg.content) });
  for (const c of msg.tool_calls || []) {
    let input = {}; try { input = JSON.parse(c.function?.arguments || '{}'); } catch { input = {}; }
    content.push({ type: 'tool_use', id: c.id, name: c.function?.name, input });
  }
  const stop_reason = msg.refusal ? 'refusal'
    : (msg.tool_calls?.length || escolha.finish_reason === 'tool_calls') ? 'tool_use'
    : escolha.finish_reason === 'length' ? 'max_tokens'
    : escolha.finish_reason === 'content_filter' ? 'refusal' : 'end_turn';
  return { id: data?.id, model: data?.model, content, stop_reason, usage: data?.usage };
}

export function criarClienteOpenAI({ apiKey = process.env.OPENAI_API_KEY, modelo = process.env.OPENAI_MODEL || OPENAI_MODELO_PADRAO, fetchImpl = fetch, baseUrl = 'https://api.openai.com/v1' } = {}) {
  if (!apiKey) return null;
  async function create(params) {
    const tools = ferramentasParaOpenAI(params.tools);
    const corpo = {
      // o modelo pedido no código é do Claude; aqui vale o modelo da OpenAI configurado (o superior só quando escalar)
      model: params.escalar ? (process.env.OPENAI_MODELO_SUPERIOR || OPENAI_MODELO_SUPERIOR_PADRAO) : modelo,
      messages: paraOpenAI(params),
      max_completion_tokens: params.max_tokens || 2000,
      ...(tools.length ? { tools } : {}),
      ...((params.esforco || process.env.OPENAI_ESFORCO) ? { reasoning_effort: params.esforco || process.env.OPENAI_ESFORCO } : {}),
      ...(params.verbosidade ? { verbosity: params.verbosidade } : {}),
    };
    // GPT-6: com ferramentas só aceita raciocínio 'none' neste endereço da API, e 'minimal' deixou de existir
    if (/^gpt-6/.test(corpo.model) && (tools.length || corpo.reasoning_effort === 'minimal')) corpo.reasoning_effort = 'none';
    let r = await enviar(corpo);
    // modelo sem ajuste de raciocínio: tenta de novo sem ele, uma vez
    // modelo sem esses ajustes: tenta de novo sem eles, uma vez
    if (r.status === 400 && (corpo.reasoning_effort || corpo.verbosity) && /reasoning|verbosity/i.test(JSON.stringify(r.data))) { if (corpo.reasoning_effort !== 'none') delete corpo.reasoning_effort; delete corpo.verbosity; r = await enviar(corpo); }
    if (!r.ok) throw new ErroIA(r.status, 'OpenAI ' + r.status + ': ' + String(r.data?.error?.message || 'erro').slice(0, 300));
    return deOpenAI(r.data);
  }
  async function enviar(corpo) {
    const r = await fetchImpl(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(90_000),
    });
    // nunca registra a chave; só o código e a mensagem de erro da OpenAI
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
  }
  return { provedor: 'openai', modelo, messages: { create }, beta: { messages: { create } } };
}
