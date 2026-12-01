// Chave da Nena e da Nany (01/12/2026: desligadas a pedido da fundadora).
// Para religar no Railway: ASSISTENTES_LIGADAS=1 (e ANTHROPIC_API_KEY). Sem isso, o atendimento vai direto para a Mary.
export const iaLigada = () => process.env.ASSISTENTES_LIGADAS === '1' && Boolean(process.env.ANTHROPIC_API_KEY);
export const configJs = () => `window.MARY_IA = ${iaLigada()};\n`;
