// Celular (01/12/2026): o cabeçalho do site vira uma barra fina, como o Orkut no celular:
// voltar à esquerda, logo, e o menu (☰) que abre os links. No computador nada muda.
(function menuCelular() {
  const header = document.querySelector('body > header'); if (!header || header.dataset.cel) return; header.dataset.cel = '1';
  const inner = header.querySelector('.nav-inner'), nav = header.querySelector('nav'); if (!inner || !nav) return;
  const voltar = document.createElement('button'); voltar.type = 'button'; voltar.className = 'cel-voltar'; voltar.setAttribute('aria-label', 'Voltar');
  voltar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  voltar.addEventListener('click', () => { if (history.length > 1) history.back(); else location.href = '/'; });
  const menu = document.createElement('button'); menu.type = 'button'; menu.className = 'cel-menu'; menu.setAttribute('aria-label', 'Abrir menu'); menu.setAttribute('aria-expanded', 'false');
  menu.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  menu.addEventListener('click', () => { const abre = !header.classList.contains('cel-aberto'); header.classList.toggle('cel-aberto', abre); menu.setAttribute('aria-expanded', String(abre)); menu.setAttribute('aria-label', abre ? 'Fechar menu' : 'Abrir menu'); });
  nav.addEventListener('click', e => { if (e.target.closest('a')) header.classList.remove('cel-aberto'); });
  inner.prepend(voltar); inner.append(menu);
})();
