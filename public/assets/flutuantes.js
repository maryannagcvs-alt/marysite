// Botões flutuantes do site: Nena (assistente de IA) e WhatsApp, e o recado depois do logoff.
(function maryBye() {
  const url = new URL(location.href);
  if (!url.searchParams.has('ate-logo')) return;
  url.searchParams.delete('ate-logo');
  history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
  const box = document.createElement('div');
  box.className = 'mary-bye'; box.setAttribute('role', 'status');
  box.innerHTML = '<span>Você saiu da sua Área do Cliente. Até logo! 💗 <a href="/cliente">Entrar de novo</a></span><button type="button" aria-label="Fechar aviso">×</button>';
  document.body.append(box);
  box.querySelector('button').addEventListener('click', () => box.remove());
  setTimeout(() => box.remove(), 7000);
})();
(function maryFloat() {
  if (document.querySelector('.mary-float') || !window.MaryChat) return;
  const AVATAR = '/assets/nena.png?v=2';
  const wrap = document.createElement('div');
  wrap.className = 'mary-float';
  wrap.innerHTML = `
    <section class="msn-window" id="nena-window" hidden aria-label="Conversa com a Nena">
      <header class="msn-bar"><img src="${AVATAR}" alt=""><strong>Nena · Conversa</strong><button type="button" class="msn-btn" data-msn="min" aria-label="Minimizar conversa">_</button><button type="button" class="msn-btn msn-close" data-msn="close" aria-label="Fechar conversa">×</button></header>
      <div class="msn-menu" aria-hidden="true"><span>Arquivo</span><span>Editar</span><span>Ações</span><span>Ajuda</span></div>
      <div class="msn-body"></div>
    </section>
    <button type="button" class="nena-open" aria-controls="nena-window" aria-expanded="false"><img src="${AVATAR}" alt=""><span>Fale com a Nena</span></button>
    `;
  document.body.append(wrap);
  // Nena desligada (window.MARY_IA = false, vindo de /config.js): some o chat (o botão do WhatsApp foi removido a pedido da fundadora em 11/12/2026)
  if (window.MARY_IA === false) { wrap.querySelector('#nena-window')?.remove(); wrap.querySelector('.nena-open')?.remove(); document.querySelectorAll('[data-pub-nena]').forEach(b => { b.hidden = true; }); return; }
  const win = wrap.querySelector('#nena-window'), openBtn = wrap.querySelector('.nena-open');
  const curriculo = location.pathname === '/curriculo'; // no currículo a Nena atende recrutadores, em conversa separada da comercial
  const chat = MaryChat.create({
    assistant: 'nena', onAbrir: () => open(), mount: wrap.querySelector('.msn-body'), avatar: AVATAR, name: 'Nena', subtitle: 'Online · assistente de IA da MA RY', storageKey: curriculo ? 'mary-nena-recrutamento' : 'mary-nena-conversa', pagina: curriculo ? 'curriculo' : undefined,
    greeting: curriculo ? 'Olá! 💗 Eu sou a Nena, assistente profissional da Maryanna. Posso apresentar a experiência e os projetos dela e ajudar a agendar uma entrevista. Qual é a vaga ou a empresa?' : 'Oiiii! 💗 Eu sou a Nena, assistente virtual da Ma Ry. Tá procurando uma ideia genial, querendo conhecer nossos serviços ou só dando uma voltinha por aqui? Me conta que eu te ajudo! 💌',
    note: 'A Nena é uma inteligência artificial e pode errar. A conversa fica guardada por até 180 dias para a Mary acompanhar o atendimento e depois é apagada. Não envie senhas nem dados sensíveis. <a href="/privacidade#ia" target="_blank" rel="noopener">Privacidade</a>',
  });
  async function open() {
    openBtn.setAttribute('aria-expanded', 'true'); wrap.classList.add('is-open');
    win.hidden = false; chat.start();
  }
  function close() { win.hidden = true; openBtn.setAttribute('aria-expanded', 'false'); wrap.classList.remove('is-open'); openBtn.focus(); }
  openBtn.addEventListener('click', () => (win.hidden ? open() : close()));
  win.addEventListener('click', e => { if (e.target.closest('[data-msn]')) close(); });
  win.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.MaryNena = { open, close };
  // Regra da fundadora: a Nena é só para visitantes. Cliente logado não vê a Nena no site (o atendimento dele é com a Nany, na Área do Cliente).
  let ehCliente = false;
  fetch('/api/membro/eu', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(d => {
    if (d?.conta?.papel !== 'client') return;
    ehCliente = true; wrap.remove(); delete window.MaryNena;
    document.querySelectorAll('.msn-toast, .msn-toasts').forEach(x => x.remove());
    document.querySelectorAll('[data-pub-nena]').forEach(b => { b.hidden = true; });
  }).catch(() => {});

  // ---------- Saudação da Nena (regra 01): um aviso discreto no canto direito, sem som e sem bloquear nada ----------
  function aviso() {
    let pilha = document.querySelector('.msn-toasts');
    if (!pilha) { pilha = document.createElement('div'); pilha.className = 'msn-toasts'; pilha.setAttribute('aria-live', 'polite'); document.body.append(pilha); }
    const t = document.createElement('div');
    t.className = 'msn-toast'; t.setAttribute('role', 'status');
    t.innerHTML = `<header><i class="msn-toast-ico" aria-hidden="true"></i><strong>Atendimento Ma Ry</strong><button type="button" data-t="fechar" aria-label="Fechar aviso">×</button></header>
      <button type="button" class="msn-toast-corpo" data-t="abrir"><img src="${AVATAR}" alt=""><span><b>Nena</b> acabou de entrar.</span></button>
      <div class="msn-toast-pe"><button type="button" data-t="opcoes" aria-expanded="false">Opções</button><div class="msn-toast-menu" hidden><button type="button" data-t="abrir">Conversar com a Nena</button><button type="button" data-t="nunca">Não mostrar mais este aviso</button></div></div>`;
    pilha.append(t);
    const some = () => { t.classList.add('is-saindo'); setTimeout(() => t.remove(), 400); };
    let timer = setTimeout(some, 9000);
    window.MaryWinks?.onlineSound();
    t.addEventListener('mouseenter', () => clearTimeout(timer));
    t.addEventListener('mouseleave', () => { timer = setTimeout(some, 4000); });
    t.addEventListener('click', e => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      if (b.dataset.t === 'fechar') some();
      if (b.dataset.t === 'abrir') { document.querySelectorAll('.msn-toast').forEach(x => x.remove()); open(); }
      if (b.dataset.t === 'opcoes') { const m = t.querySelector('.msn-toast-menu'); m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); clearTimeout(timer); }
      if (b.dataset.t === 'nunca') { try { localStorage.setItem('mary-nena-aviso-off', '1'); } catch {} document.querySelectorAll('.msn-toast').forEach(x => x.remove()); }
    });
  }
  // O que a pessoa está explorando muda a oferta (só nos álbuns de projeto; no resto do site fica a mensagem-base da regra 01).
  const CONTEXTO = {
    portexcondo: 'Tá conhecendo o PortexCondo? Se quiser, te conto como ele ajuda na gestão do condomínio.',
    portexlite: 'Tá olhando o PortexLite? Se quiser, te conto como funciona a gestão condominial sob encomenda.',
    movvo: 'Tá conhecendo o movvo? Se quiser, te conto como ele funciona.',
    portextv: 'Tá conhecendo o PortexTV? Se quiser, te conto como funciona a comunicação nas telas.',
    mollo: 'Tá conhecendo o projeto Mollo? Se quiser, te conto como ele funciona.',
    zekoo: 'Tá conhecendo o projeto Zekoo? Se quiser, te conto como ele funciona.',
    versso: 'Tá conhecendo o projeto Versso? Se quiser, te conto como ele funciona.',
    gadasi: 'Tá conhecendo o projeto Gadasi? Se quiser, te conto como ele funciona.',
    diggoo: 'Tá conhecendo o projeto Diggoo? Se quiser, te conto como ele funciona.',
    mille: 'Tá conhecendo o projeto Mille? Se quiser, te conto como ele funciona.',
    commo: 'Tá conhecendo o projeto Commo? Se quiser, te conto como ele funciona.',
    'social-media': 'Curtiu os conteúdos? Se quiser, te conto como funciona a social media da MA RY.',
  };
  function textoDoContexto() {
    if (location.pathname === '/curriculo') return 'Olá! Sou a Nena, assistente profissional da Maryanna. Quer conhecer melhor as competências e os projetos dela ou agendar uma entrevista?';
    const m = location.pathname.match(/^\/scrap\/([a-z-]+)/);
    const extra = m && CONTEXTO[m[1]];
    return extra ? 'Olá! Sou Nena, assistente virtual da MA RY. ' + extra : 'Olá! Sou Nena, assistente virtual da MA RY. Precisa de ajuda?';
  }
  // 2 segundos depois de o site ficar visível, o aviso sobe 3 vezes (uma vez por visita).
  function agendar() {
    // Na tela de login (Área do Cliente/administração) a Nena não faz a chegada com som: os sons dela batiam com o som de boas-vindas do "Entrar".
    if (document.querySelector('#login-form')) return;
    try { if (localStorage.getItem('mary-nena-aviso-off') || sessionStorage.getItem('mary-nena-aviso')) return; sessionStorage.setItem('mary-nena-aviso', '1'); } catch {}
    // Só depois de mais de 5 s no site, uma vez por visita, e nunca por cima de uma conversa ou de um jogo aberto.
    // Sequência (pedido da fundadora): 1) entra com o som de contato online; 2) manda a mensagem com o som de nova mensagem;
    // 3) aos 15 s de site, se a conversa não foi aberta, chama atenção. Os sons são baixados antes, para tocarem junto com cada ação.
    // Tudo para se a conversa for aberta ou um jogo estiver aberto.
    const livre = () => !ehCliente && win.hidden && !document.querySelector('.pub-win:not([hidden]), .os-win:not([hidden])') && !document.hidden && !dispensou;
    let dispensou = false;
    const inicio = Date.now();
    const pronto = window.MaryWinks?.preparar ? MaryWinks.preparar() : Promise.resolve();
    const em = (ms, fn) => setTimeout(() => pronto.then(fn), Math.max(0, ms - (Date.now() - inicio)));
    em(5500, () => {                     // 1) Nena entra: aviso + som de contato online
      if (!livre()) return;
      aviso();
      em(8000, () => {                   // 2) manda a mensagem: balão + som de nova mensagem
        if (!livre()) return;
        window.MaryWinks?.messageSound();
        MaryChat.aviso({ titulo: 'Atendimento Ma Ry', nome: 'Nena', texto: textoDoContexto(), avatar: AVATAR, abrir: () => open() });
        vigiarInatividade();             // 3) depois de 5 min sem mexer no site: chama atenção em tela cheia
      });
    });
    document.addEventListener('click', e => { if (e.target.closest('[data-t="nunca"], [data-t="fechar"]')) dispensou = true; });
    // Pedido da fundadora: chamar atenção só depois de 5 minutos de inatividade de verdade (nada de mouse, teclado, toque ou rolagem),
    // sempre em tela cheia (MaryChat.wink) e nunca no meio de um jogo ou programa aberto. Uma vez por visita.
    function vigiarInatividade() {
      const CINCO_MIN = 5 * 60 * 1000;
      let t = null, chamou = false;
      const armar = () => { clearTimeout(t); if (!chamou) t = setTimeout(chamar, CINCO_MIN); };
      function chamar() {
        if (!livre()) return armar();    // jogo/programa aberto, conversa aberta ou aba escondida: espera mais 5 min
        chamou = true; parar();
        MaryChat.wink({ name: 'Nena', avatar: AVATAR });
      }
      const EVENTOS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'];
      const parar = () => { clearTimeout(t); EVENTOS.forEach(ev => removeEventListener(ev, armar, true)); };
      EVENTOS.forEach(ev => addEventListener(ev, armar, { capture: true, passive: true }));
      window.MaryNenaInatividade = { CINCO_MIN, chamarAgora: chamar };
      armar();
    }
  }
  if (document.hidden) document.addEventListener('visibilitychange', function v() { if (!document.hidden) { document.removeEventListener('visibilitychange', v); agendar(); } });
  else agendar();
})();
