// Currículo interativo: login, janelas, menu Iniciar, visor de fotos e conversa.
(() => {
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const raiz = document.documentElement, menu = $('#cv-menu'), iniciar = $('#cv-iniciar');
  let tarefas = $('#cv-tarefas');
  const celular = matchMedia('(max-width:760px)');
  const janelas = $$('.cv-janela'); let z = 10;
  const existe = id => janelas.some(j => j.id === 'j-' + id);

  function tarefa(j) {
    let b = $(`[data-tarefa="${j.id}"]`, tarefas);
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.tarefa = j.id; b.className = 'pub-tarefa'; b.textContent = $('h2', j).textContent; b.onclick = () => j.classList.contains('ativa') ? minimizar(j) : focar(j); tarefas.append(b); }
    return b;
  }
  function pintar(ativa) {
    janelas.forEach(j => j.classList.toggle('ativa', j === ativa));
    $$('button', tarefas).forEach(b => b.classList.toggle('is-ativa', b.dataset.tarefa === ativa?.id));
  }
  function focar(j, comFoco = true) { j.classList.add('aberta'); tarefa(j); j.style.zIndex = ++z; pintar(j); if (comFoco) j.focus({ preventScroll: true }); }
  const daFrente = () => janelas.filter(j => j.classList.contains('aberta')).sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
  function minimizar(j) { j.classList.remove('aberta'); pintar(daFrente()); }
  function fechar(j) { $(`[data-tarefa="${j.id}"]`, tarefas)?.remove(); minimizar(j); $(`.cv-icones [data-abrir="${j.id.slice(2)}"]`)?.focus({ preventScroll: true }); }
  function abrir(id) {
    const j = document.getElementById('j-' + id); if (!j) return;
    if (!j.style.left) { const i = janelas.indexOf(j); j.style.left = Math.max(235, (innerWidth - 800) / 2 - 60 + i * 26) + 'px'; j.style.top = 10 + i * 14 + 'px'; j.style.maxHeight = `calc(100% - ${20 + i * 14}px)`; }
    fecharMenu(); focar(j);
  }
  function fecharMenu() { menu.hidden = true; iniciar.setAttribute('aria-expanded', 'false'); const m = $('#pub-menu'); if (m) { m.hidden = true; $('.pub-iniciar').setAttribute('aria-expanded', 'false'); } }
  // entrar: som de iniciar (o que está cadastrado no site), Nena chegando e as janelas escolhidas
  const NENA = document.currentScript.dataset.nena; let nena = null;
  const chamarNena = () => nena || (nena = new Promise(ok => { const s = document.createElement('script'); s.src = NENA; s.onload = s.onerror = ok; document.body.append(s); }));
  function entrar(ids) { if (raiz.classList.contains('login')) { raiz.classList.remove('login'); window.MaryWinks?.startupSound(); chamarNena(); } ids.slice().reverse().forEach(abrir); }
  const extras = {
    messenger: () => chamarNena().then(() => window.MaryNena ? window.MaryNena.open() : abrir('contato')),
    entrevista: () => extras.messenger().then(() => { const c = $('#nena-window textarea'); if (c && !c.value) { c.value = 'Olá! Quero agendar uma entrevista com a Maryanna.'; c.dispatchEvent(new Event('input', { bubbles: true })); } }),
    player: () => { const a = $('.ar-botao-a:not([hidden])'); if (a) return a.click(); const p = $('#mini-player'); if (p.hidden) $('#mini-reopen').click(); if (p.dataset.minimized === 'true') $('#mini-minimize').click(); },
  };

  document.addEventListener('click', e => {
    const cara = e.target.closest('.cv-rosto'); if (cara) { cara.classList.remove('gira'); void cara.offsetWidth; cara.classList.add('gira'); cara.onanimationend = () => cara.classList.remove('gira'); }
    const x = e.target.closest('[data-extra]'); if (x) { fecharMenu(); return extras[x.dataset.extra](); }
    const a = e.target.closest('[data-abrir]'); if (a) { e.preventDefault(); return abrir(a.dataset.abrir); }
    const u = e.target.closest('[data-entrar]'); if (u) return entrar(u.dataset.entrar.split(','));
    if (!menu.hidden && !e.target.closest('#cv-menu,#cv-iniciar')) fecharMenu();
  });
  iniciar.onclick = () => { menu.hidden = !menu.hidden; iniciar.setAttribute('aria-expanded', String(!menu.hidden)); };
  $('#cv-sair').onclick = () => { fecharMenu(); janelas.forEach(j => j.classList.remove('aberta')); $$('[data-tarefa]', tarefas).forEach(b => b.remove()); window.MaryNena?.close(); $('#mini-audio')?.pause(); $$('.pub-win:not([hidden]) [data-pub-fechar],.os-win-x').forEach(b => b.click()); window.MaryWinks?.shutdownSound(); raiz.classList.add('login'); $('[data-entrar]').focus(); };

  // barra e menu Iniciar do site, só com o que é do currículo: seções, Messenger, Media Player e joguinhos
  const barra = $('.pub-xp');
  if (barra) {
    tarefas = $('.pub-tarefas', barra); $('.cv-barra').remove();
    const m = $('#pub-menu', barra), esq = $('.xp-start-left', m), dir = $('.xp-start-right', m), pe = $('.xp-start-bottom', m);
    $('.xp-start-photo img', m).src = $('.cv-menu p img').src; $('.xp-start-who strong', m).textContent = 'Currículo'; $('.xp-start-who small', m).textContent = $('.cv-menu p strong').textContent;
    const antigos = $$('[data-pub-abrir]', esq); esq.dataset.osApp = '1';
    esq.replaceChildren(...$$('[data-abrir],[data-extra],[download]', menu)); esq.firstElementChild.dataset.osApp = 'curriculo'; // os-apps.js não acrescenta os outros programas
    dir.replaceChildren(Object.assign(document.createElement('strong'), { className: 'cv-menu-titulo', textContent: 'Joguinhos' })); pe.replaceChildren($('#cv-sair'));
    menu.remove();
    const JOGOS = ['pinball', 'aventura', 'labirinto', 'navinha', 'cobrinha', 'duelo', 'agencia', 'milhao', 'anos00', 'stop', 'forca'];
    addEventListener('load', () => {
      const lista = [...antigos.map(b => ({ nome: $('b', b).textContent, ico: $('svg,img', b)?.outerHTML || '🎮', abrir: () => abrirAntigo(b.dataset.pubAbrir) })),
        ...JOGOS.filter(id => window.MaryApps?.APPS[id]).map(id => ({ nome: MaryApps.APPS[id].nome, ico: MaryApps.APPS[id].icone, abrir: () => MaryApps.abrir(id) }))];
      const botao = j => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cv-jogo'; b.innerHTML = '<span class="cv-jogo-ico" aria-hidden="true">' + j.ico + '</span><span></span>'; b.lastChild.textContent = j.nome; b.onclick = () => { fecharMenu(); j.abrir(); }; return b; };
      dir.append(...lista.map(botao)); $('#cv-jogos').append(...lista.map(botao));
    });
    // os jogos antigos abrem pelo próprio site: um botão com data-pub-abrir dentro da barra
    const gatilho = document.createElement('button'); gatilho.hidden = true; barra.append(gatilho);
    var abrirAntigo = id => { gatilho.dataset.pubAbrir = id; gatilho.click(); };
  }

  janelas.forEach(j => {
    const topo = $('header', j);
    j.addEventListener('pointerdown', e => { if (!e.target.closest('header button')) focar(j, false); });
    $('[data-min]', j).onclick = () => minimizar(j);
    $('[data-fechar]', j).onclick = () => fechar(j);
    const max = () => j.classList.toggle('max'); $('[data-max]', j).onclick = max;
    topo.ondblclick = e => { if (!e.target.closest('button') && !celular.matches) max(); };
    topo.onpointerdown = e => {
      if (e.target.closest('button') || celular.matches || j.classList.contains('max')) return;
      const x = e.clientX - j.offsetLeft, y = e.clientY - j.offsetTop; topo.setPointerCapture(e.pointerId);
      topo.onpointermove = m => { j.style.left = Math.min(innerWidth - 120, Math.max(120 - j.offsetWidth, m.clientX - x)) + 'px'; j.style.top = Math.min(innerHeight - 90, Math.max(0, m.clientY - y)) + 'px'; };
      topo.onpointerup = topo.onpointercancel = () => { topo.onpointermove = null; };
    };
  });

  // visor de fotos
  const visor = $('#cv-visor'); let fotos = [], n = 0;
  const mostrar = i => { n = (i + fotos.length) % fotos.length; const f = fotos[n], t = $('img', f).alt; $('img', visor).src = f.href; $('img', visor).alt = t; $('p', visor).textContent = `${t} (${n + 1} de ${fotos.length})`; };
  $$('[data-foto]').forEach(f => f.onclick = e => { e.preventDefault(); fotos = $$('[data-foto]', f.closest('.cv-album')); mostrar(fotos.indexOf(f)); visor.showModal(); });
  visor.onclick = e => { const b = e.target.closest('[data-ir]'); if (b) mostrar(n + Number(b.dataset.ir)); else if (e.target === visor || e.target.closest('[data-sair]')) visor.close(); };
  visor.onkeydown = e => { if (e.key === 'ArrowLeft') mostrar(n - 1); if (e.key === 'ArrowRight') mostrar(n + 1); };
  addEventListener('keydown', e => { if (e.key !== 'Escape' || visor.open) return; if (!menu.hidden) { fecharMenu(); iniciar.focus(); } else { const j = $('.cv-janela.aberta.ativa'); if (j) fechar(j); } });


  const hora = () => { if ($('#cv-hora')) $('#cv-hora').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }; hora(); setInterval(hora, 15000);
  // link direto: /curriculo#albuns abre a janela sem passar pelo login
  const direto = () => { const id = location.hash.slice(1); if (existe(id)) entrar([id]); }; direto(); addEventListener('hashchange', direto);

  // glitter: rastro atrás do mouse e um punhado a cada clique ou toque (desligado para quem pede menos movimento)
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const tela = document.createElement('canvas'), g = tela.getContext('2d'), CORES = ['#ff1493', '#ff8cc9', '#ffffff', '#ffd34d', '#c77dff'];
    tela.id = 'cv-glitter'; tela.setAttribute('aria-hidden', 'true'); document.body.append(tela);
    const medir = () => { tela.width = innerWidth; tela.height = innerHeight; }; medir(); addEventListener('resize', medir);
    let brilhos = [], rodando = false, ux = 0, uy = 0;
    const soltar = (x, y, qtd, forca) => {
      for (let i = 0; i < qtd && brilhos.length < 220; i++) { const a = Math.random() * 6.283, v = Math.random() * forca; brilhos.push({ x: x + Math.random() * 10 - 5, y: y + Math.random() * 10 - 5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1.5 + Math.random() * 4, vida: 1, giro: Math.random() * 6, cor: CORES[Math.random() * CORES.length | 0] }); }
      if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
    };
    let antes = 0;
    function quadro(agora) {
      const dt = Math.min(3, (agora - (antes || agora - 16)) / 16.7); antes = agora;
      g.clearRect(0, 0, tela.width, tela.height);
      brilhos = brilhos.filter(b => (b.vida -= .022 * dt) > 0);
      for (const b of brilhos) {
        b.x += b.vx * dt; b.y += b.vy * dt; b.vy += .05 * dt; b.giro += .12 * dt;
        const r = b.t * (.6 + .4 * Math.abs(Math.sin(b.giro * 2))); // pisca
        g.save(); g.translate(b.x, b.y); g.rotate(b.giro); g.globalAlpha = Math.min(1, b.vida * 1.6); g.fillStyle = b.cor; g.strokeStyle = '#d60f7b66'; g.lineWidth = .6;
        g.beginPath(); for (let k = 0; k < 8; k++) { const R = k % 2 ? r * .35 : r * 1.5; g.lineTo(Math.cos(k * Math.PI / 4) * R, Math.sin(k * Math.PI / 4) * R); } g.closePath(); g.fill(); g.stroke(); g.restore();
      }
      if (brilhos.length) requestAnimationFrame(quadro); else { rodando = false; antes = 0; g.clearRect(0, 0, tela.width, tela.height); }
    }
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || Math.hypot(e.clientX - ux, e.clientY - uy) < 7) return; ux = e.clientX; uy = e.clientY; soltar(ux + 6, uy + 10, 2, .9); }, { passive: true });
    addEventListener('pointerdown', e => soltar(e.clientX, e.clientY, 18, 3.2), { passive: true });
  }
})();
