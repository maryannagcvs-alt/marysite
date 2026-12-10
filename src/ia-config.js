// Chave da Nena e da Nany (01/12/2026: desligadas a pedido da fundadora).
// Para religar no Railway: ASSISTENTES_LIGADAS=1 e OPENAI_API_KEY (ou ANTHROPIC_API_KEY). Sem isso, o atendimento vai direto para a Mary.
// Vale a chave da OpenAI (OPENAI_API_KEY, preferida) ou a do Claude (ANTHROPIC_API_KEY).
export const temChaveIA = () => Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);
export const iaLigada = () => process.env.ASSISTENTES_LIGADAS === '1' && temChaveIA();
export const configJs = () => `window.MARY_IA = ${iaLigada()};\n`;
