// Nany: programa de conversa dentro do computador XP da Área do Cliente.
(function nanyXp() {
  const win = document.querySelector('#xp-nany');
  if (!win || !window.MaryChat) return;
  const SEM_IA = window.MARY_IA === false; // Nany desligada: a conversa é direto com a Mary
  const AVATAR = SEM_IA ? '/assets/mary-cabeca.webp' : '/assets/nany.png';
  if (SEM_IA) {
    win.setAttribute('aria-label', 'Bate-papo com a Mary');
    const tit = win.querySelector('.xp-window-bar strong'); if (tit) tit.textContent = 'Bate-papo com a Mary';
    document.querySelectorAll('[data-xp-action="nany"]').forEach(b => {
      const nome = b.querySelector('b') || b.querySelector('span'); if (nome) nome.textContent = 'Bate-papo com a Mary';
      const sub = b.querySelector('small'); if (sub) sub.textContent = 'Fale direto comigo';
      const ic = b.querySelector('img'); if (ic) { ic.src = '/assets/mary-cabeca.webp'; ic.style.borderRadius = '50%'; }
    });
  }
  // Abre janelas pelo mesmo caminho do menu Iniciar (o gerenciador de janelas decide se a opção está disponível).
  const OPENERS = { projects: '[data-xp-action="projects"]', personalize: '[data-xp-action="personalize"]', testimonials: '[data-xp-action="testimonials"]', profile: '[data-xp-action="profile"]', help: '[data-xp-action="help"]',
    materiais: '[data-xp-section="materiais"]', solicitacoes: '[data-xp-section="solicitacoes"]', aprovacoes: '[data-xp-section="aprovacoes"]', briefing: '[data-xp-section="briefing"]', contrato: '[data-xp-section="contrato"]' };
  const chat = MaryChat.create({
    onAbrir: () => document.querySelector('#xp-start-menu [data-xp-action="nany"]')?.click(),
    assistant: 'nany', mount: win.querySelector('.xp-nany-content'), avatar: AVATAR, name: SEM_IA ? 'Mary' : 'Nany', subtitle: SEM_IA ? 'Fala direto com a Mary · seg. a sex., 10h às 18h' : 'Online · assistente de IA da MA RY', storageKey: SEM_IA ? 'mary-direto-conversa' : 'mary-nany-conversa',
    greeting: SEM_IA ? 'Oi! 💗 Aqui você fala direto comigo, a Mary. Me conta o que precisa que eu respondo assim que puder (seg. a sex., das 10h às 18h).' : 'Oiii! 💗 Eu sou a Nany, sua assistente virtual aqui no computador da Ma Ry. Precisa encontrar um arquivo, conferir uma entrega ou saber como anda seu projeto? Pode me chamar!',
    note: SEM_IA ? 'Conversa direta com a Mary. Ela fica guardada para o seu atendimento. <a href="/privacidade" target="_blank" rel="noopener">Privacidade</a>' : 'A Nany é uma inteligência artificial e pode errar. Ela só vê os dados da sua conta. A conversa fica guardada por até 180 dias para a Mary acompanhar o atendimento. <a href="/privacidade#ia" target="_blank" rel="noopener">Privacidade</a>',
    onActions(actions) {
      for (const a of actions) {
        const el = a.type === 'open' && document.querySelector('#xp-start-menu ' + (OPENERS[a.window] || '[data-none]'));
        if (el) el.click();
      }
      document.querySelector('#xp-start-menu').hidden = true;
    },
  });
  // abrir a conversa: a Nany cumprimenta com o "Oiii!" dentro do chat (igual à Nena), sem o "chamar atenção" em tela cheia
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-xp-action="nany"]')) return;
    chat.start();
  });

  // ---------- Chegada da Nany (igual à da Nena no site), só para clientes ----------
  // 1) ~5 s: aviso "Nany acabou de entrar" com o som de online; 2) logo depois, a mensagem dela com o som de nova mensagem;
  // 3) depois de 5 min sem mexer em nada: chama atenção em tela cheia (uma vez). Nunca com a conversa aberta, jogo ou programa aberto.
  const ocupado = () => !win.hidden || document.hidden || document.querySelector('.os-win:not([hidden]), .xp-jogo:not([hidden])');
  function abrirConversa() { document.querySelectorAll('.msn-toast').forEach(x => x.remove()); document.querySelector('[data-xp-action="nany"]')?.click(); }
  let dispensou = false;
  function avisoEntrou() {
    let pilha = document.querySelector('.msn-toasts');
    if (!pilha) { pilha = document.createElement('div'); pilha.className = 'msn-toasts'; pilha.setAttribute('aria-live', 'polite'); document.body.append(pilha); }
    const t = document.createElement('div'); t.className = 'msn-toast'; t.setAttribute('role', 'status');
    t.innerHTML = `<header><i class="msn-toast-ico" aria-hidden="true"></i><strong>Atendimento Ma Ry</strong><button type="button" data-t="fechar" aria-label="Fechar aviso">×</button></header>
      <button type="button" class="msn-toast-corpo" data-t="abrir"><img src="${AVATAR}" alt=""><span><b>Nany</b> acabou de entrar.</span></button>
      <div class="msn-toast-pe"><button type="button" data-t="opcoes" aria-expanded="false">Opções</button><div class="msn-toast-menu" hidden><button type="button" data-t="abrir">Conversar com a Nany</button><button type="button" data-t="nunca">Não mostrar mais este aviso</button></div></div>`;
    pilha.append(t);
    const some = () => { t.classList.add('is-saindo'); setTimeout(() => t.remove(), 400); };
    let timer = setTimeout(some, 9000);
    window.MaryWinks?.onlineSound();
    t.addEventListener('mouseenter', () => clearTimeout(timer));
    t.addEventListener('mouseleave', () => { timer = setTimeout(some, 4000); });
    t.addEventListener('click', e => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      if (b.dataset.t === 'fechar') { dispensou = true; some(); }
      if (b.dataset.t === 'abrir') abrirConversa();
      if (b.dataset.t === 'opcoes') { const m = t.querySelector('.msn-toast-menu'); m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); clearTimeout(timer); }
      if (b.dataset.t === 'nunca') { dispensou = true; try { localStorage.setItem('mary-nany-aviso-off', '1'); } catch {} document.querySelectorAll('.msn-toast').forEach(x => x.remove()); }
    });
  }
  function chegada() {
    if (SEM_IA) return;
    try { if (localStorage.getItem('mary-nany-aviso-off') || sessionStorage.getItem('mary-nany-aviso')) return; sessionStorage.setItem('mary-nany-aviso', '1'); } catch {}
    const pronto = window.MaryWinks?.preparar ? MaryWinks.preparar() : Promise.resolve();
    const inicio = Date.now(), em = (ms, fn) => setTimeout(() => pronto.then(fn), Math.max(0, ms - (Date.now() - inicio)));
    const livre = () => !dispensou && !ocupado();
    em(5500, () => {
      if (!livre()) return;
      avisoEntrou();
      em(8000, () => {
        if (!livre()) return;
        window.MaryWinks?.messageSound();
        MaryChat.aviso({ titulo: 'Atendimento Ma Ry', nome: 'Nany', texto: 'Olá! Sou a Nany, sua assistente aqui na Área do Cliente. Precisa de ajuda?', avatar: AVATAR, abrir: abrirConversa });
        vigiar();
      });
    });
  }
  function vigiar() {
    const CINCO_MIN = 5 * 60 * 1000, EV = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'];
    let t = null, chamou = false;
    const armar = () => { clearTimeout(t); if (!chamou) t = setTimeout(chamar, CINCO_MIN); };
    function chamar() { if (dispensou) return; if (ocupado()) return armar(); chamou = true; EV.forEach(ev => removeEventListener(ev, armar, true)); MaryChat.wink({ name: 'Nany', avatar: AVATAR }); }
    EV.forEach(ev => addEventListener(ev, armar, { capture: true, passive: true }));
    window.MaryNanyInatividade = { chamarAgora: chamar };
    armar();
  }
  // só para clientes (e para a Mary no "Ver como cliente"); começa depois que a tela de boas-vindas sai
  fetch('/api/membro/eu', { cache: 'no-store' }).then(r => r.json()).then(d => {
    const visao = new URLSearchParams(location.search).get('visao') === 'cliente';
    if (d.conta?.papel !== 'client' && !(d.conta?.papel === 'admin' && visao)) return;
    const comecar = () => { if (document.hidden) document.addEventListener('visibilitychange', function v() { if (!document.hidden) { document.removeEventListener('visibilitychange', v); chegada(); } }); else chegada(); };
    if (document.querySelector('.xp-welcome')) new MutationObserver((_, o) => { if (!document.querySelector('.xp-welcome')) { o.disconnect(); comecar(); } }).observe(document.body, { childList: true });
    else comecar();
  }).catch(() => {});

})();
