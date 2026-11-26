// Mensagens ao vivo entre a Mary e o cliente (mesma conversa de sempre, guardada no projeto).
import { previaMensagem } from './projects.js';
// O navegador pergunta a cada 2–3 s por GET /api/conversa/:projeto?v=<versão>; se nada mudou, a resposta é mínima.
// "Digitando…" fica só na memória do servidor (some sozinho em poucos segundos e não é gravado no banco).
export const DIGITANDO_MS = 6000;
const digitando = new Map(); // `${projeto}|${lado}` -> instante (ms) do último aviso de digitação

export const ladoDe = user => (user?.role === 'admin' ? 'mary' : 'cliente');
const outroLado = lado => (lado === 'mary' ? 'cliente' : 'mary');

export function marcarDigitando(projetoId, lado, agora = Date.now()) {
  digitando.set(projetoId + '|' + lado, agora);
  if (digitando.size > 500) for (const [k, t] of digitando) if (agora - t > DIGITANDO_MS) digitando.delete(k);
}
export function pararDigitando(projetoId, lado) { digitando.delete(projetoId + '|' + lado); }
export function estaDigitando(projetoId, lado, agora = Date.now()) {
  const t = digitando.get(projetoId + '|' + lado);
  return Boolean(t && agora - t < DIGITANDO_MS);
}

/** Assinatura curta da conversa: muda quando chega mensagem ou quando alguém lê. */
export function versaoConversa(mensagens) {
  const ms = Array.isArray(mensagens) ? mensagens : [];
  const ult = ms[ms.length - 1];
  return [ms.length, ult?.id || '', ms.filter(m => m.lidaEm).length].join('.');
}

/** O que o navegador precisa para desenhar a conversa ao vivo. Só manda as mensagens quando a versão mudou. */
export function estadoConversa(projeto, user, versaoDoNavegador = '') {
  const ms = Array.isArray(projeto.data.mensagens) ? projeto.data.mensagens : [];
  const eu = ladoDe(user), versao = versaoConversa(ms);
  const r = { versao, digitando: estaDigitando(projeto.row.id, outroLado(eu)), naoLidas: ms.filter(m => m.de !== eu && !m.lidaEm).length };
  if (versao !== versaoDoNavegador) r.mensagens = ms;
  return r;
}

/** Contador de mensagens novas para quem está logado: a Mary soma todos os clientes; o cliente, só os projetos dele. */
export function resumoNaoLidas(db, user) {
  const admin = user.role === 'admin', eu = ladoDe(user);
  const rows = admin
    ? db.prepare('SELECT id, title, data FROM projects WHERE sample = 0').all()
    : db.prepare('SELECT id, title, data FROM projects WHERE sample = 0 AND client_id = ?').all(user.id);
  const projetos = [];
  for (const r of rows) {
    let ms = []; try { ms = JSON.parse(r.data).mensagens || []; } catch {}
    if (!Array.isArray(ms)) continue;
    const novas = ms.filter(m => m.de !== eu && !m.lidaEm);
    if (!novas.length) continue;
    const ult = novas[novas.length - 1];
    projetos.push({ projetoId: r.id, titulo: r.title, naoLidas: novas.length, ultima: { id: ult.id, texto: previaMensagem(ult), at: ult.at, autor: admin ? (ult.autor || 'Cliente') : 'Mary' } });
  }
  return { naoLidas: projetos.reduce((n, p) => n + p.naoLidas, 0), projetos };
}
