// Componente de conversa compartilhado pela Nena (site) e pela Nany (Área do Cliente).
(function () {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Nena e Nany desligadas (window.MARY_IA = false): quem fala é a Mary
  const semIA = () => window.MARY_IA === false;
  const rotulo = de => (semIA() && (de === 'nany' || de === 'nena')) ? 'Mary' : LABEL[de];
  const LABEL = { visitante: 'Você', cliente: 'Você', fundadora: 'Você', nena: 'Nena', nany: 'Nany', nana: 'Nana', mary_ia: 'Mary (IA)', mary: 'Mary', sistema: '' };

  /** Som de "chamar atenção" criado na hora (Web Audio): um chacoalhão grave e um sininho.
   *  Usa um único canal de áudio, liberado no primeiro clique (os navegadores bloqueiam som sem interação). */
  let audioCtx = null;
  function unlockAudio() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return null;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch {}
    return audioCtx;
  }
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, unlockAudio, { once: true, capture: true }));
  // Som de chamar atenção: o arquivo que a MA RY cadastrou na Biblioteca de Winks (com licença) ou o som próprio abaixo.
  let somAtencao = null;
  function attentionSound() {
    try { navigator.vibrate?.([400, 120, 400, 120, 400]); } catch {} // celular: vibra forte, mesmo no silencioso
    if (window.MaryWinks && !MaryWinks.prefs().som) return;
    if (window.MaryWinks) return MaryWinks.load().then(c => {
      if (!c.somAtencao) return synthAttention();
      somAtencao = somAtencao || (MaryWinks.somSistema ? MaryWinks.somSistema('som-atencao') : new Audio('/api/winks/som-atencao')); somAtencao.currentTime = 0;
      somAtencao.play().catch(synthAttention);
    });
    synthAttention();
  }
  function synthAttention() {
    const ctx = unlockAudio(); if (!ctx) return;
    try {
      const t0 = ctx.currentTime + 0.02, master = ctx.createGain();
      master.gain.value = 0.3; master.connect(ctx.destination);
      // Chacoalhão: tom grave com tremolo rápido, como a janela tremendo.
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t0); o.frequency.linearRampToValueAtTime(82, t0 + 0.55);
      lfo.frequency.value = 28; lfoGain.gain.value = 0.45; lfo.connect(lfoGain).connect(g.gain);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.5, t0 + 0.03); g.gain.setValueAtTime(0.5, t0 + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      o.connect(lp).connect(g).connect(master); o.start(t0); lfo.start(t0); o.stop(t0 + 0.62); lfo.stop(t0 + 0.62);
      // Sininho de duas notas.
      [[1318.5, 0.66], [1760, 0.8]].forEach(([f, dt]) => {
        const b = ctx.createOscillator(), bg = ctx.createGain(), t = t0 + dt;
        b.type = 'triangle'; b.frequency.value = f;
        bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.55, t + 0.015); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        b.connect(bg).connect(master); b.start(t); b.stop(t + 0.55);
      });
    } catch {}
  }

  /** Animação de "wink" em tela cheia, no espírito dos mensageiros dos anos 2000. */
  function wink({ name, avatar }) {
    return new Promise(resolve => {
      attentionSound();
      const layer = document.createElement('div');
      layer.className = 'mary-wink';
      layer.setAttribute('aria-hidden', 'true');
      const hearts = Array.from({ length: 14 }, (_, i) => `<i style="--x:${Math.round(Math.random() * 100)}%;--d:${(i * 0.06).toFixed(2)}s;--s:${(0.7 + Math.random() * 0.9).toFixed(2)}">${['💗', '💋', '✨', '💌'][i % 4]}</i>`).join('');
      layer.innerHTML = `<div class="mary-wink-burst">${hearts}</div><div class="mary-wink-card"><img src="${avatar}" alt=""><strong>${name} chamou sua atenção!</strong><span>😘</span></div>`;
      document.body.append(layer);
      document.body.classList.add('mary-nudge');
      if (!window.MaryWinks || MaryWinks.prefs().intensos) document.body.classList.add('mary-nudge-forte');
      let done = false;
      const finish = () => { if (done) return; done = true; layer.remove(); document.body.classList.remove('mary-nudge', 'mary-nudge-forte'); resolve(); };
      layer.addEventListener('click', finish);
      setTimeout(finish, 2200);
    });
  }

  /** Aviso que sobe no canto direito ("Fulano diz: …"). Clicar abre a conversa. No máximo 3 empilhados. */
  function aviso({ titulo = 'Atendimento Ma Ry', nome, texto, avatar, abrir }) {
    let pilha = document.querySelector('.msn-toasts');
    if (!pilha) { pilha = document.createElement('div'); pilha.className = 'msn-toasts'; pilha.setAttribute('aria-live', 'polite'); document.body.append(pilha); }
    while (pilha.children.length >= 3) pilha.firstElementChild.remove();
    const t = document.createElement('div');
    t.className = 'msn-toast'; t.setAttribute('role', 'status');
    t.innerHTML = '<header><i class="msn-toast-ico" aria-hidden="true"></i><strong></strong><button type="button" data-t="fechar" aria-label="Fechar aviso">×</button></header><button type="button" class="msn-toast-corpo" data-t="abrir"><img alt=""><span><b></b><em></em></span></button><div class="msn-toast-pe"><button type="button" data-t="abrir">Abrir conversa</button></div>';
    t.querySelector('header strong').textContent = titulo;
    t.querySelector('.msn-toast-corpo img').src = avatar || '/assets/icones/visitante.svg';
    t.querySelector('.msn-toast-corpo b').textContent = nome + ' diz:';
    t.querySelector('.msn-toast-corpo em').textContent = String(texto || '').slice(0, 120) + (String(texto || '').length > 120 ? '…' : '');
    pilha.append(t);
    const some = () => { t.classList.add('is-saindo'); setTimeout(() => t.remove(), 400); };
    let timer = setTimeout(some, 8000);
    t.addEventListener('mouseenter', () => clearTimeout(timer));
    t.addEventListener('mouseleave', () => { timer = setTimeout(some, 3000); });
    t.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; some(); if (b.dataset.t === 'abrir') abrir?.(); });
  }

  function create({ assistant, mount, avatar, name, subtitle, greeting, note, onActions, storageKey, onAbrir, pagina }) {
    const box = document.createElement('section');
    box.className = 'mary-chat msn-estilo mary-chat-' + assistant;
    box.setAttribute('aria-label', 'Conversa com a ' + name);
    box.innerHTML = `
      <div class="mary-chat-contact"><img src="${avatar}" alt=""><div><strong>${name}</strong><small><span class="mary-chat-dot"></span><span class="mary-chat-state">${subtitle}</span></small></div></div>
      <div class="msn-ferramentas mary-chat-tools" role="toolbar" aria-label="Ferramentas da conversa"><button type="button" data-wk-btn="wink" title="Winks"><span>😉</span><small>Winks</small></button><button type="button" data-wk-btn="nudge" title="Chamar atenção"><span>📳</span><small>Chamar atenção</small></button><button type="button" data-wk-btn="emoji" title="Emoticons"><span>😊</span><small>Emoticons</small></button><button type="button" data-wk-btn="cor" title="Cor da janela"><span>🎨</span><small>Cores</small></button></div>
      <div class="msn-corpo">
        <div class="msn-esq">
          <div class="msn-para">Para: <b>${name}</b> &lt;${semIA() ? 'atendimento direto' : assistant === 'nena' ? 'assistente de IA do site' : 'sua assistente de IA'}&gt;</div>
          <div class="mary-chat-log" role="log" aria-live="polite"></div>
          <div class="msn-entrada">
            <div class="msn-entrada-barra mary-chat-tools"><button type="button" data-wk-btn="emoji" aria-label="Inserir emoticon" title="Emoticons">😊 <small>▾</small></button><button type="button" data-wk-btn="wink" aria-label="Enviar um wink" title="Winks">😉 <small>Winks</small></button><button type="button" data-wk-btn="nudge" aria-label="Chamar atenção" title="Chamar atenção">📳</button><button type="button" data-wk-btn="cor" aria-label="Cor da janela" title="Cor da janela">🎨 <small>Fundos</small></button></div>
            <form class="mary-chat-form"><label class="mary-sr" for="chat-${assistant}">Sua mensagem</label><textarea id="chat-${assistant}" rows="3" maxlength="1500" placeholder="Escreva aqui…" required></textarea><button type="submit" aria-label="Enviar">Enviar</button></form>
          </div>
        </div>
        <div class="msn-dir" aria-hidden="true">
          <div class="msn-foto"><img src="${avatar}" alt=""></div>
          <div class="msn-foto msn-foto-eu"><img src="/assets/icones/visitante.svg" alt="" data-minha-foto></div>
        </div>
      </div>
      <p class="msn-status" data-msn-status>Nenhuma mensagem recebida ainda.</p>
      <p class="mary-chat-note">${note}</p>`;
    mount.append(box);
    const log = box.querySelector('.mary-chat-log'), form = box.querySelector('form'), input = box.querySelector('textarea'), state = box.querySelector('.mary-chat-state');
    // No site (Nena) aparece o boneco de visitante; na área de trabalho, a foto que a pessoa colocou no perfil.
    const minhaFoto = box.querySelector('[data-minha-foto]');
    const pintarFoto = url => { minhaFoto.src = url ? url + '?v=' + Date.now() : '/assets/icones/visitante.svg'; minhaFoto.closest('.msn-foto').classList.toggle('tem-foto', Boolean(url)); };
    if (assistant !== 'nena') {
      fetch('/api/theme').then(r => r.json()).then(t => pintarFoto(t.avatarUrl)).catch(() => {});
      document.addEventListener('mary-avatar', e => pintarFoto(e.detail));
    }
    const statusBar = box.querySelector('[data-msn-status]');
    let conversationId = '', last = 0, timer = null, status = 'ia', greeted = false, idle = null;
    // Nena: chama atenção só depois de 5 min e nunca com jogo ou programa aberto (pedido da fundadora). Nany segue com 60 s.
    const IDLE_MS = ['nena', 'nany'].includes(assistant) ? 300_000 : 60_000; // Nena e Nany: 5 min (pedido da fundadora)
    const visible = () => box.offsetParent !== null && !document.hidden && (!['nena', 'nany'].includes(assistant) || !document.querySelector('.pub-win:not([hidden]), .os-win:not([hidden]), .xp-jogo:not([hidden])'));
    function armIdle() {
      clearTimeout(idle);
      if (!['nena', 'nany'].includes(assistant) || status === 'humano' || status === 'encerrado') return;
      if (semIA() && ['nena', 'nany'].includes(assistant)) return; // sem chamar atenção sozinha quando é a Mary
      idle = setTimeout(() => { if (visible()) wink({ name, avatar }); }, IDLE_MS);
    }
    const stopIdle = () => clearTimeout(idle);
    try { conversationId = sessionStorage.getItem(storageKey) || ''; } catch {}

    const STATE_TEXT = { ia: subtitle, aguardando_mary: 'Aguardando a Mary · seg a sex, 10h às 18h', humano: 'Você está falando com a Mary', encerrado: 'Atendimento encerrado' };
    function setStatus(s) {
      if (!s) return; status = s; box.dataset.status = s; state.textContent = STATE_TEXT[s] || subtitle;
      clearInterval(timer);
      if (s === 'humano' || s === 'aguardando_mary') timer = setInterval(poll, 3000);
    }
    // fresh = mensagem que acabou de chegar (toca som e o wink); no histórico restaurado fica em silêncio.
    function bubble(entry, fresh = false) {
      if (entry.n) last = Math.max(last, entry.n);
      const p = document.createElement('div');
      p.className = 'mary-msg from-' + entry.from;
      if (rotulo(entry.from)) { const who = document.createElement('b'); who.textContent = rotulo(entry.from) + (entry.text ? ' diz:' : ''); p.append(who); }
      if (entry.text) { const t = document.createElement('p'); t.textContent = entry.text; p.append(t); }
      const deFora = entry.from === assistant || entry.from === 'mary';
      if (entry.nudge) {
        const t = document.createElement('p'); t.className = 'mary-nudge-linha'; t.textContent = '📳 ' + (deFora ? (LABEL[entry.from] || 'Alguém') + ' chamou sua atenção!' : 'Você chamou a atenção.'); p.append(t);
        if (fresh && deFora) wink({ name: rotulo(entry.from) || name, avatar: entry.from === 'mary' ? '/assets/ma-ry-logo-transparente.png' : avatar });
      }
      if (entry.wink && window.MaryWinks) MaryWinks.linha(entry.wink, LABEL[entry.from] || 'Alguém', box, { tocar: fresh && deFora }).then(el => { p.append(el); log.scrollTop = log.scrollHeight; });
      if (fresh && deFora && !entry.nudge && window.MaryWinks) MaryWinks.messageSound();
      if (fresh && deFora && !entry.nudge && (entry.text || entry.wink) && (!visible() || !document.hasFocus()))
        aviso({ nome: rotulo(entry.from) || name, texto: entry.text || '😉 enviou um wink', avatar: entry.from === 'mary' ? '/assets/ma-ry-logo-transparente.png' : avatar, abrir: () => { window.focus(); onAbrir?.(); box.querySelector('textarea')?.focus(); } });
      if (deFora && entry.at) statusBar.textContent = 'Última mensagem recebida em ' + new Date(entry.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + '.';
      log.append(p); log.scrollTop = log.scrollHeight;
      if (entry.from === assistant || entry.from === 'mary') armIdle();
      else if (entry.from !== 'sistema') stopIdle();
      return p;
    }
    // Modo ensaio (só a administradora liga): a Nena responde com falas prontas, sem IA e sem gravar nada no servidor.
    function postar(corpo) {
      if (assistant === 'nena' && window.MaryNenaEnsaio?.ativo()) return MaryNenaEnsaio.enviar(corpo).then(d => ({ ok: true, json: async () => d }));
      return fetch('/api/assistente/' + assistant, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pagina ? { ...corpo, pagina } : corpo) });
    }
    async function poll(fresh = true) {
      if (!conversationId) return;
      try {
        const r = await fetch(`/api/assistente/${assistant}/${conversationId}?desde=${last}`);
        const data = await r.json();
        (data.entries || []).forEach(e => bubble(e, fresh));
        if (data.status) setStatus(data.status);
      } catch {}
    }
    async function restore() {
      if (!conversationId) return false;
      const before = last; last = 0;
      await poll(false);
      if (!log.children.length) { conversationId = ''; last = before; return false; }
      return true;
    }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const text = input.value.trim(); if (!text) return;
      input.value = ''; input.style.height = 'auto';
      const btn = form.querySelector('button'); btn.disabled = true;
      const temp = bubble({ from: assistant === 'nena' ? 'visitante' : assistant === 'nany' ? 'cliente' : 'fundadora', text });
      const typing = bubble({ from: 'sistema', text: (status === 'humano' ? 'Mensagem enviada para a Mary…' : name + ' está digitando…') });
      typing.classList.add('is-typing');
      try {
        const r = await postar({ conversationId, message: text });
        const data = await r.json();
        if (!r.ok) throw Error(data.error || 'Não consegui enviar agora.');
        typing.remove(); temp.remove();
        if (data.conversationId && data.conversationId !== conversationId) { conversationId = data.conversationId; try { sessionStorage.setItem(storageKey, conversationId); } catch {} }
        (data.entries || []).forEach(e => bubble(e, true));
        setStatus(data.status);
        if (data.actions?.length && onActions) onActions(data.actions);
      } catch (error) { typing.remove(); bubble({ from: 'sistema', text: error.message }); }
      finally { btn.disabled = false; input.focus(); }
    });
    async function sendNudge(btn) {
      btn.disabled = true; setTimeout(() => { btn.disabled = false; }, 20000);
      attentionSound();
      box.classList.add('wk-treme'); setTimeout(() => box.classList.remove('wk-treme'), 1000);
      try {
        const r = await postar({ conversationId, nudge: true });
        const data = await r.json();
        if (!r.ok) throw Error(data.error || 'Não consegui chamar atenção agora.');
        if (data.conversationId && data.conversationId !== conversationId) { conversationId = data.conversationId; try { sessionStorage.setItem(storageKey, conversationId); } catch {} }
        (data.entries || []).forEach(e => bubble(e));
        setStatus(data.status);
      } catch (error) { bubble({ from: 'sistema', text: error.message }); }
    }
    async function sendWink(w) {
      if (!w) return;
      if (window.MaryWinks) MaryWinks.play(w, box, { force: true });
      try {
        const r = await postar({ conversationId, wink: w.id });
        const data = await r.json();
        if (!r.ok) throw Error(data.error || 'Não consegui enviar o wink.');
        if (data.conversationId && data.conversationId !== conversationId) { conversationId = data.conversationId; try { sessionStorage.setItem(storageKey, conversationId); } catch {} }
        (data.entries || []).forEach(e => bubble(e, e.from === assistant || e.from === 'mary'));
        setStatus(data.status);
      } catch (error) { bubble({ from: 'sistema', text: error.message }); }
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('.mary-chat-tools [data-wk-btn]'); if (!b || !window.MaryWinks) return;
      if (b.dataset.wkBtn === 'nudge') return sendNudge(b);
      if (b.dataset.wkBtn === 'cor') return MaryWinks.corPicker(b);
      if (b.dataset.wkBtn === 'emoji') MaryWinks.emojiPicker(b, em => { const a = input.selectionStart ?? input.value.length, z = input.selectionEnd ?? a; input.value = input.value.slice(0, a) + em + input.value.slice(z); input.focus(); input.selectionStart = input.selectionEnd = a + em.length; });
      else MaryWinks.winkPicker(b, sendWink);
    });
    input.addEventListener('input', stopIdle);
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 110) + 'px'; });

    return {
      el: box,
      async start() {
        if (!greeted) {
          greeted = true;
          const had = await restore();
          if (!had) {
            // A Nena abre a conversa mandando o wink "Oiii!" (se estiver ativo na Biblioteca de Winks).
            let oi = null;
            if (['nena', 'nany'].includes(assistant) && !semIA() && window.MaryWinks) oi = (await MaryWinks.load()).items.find(w => w.nativo === 'oi')?.id || null;
            bubble({ from: assistant, text: greeting, ...(oi ? { wink: oi } : {}) }, Boolean(oi));
          }
        }
        input.focus();
      },
      stop() { clearInterval(timer); stopIdle(); },
    };
  }

  window.MaryChat = { create, wink, attentionSound, aviso };
})();
