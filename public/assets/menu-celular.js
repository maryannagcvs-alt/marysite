// Celular (01/12/2026): o cabeçalho do site vira uma barra fina, como o Orkut no celular:
// voltar à esquerda, logo branca no meio e uma casinha que leva à Área do Cliente. No computador nada muda.
(function menuCelular() {
  const header = document.querySelector('body > header'); if (!header || header.dataset.cel) return; header.dataset.cel = '1';
  const inner = header.querySelector('.nav-inner'), nav = header.querySelector('nav'); if (!inner || !nav) return;
  const voltar = document.createElement('button'); voltar.type = 'button'; voltar.className = 'cel-voltar'; voltar.setAttribute('aria-label', 'Voltar');
  voltar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  voltar.addEventListener('click', () => { if (history.length > 1) history.back(); else location.href = '/'; });
  // casinha: leva direto para a Área do Cliente (no lugar do menu de três tracinhos)
  const casa = document.createElement('a'); casa.href = '/cliente'; casa.className = 'cel-menu'; casa.setAttribute('aria-label', 'Área do Cliente');
  casa.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7M6 9.5V20h4.5v-5.5h3V20H18V9.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  inner.prepend(voltar); inner.append(casa);
})();
