// Caça aos Diamantes (Agência MA RY): jogo de plataforma leve em canvas. A boneca da Mary corre, pula, pega diamantes 3D
// e ícones de social media, desvia de Spam/Hater/Bot/Fake, Trolls, Drones-robô e do fogo do Cancelamento, e cumpre as
// missões de marketing de cada cliente. Cada cliente tem 2 fases: "Corrida" (só plataforma) e "Missões" (com os balões).
// O Coração de Fã 💖 dá poder por alguns segundos: corre mais rápido e derruba os inimigos só de encostar.
// Todos os obstáculos são passáveis: pulo alcança ~100 px de altura e ~160 px de distância, e os níveis respeitam isso.
// Controles: ← → ou A D (andar), ↑ W ou Espaço (pular), E ou Enter (missão), P ou Esc (pausa). Botões de toque no celular.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/aventura.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/aventura.css?v=3'; document.head.append(L); }
  const W = 640, H = 360, CHAO = 312, FIM_EXTRA = 220, PODER = 8 * 60, VIDAS_MAX = 5;
  const ICONES = ['📷', '📱', '✉️', '📶'];
  const INIMIGOS = [['SPAM', '#8b8f9c'], ['HATER', '#e2512f'], ['BOT', '#4a6fd1'], ['FAKE', '#8a4fd1']];
  const CORES_DIAMANTE = ['#ff4fa8', '#4fd6ff', '#a56cff', '#ffd84d'];
  // Nível de dificuldade (pedido da Mary em 30/11: "tá sem nível de dificuldade"). As fases são as mesmas (o teste garante
  // que todas são passáveis); o nível muda vidas, velocidade dos inimigos, duração do 💖 e a "ajuda na beirada"
  // (quem chega um pouquinho abaixo da beira de um chão ou plataforma sobe nela em vez de escorregar para o buraco).
  const NIVEIS = {
    facil: { nome: 'Fácil', ico: '🌱', vidas: 5, vel: .7, poder: 1.5, coracaoVida: true, borda: 18, movel: .8 },
    normal: { nome: 'Normal', ico: '⭐', vidas: 3, vel: 1, poder: 1, coracaoVida: true, borda: 12, movel: 1 },
    dificil: { nome: 'Difícil', ico: '🔥', vidas: 3, vel: 1.25, poder: .75, coracaoVida: false, borda: 6, movel: 1 },
  };
  const CHAVE_NIVEL = 'mary-aventura-nivel';
  const nivelAtual = () => { let n = null; try { n = localStorage.getItem(CHAVE_NIVEL); } catch {} return NIVEIS[n] ? n : document.body?.classList.contains('kid-body') ? 'facil' : 'normal'; };
  let parar = () => {};
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mistura = (hex, alvo, k) => { const a = parseInt(hex.slice(1), 16), b = parseInt(alvo.slice(1), 16); const c = [16, 8, 0].map(s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };

  function diamante(g, x, y, s, t, cor) {
    const top = y - s * 0.5, mid = y - s * 0.12, bot = y + s * 0.62, hw = s * 0.62, tw = s * 0.32;
    const claro = mistura(cor, '#ffffff', .55), clarissimo = mistura(cor, '#ffffff', .8), escuro = mistura(cor, '#000000', .3), medio = cor;
    const tri = (pts, fill) => { g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = fill; g.fill(); };
    g.save();
    g.shadowColor = cor; g.shadowBlur = 10;
    tri([[x - hw, mid], [x - tw, top], [x, mid]], claro);
    tri([[x - tw, top], [x + tw, top], [x, mid]], clarissimo);
    tri([[x + tw, top], [x + hw, mid], [x, mid]], medio);
    g.shadowBlur = 0;
    tri([[x - hw, mid], [x, mid], [x - s * 0.12, bot - s * 0.1], [x, bot]], medio);
    tri([[x, mid], [x + hw, mid], [x, bot]], escuro);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x - hw, mid); g.lineTo(x - tw, top); g.lineTo(x + tw, top); g.lineTo(x + hw, mid); g.lineTo(x, bot); g.closePath(); g.moveTo(x - hw, mid); g.lineTo(x + hw, mid); g.stroke();
    const k = (Math.sin(t * 4 + x * .05) + 1) / 2, bx = x - s * .18, by = top + s * .12, r = s * .35 * k;
    if (r > 1) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.moveTo(bx, by - r); g.lineTo(bx + r * .22, by - r * .22); g.lineTo(bx + r, by); g.lineTo(bx + r * .22, by + r * .22); g.lineTo(bx, by + r); g.lineTo(bx - r * .22, by + r * .22); g.lineTo(bx - r, by); g.lineTo(bx - r * .22, by - r * .22); g.closePath(); g.fill(); }
    g.restore();
  }
  function coracao(g, x, y, s, cor = '#ff2f7d') {
    g.save(); g.translate(x, y); g.scale(s / 20, s / 20);
    g.shadowColor = cor; g.shadowBlur = 12; g.fillStyle = cor;
    g.beginPath(); g.moveTo(0, 7); g.bezierCurveTo(-12, -1, -9, -12, 0, -6); g.bezierCurveTo(9, -12, 12, -1, 0, 7); g.fill();
    g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(-4, -5, 2.4, 1.6, -.6, 0, 7); g.fill();
    g.restore();
  }

  // Fase k: cliente = k >> 1; ato 0 = Corrida, ato 1 = Missões. A dificuldade d sobe a cada fase (0 a 11).
  function gerar(k, d, dv = d) { // d: obstáculos e terreno; dv: velocidade dos inimigos
    const r = rng(k * 977 + 13), missoes = k % 2 === 1;
    const plat = [], dia = [], ico = [], ini = [], baloes = [], fogo = [], molas = [], bandeiras = [], coracoes = [];
    const fimAlvo = 2500 + d * 230;
    const chaoP = (x, w) => { const p = { x, y: CHAO, w, h: 80, chao: true }; plat.push(p); return p; };
    chaoP(-200, 700); let x = 500, ultimaBandeira = 0;
    // Curva de dificuldade (pedido da fundadora: "ir dificultando"): as fases 1–3 continuam tranquilas e, da 4 em diante,
    // sobem inimigos mais rápidos, mais obstáculos por chão, chão mais curto, buracos maiores, plataformas móveis menores e
    // mais rápidas, checkpoints mais espaçados e menos corações. Tudo continua passável (test/aventura.test.js confere).
    const velIni = 0.9 + dv * 0.12, duro = Math.max(0, d - 3); // duro: 0 nas fases 1–4, até 8 na fase 12
    while (x < fimAlvo) {
      // 1) o vão: buraco simples (pulável) ou vão largo com plataforma que vai e volta
      if (d >= 2 && r() < .2 + d * .028) {
        const gap = 190 + r() * (70 + duro * 4), pw = Math.max(72, 92 - duro * 2.5);
        plat.push({ x: x + 2, y: CHAO, w: pw, h: 14, movel: true, x0: x + 2, alcance: gap - pw - 4, vel: .55 + r() * .25 + d * .05, fase: r() * 6, dx: 0 });
        for (let j = 0; j < 3; j++) dia.push({ x: x + gap * (j + 1) / 4, y: CHAO - 40 });
        x += gap;
      } else {
        const gap = 70 + r() * Math.min(65, 24 + d * 5); // no máximo 135 px: o pulo cobre ~160 px
        for (let j = 0; j < 3; j++) dia.push({ x: x + gap * (j + 1) / 4, y: CHAO - 62 - (j === 1 ? 18 : 0) });
        x += gap;
      }
      // 2) o chão com um obstáculo
      const w = 280 + r() * 300 + duro * 15; chaoP(x, w);
      for (let dd = x + 46; dd < x + w - 40; dd += 66) dia.push({ x: dd, y: CHAO - 30 });
      // obstáculos: chão comprido ganha dois, cada um na sua metade (sempre com espaço para pousar entre eles)
      const ops = ['inimigo', 'inimigo', 'plataforma'];
      if (d >= 1) ops.push('fogo', 'escada');
      if (d >= 3) ops.push('drone', 'mola');
      if (d >= 4) ops.push('troll');
      if (d >= 6) ops.push('fogo', 'drone', 'troll');
      if (d >= 8) ops.push('troll', 'drone', 'fogo');
      // a partir da fase 4, chão médio já ganha dois obstáculos (antes só chão comprido)
      // e, da fase 8 em diante, chão comprido ganha três
      const fatias = d >= 6 && w > 520 - duro * 10 ? [[x, w / 3], [x + w / 3, w / 3], [x + 2 * w / 3, w / 3]] : w > (d >= 5 ? 340 : 400) && d >= 1 ? [[x, w / 2], [x + w / 2, w / 2]] : [[x, w]];
      fatias.forEach(([sx, sw], fatia) => {
        // nas fases fáceis a 2ª metade costuma ser um inimigo simples; nas difíceis, qualquer obstáculo
        const tipo = fatias.length > 1 && fatia === 1 && r() < Math.max(.15, .5 - duro * .05) ? 'inimigo' : ops[Math.floor(r() * ops.length)];
        const meio = sx + sw / 2;
        const pmin = Math.max(sx + 8, x + 60), pmax = Math.max(pmin + 40, Math.min(sx + sw - 38, x + w - 110)); // inimigo não fica na beira do buraco
        const inimigo = (nome, cor, extra = {}) => ini.push({ x: Math.max(pmin, Math.min(pmax, meio - 15)), y: CHAO - 26, w: 30, h: 26, min: pmin, max: pmax, vx: (r() < .5 ? -1 : 1) * velIni, vivo: true, nome, cor, ...extra });
        if (tipo === 'inimigo') { const t = INIMIGOS[ini.length % 4]; inimigo(t[0], t[1]); }
        if (tipo === 'troll') inimigo('TROLL', '#2fae55', { troll: true, vy: 0, chao0: CHAO - 26, espera: 40 + Math.floor(r() * 60), pausa: Math.max(38, 70 - duro * 4) });
        if (tipo === 'drone') ini.push({ x: meio - 16, y: CHAO - 80, w: 32, h: 22, min: pmin, max: pmax, vx: (r() < .5 ? -1 : 1) * velIni * .8, vivo: true, nome: 'DRONE', cor: '#5b5f8a', drone: true, y0: CHAO - 74, amp: 38 + duro * 2, fase: r() * 6 });
        // fases difíceis: a plataforma no ar também vem com um inimigo patrulhando o chão embaixo dela
        if (tipo === 'plataforma' && d >= 7 && r() < .6) { const t = INIMIGOS[ini.length % 4]; inimigo(t[0], t[1]); }
        if (tipo === 'fogo') { const fx = Math.max(x + 100, Math.min(x + w - 230, meio - 17)); if (!fogo.some(f => Math.abs(f.x - fx) < 170)) fogo.push({ x: fx, y: CHAO - 14, w: 34, h: 14 }); else { const t = INIMIGOS[ini.length % 4]; inimigo(t[0], t[1]); } } // longe da beira: o pulo sobre o fogo precisa pousar no chão
        // nada no ar perto da beira do chão: senão a cabeça bate na plataforma no meio do pulo e a boneca cai no buraco
        const lo = Math.max(sx, x + 75), hi = Math.min(sx + sw, x + w - 140), livre = hi - lo; // no fim, mais folga: quem desce correndo ainda precisa pisar no chão antes de pular
        if ((tipo === 'plataforma' || tipo === 'fogo' || tipo === 'inimigo') && livre >= 110 && r() < .7) {
          const pw = 90 + r() * Math.min(60, livre - 100), px = lo + r() * Math.max(0, livre - pw), py = CHAO - 70 - r() * 14; plat.push({ x: px, y: py, w: pw, h: 16 });
          for (let j = 0; j < 3; j++) dia.push({ x: px + 18 + j * (pw - 36) / 2, y: py - 22 });
          if (r() < .45) { const hx = px + pw / 2 - 40 + (r() - .5) * 40, hy = py - 72; plat.push({ x: hx, y: hy, w: 80, h: 16 }); ico.push({ x: hx + 40, y: hy - 24, e: ICONES[ico.length % 4] }); }
        }
        const passos = Math.min(3, Math.floor((livre - 90) / 110) + 1);
        if (tipo === 'escada' && passos >= 2) {
          for (let j = 0; j < passos; j++) { const px = lo + j * 110, py = CHAO - 72 * (j + 1); plat.push({ x: px, y: py, w: 90, h: 16 }); dia.push({ x: px + 45, y: py - 24 }); }
          const topo = plat[plat.length - 1]; ico.push({ x: topo.x + 45, y: topo.y - 56, e: ICONES[ico.length % 4] });
        }
        if (tipo === 'mola' && livre >= 160) {
          molas.push({ x: lo, y: CHAO - 12, w: 34, h: 12, apertada: 0 });
          const px = lo + 70, py = CHAO - 200, pw = Math.min(120, livre - 70); // ao lado da mola, para a cabeça não bater
          plat.push({ x: px, y: py, w: pw, h: 16 });
          for (let j = 0; j < 3; j++) dia.push({ x: px + 15 + j * (pw - 30) / 2, y: py - 22 });
          ico.push({ x: px + pw / 2, y: py - 56, e: ICONES[ico.length % 4] });
        }
      });
      // bandeira de checkpoint a cada ~800 px, no começo de um chão (lugar seguro para voltar)
      if (x - ultimaBandeira > 800 + duro * 50) { bandeiras.push({ x: x + 20, ok: false }); ultimaBandeira = x; }
      x += w;
    }
    const ultimo = chaoP(x + 60, 640);
    const fim = ultimo.x + 420;
    // corações de fã: um no primeiro terço e (a partir da fase 4) outro perto do fim, sempre no chão firme
    const chaos = plat.filter(p => p.chao && p.w > 200 && p.x > 300 && p.x < ultimo.x);
    const perto = alvo => chaos.reduce((a, b) => Math.abs(b.x + b.w / 2 - alvo) < Math.abs(a.x + a.w / 2 - alvo) ? b : a);
    const alvosCoracao = d >= 6 ? [0.55] : [0.3, 0.72]; // corações só diminuem: 2 nas fases iniciais, 1 (no meio) nas finais
    alvosCoracao.forEach(fr => { const p = perto(fr * ultimo.x); coracoes.push({ x: p.x + 60, y: CHAO - 44, ok: false }); });
    if (missoes) {
      [0.15, 0.37, 0.6, 0.82].forEach((fr, j) => { const p = perto(fr * ultimo.x); baloes.push({ x: p.x + p.w / 2 - (baloes.some(b => Math.abs(b.x - (p.x + p.w / 2)) < 60) ? 70 : 0), j, feito: false }); });
    }
    // nada perigoso em cima de balão, coração ou bandeira
    const seguros = [...baloes.map(b => b.x), ...coracoes.map(c => c.x), ...bandeiras.map(b => b.x)];
    const livre = fogo.filter(f => !seguros.some(s => Math.abs(f.x + f.w / 2 - s) < 70));
    // Conserto (30/11): antes só a posição inicial do inimigo era afastada, mas a patrulha (min–max) continuava passando
    // por cima do balão de missão, onde a jogadora precisa ficar parada e apertar E. Agora a patrulha inteira fica fora de
    // uma zona de 80 px em volta de cada balão, coração e bandeira; se não sobra espaço para andar, o inimigo sai da fase.
    const ZONA = 80;
    for (const e of ini) for (const s of seguros) {
      const a = s - ZONA - e.w, b = s + ZONA; // o corpo [x, x+w] não pode encostar em [s-ZONA, s+ZONA]
      if (e.max <= a || e.min >= b) continue;
      const le = Math.min(e.max, a) - e.min, ld = e.max - Math.max(e.min, b);
      if (Math.max(le, ld) < 30) { e.fora = true; continue; }
      if (le >= ld) e.max = Math.min(e.max, a); else e.min = Math.max(e.min, b);
      e.x = Math.max(e.min, Math.min(e.max, e.x));
    }
    // quem ficou sem espaço muda para o trecho de chão livre mais perto (longe de balões, corações, bandeiras, fogo e
    // de outros inimigos), para a fase não ficar mais fácil que a anterior
    const chaosLivres = plat.filter(p => p.chao && p.x > 300 && p.x < ultimo.x);
    for (const e of ini.filter(e2 => e2.fora)) {
      const bloqueios = [...seguros.map(s => [s - ZONA, s + ZONA]), ...ini.filter(o => !o.fora).map(o => [o.min - 40, o.max + o.w + 40]), ...livre.map(fg => [fg.x - 60, fg.x + fg.w + 60])];
      let melhor = null;
      for (const p of chaosLivres) {
        let ivs = [[p.x + 60, p.x + p.w - 80]]; // onde o corpo do inimigo pode andar
        for (const [a, b] of bloqueios) ivs = ivs.flatMap(([u, v]) => b <= u || a >= v ? [[u, v]] : [[u, a], [b, v]].filter(([u2, v2]) => v2 > u2));
        for (const [u, v] of ivs) if (v - u - e.w >= 40 && (!melhor || Math.abs(u - e.x) < Math.abs(melhor[0] - e.x))) melhor = [u, v];
      }
      if (melhor) { e.fora = false; e.min = melhor[0]; e.max = Math.min(melhor[1] - e.w, melhor[0] + 170); e.x = (e.min + e.max) / 2; }
    }
    return { plat, dia: dia.map(dd => ({ ...dd, cor: CORES_DIAMANTE[Math.floor(r() * 4)], ok: false })), ico: ico.map(c => ({ ...c, ok: false })), ini: ini.filter(e => !e.fora), baloes, fogo: livre, molas, bandeiras, coracoes, missoes,
      portao: missoes ? fim - 90 : null, loja: fim - 20, fim: fim + FIM_EXTRA };
  }

  // Cada fase é mais difícil que a anterior (pedido da fundadora em 13/12): o nível d nunca repete e, se a fase gerada
  // sair menos perigosa que a anterior (as Missões abrem espaço para os balões), o nível sobe até ela passar a anterior.
  const perigo = N => (N.ini.length + N.fogo.length * 1.2 + N.plat.filter(p => p.movel).length + N.ini.filter(e => e.troll || e.drone).length * .5) / N.fim * 1000;
  // dificuldade = densidade de perigos × velocidade dos inimigos; as Missões (com balões, menos obstáculos) compensam na velocidade
  const dificuldade = (N, dv) => perigo(N) * (0.9 + dv * 0.12);
  const cacheNivel = []; // guarda só o nível escolhido; a fase é montada de novo a cada partida (o jogo altera o objeto)
  function nivel(k) {
    if (!cacheNivel[k]) {
      const ant = k > 0 ? (nivel(k - 1), cacheNivel[k - 1]) : null;
      const d = ant ? Math.max(k, ant.d + 0.25) : 0;
      let dv = ant ? Math.max(k, ant.dv + 0.25) : 0, N = gerar(k, d, dv);
      for (let i = 0; ant && i < 32 && dificuldade(N, dv) <= ant.dif * 1.06; i++) { dv += 0.25; N = gerar(k, d, dv); }
      cacheNivel[k] = { d, dv, dif: dificuldade(N, dv) };
    }
    const c = cacheNivel[k];
    return gerar(k, c.d, c.dv);
  }
  window.MaryAventuraNivel = nivel; // usado pelo teste automático que confere se todas as fases são passáveis
  window.MaryAppsRegistro.aventura = {
    aoFechar: () => { parar(); return true; },
    async montar(w, { evento }) {
      const c = w.corpo; c.className = 'os-win-corpo av';
      if (!window.MaryAgencia) await MaryApps.carregar('agencia');
      const A = window.MaryAgencia, FASES = A.FASES, esc = A.esc;
      const MARY = '/assets/mary-cabeca.webp';
      const imgMary = Object.assign(new Image(), { src: MARY });
      const TOTAL = FASES.length * 2;
      const idFase = k => FASES[k >> 1].id + (k % 2 ? '' : '-corrida');
      const feita = (p, k) => !!p.aventura?.[idFase(k)] || (k % 2 === 0 && !!p.aventura?.[FASES[k >> 1].id]);
      const aberta = (p, k) => {
        if (k === 0) return true;
        if (feita(p, k)) return true;
        if (k % 2 === 1) return feita(p, k - 1);
        const i = k >> 1; return A.liberada(i) || feita(p, k - 1);
      };

      function escolher() {
        parar();
        const p = A.ler();
        c.innerHTML = `<div class="av-menu"><h3>💎 Caça aos Diamantes</h3>
          <p class="av-dica">${TOTAL} fases: cada cliente tem uma <b>Corrida</b> e uma fase de <b>Missões</b>. Pegue o <b>💖 Coração de Fã</b> para correr mais rápido e derrubar inimigos só de encostar!</p>
          <div class="av-herois av-nivel" role="radiogroup" aria-label="Nível de dificuldade">${Object.entries(NIVEIS).map(([id, n]) => `<button type="button" role="radio" data-nivel="${id}" aria-checked="${id === nivelAtual()}"><span>${n.ico}</span>${n.nome}<small>${n.vidas} ❤️</small></button>`).join('')}</div>
          <div class="av-fases">${Array.from({ length: TOTAL }, (_, k) => { const f = FASES[k >> 1], ok = aberta(p, k), feito = feita(p, k); return `<button type="button" class="av-fase${feito ? ' is-feita' : ''}" data-f="${k}" style="--cor:${f.cor}" ${ok ? '' : 'disabled'}><span>${ok ? (k % 2 ? f.ico : '🏃‍♀️') : '🔒'}</span><b>${k + 1}. ${esc(f.cliente)}</b><small>${k % 2 ? '✉️ Missões' : '🏁 Corrida'} · 💎 ${p.diamantes?.[idFase(k)] || 0}${feito ? ' · ✔' : ''}</small></button>`; }).join('')}</div>
          <p class="av-teclas"><kbd>←</kbd><kbd>→</kbd> andar · <kbd>↑</kbd>/<kbd>Espaço</kbd> pular · <kbd>E</kbd> missão · <kbd>P</kbd> pausa</p></div>`;
        c.querySelectorAll('[data-nivel]').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem(CHAVE_NIVEL, b.dataset.nivel); } catch {} c.querySelectorAll('[data-nivel]').forEach(x => x.setAttribute('aria-checked', String(x === b))); }));
        const bts = [...c.querySelectorAll('.av-fase:not(:disabled)')];
        bts.forEach(b => b.addEventListener('click', () => jogar(Number(b.dataset.f))));
        c.onkeydown = e => { const i = bts.indexOf(document.activeElement); if (i < 0) return; if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); bts[(i + 1) % bts.length].focus(); } if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); bts[(i - 1 + bts.length) % bts.length].focus(); } };
        (bts.filter(b => !b.classList.contains('is-feita')).pop() || bts[0])?.focus({ preventScroll: true });
      }

      function jogar(k) {
        parar(); c.onkeydown = null;
        const fi = k >> 1, f = FASES[fi], N = nivel(k), NV = NIVEIS[nivelAtual()];
        for (const e of N.ini) { e.vx *= NV.vel; if (e.pausa) e.pausa = Math.round(e.pausa / NV.vel); }
        for (const s of N.plat) if (s.movel) s.vel *= NV.movel;
        c.innerHTML = `<div class="av-jogo"><canvas width="${W}" height="${H}" tabindex="0" aria-label="Caça aos Diamantes: ${esc(f.cliente)}, ${N.missoes ? 'missões' : 'corrida'}"></canvas><div class="av-overlay" hidden></div></div>
          <div class="av-toque" aria-hidden="true"><button type="button" data-k="ArrowLeft">◀</button><button type="button" data-k="ArrowRight">▶</button>${N.missoes ? '<button type="button" data-k="e" class="av-e">E</button>' : ''}<button type="button" data-k=" " class="av-pulo">⤒</button></div>`;
        const cv = c.querySelector('canvas'), g = cv.getContext('2d'), ov = c.querySelector('.av-overlay');
        const keys = {}; let pausa = false, raf = 0, t = 0, acum = 0, ultimo = performance.now();
        const P = { x: 40, y: CHAO - 42, w: 26, h: 40, vx: 0, vy: 0, chao: false, dir: 1, coyote: 0, buffer: 0, inv: 0, passo: 0, poder: 0, sobre: null };
        let avisoPortao = 0;
        let vidas = NV.vidas, diamantes = 0, icones = 0, pontos = 0, checkpoint = 40, cam = 0, fim = false;
        const flutuantes = [], rastro = [];
        const fl = (x, y, txt, cor = '#fff') => flutuantes.push({ x, y, txt, cor, v: 60 });
        const missoesFeitas = () => N.baloes.filter(b => b.feito).length;
        const portaoFechado = () => N.missoes && missoesFeitas() < 4;
        const solidos = () => portaoFechado() ? [...N.plat, { x: N.portao, y: CHAO - 120, w: 22, h: 120 }] : N.plat;

        const KEYS_JOGO = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 'd', 'w', 'e', 'p', 'Enter', 'Escape'];
        const down = e => {
          if (!cv.isConnected) return parar();
          if (e.target.closest?.('input,textarea')) return;
          const k2 = e.key.length === 1 ? e.key.toLowerCase() : e.key;
          if (!ov.hidden) return; // a missão cuida do teclado
          if (KEYS_JOGO.includes(k2)) e.preventDefault();
          if (k2 === 'p' || k2 === 'Escape') { if (!e.repeat) menuPausa(); return; }
          if ((k2 === ' ' || k2 === 'ArrowUp' || k2 === 'w') && !keys[k2]) P.buffer = 8;
          if ((k2 === 'e' || k2 === 'Enter') && !e.repeat) interagir();
          keys[k2] = true;
        };
        const up = e => { const k2 = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k2] = false; if ((k2 === ' ' || k2 === 'ArrowUp' || k2 === 'w') && P.vy < -3) P.vy *= .5; };
        document.addEventListener('keydown', down, true); document.addEventListener('keyup', up, true);
        c.querySelectorAll('[data-k]').forEach(b => { const k2 = b.dataset.k;
          b.addEventListener('pointerdown', e => { e.preventDefault(); if (k2 === ' ') P.buffer = 8; if (k2 === 'e') interagir(); keys[k2] = true; });
          ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { keys[k2] = false; if (k2 === ' ' && P.vy < -3) P.vy *= .5; })); });
        const vis = () => { if (document.hidden && !pausa && ov.hidden) menuPausa(); };
        document.addEventListener('visibilitychange', vis);
        parar = () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', down, true); document.removeEventListener('keyup', up, true); document.removeEventListener('visibilitychange', vis); parar = () => {}; };
        cv.focus({ preventScroll: true });

        const colide = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
        function perderVida(txt) {
          vidas--; P.inv = 100; window.MarySons?.tocar('vida'); fl(P.x, P.y - 10, txt || '-1 ❤️', '#ff8a9a');
          if (vidas <= 0) { fimJogo(false); return true; }
          return false;
        }
        function cair() { if (perderVida()) return; P.x = checkpoint; P.y = CHAO - 120; P.vx = P.vy = 0; P.sobre = null; }
        function machucar() { if (P.inv || P.poder) return; if (perderVida()) return; P.vy = -6; P.vx = -P.dir * 5; }
        function derrubar(e, como) { e.vivo = false; pontos += 50; window.MarySons?.tocar('acerto'); fl(e.x, e.y - 10, `${e.nome} ${como} +50`, '#7ee2a8'); }
        function interagir() {
          if (!N.missoes) return;
          const b = N.baloes.find(b2 => Math.abs(P.x + P.w / 2 - b2.x) < 46 && !b2.feito);
          if (b) abrirMissao(b);
        }
        function abrirMissao(b) {
          pausa = true; Object.keys(keys).forEach(k2 => (keys[k2] = false));
          const m = f.missoes[b.j];
          ov.hidden = false;
          ov.innerHTML = `<div class="av-painel ag" style="--cor:${f.cor}"><p class="ag-sub">${f.ico} ${esc(f.cliente)} · missão ${b.j + 1}: <b>${esc(m.titulo)}</b></p>${m.dados ? A.fala('nany', esc(m.dados)) : ''}<p class="ag-perg">${esc(m.pergunta)}</p><div class="ag-ops"></div><div class="ag-resultado"></div></div>`;
          A.perguntaUI(ov.querySelector('.ag-ops'), m, (est, coment) => {
            const { ganhou } = A.pontuar(fi, b.j, est, evento);
            if (est >= 1) { b.feito = true; checkpoint = b.x - 20; pontos += est * 100; }
            const res = ov.querySelector('.ag-resultado');
            res.innerHTML = `<div class="ag-estrelao ${est ? '' : 'is-zero'}">${'★'.repeat(est)}${'☆'.repeat(3 - est)}</div>` + A.fala('nena', coment + (est ? ` <small>+${ganhou} seguidores</small>` : ' Tenta de novo! 💪')) + `<div class="ag-acoes"><button type="button" class="ag-btn" data-seguir>${est ? 'Continuar (Enter)' : 'Tentar de novo (Enter)'}</button></div>`;
            const seguir = () => { document.removeEventListener('keydown', tec, true); if (!est) return abrirMissao(b); ov.hidden = true; ov.innerHTML = ''; pausa = false; cv.focus({ preventScroll: true }); ultimo = performance.now(); if (missoesFeitas() === 4) fl(N.portao, CHAO - 140, 'Portão aberto! 🎉', '#ffd84d'); };
            const tec = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); seguir(); } };
            setTimeout(() => document.addEventListener('keydown', tec, true), 200);
            res.querySelector('[data-seguir]').addEventListener('click', seguir);
            res.querySelector('[data-seguir]').focus({ preventScroll: true });
          });
        }
        function menuPausa() {
          if (fim) return;
          pausa = !pausa;
          if (!pausa) { ov.hidden = true; ov.innerHTML = ''; ultimo = performance.now(); cv.focus({ preventScroll: true }); return; }
          ov.hidden = false;
          ov.innerHTML = `<div class="av-painel av-pausa"><h3>⏸ Pausa</h3><button type="button" class="ag-btn" data-a="cont">Continuar</button><button type="button" class="ag-btn2" data-a="reini">Recomeçar fase</button><button type="button" class="ag-btn2" data-a="sair">Escolher fase</button></div>`;
          ov.querySelector('[data-a=cont]').addEventListener('click', menuPausa);
          ov.querySelector('[data-a=reini]').addEventListener('click', () => jogar(k));
          ov.querySelector('[data-a=sair]').addEventListener('click', escolher);
          ov.querySelector('[data-a=cont]').focus();
        }
        function fimJogo(venceu) {
          fim = true; pausa = true; window.MarySons?.tocar(venceu ? 'vitoria' : 'derrota');
          const p = A.ler(); p.diamantes = p.diamantes || {}; p.aventura = p.aventura || {};
          const id = idFase(k);
          if (venceu) { p.diamantes[id] = Math.max(p.diamantes[id] || 0, diamantes); p.aventura[id] = true; p.diamantesTotal = (p.diamantesTotal || 0) + diamantes; p.seguidores += Math.round(diamantes * 2 + icones * 25); A.gravar(p); }
          const temProx = venceu && k < TOTAL - 1 && aberta(A.ler(), k + 1);
          ov.hidden = false;
          ov.innerHTML = `<div class="av-painel av-fim">${venceu ? `<h3>${N.missoes ? f.ico + ' Cliente feliz!' : '🏁 Corrida concluída!'}</h3>` + A.fala('nany', N.missoes ? `Você entregou tudo para ${esc(f.cliente)}! 💗` : `Chegou na porta de ${esc(f.cliente)}! Agora é hora das missões. 💗`) : '<h3>💔 Fim de jogo</h3>' + A.fala('nena', 'Os haters venceram desta vez. Dica: pegue o 💖, use as bandeiras 🚩 de checkpoint' + (NV === NIVEIS.facil ? '' : ' ou escolha o nível 🌱 Fácil') + '. Bora de novo? 💪')}
            <p class="av-stats">💎 ${diamantes} · ${ICONES.join('')} ${icones} · ⭐ ${pontos} pontos</p>
            <div class="ag-acoes">${temProx ? '<button type="button" class="ag-btn" data-a="prox">Próxima fase ▶</button>' : ''}<button type="button" class="ag-btn${temProx ? '2' : ''}" data-a="reini">${venceu ? 'Jogar de novo' : 'Tentar de novo'}</button><button type="button" class="ag-btn2" data-a="sair">Escolher fase</button></div>
            ${venceu && k < TOTAL - 1 && !temProx ? '<p class="av-dica">A próxima corrida abre quando você concluir as missões deste cliente (aqui ou na Agência).</p>' : ''}</div>`;
          ov.querySelector('[data-a=prox]')?.addEventListener('click', () => jogar(k + 1));
          ov.querySelector('[data-a=reini]').addEventListener('click', () => jogar(k));
          ov.querySelector('[data-a=sair]').addEventListener('click', escolher);
          ov.querySelector('.ag-btn').focus();
        }

        function passo() {
          t += 1 / 60;
          // plataformas móveis andam primeiro e levam quem está em cima
          for (const s of N.plat) if (s.movel) { const nx = s.x0 + (Math.sin(t * s.vel + s.fase) + 1) / 2 * s.alcance; s.dx = nx - s.x; s.x = nx; }
          if (P.sobre?.movel && P.chao) P.x += P.sobre.dx;
          const esq = keys.ArrowLeft || keys.a, dir = keys.ArrowRight || keys.d, pular = keys[' '] || keys.ArrowUp || keys.w;
          const vmax = P.poder ? 6.4 : 4.2, ac = P.poder ? .9 : .6;
          if (esq) { P.vx = Math.max(-vmax, P.vx - ac); P.dir = -1; } else if (dir) { P.vx = Math.min(vmax, P.vx + ac); P.dir = 1; } else P.vx *= .78;
          if (Math.abs(P.vx) < .05) P.vx = 0;
          P.coyote = P.chao ? 6 : Math.max(0, P.coyote - 1); P.buffer = Math.max(0, P.buffer - 1);
          if (P.buffer && P.coyote) { window.MarySons?.tocar('pulo'); P.vy = -10.6; P.chao = false; P.coyote = 0; P.buffer = 0; }
          P.vy = Math.min(12, P.vy + .55);
          if (!pular && P.vy < -3) P.vy = Math.max(P.vy, -3);
          P.x += P.vx; P.x = Math.max(0, Math.min(N.fim - P.w, P.x));
          for (const s of solidos()) if (colide(P, s)) { if (P.vy >= 0 && P.y + P.h - s.y <= NV.borda) { P.y = s.y - P.h; continue; } if (P.vx > 0 || (s.movel && s.dx < 0)) P.x = s.x - P.w; else P.x = s.x + s.w; P.vx = 0; }
          P.y += P.vy; P.chao = false; P.sobre = null;
          for (const s of solidos()) if (colide(P, s)) { if (P.vy > 0) { P.y = s.y - P.h; P.chao = true; P.sobre = s; } else if (P.vy < 0) P.y = s.y + s.h; P.vy = 0; }
          if (P.y > H + 80) { cair(); if (fim) return; }
          P.inv = Math.max(0, P.inv - 1); if (P.vx && P.chao) P.passo += Math.abs(P.vx) * .08;
          if (P.poder) { P.poder--; if (P.poder === 90) fl(P.x, P.y - 30, 'O poder está acabando!', '#ffd84d'); if (t * 60 % 3 < 1) rastro.push({ x: P.x + P.w / 2, y: P.y + 10, v: 24 }); }
          for (const r of rastro) r.v--; while (rastro.length && rastro[0].v <= 0) rastro.shift();
          // coletáveis
          for (const d of N.dia) if (!d.ok && Math.abs(P.x + P.w / 2 - d.x) < 18 && Math.abs(P.y + P.h / 2 - d.y) < 28) { d.ok = true; diamantes++; pontos += 10; window.MarySons?.tocar('moeda'); fl(d.x, d.y - 10, '+💎'); }
          for (const i2 of N.ico) if (!i2.ok && Math.abs(P.x + P.w / 2 - i2.x) < 22 && Math.abs(P.y + P.h / 2 - i2.y) < 30) { i2.ok = true; icones++; pontos += 25; window.MarySons?.tocar('poder'); fl(i2.x, i2.y - 10, '+' + i2.e + ' 25', '#ffd84d'); }
          for (const h of N.coracoes) if (!h.ok && Math.abs(P.x + P.w / 2 - h.x) < 22 && Math.abs(P.y + P.h / 2 - h.y) < 30) {
            h.ok = true; P.poder = Math.round(PODER * NV.poder); pontos += 30; window.MarySons?.tocar('fase');
            if (NV.coracaoVida && vidas < Math.max(VIDAS_MAX, NV.vidas)) vidas++;
            fl(h.x, h.y - 16, '💖 Poder de fã! Corra e derrube tudo!', '#ff8ac4');
          }
          for (const b of N.bandeiras) if (!b.ok && P.x + P.w > b.x && P.x < b.x + 20) { b.ok = true; checkpoint = b.x; window.MarySons?.tocar('acerto'); fl(b.x, CHAO - 80, '🚩 Checkpoint!', '#ffd84d'); }
          for (const m of N.molas) { m.apertada = Math.max(0, m.apertada - 1); if (P.vy >= 0 && colide(P, m)) { P.y = m.y - P.h; P.vy = -15.5; P.chao = false; m.apertada = 12; window.MarySons?.tocar('poder'); } }
          for (const fg of N.fogo) if (colide(P, { x: fg.x + 4, y: fg.y + 4, w: fg.w - 8, h: fg.h })) { if (P.poder) continue; machucar(); if (fim) return; }
          // inimigos
          for (const e of N.ini) {
            if (!e.vivo) continue;
            e.x += e.vx; if (e.x < e.min || e.x > e.max) { e.vx *= -1; e.x = Math.max(e.min, Math.min(e.max, e.x)); }
            if (e.drone) e.y = e.y0 + Math.sin(t * 1.6 + e.fase) * e.amp;
            if (e.troll) { if (e.y >= e.chao0) { e.y = e.chao0; e.vy = 0; if (--e.espera <= 0) { e.vy = -8; e.espera = e.pausa || 70; } } else e.vy += .45; e.y = Math.min(e.chao0, e.y + e.vy); }
            if (colide(P, e)) {
              if (P.poder) derrubar(e, 'atropelado!');
              else if (P.vy > 0 && P.y + P.h - e.y < 16) { derrubar(e, 'bloqueado!'); P.vy = -8; }
              else { machucar(); if (fim) return; }
            }
          }
          if (P.x > N.loja - 30 && !portaoFechado()) { fimJogo(true); return; }
          // portão fechado: avisa o que falta (antes não havia explicação e a fase parecia sem saída)
          if (avisoPortao > 0) avisoPortao--;
          else if (portaoFechado() && P.x + P.w >= N.portao - 6 && P.x < N.portao) { fl(N.portao - 60, CHAO - 150, `Faltam ${4 - missoesFeitas()} missões: volte aos balões ❓ e aperte E`, "#ffd84d"); avisoPortao = 150; }
          cam += ((P.x - W * 0.38) - cam) * .15; cam = Math.max(0, Math.min(N.fim - W, cam));
          for (const x of flutuantes) { x.y -= .6; x.v--; }
          for (let j = flutuantes.length - 1; j >= 0; j--) if (flutuantes[j].v <= 0) flutuantes.splice(j, 1);
        }

        function desenhar() {
          const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, mistura(f.cor, '#ffffff', .75)); sky.addColorStop(1, mistura(f.cor, '#ffffff', .92));
          g.fillStyle = sky; g.fillRect(0, 0, W, H);
          g.fillStyle = 'rgba(255,255,255,.85)';
          for (let j = 0; j < 7; j++) { const x = ((j * 260 - cam * .2) % (W + 260) + W + 260) % (W + 260) - 130, y = 40 + (j * 37) % 70; g.beginPath(); g.arc(x, y, 18, 0, 7); g.arc(x + 20, y - 8, 22, 0, 7); g.arc(x + 44, y, 16, 0, 7); g.fill(); }
          g.fillStyle = mistura(f.cor, '#ffffff', .55);
          for (let j = 0; j < 16; j++) { const bw = 50 + (j * 23) % 40, bh = 60 + (j * 47) % 90, x = ((j * 90 - cam * .45) % (W + 120) + W + 120) % (W + 120) - 60; g.fillRect(x, CHAO - bh, bw, bh); }
          g.save(); g.translate(-Math.round(cam), 0);
          const ver = (x, m = 40) => x > cam - m && x < cam + W + m;
          // plataformas
          for (const s of N.plat) {
            if (s.x + s.w < cam - 20 || s.x > cam + W + 20) continue;
            if (s.chao) { g.fillStyle = '#b07a52'; g.fillRect(s.x, s.y + 10, s.w, s.h); g.fillStyle = '#7ee2a8'; g.fillRect(s.x, s.y, s.w, 12); g.fillStyle = '#4fc98a'; for (let x = s.x; x < s.x + s.w; x += 16) g.fillRect(x, s.y + 10, 8, 4); }
            else if (s.movel) { g.fillStyle = '#fb0790'; g.beginPath(); g.roundRect(s.x, s.y, s.w, s.h, 6); g.fill(); g.fillStyle = '#feffc7'; g.font = 'bold 11px Tahoma'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('◀ VIRAL ▶', s.x + s.w / 2, s.y + 7); }
            else { g.fillStyle = mistura(f.cor, '#ffffff', .35); g.beginPath(); g.roundRect(s.x, s.y, s.w, s.h, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(s.x + 6, s.y + 3, s.w - 12, 3); }
          }
          // fogo do cancelamento
          for (const fg of N.fogo) if (ver(fg.x)) {
            g.fillStyle = '#5a1a12'; g.fillRect(fg.x - 2, CHAO - 2, fg.w + 4, 6);
            for (let j = 0; j < 3; j++) { const fx = fg.x + 6 + j * 11, alt = 16 + Math.sin(t * 12 + j * 2 + fg.x) * 5; g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(fx - 6, CHAO); g.quadraticCurveTo(fx - 4, CHAO - alt * .6, fx, CHAO - alt); g.quadraticCurveTo(fx + 4, CHAO - alt * .6, fx + 6, CHAO); g.fill(); g.fillStyle = '#ffd84d'; g.beginPath(); g.moveTo(fx - 3, CHAO); g.quadraticCurveTo(fx, CHAO - alt * .5, fx + 3, CHAO); g.fill(); }
            if (Math.abs(P.x - fg.x) < 160) { g.font = 'bold 9px Tahoma'; g.fillStyle = '#5a1a12'; g.textAlign = 'center'; g.fillText('CANCELAMENTO', fg.x + fg.w / 2, CHAO - 26); }
          }
          // molas (megafone que lança para cima)
          for (const m of N.molas) if (ver(m.x)) { const a = m.apertada ? 5 : 0; g.fillStyle = '#3b0a2c'; g.fillRect(m.x, CHAO - 4, m.w, 4); g.strokeStyle = '#ffd84d'; g.lineWidth = 3; g.beginPath(); for (let j = 0; j < 4; j++) { g.moveTo(m.x + 4, CHAO - 4 - j * (2.5 - a / 4)); g.lineTo(m.x + m.w - 4, CHAO - 4 - j * (2.5 - a / 4)); } g.stroke(); g.fillStyle = '#fb0790'; g.beginPath(); g.roundRect(m.x - 2, m.y + a, m.w + 4, 5, 3); g.fill(); g.font = '16px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.fillText('📣', m.x + m.w / 2, m.y - 10); }
          // bandeiras de checkpoint
          for (const b of N.bandeiras) if (ver(b.x)) { g.fillStyle = '#3b0a2c'; g.fillRect(b.x, CHAO - 70, 3, 70); g.fillStyle = b.ok ? '#ffd84d' : '#fb0790'; g.beginPath(); g.moveTo(b.x + 3, CHAO - 70); g.lineTo(b.x + 30, CHAO - 61 + Math.sin(t * 5) * 2); g.lineTo(b.x + 3, CHAO - 52); g.fill(); }
          // portão e loja
          if (portaoFechado()) { g.fillStyle = '#ffd84d'; g.fillRect(N.portao, CHAO - 120, 22, 120); g.fillStyle = '#3b0a2c'; for (let y = CHAO - 116; y < CHAO; y += 24) g.fillRect(N.portao, y, 22, 10); g.font = '600 13px Tahoma'; g.textAlign = 'center'; g.fillStyle = '#3b0a2c'; g.fillText(`🚧 ${missoesFeitas()}/4 missões`, N.portao + 11, CHAO - 130); }
          g.font = '64px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(N.missoes ? f.ico : '🏁', N.loja + 20, CHAO - 6);
          g.fillStyle = '#fb0790'; g.fillRect(N.loja + 70, CHAO - 120, 4, 120); g.beginPath(); g.moveTo(N.loja + 74, CHAO - 120); g.lineTo(N.loja + 110, CHAO - 108); g.lineTo(N.loja + 74, CHAO - 96); g.fill();
          // balões de missão
          for (const b of N.baloes) {
            const perto = Math.abs(P.x + P.w / 2 - b.x) < 46 && !b.feito, y = CHAO - 96 + Math.sin(t * 2 + b.j) * 3;
            g.strokeStyle = '#3b0a2c'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, y + 28); g.lineTo(b.x, CHAO); g.stroke();
            g.fillStyle = b.feito ? '#7ee2a8' : '#fff'; g.beginPath(); g.roundRect(b.x - 24, y - 20, 48, 40, 10); g.fill(); g.strokeStyle = b.feito ? '#14a37f' : f.cor; g.lineWidth = 3; g.stroke();
            g.font = 'bold 20px Tahoma'; g.fillStyle = b.feito ? '#0b5b3a' : f.cor; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.feito ? '✔' : '?', b.x, y);
            if (perto) { g.fillStyle = '#3b0a2c'; g.beginPath(); g.roundRect(b.x - 54, y - 52, 108, 24, 6); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 12px Tahoma'; g.fillText('E: missão ' + (b.j + 1), b.x, y - 40); }
          }
          // coletáveis
          for (const d of N.dia) if (!d.ok && ver(d.x, 20)) diamante(g, d.x, d.y + Math.sin(t * 3 + d.x) * 3, 18, t, d.cor);
          g.textBaseline = 'middle';
          for (const i2 of N.ico) if (!i2.ok && ver(i2.x)) { const y = i2.y + Math.sin(t * 3 + i2.x) * 4; g.fillStyle = 'rgba(255,216,77,.45)'; g.beginPath(); g.arc(i2.x, y, 18 + Math.sin(t * 5) * 2, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = '24px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillText(i2.e, i2.x, y + 1); }
          for (const h of N.coracoes) if (!h.ok && ver(h.x)) { const y = h.y + Math.sin(t * 4) * 4, s = 26 + Math.sin(t * 8) * 3; g.fillStyle = 'rgba(255,138,196,.35)'; g.beginPath(); g.arc(h.x, y, 20, 0, 7); g.fill(); coracao(g, h.x, y, s); }
          // inimigos
          for (const e of N.ini) {
            if (!e.vivo || !ver(e.x)) continue;
            if (e.drone) {
              const y = e.y; g.fillStyle = e.cor; g.beginPath(); g.roundRect(e.x, y + 4, e.w, e.h - 4, 8); g.fill();
              g.strokeStyle = '#3b0a2c'; g.lineWidth = 2; const hel = Math.sin(t * 40) * 10; g.beginPath(); g.moveTo(e.x + e.w / 2 - hel, y); g.lineTo(e.x + e.w / 2 + hel, y); g.moveTo(e.x + e.w / 2, y); g.lineTo(e.x + e.w / 2, y + 4); g.stroke();
              g.fillStyle = '#ff3b5c'; g.beginPath(); g.arc(e.x + e.w / 2 + (e.vx > 0 ? 4 : -4), y + 13, 4, 0, 7); g.fill();
              g.font = 'bold 7px Tahoma'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('DRONE', e.x + e.w / 2, y + e.h - 2);
              continue;
            }
            const y = e.troll ? e.y : e.y + Math.abs(Math.sin(t * 8 + e.x)) * -3;
            g.fillStyle = e.cor; g.beginPath(); g.moveTo(e.x, y + e.h); g.lineTo(e.x, y + 10); g.quadraticCurveTo(e.x + e.w / 2, y - 8, e.x + e.w, y + 10); g.lineTo(e.x + e.w, y + e.h); g.fill();
            if (e.troll) { g.fillStyle = '#2fae55'; g.beginPath(); g.moveTo(e.x + 4, y + 4); g.lineTo(e.x + 1, y - 6); g.lineTo(e.x + 10, y + 1); g.moveTo(e.x + e.w - 4, y + 4); g.lineTo(e.x + e.w - 1, y - 6); g.lineTo(e.x + e.w - 10, y + 1); g.fill(); }
            g.fillStyle = '#fff'; g.beginPath(); g.arc(e.x + 10, y + 12, 4, 0, 7); g.arc(e.x + 20, y + 12, 4, 0, 7); g.fill();
            g.fillStyle = '#111'; const ol = e.vx > 0 ? 1.5 : -1.5; g.beginPath(); g.arc(e.x + 10 + ol, y + 12, 2, 0, 7); g.arc(e.x + 20 + ol, y + 12, 2, 0, 7); g.fill();
            g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(e.x + 6, y + 5); g.lineTo(e.x + 13, y + 8); g.moveTo(e.x + 24, y + 5); g.lineTo(e.x + 17, y + 8); g.stroke();
            g.font = 'bold 8px Tahoma'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(e.nome, e.x + e.w / 2, y + 21);
          }
          // rastro e aura do poder
          for (const r of rastro) { g.globalAlpha = r.v / 24 * .7; coracao(g, r.x, r.y, 10); }
          g.globalAlpha = 1;
          if (P.poder) { const cx = P.x + P.w / 2, cy = P.y + 6, pisca = P.poder < 90 && Math.floor(t * 10) % 2; if (!pisca) { const gr = g.createRadialGradient(cx, cy, 6, cx, cy, 46); gr.addColorStop(0, 'rgba(255,79,168,.55)'); gr.addColorStop(1, 'rgba(255,79,168,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 46, 0, 7); g.fill(); } }
          // personagem: boneca cabeçuda da Mary
          if (!(P.inv && Math.floor(t * 20) % 2)) {
            const cx = P.x + P.w / 2, perna = P.chao && P.vx ? Math.sin(P.passo * 6) * 4 : 0, pulo = P.chao ? 0 : -2;
            g.fillStyle = '#3b0a2c'; g.fillRect(cx - 6 + perna, P.y + P.h - 8, 4, 8); g.fillRect(cx + 2 - perna, P.y + P.h - 8, 4, 8);
            g.fillStyle = P.poder ? '#ff4fa8' : '#fb0790'; g.beginPath(); g.moveTo(cx - 9, P.y + P.h - 7); g.lineTo(cx - 5, P.y + 22); g.lineTo(cx + 5, P.y + 22); g.lineTo(cx + 9, P.y + P.h - 7); g.closePath(); g.fill();
            g.fillStyle = '#ffd1ea'; g.fillRect(cx - 11, P.y + 24 + pulo, 4, 9); g.fillRect(cx + 7, P.y + 24 + pulo, 4, 9);
            const cab = 62 + Math.sin(t * 6) * (P.chao && P.vx ? 1.5 : 0);
            if (imgMary.complete && imgMary.naturalWidth) { g.save(); g.translate(cx, P.y + 6); g.scale(P.dir, 1); g.rotate(P.chao ? Math.sin(P.passo * 6) * .04 : -.08); g.drawImage(imgMary, -cab / 2, -cab * .78, cab, cab); g.restore(); }
          }
          for (const x of flutuantes) { g.globalAlpha = Math.min(1, x.v / 30); g.font = 'bold 13px Tahoma'; g.lineWidth = 3; g.strokeStyle = '#3b0a2c'; g.textAlign = 'center'; g.strokeText(x.txt, x.x, x.y); g.fillStyle = x.cor; g.fillText(x.txt, x.x, x.y); g.globalAlpha = 1; }
          g.restore();
          // placar
          g.fillStyle = 'rgba(59,10,44,.78)'; g.beginPath(); g.roundRect(8, 8, 330, 30, 10); g.fill();
          g.font = '15px "Segoe UI Emoji","Noto Color Emoji",Tahoma'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
          g.fillText('❤️'.repeat(Math.max(0, vidas)) + (vidas < NV.vidas ? '🤍'.repeat(NV.vidas - vidas) : '') + `  💎 ${diamantes}  📷 ${icones}  ⭐ ${pontos}`, 16, 23);
          g.fillStyle = 'rgba(59,10,44,.78)'; g.beginPath(); g.roundRect(W - 150, 8, 142, 30, 10); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center';
          g.fillText(N.missoes ? `✉️ missões ${missoesFeitas()}/4` : `🏁 fase ${k + 1}/${TOTAL}`, W - 79, 23);
          if (P.poder) { g.fillStyle = 'rgba(59,10,44,.78)'; g.beginPath(); g.roundRect(8, 42, 170, 18, 8); g.fill(); g.fillStyle = '#ff4fa8'; g.beginPath(); g.roundRect(12, 46, 162 * Math.min(1, P.poder / (PODER * NV.poder)), 10, 5); g.fill(); g.font = 'bold 9px Tahoma'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('💖 PODER DE FÃ', 93, 51); }
        }
        function loop(agora) {
          if (!cv.isConnected) return parar();
          raf = requestAnimationFrame(loop);
          if (pausa) { ultimo = agora; return; }
          acum += Math.min(100, agora - ultimo); ultimo = agora;
          while (acum >= 1000 / 60) { passo(); acum -= 1000 / 60; if (pausa) break; }
          desenhar();
        }
        desenhar(); raf = requestAnimationFrame(loop);
        // fase de Missões: explica no começo como abrir o portão
        if (N.missoes) {
          pausa = true; ov.hidden = false;
          ov.innerHTML = `<div class="av-painel ag" style="--cor:${f.cor}"><p class="ag-sub">${f.ico} ${esc(f.cliente)} · fase de Missões</p>${A.fala("nany", "Nesta fase o portão 🚧 do fim só abre depois das <b>4 missões</b>. Pare em cada balão ❓ e aperte <b>E</b> (no celular, o botão <b>E</b>) para responder. Errou? É só tentar de novo!")}<div class="ag-acoes"><button type="button" class="ag-btn" data-comecar>Começar (Enter)</button></div></div>`;
          const comecar = () => { document.removeEventListener("keydown", tecC, true); ov.hidden = true; ov.innerHTML = ""; pausa = false; ultimo = performance.now(); cv.focus({ preventScroll: true }); };
          const tecC = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); comecar(); } };
          setTimeout(() => document.addEventListener("keydown", tecC, true), 200);
          ov.querySelector("[data-comecar]").addEventListener("click", comecar); ov.querySelector("[data-comecar]").focus({ preventScroll: true });
        }
      }
      escolher();
    },
  };
})();
