// Adaptador: deixa a OpenAI (GPT) responder no mesmo formato que o resto do site já usa (o formato da API do Claude).
// Assim Nena, Nany, Nana, Mary e a Nany da The Mary City funcionam com a chave da OpenAI sem mudar prompts,
// ferramentas nem o histórico salvo das conversas. A chave fica só no servidor (variável OPENAI_API_KEY).
// Modelo: OPENAI_MODEL (padrão abaixo). Sem dependências: usa o fetch do Node.

export const OPENAI_MODELO_PADRAO = 'gpt-5-mini';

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

/** Converte a resposta da OpenAI de volta para { content, stop_reason } no formato Claude. */
export function deOpenAI(data) {
  const escolha = data?.choices?.[0] || {};
  const msg = escolha.message || {};
  const content = [];
  if (msg.content) content.push({ type: 'text', text: msg.content });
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
      model: modelo, // o modelo pedido no código é do Claude; aqui vale sempre o modelo da OpenAI configurado
      messages: paraOpenAI(params),
      max_completion_tokens: params.max_tokens || 2000,
      ...(tools.length ? { tools } : {}),
      ...(process.env.OPENAI_ESFORCO ? { reasoning_effort: process.env.OPENAI_ESFORCO } : {}),
    };
    const r = await fetchImpl(baseUrl + '/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(90_000),
    });
    const data = await r.json().catch(() => ({}));
    // nunca registra a chave; só o código e a mensagem de erro da OpenAI
    if (!r.ok) throw new ErroIA(r.status, 'OpenAI ' + r.status + ': ' + String(data?.error?.message || 'erro').slice(0, 300));
    return deOpenAI(data);
  }
  return { provedor: 'openai', modelo, messages: { create }, beta: { messages: { create } } };
}
