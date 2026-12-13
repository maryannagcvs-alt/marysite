// Winks, emojis e som de nova mensagem, compartilhados pelos chats (Nena, Nany, Atendimentos) e pelos scraps.
// A animação aparece por cima da conversa, sem apagar mensagens e sem travar a página (só os botões recebem clique).
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Preferências de quem está vendo (ficam só neste navegador) ----------
  const PREF_KEY = 'mary-winks-prefs';
  function prefs() {
    let p = {}; try { p = JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch {}
    // Winks recebidos começam sozinhos, como no MSN. Só o efeito de tremer segue o "movimento reduzido" do aparelho.
    return { som: p.som ?? true, auto: p.auto ?? true, intensos: p.intensos ?? !reduce() };
  }
  const savePrefs = p => { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch {} };

  // ---------- Catálogo ----------
  let catalog = null;
  let catalogAt = 0;
  const load = (force) => {
    if (catalog && !force && Date.now() - catalogAt < 30000) return catalog;
    catalogAt = Date.now();
    return (catalog = fetch('/api/winks', { cache: 'no-store' }).then(r => r.json()).catch(() => { catalogAt = 0; return { items: [] }; }));
  };
  const byId = async id => (await load()).items.find(w => w.id === id) || (await load(true)).items.find(w => w.id === id) || null;

  // ---------- Sons do sistema pré-carregados: assim o som sai no mesmo instante da ação na tela ----------
  const sons = {};
  const somSistema = nome => {
    if (!sons[nome]) { const a = new Audio('/api/winks/' + nome); a.preload = 'auto'; a.load(); sons[nome] = a; }
    return sons[nome];
  };
  const CAMPOS = { 'som-online': 'somOnline', 'som-mensagem': 'somMensagem', 'som-atencao': 'somAtencao' };
  /** Baixa antes os sons usados pela Nena; resolve quando estão prontos (ou depois de 4 s, para não travar nada). */
  function preparar() {
    return Promise.resolve(load()).then(c => Promise.all(Object.entries(CAMPOS).filter(([, k]) => c[k]).map(([n]) => new Promise(ok => {
      const a = somSistema(n); if (a.readyState >= 4) return ok();
      a.addEventListener('canplaythrough', ok, { once: true }); a.addEventListener('error', ok, { once: true }); setTimeout(ok, 4000);
    })))).catch(() => {});
  }

  // ---------- Áudio (liberado no primeiro toque/clique, como os navegadores exigem) ----------
  let ctx = null;
  // se o navegador ainda não deixou tocar (ninguém tocou na tela), o som fica guardado e sai no primeiro toque
  const destravar = c => { if (c && c.state === 'suspended' && !destravar.armado) { destravar.armado = true; ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { c.resume?.(); destravar.armado = false; }, { once: true, capture: true })); } };
  const audio = () => { try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = ctx || new C(); if (ctx.state === 'suspended') { ctx.resume(); destravar(ctx); } } catch {} return ctx; };
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, audio, { once: true, capture: true }));
  function tone(seq, { type = 'sine', vol = 0.25 } = {}) {
    const c = audio(); if (!c) return;
    try {
      const t0 = c.currentTime + 0.02, out = c.createGain(); out.gain.value = vol; out.connect(c.destination);
      seq.forEach(([f, dt, len = 0.25, f2]) => {
        const o = c.createOscillator(), g = c.createGain(), t = t0 + dt;
        o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
      });
    } catch {}
  }
  const SONS = {
    coracoes: () => tone([[784, 0, .18], [988, .12, .18], [1175, .24, .3], [1568, .4, .45]], { type: 'triangle' }),
    beijinho: () => { tone([[1400, 0, .08, 2600]], { type: 'sine', vol: .35 }); tone([[523, .18, .5], [659, .18, .5], [784, .18, .5]], { type: 'triangle', vol: .12 }); },
    glitter: () => tone(Array.from({ length: 9 }, (_, i) => [1800 + Math.random() * 1600, i * 0.07, .2]), { type: 'sine', vol: .15 }),
    tremida: () => tone([[110, 0, .5, 80], [1319, .55, .4], [1760, .7, .45]], { type: 'square', vol: .12 }),
    oi: () => tone([[659, 0, .15], [880, .15, .35]], { type: 'triangle' }),
    // Toque de telefone próprio (só se o wink não tiver arquivo de som).
    ligacao: () => tone([0, .5, 2, 2.5].flatMap(t => [[1400, t, .4], [1700, t + .02, .4]]), { type: 'square', vol: .07 }),
  };

  /** Som de nova mensagem: o arquivo que a MA RY cadastrou (com licença) ou um "plim" próprio gerado aqui. */
  let customSom = null;
  function messageSound() {
    if (!prefs().som) return;
    load().then(c => {
      if (c.somMensagem) {
        customSom = somSistema('som-mensagem');
        customSom.currentTime = 0; customSom.volume = .8;
        customSom.play().catch(() => tone([[988, 0, .12], [1319, .1, .32]], { type: 'triangle', vol: .2 }));
      } else tone([[988, 0, .12], [1319, .1, .32]], { type: 'triangle', vol: .2 });
    });
  }

  /** Som de inicialização (tela de boas-vindas): o arquivo da MA RY, se houver, ou um acorde próprio. */
  /** Som do aviso "acabou de entrar". Se o navegador bloquear (ninguém clicou ainda), toca no primeiro clique. */
  function onlineSound() {
    try { navigator.vibrate?.([180, 90, 180]); } catch {} // celular: vibradinha quando a Nena entra
    if (!prefs().som) return;
    const proprio = () => tone([[659, 0, .12], [988, .1, .12], [1319, .2, .3]], { type: 'triangle', vol: .18 });
    load().then(c => {
      const a = c.somOnline ? somSistema('som-online') : null;
      const tocar = () => { if (!a) return Promise.resolve(proprio()); a.currentTime = 0; return a.play(); };
      tocar().catch(() => {
        const ate = Date.now() + 8000;
        const depois = () => { ['pointerdown', 'keydown'].forEach(ev => removeEventListener(ev, depois, true)); if (Date.now() < ate) tocar().catch(() => {}); };
        ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, depois, { capture: true, once: true }));
      });
    });
  }
  function startupSound() {
    if (!prefs().som) return;
    const proprio = () => tone([[392, 0, 1.6], [523, .05, 1.6], [659, .35, 1.4], [784, .65, 1.3], [1047, 1.0, 1.4], [1319, 1.35, 1.2]], { type: 'sine', vol: .14 });
    load().then(c => {
      if (!c.somInicio) return proprio();
      const a = new Audio('/api/winks/som-inicio'); a.volume = .8;
      // Se o navegador bloquear o som logo após o login, toca no primeiro clique ou tecla (até 10 s depois).
      a.play().catch(() => {
        const limite = Date.now() + 10000;
        const tentar = () => { ['pointerdown', 'keydown'].forEach(ev => removeEventListener(ev, tentar, true)); if (Date.now() < limite) a.play().catch(() => {}); };
        ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, tentar, { capture: true, once: true }));
      });
    });
  }

  /** Som de saída (logoff da Área do Cliente): o arquivo da MA RY, se houver, ou um acorde descendo. */
  // Devolve uma promessa que termina quando o som acaba (no máximo 7 s), para a saída não cortar o som.
  function shutdownSound() {
    if (!prefs().som) return Promise.resolve();
    const proprio = () => { tone([[1047, 0, 1.0], [784, .3, 1.0], [659, .6, 1.1], [523, .9, 1.4], [392, 1.2, 1.6]], { type: 'sine', vol: .14 }); return new Promise(r => setTimeout(r, 2800)); };
    return load().then(c => {
      if (!c.somSaida) return proprio();
      const a = new Audio('/api/winks/som-saida'); a.volume = .8;
      return new Promise(resolve => {
        const fim = setTimeout(resolve, 7000);
        a.addEventListener('ended', () => { clearTimeout(fim); setTimeout(resolve, 200); }, { once: true });
        a.play().catch(() => { clearTimeout(fim); proprio().then(resolve); });
      });
    }).catch(() => {});
  }

  // ---------- Animações originais (tipo "nativo") ----------
  function nativo(stage, w, intenso) {
    const n = w.nativo;
    const spray = (chars, qtd, cls) => Array.from({ length: qtd }, (_, i) => `<i class="${cls}" style="--x:${Math.round(Math.random() * 100)}%;--d:${(Math.random() * 1.2).toFixed(2)}s;--s:${(0.7 + Math.random() * 1.1).toFixed(2)};--r:${Math.round(Math.random() * 60 - 30)}deg">${chars[i % chars.length]}</i>`).join('');
    if (n === 'coracoes') stage.innerHTML = `<div class="wk-chuva">${spray(['💗', '💖', '💕', '💓'], 22, 'wk-cai')}</div><div class="wk-big wk-pulsa">💗</div>`;
    else if (n === 'beijinho') stage.innerHTML = `<div class="wk-big wk-beijo">💋</div><div class="wk-chuva">${spray(['💋', '✨'], 10, 'wk-sobe')}</div><div class="wk-texto">smack!</div>`;
    else if (n === 'glitter') stage.innerHTML = `<div class="wk-explode">${spray(['✨', '💖', '⭐', '✦', '💎'], 28, 'wk-raio')}</div><div class="wk-big wk-gira">✨</div>`;
    else if (n === 'tremida') { stage.innerHTML = `<div class="wk-big wk-pulsa">😜</div><div class="wk-texto">tremidinha!</div>`; if (intenso) (stage.closest('.wk-host') || document.body).classList.add('wk-treme'); }
    else if (n === 'ligacao') stage.innerHTML = `<div class="wk-ondas"><i></i><i></i><i></i></div><div class="wk-fone">📞</div><div class="wk-texto wk-texto-ligacao">trim trim! 💗</div><div class="wk-chuva">${spray(['💗', '💕', '✨'], 12, 'wk-sobe')}</div>`;
    else if (n === 'oi') stage.innerHTML = `<div class="wk-big wk-acena">👋</div><div class="wk-texto">Oiii!</div><div class="wk-chuva">${spray(['💗', '✨'], 8, 'wk-sobe')}</div>`;
    else stage.innerHTML = '<div class="wk-big wk-pulsa">😉</div>';
  }

  /** Toca um wink por cima de `host` (a área da conversa ou do scrap). Não bloqueia a página. */
  // Todo wink ocupa a tela inteira (pedido da fundadora). Só a prévia da Biblioteca de Winks fica no quadrinho (local: true).
  // som de cada wink fica guardado depois de baixado (tocar de novo é instantâneo)
  const somWink = {};
  const somDe = url => { if (!somWink[url]) { const a = new Audio(url); a.preload = 'auto'; a.load(); somWink[url] = a; } return somWink[url]; };
  function play(w, host, { force = false, local = false, pronto = false } = {}) {
    if (!w || !host) return;
    const p = prefs();
    // Sincronia: espera o som do wink estar pronto (até 1,5 s) para a animação e o som começarem juntos.
    if (w.som && p.som && !pronto) {
      const a = somDe(w.som);
      if (a.readyState < 3) {
        let foi = false; const vai = () => { if (foi) return; foi = true; play(w, host, { force, local, pronto: true }); };
        a.addEventListener('canplaythrough', vai, { once: true }); a.addEventListener('error', vai, { once: true }); setTimeout(vai, 1500);
        return;
      }
    }
    // A Ligação ocupa a tela inteira (telefone grandão no meio), sem bloquear cliques.
    const telaCheia = !local;
    if (telaCheia) { document.querySelector('body > .wk-layer.wk-full')?.remove(); host = document.body; }
    else { host.classList.add('wk-host'); host.querySelector(':scope > .wk-layer')?.remove(); }
    const layer = document.createElement('div');
    layer.className = 'wk-layer' + (telaCheia ? ' wk-full' : ''); layer.setAttribute('role', 'status'); layer.setAttribute('aria-label', 'Wink: ' + w.nome);
    layer.innerHTML = `<div class="wk-stage"></div><div class="wk-bar"><span>😉 ${esc(w.nome)}</span><button type="button" data-wk-repetir aria-label="Repetir wink">↻</button><button type="button" data-wk-fechar aria-label="Fechar wink">×</button></div>`;
    host.append(layer);
    const stage = layer.querySelector('.wk-stage');
    const intenso = w.intenso && p.intensos;
    let fimTimer, media = [];
    const fechar = () => { clearTimeout(fimTimer); media.forEach(m => { try { m.pause(); } catch {} }); layer.remove(); host.classList.remove('wk-treme'); };
    layer.querySelector('[data-wk-fechar]').onclick = fechar;
    layer.querySelector('[data-wk-repetir]').onclick = () => { fechar(); play(w, host, { force: true, local }); };
    if (w.tipo === 'nativo') { nativo(stage, w, intenso); if (p.som && !w.som) SONS[w.nativo]?.(); }
    else if (w.tipo === 'imagem') stage.innerHTML = `<img class="wk-midia" src="${esc(w.arquivo)}" alt="">`;
    else if (w.tipo === 'video') { stage.innerHTML = `<video class="wk-midia" src="${esc(w.arquivo)}" playsinline autoplay ${p.som ? '' : 'muted'}></video>`; const v = stage.querySelector('video'); media.push(v); v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); }
    else if (w.tipo === 'swf') stage.innerHTML = `<iframe class="wk-midia wk-swf" src="/winks/swf/${esc(w.id)}" sandbox="allow-scripts" referrerpolicy="no-referrer" title="Wink ${esc(w.nome)}" tabindex="-1"></iframe>`;
    if (w.som && p.som) { const a = somDe(w.som); a.currentTime = 0; media.push(a); a.play().catch(() => {}); setTimeout(() => a.pause(), Math.min(w.duracao || 3000, 15000)); }
    fimTimer = setTimeout(fechar, Math.min(w.duracao || 3000, 15000) + 300);
  }

  // ---------- Popups (emojis, winks e preferências) ----------
  const EMOJIS = ['😊', '😂', '🥰', '😍', '😘', '😉', '😎', '🤩', '😅', '🥹', '😢', '😭', '😡', '🤔', '🙄', '😴', '🤭', '🫶', '💗', '💖', '💕', '💔', '💋', '✨', '⭐', '🔥', '🎉', '🥳', '🌸', '🦋', '👑', '💅', '👍', '👏', '🙏', '👋', '☕', '🍓', '🧁', '🎀', '💌', '📞', '📸', '🎵', '🖥️', '💡', '✅', '❤️'];
  let aberto = null;
  function fecharPopup() { aberto?.remove(); aberto = null; }
  document.addEventListener('pointerdown', e => { if (aberto && !aberto.contains(e.target) && !e.target.closest('[data-wk-btn]')) fecharPopup(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharPopup(); });
  function popup(anchor, html, cls) {
    fecharPopup();
    const el = document.createElement('div'); el.className = 'wk-pop ' + cls; el.innerHTML = html;
    (anchor.closest('.mary-chat, .at-reply, .scrap-form') || document.body).append(el);
    aberto = el; return el;
  }
  function emojiPicker(anchor, onPick) {
    if (aberto?.classList.contains('wk-pop-emoji')) return fecharPopup();
    const el = popup(anchor, `<div class="wk-pop-tit">Emoticons</div><div class="wk-emojis">${EMOJIS.map(e => `<button type="button" data-e="${e}" aria-label="${e}">${e}</button>`).join('')}</div>`, 'wk-pop-emoji');
    el.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) { onPick(b.dataset.e); fecharPopup(); } });
  }
  const thumb = w => w.tipo === 'nativo' ? `<span class="wk-thumb-n">${{ coracoes: '💗', beijinho: '💋', glitter: '✨', tremida: '😜', oi: '👋', ligacao: '📞' }[w.nativo] || '😉'}</span>`
    : w.tipo === 'imagem' ? `<img src="${esc(w.arquivo)}" alt="" loading="lazy">` : w.tipo === 'video' ? `<video src="${esc(w.arquivo)}#t=0.5" muted preload="metadata"></video>` : '<span class="wk-thumb-n">🎞️</span>';
  async function winkPicker(anchor, onPick) {
    if (aberto?.classList.contains('wk-pop-wink')) return fecharPopup();
    const { items } = await load();
    const p = prefs();
    if (p.som) items.forEach(w => { if (w.som) somDe(w.som); });   // já baixa os sons enquanto a pessoa escolhe
    const el = popup(anchor, `<div class="wk-pop-tit">Winks <button type="button" class="wk-cfg-btn" data-wk-cfg aria-expanded="false" title="Preferências">⚙</button></div>
      <div class="wk-cfg" hidden><label><input type="checkbox" data-p="som" ${p.som ? 'checked' : ''}> Sons</label><label><input type="checkbox" data-p="auto" ${p.auto ? 'checked' : ''}> Tocar winks recebidos automaticamente</label><label><input type="checkbox" data-p="intensos" ${p.intensos ? 'checked' : ''}> Efeitos intensos (tremer a tela)</label></div>
      <div class="wk-grade">${items.map(w => `<button type="button" data-w="${esc(w.id)}" title="${esc(w.nome)}">${thumb(w)}<small>${esc(w.nome)}</small></button>`).join('') || '<p>Nenhum wink disponível ainda.</p>'}</div>
`, 'wk-pop-wink');
    el.addEventListener('change', e => { const c = e.target.closest('[data-p]'); if (c) { const np = prefs(); np[c.dataset.p] = c.checked; savePrefs(np); } });
    el.addEventListener('click', e => {
      if (e.target.closest('[data-wk-cfg]')) { const c = el.querySelector('.wk-cfg'); c.hidden = !c.hidden; e.target.setAttribute('aria-expanded', String(!c.hidden)); return; }
      const b = e.target.closest('[data-w]'); if (!b) return;
      fecharPopup(); onPick(items.find(x => x.id === b.dataset.w));
    });
  }

  // Cor das janelas de conversa (fica salva neste navegador).
  const CORES_CHAT = [['#fb0790', 'Rosa MA RY'], ['#ff6fb5', 'Rosa claro'], ['#b07ce8', 'Lilás'], ['#3b7be0', 'Azul MSN'], ['#2fb38a', 'Menta'], ['#ff8a3d', 'Laranja'], ['#e0204a', 'Vermelho'], ['#3b0a2c', 'Ameixa']];
  function aplicarCor(c) { if (/^#[0-9a-f]{6}$/i.test(c || '')) document.documentElement.style.setProperty('--msn-cor', c); }
  try { aplicarCor(localStorage.getItem('mary-chat-cor')); } catch {}
  function corPicker(anchor) {
    if (aberto?.classList.contains('wk-pop-cor')) return fecharPopup();
    let atual = '#fb0790'; try { atual = localStorage.getItem('mary-chat-cor') || atual; } catch {}
    const el = popup(anchor, `<div class="wk-pop-tit">Cor da janela</div><div class="wk-cores">${CORES_CHAT.map(([c, n]) => `<button type="button" data-c="${c}" title="${n}" aria-label="${n}" style="background:${c}" aria-pressed="${c === atual}"></button>`).join('')}</div><label class="wk-cor-livre">Outra cor <input type="color" value="${atual}"></label>`, 'wk-pop-cor');
    const salvar = c => { aplicarCor(c); try { localStorage.setItem('mary-chat-cor', c); } catch {} };
    el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { salvar(b.dataset.c); fecharPopup(); } });
    el.querySelector('input').addEventListener('input', e => salvar(e.target.value));
  }

  /** Linha de wink dentro de uma mensagem ("💌 enviou um wink: Nome ▶"). */
  async function linha(entryWinkId, quem, host, { tocar = false } = {}) {
    const el = document.createElement('div'); el.className = 'wk-linha';
    const w = await byId(entryWinkId);
    if (!w) { el.textContent = '😉 (wink indisponível)'; el.dataset.indisponivel = '1'; return el; }
    el.innerHTML = `<span>😉 ${esc(quem)} enviou um wink: <b>${esc(w.nome)}</b></span><button type="button" aria-label="Ver o wink ${esc(w.nome)} de novo">↻ Ver de novo</button>`;
    el.querySelector('button').onclick = () => play(w, host, { force: true });
    if (tocar && prefs().auto) setTimeout(() => play(w, host), 150);
    return el;
  }

  window.MaryWinks = { load, preparar, somSistema, byId, play, emojiPicker, winkPicker, linha, messageSound, startupSound, shutdownSound, onlineSound, corPicker, prefs, savePrefs, thumb };
})();
