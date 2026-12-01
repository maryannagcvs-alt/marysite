// Sonzinhos dos joguinhos da MA RY: todos próprios, gerados no navegador (Web Audio), sem arquivo de terceiros.
// Uso: MarySons.tocar('acerto'). Respeitam o som ligado/desligado do site (MaryWinks.prefs) e nunca travam o jogo.
(function () {
  if (window.MarySons) return;
  let ctx = null;
  const destravar = c => { if (c && c.state === 'suspended' && !destravar.armado) { destravar.armado = true; ['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { c.resume?.(); destravar.armado = false; }, { once: true, capture: true })); } };
  const ligado = () => !(window.MaryWinks?.prefs && window.MaryWinks.prefs().som === false);
  const audio = () => {
    if (!ligado()) return null;
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = ctx || new C(); if (ctx.state === 'suspended') { ctx.resume(); destravar(ctx); } return ctx; } catch { return null; }
  };
  // notas: [frequência, início (s), duração (s), frequência final opcional]
  function tom(notas, { tipo = 'square', vol = .06 } = {}) {
    const a = audio(); if (!a) return;
    try {
      const t0 = a.currentTime + .015, out = a.createGain(); out.gain.value = vol; out.connect(a.destination);
      for (const [f, dt, len, f2] of notas) {
        const o = a.createOscillator(), g = a.createGain(), t = t0 + dt;
        o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1, t + .008); g.gain.setValueAtTime(1, t + len * .6); g.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
      }
    } catch {}
  }
  // ruído curtinho (explosão, papel, splash)
  function ruido(dur = .25, { vol = .12, de = 2000, ate = 200 } = {}) {
    const a = audio(); if (!a) return;
    try {
      const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + .01;
      s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(ate, t + dur); g.gain.value = vol;
      s.connect(f).connect(g).connect(a.destination); s.start(t);
    } catch {}
  }
  const N = n => 440 * 2 ** ((n - 69) / 12);
  const arp = (notas, passo, len, op) => tom(notas.map((n, i) => [N(n), i * passo, i === notas.length - 1 ? len * 2.5 : len]), op);
  let alterna = false;
  const SONS = {
    clique: () => tom([[1200, 0, .03]], { tipo: 'square', vol: .04 }),
    tecla: () => tom([[700 + Math.random() * 200, 0, .035]], { tipo: 'triangle', vol: .07 }),
    virar: () => { tom([[500, 0, .06, 900]], { tipo: 'triangle', vol: .06 }); ruido(.06, { vol: .05, de: 5000, ate: 1500 }); },
    carta: () => ruido(.09, { vol: .09, de: 6000, ate: 900 }),
    comer: () => { alterna = !alterna; tom([[alterna ? 660 : 880, 0, .06, alterna ? 990 : 1180]], { tipo: 'triangle', vol: .09 }); },
    moeda: () => tom([[N(83), 0, .06], [N(88), .06, .22]], { tipo: 'square', vol: .05 }),
    pulo: () => tom([[300, 0, .14, 700]], { tipo: 'square', vol: .045 }),
    poder: () => arp([76, 80, 83, 88, 92], .06, .07, { tipo: 'square', vol: .05 }),
    acerto: () => tom([[N(76), 0, .09], [N(84), .08, .22]], { tipo: 'triangle', vol: .11 }),
    erro: () => tom([[220, 0, .16, 180], [165, .15, .26, 130]], { tipo: 'sawtooth', vol: .045 }),
    explosao: () => { ruido(.45, { vol: .16, de: 1800, ate: 80 }); tom([[110, 0, .3, 45]], { tipo: 'sine', vol: .18 }); },
    agua: () => ruido(.22, { vol: .07, de: 3000, ate: 400 }),
    linha: () => arp([72, 76, 79, 84], .05, .06, { tipo: 'square', vol: .05 }),
    encaixe: () => tom([[180, 0, .05, 120]], { tipo: 'square', vol: .06 }),
    vida: () => { const seq = Array.from({ length: 8 }, (_, i) => [880 - i * 80, i * .08, .09, 680 - i * 70]); tom(seq, { tipo: 'square', vol: .05 }); },
    inicio: () => { arp([72, 76, 79, 84, 83, 79, 81, 84, 88], .12, .11, { tipo: 'square', vol: .05 }); tom([[N(48), 0, .2], [N(55), .24, .2], [N(53), .48, .2], [N(55), .72, .2], [N(48), .96, .5]], { tipo: 'triangle', vol: .1 }); },
    fase: () => arp([79, 84, 88, 91], .09, .09, { tipo: 'square', vol: .05 }),
    vitoria: () => { arp([72, 76, 79, 84, 79, 84, 88], .1, .1, { tipo: 'square', vol: .05 }); tom([[N(48), 0, .3], [N(55), .3, .3], [N(60), .6, .6]], { tipo: 'triangle', vol: .1 }); },
    derrota: () => tom([[N(67), 0, .25], [N(66), .26, .25], [N(65), .52, .25], [N(64), .78, .7, N(60)]], { tipo: 'triangle', vol: .11 }),
    suspense: () => tom([[N(57), 0, .5], [N(58), .5, .5], [N(57), 1, .5], [N(58), 1.5, .6]], { tipo: 'sine', vol: .1 }),
    tique: () => tom([[1800, 0, .02]], { tipo: 'square', vol: .03 }),
    stop: () => { tom([[N(84), 0, .12], [N(84), .16, .12], [N(91), .32, .3]], { tipo: 'square', vol: .06 }); },
  };
  let ultimo = {};
  function tocar(nome) {
    const f = SONS[nome]; if (!f) return;
    const agora = performance.now(); if (ultimo[nome] && agora - ultimo[nome] < 35) return; ultimo[nome] = agora; // evita "metralhadora"
    try { f(); } catch {}
  }
  window.MarySons = { tocar, nomes: Object.keys(SONS) };
})();
