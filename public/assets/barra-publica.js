// Barra "Iniciar" do site público: só Jogos e Nena Messenger, com janelas no estilo Windows XP.
(function barraPublica() {
  if (document.body.classList.contains('client-os') || document.querySelector('.pub-xp')) return;
  const JOGOS = [
    ['jogo', 'jogo-campo', 'Campo Minado da MA RY', 'Campo Minado', '💣', '/assets/jogo.js', 'xp-jogo'],
    ['paciencia', 'jogo-paciencia', 'Paciência da MA RY', 'Paciência', '🃏', '/assets/paciencia.js', 'xp-jogo xp-paciencia'],
    ['batalha', 'jogo-batalha', 'Batalha Naval da MA RY', 'Batalha Naval', '🚢', '/assets/batalha.js', 'xp-jogo xp-batalha'],
    ['blocos', 'jogo-blocos', 'Blocos da MA RY', 'Blocos', '🧱', '/assets/blocos.js', 'xp-jogo xp-blocos'],
    ['bichinho', 'jogo-bichinho', 'MaryGochi', 'MaryGochi', '🐣', '/assets/bichinho.js', 'xp-jogo xp-bichinho'],
  ];
  // cursores do mouse (os mesmos da Área do Cliente); a escolha fica salva neste navegador
  const CURSORES = [['pink-glitter', 'Pink Glitter', '✦'], ['pink-fade', 'Pink Fade', '♡'], ['rgb-dark', 'RGB Dark', '◈'], ['bow-hearts', 'Lacinho e corações', '🎀'], ['maple-finger', 'MapleStory', '☞'], ['iori', 'Iori', '➤'], ['cat-paw', 'Patinha de gato', '🐾'], ['stick-man', 'Bonequinho', '🕺'], ['system', 'Normal do computador', '↖']];
  function aplicarCursor(id) {
    if (!CURSORES.some(c => c[0] === id)) id = 'pink-glitter';
    document.documentElement.classList.remove(...CURSORES.map(c => 'cursor-' + c[0]));
    document.documentElement.classList.add('cursor-' + id);
    document.querySelectorAll('[data-cursor]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.cursor === id)));
  }
  try { const salvo = localStorage.getItem('mary-cursor'); if (salvo) aplicarCursor(salvo); } catch {}
  // estilos dos jogos e do menu Iniciar (os mesmos da Área do Cliente)
  for (const href of ['/assets/xp.css', '/assets/central.css']) { const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = href; document.head.prepend(css); }
  const ICONES = {"jogo":"<svg class=\"xp-ico\" viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"28\" height=\"28\" rx=\"3\" fill=\"#c0c0c0\" stroke=\"#7a7a7a\"/><path d=\"M3 3h26v3H6v23H3z\" fill=\"#fff\"/><circle cx=\"16\" cy=\"17\" r=\"7\" fill=\"#222\"/><path d=\"M16 6v4M16 24v4M5 17h4M23 17h4M8.5 9.5l3 3M20.5 21.5l3 3M23.5 9.5l-3 3M11.5 21.5l-3 3\" stroke=\"#222\" stroke-width=\"2\"/><path d=\"M13.5 13.5a2.5 2.5 0 0 1 3.5 0\" stroke=\"#fff\" stroke-width=\"1.6\" fill=\"none\"/><path d=\"M24 4c1.2-1.6 4-.8 3.6 1.4-.3 1.6-2.6 2.8-3.6 3.6-1-.8-3.3-2-3.6-3.6C20 3.2 22.8 2.4 24 4z\" fill=\"#fb0790\"/></svg>","paciencia":"<svg class=\"xp-ico\" viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"4\" y=\"6\" width=\"15\" height=\"21\" rx=\"2\" fill=\"#fb0790\" stroke=\"#a4086b\" transform=\"rotate(-12 11 16)\"/><rect x=\"12\" y=\"5\" width=\"15\" height=\"21\" rx=\"2\" fill=\"#fff\" stroke=\"#555\"/><text x=\"15\" y=\"13\" font-size=\"7\" font-family=\"Tahoma\" fill=\"#d00\">A</text><path d=\"M19.5 16c1-1.4 3.4-.7 3.1 1.2-.2 1.3-2.2 2.4-3.1 3.1-.9-.7-2.9-1.8-3.1-3.1-.3-1.9 2.1-2.6 3.1-1.2z\" fill=\"#d00\"/></svg>","batalha":"<svg class=\"xp-ico\" viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"28\" height=\"28\" rx=\"3\" fill=\"#2f7fe0\"/><path d=\"M2 22c3 2 6 2 9 0s6-2 9 0 6 2 10 0v8H2z\" fill=\"#1d4ea0\"/><path d=\"M6 18h20l-3 5H9z\" fill=\"#7a7a7a\" stroke=\"#333\"/><path d=\"M12 18v-5h7v5M15 13V8\" stroke=\"#333\" stroke-width=\"1.6\" fill=\"#bdbdbd\"/><path d=\"M15 8l5 2-5 2z\" fill=\"#fb0790\"/></svg>","blocos":"<svg class=\"xp-ico\" viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"2\" y=\"2\" width=\"28\" height=\"28\" rx=\"3\" fill=\"#2b0a22\"/><g stroke=\"#00000040\"><rect x=\"5\" y=\"20\" width=\"7\" height=\"7\" fill=\"#e41486\"/><rect x=\"12\" y=\"20\" width=\"7\" height=\"7\" fill=\"#e41486\"/><rect x=\"12\" y=\"13\" width=\"7\" height=\"7\" fill=\"#e41486\"/><rect x=\"19\" y=\"20\" width=\"7\" height=\"7\" fill=\"#ff7cc3\"/><rect x=\"19\" y=\"13\" width=\"7\" height=\"7\" fill=\"#ff7cc3\"/><rect x=\"12\" y=\"5\" width=\"7\" height=\"7\" fill=\"#feffc7\"/><rect x=\"19\" y=\"5\" width=\"7\" height=\"7\" fill=\"#feffc7\"/></g></svg>","bichinho":"<svg class=\"xp-ico\" viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M16 2c7 0 12 6 12 14s-5 14-12 14S4 24 4 16 9 2 16 2z\" fill=\"#fb0790\" stroke=\"#a4086b\"/><rect x=\"9\" y=\"8\" width=\"14\" height=\"12\" rx=\"2\" fill=\"#feffc7\" stroke=\"#a4086b\"/><circle cx=\"14\" cy=\"14\" r=\"1.3\" fill=\"#4a0b35\"/><circle cx=\"18\" cy=\"14\" r=\"1.3\" fill=\"#4a0b35\"/><path d=\"M14.5 16.5q1.5 1.3 3 0\" stroke=\"#4a0b35\" fill=\"none\"/><circle cx=\"11\" cy=\"24\" r=\"1.6\" fill=\"#ffd1ea\"/><circle cx=\"16\" cy=\"25\" r=\"1.6\" fill=\"#ffd1ea\"/><circle cx=\"21\" cy=\"24\" r=\"1.6\" fill=\"#ffd1ea\"/></svg>"};
  const DESC = { jogo: 'Jogos · para dar um respiro', paciencia: 'Jogos · cartas', batalha: 'Jogos · contra o computador', blocos: 'Jogos · encaixe as peças', bichinho: 'Cuide do seu bichinho' };
  const LINKS = [['/?aba=inicio', 'Perfil da MA RY', '🏠'], ['/?aba=scraps', 'Recados', '💌'], ['/?aba=fotos', 'Fotos', '📸'], ['/?aba=projetos', 'Comunidades', '👥'], ['/?aba=servicos', 'Manifesto', '📜'], ['/burn-book', 'Livro do Arraso', '📓'], ['/privacidade', 'Privacidade', '🔒']];

  const raiz = document.createElement('div');
  raiz.className = 'client-os pub-xp';
  raiz.innerHTML = JOGOS.map(([id, cont, titulo, , , , cls]) => `<section class="xp-window pub-win ${cls}" id="xp-${id}" data-xp-window="${id}" data-pub="${id}" hidden aria-label="${titulo}"><div class="xp-window-bar pub-win-bar"><strong>${titulo}</strong><span class="pub-win-btns"><button type="button" data-pub-min="${id}" aria-label="Minimizar">_</button><button type="button" data-pub-fechar="${id}" aria-label="Fechar">×</button></span></div><div class="xp-window-content" id="${cont}"></div></section>`).join('') +
    `<nav class="xp-start-menu xp-start-xp pub-menu" id="pub-menu" hidden aria-label="Menu Iniciar">
      <div class="xp-start-top"><div class="xp-start-photo" aria-hidden="true"><img src="/assets/icones/visitante.svg" alt=""></div><div class="xp-start-who"><strong>Visitante</strong><small>Site da MA RY</small></div><img class="xp-start-brand" src="/assets/ma-ry-logo-transparente.png" alt="MA RY"></div>
      <div class="xp-start-body">
        <div class="xp-start-left">
          ${JOGOS.map(([id, , , nome]) => `<button type="button" data-pub-abrir="${id}">${ICONES[id] || ''}<span><b>${nome}</b><small>${DESC[id]}</small></span></button>`).join('')}
          <div class="xp-start-sep"></div>
          <button type="button" data-pub-nena><img class="xp-ico" src="/assets/icones/messenger.svg" alt=""><span><b>Nena Messenger</b><small>Converse com a assistente da MA RY</small></span></button>
        </div>
        <div class="xp-start-right">
          <button type="button" data-pub-mouse aria-expanded="false"><span class="xp-ico pub-emoji" aria-hidden="true">🖱️</span><span>Personalizar mouse</span></button>
          <div class="pub-cursores" hidden role="radiogroup" aria-label="Cursor do mouse">${CURSORES.map(([id, nome, ico]) => `<button type="button" role="radio" data-cursor="${id}"><span aria-hidden="true">${ico}</span>${nome}</button>`).join('')}</div>
          <div class="xp-start-sep"></div>
          ${LINKS.map(([href, nome, ico]) => `<a href="${href}"><span class="xp-ico pub-emoji" aria-hidden="true">${ico}</span><span>${nome}</span></a>`).join('')}
        </div>
      </div>
      <div class="xp-start-bottom"><a href="/criancas"><span class="xp-power logoff" aria-hidden="true">🧸</span>Cantinho das Crianças</a><a href="/cliente"><span class="xp-power logoff" aria-hidden="true">🔑</span>Entrar na Área do Cliente</a></div>
    </nav>
    <div class="xp-taskbar pub-barra" role="navigation" aria-label="Barra de tarefas do site"><button type="button" id="xp-start" class="pub-iniciar" aria-controls="pub-menu" aria-expanded="false"><span class="xp-logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span> Iniciar</button><div class="pub-tarefas"></div><span class="pub-relogio" aria-hidden="true"></span></div>`;
  document.body.append(raiz);
  document.body.classList.add('tem-barra-pub');
  // carrega os jogos depois que as janelas existem
  JOGOS.forEach(([, , , , , src]) => { const s = document.createElement('script'); s.src = src; s.async = false; document.body.append(s); });

  const $ = s => raiz.querySelector(s);
  const menu = $('#pub-menu'), iniciar = $('.pub-iniciar'), tarefas = $('.pub-tarefas');
  let z = 100010;
  const win = id => raiz.querySelector(`[data-pub="${id}"]`);
  function frente(w) { w.style.zIndex = ++z; raiz.querySelectorAll('.pub-tarefa').forEach(b => b.classList.toggle('is-ativa', b.dataset.pubTarefa === w.dataset.pub)); }
  function abrir(id) {
    const w = win(id); fecharMenu();
    if (w.hidden) {
      w.hidden = false;
      if (!w.dataset.posto) { const r = w.getBoundingClientRect(); w.style.left = Math.max(8, (innerWidth - r.width) / 2 + (Math.random() * 60 - 30)) + 'px'; w.style.top = Math.max(8, (innerHeight - 40 - r.height) / 2) + 'px'; w.dataset.posto = '1'; }
      if (!tarefas.querySelector(`[data-pub-tarefa="${id}"]`)) tarefas.insertAdjacentHTML('beforeend', `<button type="button" class="pub-tarefa" data-pub-tarefa="${id}">${JOGOS.find(j => j[0] === id)[4]} ${JOGOS.find(j => j[0] === id)[3]}</button>`);
    }
    w.classList.remove('is-minimized'); frente(w);
  }
  function fechar(id) { const w = win(id); w.hidden = true; tarefas.querySelector(`[data-pub-tarefa="${id}"]`)?.remove(); }
  function minimizar(id) { const w = win(id); w.hidden = true; w.classList.add('is-minimized'); tarefas.querySelector(`[data-pub-tarefa="${id}"]`)?.classList.remove('is-ativa'); }
  function fecharMenu() { menu.hidden = true; iniciar.setAttribute('aria-expanded', 'false'); }

  raiz.addEventListener('click', e => {
    const t = e.target.closest('[data-pub-abrir],[data-pub-fechar],[data-pub-min],[data-pub-tarefa],[data-pub-nena],[data-pub-mouse],[data-cursor],.pub-iniciar');
    if (!t) return;
    if (t.matches('[data-pub-mouse]')) { const l = raiz.querySelector('.pub-cursores'); l.hidden = !l.hidden; t.setAttribute('aria-expanded', String(!l.hidden)); let atual = 'pink-glitter'; try { atual = localStorage.getItem('mary-cursor') || atual; } catch {} aplicarCursor(atual); return; }
    if (t.dataset.cursor) { aplicarCursor(t.dataset.cursor); try { localStorage.setItem('mary-cursor', t.dataset.cursor); } catch {} return; }
    if (t.matches('.pub-iniciar')) { menu.hidden = !menu.hidden; iniciar.setAttribute('aria-expanded', String(!menu.hidden)); return; }
    if (t.dataset.pubAbrir) return abrir(t.dataset.pubAbrir);
    if (t.dataset.pubFechar) return fechar(t.dataset.pubFechar);
    if (t.dataset.pubMin) return minimizar(t.dataset.pubMin);
    if (t.dataset.pubTarefa) { const w = win(t.dataset.pubTarefa); if (w.hidden) abrir(t.dataset.pubTarefa); else if (+w.style.zIndex === z) minimizar(t.dataset.pubTarefa); else frente(w); return; }
    if (t.matches('[data-pub-nena]')) { fecharMenu(); window.MaryNena?.open(); }
  });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#pub-menu,.pub-iniciar')) fecharMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenu(); });
  // arrastar a janela pela barra de título
  raiz.addEventListener('pointerdown', e => {
    const w = e.target.closest('.pub-win'); if (!w) return;
    frente(w);
    const bar = e.target.closest('.pub-win-bar'); if (!bar || e.target.closest('button')) return;
    const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mover = ev => { w.style.left = Math.min(innerWidth - 80, Math.max(-r.width + 80, ev.clientX - dx)) + 'px'; w.style.top = Math.min(innerHeight - 80, Math.max(0, ev.clientY - dy)) + 'px'; };
    const soltar = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); };
    addEventListener('pointermove', mover); addEventListener('pointerup', soltar);
  });
  // Janela da Nena e Media Player também se arrastam pela barra de título (e vêm para a frente ao clicar).
  function arrastavel(seletorJanela, seletorBarra) {
    document.addEventListener('pointerdown', e => {
      const w = e.target.closest(seletorJanela); if (!w) return;
      w.style.zIndex = ++z;
      const bar = e.target.closest(seletorBarra);
      if (!bar || !w.contains(bar) || e.target.closest('button,a,input,select,textarea')) return;
      if (e.button !== 0) return;
      e.preventDefault();
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      // sai de dentro do cantinho dos botões para poder ficar por cima das outras janelas
      if (w.parentElement !== document.body) document.body.append(w);
      // passa a ficar solta na tela, exatamente onde estava
      Object.assign(w.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto', margin: '0', width: r.width + 'px' });
      w.classList.add('is-arrastando');
      const mover = ev => {
        w.style.left = Math.min(innerWidth - 60, Math.max(60 - r.width, ev.clientX - dx)) + 'px';
        w.style.top = Math.min(innerHeight - 70, Math.max(0, ev.clientY - dy)) + 'px';
      };
      const soltar = () => { w.classList.remove('is-arrastando'); removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); };
      addEventListener('pointermove', mover); addEventListener('pointerup', soltar);
    });
  }
  arrastavel('#nena-window', '.msn-bar, .msn-menu');
  arrastavel('#mini-player', '.mini-player-bar');
  const relogio = $('.pub-relogio');
  const hora = () => { relogio.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); };
  hora(); setInterval(hora, 20000);
})();
