// Labirinto Viral (Agência MA RY): pegue as curtidas ❤️ do labirinto e fuja do Spam, Bot, Hater e Fake.
// Os ícones 📷 📱 ✉️ 📶 dão alguns segundos de "bloquear": aí dá para mandar os chatos de volta para o centro.
// Controles: setas ou W A S D (deslizar o dedo no celular). P ou Esc pausa. Ao perder, dá para continuar da fase alcançada.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/aventura.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/aventura.css?v=3'; document.head.append(L); }
  const MAPA = [
    '###################',
    '#1.......#.......2#',
    '#.##.###.#.###.##.#',
    '#.................#',
    '#.##.#.#####.#.##.#',
    '#....#...#...#....#',
    '####.###.#.###.####',
    '####.#.......#.####',
    '####.#.## ##.#.####',
    '.......#   #.......',
    '####.#.#####.#.####',
    '#........#........#',
    '#.##.###.#.###.##.#',
    '#3.#.....P.....#.4#',
    '###################',
  ];
  const T = 32, COLS = 19, ROWS = 15, W = COLS * T, H = ROWS * T + 36;
  const PODERES = { 1: '📷', 2: '📱', 3: '✉️', 4: '📶' };
  const CHATOS = [['SPAM', '#8b8f9c'], ['BOT', '#4a6fd1'], ['HATER', '#e2512f'], ['FAKE', '#8a4fd1']];
  const DIRS = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
  const RECORDE = 'mary-labirinto-recorde', FASE_SALVA = 'mary-labirinto-fase';
  // Conserto de 30/11 ("não consigo acabar a primeira fase"): os 4 chatos perseguiam sem parar desde o começo, quase tão
  // rápidos quanto a Mary, e ela só podia dar meia-volta no meio do corredor. Agora: os chatos alternam "dispersar" (cada um
  // vai para o seu canto) e "perseguir"; ficam mais lentos nas primeiras fases e aceleram aos poucos; saem de casa com mais
  // intervalo; a Mary dá meia-volta na hora; cada fase vencida dá +1 vida (até 5) e dá para continuar da fase alcançada.
  const CANTOS = [[17, 1], [1, 1], [1, 13], [17, 13]];
  const casaDe = i => (i === 3 ? { x: 9, y: 8 } : { x: 8 + i, y: 9 }); // o 4º chato começava dentro da parede (8,8)
  const saida = (fase, i) => Math.max(40, 110 - fase * 10) + i * Math.max(90, 210 - fase * 20);
  const velChato = fase => Math.min(.98, .74 + fase * .04); // × velocidade base (a Mary anda a 1,1×)
  // segundos de [dispersar, perseguir] em 4 ciclos; depois só perseguem
  const ciclos = fase => [[Math.max(2, 7 - fase), 12 + fase * 3]].flatMap(c => [c, c, c, c]);
  // quem persegue de verdade em cada fase (os outros passeiam): fase 1 = só o Spam, fase 2 = + Hater (que desiste quando
  // chega perto), fase 3 = + Bot (o que tenta cercar pela frente), fase 4 em diante = os 4. Nas primeiras fases eles também
  // erram mais o caminho.
  const perseguem = fase => [0, 2, 1, 3].slice(0, Math.min(4, fase));
  const errar = fase => Math.max(.12, .4 - fase * .07);
  const faseSalva = () => { try { return Math.max(1, Number(localStorage.getItem(FASE_SALVA)) || 1); } catch { return 1; } };
  window.MaryLabirintoRegras = { velChato, ciclos, saida, perseguem, errar }; // usados pelo teste automático (test/labirinto.test.js)
  let parar = () => {};

  // ---------- Sons próprios (gerados aqui, sem arquivo): abertura, comer curtida, pegar ícone, bloquear chato e perder vida ----------
  // Respeitam o "som ligado/desligado" do site (MaryWinks.prefs).
  let ctx = null;
  const audio = () => {
    if (window.MaryWinks?.prefs && window.MaryWinks.prefs().som === false) return null;
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = ctx || new C(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; }
  };
  // notas: [frequência, início (s), duração (s), frequência final opcional]
  function tocar(notas, { tipo = 'square', vol = .07 } = {}) {
    const a = audio(); if (!a) return;
    try {
      const t0 = a.currentTime + .02, out = a.createGain(); out.gain.value = vol; out.connect(a.destination);
      for (const [f, dt, len, f2] of notas) {
        const o = a.createOscillator(), g = a.createGain(), t = t0 + dt;
        o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(1, t + .01); g.gain.setValueAtTime(1, t + len * .7); g.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
      }
    } catch {}
  }
  const N = n => 440 * 2 ** ((n - 69) / 12); // nota MIDI → Hz
  const SOM = {
    // vinheta de abertura própria da MA RY (~1,5 s): melodia saltitante + baixo
    abertura() {
      const mel = [[72, 0], [76, .12], [79, .24], [84, .36], [83, .54], [79, .66], [81, .78], [84, .96], [88, 1.14]];
      tocar(mel.map(([n, t], i) => [N(n), t, i === mel.length - 1 ? .34 : .11]), { tipo: 'square', vol: .06 });
      tocar([[N(48), 0, .2], [N(55), .24, .2], [N(53), .48, .2], [N(55), .72, .2], [N(48), .96, .5]], { tipo: 'triangle', vol: .12 });
    },
    proximaFase() { tocar([[N(79), 0, .09], [N(84), .09, .09], [N(88), .18, .09], [N(91), .27, .3]], { tipo: 'square', vol: .06 }); },
    // comer curtida: "pop" curtinho, alternando duas alturas
    curtida: (() => { let alt = false; return () => { alt = !alt; tocar([[alt ? 660 : 880, 0, .05, alt ? 990 : 1180]], { tipo: 'triangle', vol: .09 }); }; })(),
    // pegar ícone 📷📱✉️📶: brilho subindo
    icone() { tocar([[N(76), 0, .07], [N(80), .06, .07], [N(83), .12, .07], [N(88), .18, .07], [N(92), .24, .2]], { tipo: 'square', vol: .06 }); },
    // bloquear um chato: "zap" + nota alegre
    bloqueio() { tocar([[1600, 0, .14, 300]], { tipo: 'sawtooth', vol: .05 }); tocar([[N(84), .12, .14]], { tipo: 'triangle', vol: .1 }); },
    // perder vida: espiral descendo, tremida, e dois bipes finais
    morte() {
      const passos = 9; const seq = Array.from({ length: passos }, (_, i) => [900 - i * 80, i * .09, .1, 700 - i * 70]);
      tocar(seq, { tipo: 'square', vol: .06 });
      tocar([[N(48), passos * .09 + .05, .1], [N(43), passos * .09 + .2, .22]], { tipo: 'triangle', vol: .13 });
    },
  };

  window.MaryAppsRegistro.labirinto = {
    aoFechar: () => { parar(); return true; },
    async montar(w, { evento }) {
      const c = w.corpo; c.className = 'os-win-corpo lb';
      if (!window.MaryAgencia) await MaryApps.carregar('agencia');
      const A = window.MaryAgencia;
      const heroi = 'mary'; // mesma boneca cabeçuda da Caça aos Diamantes
      const img = Object.assign(new Image(), { src: heroi === 'mary' ? '/assets/mary-cabeca.webp' : heroi === 'nena' ? A.NENA : A.NANY });
      const recorde = () => { try { return Number(localStorage.getItem(RECORDE)) || 0; } catch { return 0; } };

      function inicio() {
        parar();
        c.innerHTML = `<div class="av-menu"><h3>👾 Labirinto Viral</h3>${A.fala('nena', 'Pegue todas as curtidas ❤️ e fuja dos chatos! Os ícones 📷📱✉️📶 deixam você bloquear eles por uns segundos.')}
          <p class="lb-teclas"><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> ou <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · <kbd>P</kbd> pausa</p>
          <p>Recorde: <b>${recorde().toLocaleString('pt-BR')}</b></p><div class="ag-acoes"><button type="button" class="ag-btn" data-ir>Jogar (Enter)</button>${faseSalva() > 1 ? `<button type="button" class="ag-btn2" data-cont>Continuar da fase ${faseSalva()}</button>` : ''}</div></div>`;
        const b = c.querySelector('[data-ir]'); b.addEventListener('click', () => jogar(1, 0, 3)); b.focus({ preventScroll: true });
        c.querySelector('[data-cont]')?.addEventListener('click', () => jogar(faseSalva(), 0, 3));
      }

      function jogar(fase, pontosIni, vidasIni) {
        parar();
        c.innerHTML = `<div class="lb-jogo"><canvas width="${W}" height="${H}" tabindex="0" aria-label="Labirinto Viral"></canvas><div class="lb-overlay" hidden></div></div>
          <div class="lb-toque" aria-hidden="true"><button type="button" data-k="ArrowLeft">◀</button><button type="button" data-k="ArrowUp">▲</button><button type="button" data-k="ArrowDown">▼</button><button type="button" data-k="ArrowRight">▶</button></div>`;
        const cv = c.querySelector('canvas'), g = cv.getContext('2d'), ov = c.querySelector('.lb-overlay');
        const grade = MAPA.map(l => [...l]);
        const parede = (x, y) => { if (y === 9 && (x < 0 || x >= COLS)) return false; const ch = grade[y]?.[(x + COLS) % COLS]; return ch === '#' || ch === undefined; };
        let curtidas = 0; grade.forEach(l => l.forEach(ch => { if (ch === '.') curtidas++; }));
        let pontos = pontosIni, vidas = vidasIni, poder = 0, combo = 0, pausa = false, fim = false, t = 0, raf = 0, acum = 0, ultimo = performance.now(), pronto = 90;
        const velBase = 0.085 + (fase - 1) * 0.01;
        const P = { x: 9, y: 13, dir: [0, 0], quer: [-1, 0] };
        const inimigos = CHATOS.map(([nome, cor], i) => ({ nome, cor, ...casaDe(i), dir: [0, -1], sai: saida(fase, i), casa: true, i }));
        if (fase > faseSalva()) { try { localStorage.setItem(FASE_SALVA, String(fase)); } catch {} }
        let modoT = 0;
        window.MaryLabirintoEstado = () => ({ P, grade, inimigos, curtidas, vidas, fase, poder, fim }); // só leitura, para o teste automático
        const dispersando = () => { let s2 = modoT / 60; for (const [d, p] of ciclos(fase)) { if (s2 < d) return true; s2 -= d + p; if (s2 < 0) return false; } return false; };
        const flut = [];
        const centro = e => Math.abs(e.x - Math.round(e.x)) < 0.01 && Math.abs(e.y - Math.round(e.y)) < 0.01;
        const pode = (x, y, d, chato) => { const nx = Math.round(x) + d[0], ny = Math.round(y) + d[1]; if (!chato && grade[ny]?.[(nx + COLS) % COLS] === ' ' && ny >= 8 && ny <= 9 && nx >= 8 && nx <= 10) return false; return !parede(nx, ny); };
        function mover(e, vel, chato) {
          let resto = vel;
          // meia-volta na hora, sem esperar chegar no meio da casinha
          if (!chato && (e.dir[0] || e.dir[1]) && e.quer[0] === -e.dir[0] && e.quer[1] === -e.dir[1]) e.dir = e.quer;
          while (resto > 0) {
            if (centro(e)) {
              e.x = Math.round(e.x); e.y = Math.round(e.y);
              if (e.x < 0) e.x = COLS - 1; if (e.x > COLS - 1) e.x = 0;
              if (!chato) { if (pode(e.x, e.y, e.quer, false)) e.dir = e.quer; if (!pode(e.x, e.y, e.dir, false)) { e.dir = [0, 0]; return; } }
              else decidir(e);
            }
            if (!e.dir[0] && !e.dir[1]) return;
            const ax = e.dir[0] ? Math.abs(Math.round(e.x + e.dir[0] * 0.5) - e.x) : Math.abs(Math.round(e.y + e.dir[1] * 0.5) - e.y);
            const ate = ax > 0.0001 && ax < 1 ? ax : 1;
            const p2 = Math.min(resto, ate); e.x += e.dir[0] * p2; e.y += e.dir[1] * p2; resto -= p2;
            if (Math.abs(e.x - Math.round(e.x)) < 1e-6) e.x = Math.round(e.x); if (Math.abs(e.y - Math.round(e.y)) < 1e-6) e.y = Math.round(e.y);
          }
        }
        function decidir(e) {
          if (e.casa) { e.dir = e.x < 9 ? [1, 0] : e.x > 9 ? [-1, 0] : [0, -1]; if (e.y <= 7 && e.x === 9) e.casa = false; return; }
          const opcoes = [[0, -1], [-1, 0], [0, 1], [1, 0]].filter(d => !(d[0] === -e.dir[0] && d[1] === -e.dir[1]) && pode(e.x, e.y, d, true) && !(e.y + d[1] >= 8 && e.y + d[1] <= 9 && e.x + d[0] >= 8 && e.x + d[0] <= 10));
          if (!opcoes.length) { e.dir = [-e.dir[0], -e.dir[1]]; return; }
          // persegue (cada um com um "jeito"), foge quando você está com poder
          const alvo = poder ? [e.x * 2 - P.x, e.y * 2 - P.y] : dispersando() ? CANTOS[e.i] : e.i === 0 ? [P.x, P.y] : e.i === 1 ? [P.x + P.dir[0] * 4, P.y + P.dir[1] * 4] : e.i === 2 ? (Math.hypot(e.x - P.x, e.y - P.y) > 6 ? [P.x, P.y] : [1, 13]) : [P.x - P.dir[0] * 2, P.y + 2];
          if (Math.random() < (poder ? .3 : errar(fase)) || (!poder && !dispersando() && !perseguem(fase).includes(e.i))) { e.dir = opcoes[Math.floor(Math.random() * opcoes.length)]; return; }
          e.dir = opcoes.reduce((a, d) => Math.hypot(e.x + d[0] - alvo[0], e.y + d[1] - alvo[1]) < Math.hypot(e.x + a[0] - alvo[0], e.y + a[1] - alvo[1]) ? d : a);
        }

        const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd', 'p', 'Escape'];
        const down = e => {
          if (!cv.isConnected) return parar();
          if (e.target.closest?.('input,textarea')) return;
          const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
          if (KEYS.includes(k)) e.preventDefault();
          if ((k === 'p' || k === 'Escape') && !e.repeat && !fim) return menuPausa();
          if (DIRS[k]) P.quer = DIRS[k];
        };
        document.addEventListener('keydown', down, true);
        c.querySelectorAll('[data-k]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); P.quer = DIRS[b.dataset.k]; }));
        let toque = null;
        cv.addEventListener('pointerdown', e => { toque = [e.clientX, e.clientY]; });
        cv.addEventListener('pointerup', e => { if (!toque) return; const dx = e.clientX - toque[0], dy = e.clientY - toque[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) P.quer = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; toque = null; });
        const vis = () => { if (document.hidden && !pausa && !fim) menuPausa(); };
        document.addEventListener('visibilitychange', vis);
        parar = () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', down, true); document.removeEventListener('visibilitychange', vis); parar = () => {}; };
        cv.focus({ preventScroll: true });
        if (fase === 1) SOM.abertura(); else SOM.proximaFase();

        function menuPausa() {
          pausa = !pausa;
          if (!pausa) { ov.hidden = true; ov.innerHTML = ''; ultimo = performance.now(); cv.focus({ preventScroll: true }); return; }
          ov.hidden = false;
          ov.innerHTML = `<div class="av-painel av-pausa"><h3>⏸ Pausa</h3><button type="button" class="ag-btn" data-a="c">Continuar</button><button type="button" class="ag-btn2" data-a="s">Sair</button></div>`;
          ov.querySelector('[data-a=c]').addEventListener('click', menuPausa); ov.querySelector('[data-a=s]').addEventListener('click', inicio); ov.querySelector('[data-a=c]').focus();
        }
        function acabou(venceu) {
          fim = true; parar();
          if (venceu) { evento?.('agencia_labirinto'); return setTimeout(() => jogar(fase + 1, pontos + 500, Math.min(5, vidas + 1)), 900); }
          const novo = pontos > recorde(); if (novo) { try { localStorage.setItem(RECORDE, String(pontos)); } catch {} }
          const p = A.ler(); p.seguidores += Math.round(pontos / 10); A.gravar(p);
          ov.hidden = false;
          ov.innerHTML = `<div class="av-painel av-fim"><h3>💔 Os chatos te pegaram!</h3><p class="av-stats">⭐ ${pontos.toLocaleString('pt-BR')} pontos · fase ${fase}${novo ? ' · 🌟 novo recorde!' : ''}</p><p>+${Math.round(pontos / 10)} seguidores para a agência</p><div class="ag-acoes">${fase > 1 ? `<button type="button" class="ag-btn" data-a="f">Continuar da fase ${fase}</button>` : ''}<button type="button" class="ag-btn${fase > 1 ? '2' : ''}" data-a="n">${fase > 1 ? 'Começar da fase 1' : 'Jogar de novo'}</button><button type="button" class="ag-btn2" data-a="s">Sair</button></div></div>`;
          ov.querySelector('[data-a=f]')?.addEventListener('click', () => jogar(fase, 0, 3));
          ov.querySelector('[data-a=n]').addEventListener('click', () => jogar(1, 0, 3)); ov.querySelector('[data-a=s]').addEventListener('click', inicio); ov.querySelector('.ag-btn').focus();
        }
        function passo() {
          t += 1 / 60;
          if (pronto > 0) { pronto--; return; }
          modoT++;
          mover(P, velBase * 1.1, false);
          // pegar curtidas e poderes
          const cx = Math.round(P.x), cy = Math.round(P.y), ch = grade[cy]?.[cx];
          if (Math.hypot(P.x - cx, P.y - cy) < .3) {
            if (ch === '.') { grade[cy][cx] = ' '; curtidas--; pontos += 10; SOM.curtida(); }
            else if (PODERES[ch]) { grade[cy][cx] = ' '; pontos += 50; SOM.icone(); poder = 60 * (7 - Math.min(4, fase)); combo = 0; flut.push({ x: cx, y: cy, txt: PODERES[ch] + ' bloquear!', v: 70 }); }
          }
          if (curtidas <= 0) return acabou(true);
          if (poder > 0) poder--;
          for (const e of inimigos) {
            if (e.sai > 0) { e.sai--; continue; }
            mover(e, poder && !e.casa ? velBase * .55 : velBase * (e.casa ? .6 : velChato(fase)), true);
            if (Math.hypot(e.x - P.x, e.y - P.y) < .65) {
              if (poder && !e.casa) { combo++; const ganho = 200 * combo; pontos += ganho; SOM.bloqueio(); flut.push({ x: e.x, y: e.y, txt: e.nome + ' bloqueado! +' + ganho, v: 70 }); Object.assign(e, { x: 9, y: 9, dir: [0, -1], casa: true, sai: 120 }); }
              else if (!poder) { vidas--; SOM.morte(); flut.push({ x: P.x, y: P.y, txt: '-1 ❤️', v: 60 }); if (vidas <= 0) return acabou(false); Object.assign(P, { x: 9, y: 13, dir: [0, 0], quer: [-1, 0] }); inimigos.forEach((e2, i) => Object.assign(e2, { ...casaDe(i), dir: [0, -1], sai: saida(fase, i), casa: true })); pronto = 70; poder = 0; modoT = 0; return; }
            }
          }
          for (const f of flut) f.v--; for (let k = flut.length - 1; k >= 0; k--) if (flut[k].v <= 0) flut.splice(k, 1);
        }
        function desenhar() {
          g.fillStyle = '#14062b'; g.fillRect(0, 0, W, H);
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
            const ch = grade[y][x], px = x * T, py = y * T;
            if (ch === '#') { g.fillStyle = '#2b0a4a'; g.fillRect(px, py, T, T); g.strokeStyle = '#fb0790'; g.lineWidth = 2; g.shadowColor = '#fb0790'; g.shadowBlur = 6;
              const n = (dx, dy) => grade[y + dy]?.[x + dx] === '#';
              g.beginPath(); if (!n(0, -1)) { g.moveTo(px + 2, py + 3); g.lineTo(px + T - 2, py + 3); } if (!n(0, 1)) { g.moveTo(px + 2, py + T - 3); g.lineTo(px + T - 2, py + T - 3); } if (!n(-1, 0)) { g.moveTo(px + 3, py + 2); g.lineTo(px + 3, py + T - 2); } if (!n(1, 0)) { g.moveTo(px + T - 3, py + 2); g.lineTo(px + T - 3, py + T - 2); } g.stroke(); g.shadowBlur = 0; }
            else if (ch === '.') { g.fillStyle = '#ff7cc3'; g.font = '11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♥', px + T / 2, py + T / 2 + 1); }
            else if (PODERES[ch]) { const s = 1 + Math.sin(t * 6) * .12; g.save(); g.translate(px + T / 2, py + T / 2); g.scale(s, s); g.fillStyle = 'rgba(255,216,77,.35)'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = '18px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillText(PODERES[ch], 0, 1); g.restore(); }
          }
          // chatos
          for (const e of inimigos) {
            const px = e.x * T + T / 2, py = e.y * T + T / 2, medo = poder && !e.casa, pisca = medo && poder < 90 && Math.floor(t * 8) % 2;
            g.fillStyle = medo ? (pisca ? '#ffffff' : '#7fb8ff') : e.cor;
            g.beginPath(); g.arc(px, py - 2, 12, Math.PI, 0); g.lineTo(px + 12, py + 11);
            for (let k = 0; k < 4; k++) { const bx = px + 12 - k * 8; g.quadraticCurveTo(bx - 2, py + 6 + (k % 2) * 4, bx - 6, py + 11); }
            g.closePath(); g.fill();
            g.fillStyle = '#fff'; g.beginPath(); g.arc(px - 5, py - 3, 4, 0, 7); g.arc(px + 5, py - 3, 4, 0, 7); g.fill();
            g.fillStyle = '#111'; g.beginPath(); g.arc(px - 5 + e.dir[0] * 1.5, py - 3 + e.dir[1] * 1.5, 2, 0, 7); g.arc(px + 5 + e.dir[0] * 1.5, py - 3 + e.dir[1] * 1.5, 2, 0, 7); g.fill();
            g.font = 'bold 7px Tahoma'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(medo ? '🚫' : e.nome, px, py + 6);
          }
          // personagem (avatar redondo)
          const px = P.x * T + T / 2, py = P.y * T + T / 2;
          if (heroi === 'mary') {
            if (poder) { g.fillStyle = 'rgba(255,216,77,.45)'; g.beginPath(); g.arc(px, py, 19, 0, 7); g.fill(); }
            const anda = (P.dir[0] || P.dir[1]) ? Math.sin(t * 18) * 2 : 0;
            g.fillStyle = '#3b0a2c'; g.fillRect(px - 4 + anda, py + 11, 3, 5); g.fillRect(px + 1 - anda, py + 11, 3, 5);
            g.fillStyle = '#fb0790'; g.beginPath(); g.moveTo(px - 6, py + 12); g.lineTo(px - 3, py + 4); g.lineTo(px + 3, py + 4); g.lineTo(px + 6, py + 12); g.closePath(); g.fill();
            if (img.complete && img.naturalWidth) { g.save(); g.translate(px, py); if (P.dir[0] < 0) g.scale(-1, 1); g.drawImage(img, -16, -22, 32, 32); g.restore(); }
          }
          else { g.save(); g.beginPath(); g.arc(px, py, 13, 0, 7); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.clip(); if (img.complete && img.naturalWidth) g.drawImage(img, px - 13, py - 13, 26, 26); g.restore();
          g.strokeStyle = poder ? '#ffd84d' : '#fb0790'; g.lineWidth = poder ? 4 : 2; g.beginPath(); g.arc(px, py, 14, 0, 7); g.stroke(); }
          for (const f of flut) { g.globalAlpha = Math.min(1, f.v / 30); g.font = 'bold 12px Tahoma'; g.lineWidth = 3; g.strokeStyle = '#14062b'; g.strokeText(f.txt, f.x * T + T / 2, f.y * T - 4 - (70 - f.v) * .3); g.fillStyle = '#ffd84d'; g.fillText(f.txt, f.x * T + T / 2, f.y * T - 4 - (70 - f.v) * .3); g.globalAlpha = 1; }
          // placar
          g.fillStyle = '#2b0a22'; g.fillRect(0, ROWS * T, W, 36);
          g.font = '15px "Segoe UI Emoji","Noto Color Emoji",Tahoma'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
          g.fillText('❤️'.repeat(Math.max(0, vidas)) + `   ⭐ ${pontos.toLocaleString('pt-BR')}   fase ${fase}   ♥ faltam ${curtidas}`, 10, ROWS * T + 18);
          if (poder) { g.textAlign = 'right'; g.fillStyle = '#ffd84d'; g.fillText(`🚫 bloqueio ${Math.ceil(poder / 60)}s`, W - 10, ROWS * T + 18); }
          if (pronto > 0) { g.fillStyle = 'rgba(20,6,43,.6)'; g.fillRect(0, H / 2 - 30, W, 50); g.font = 'bold 26px Tahoma'; g.textAlign = 'center'; g.fillStyle = '#ffd84d'; g.fillText(fase > 1 && pontosIni ? `Fase ${fase}!` : 'Prepare-se!', W / 2, H / 2 - 4); }
        }
        function loop(agora) {
          if (!cv.isConnected) return parar();
          raf = requestAnimationFrame(loop);
          if (pausa || fim) { ultimo = agora; return; }
          acum += Math.min(100, agora - ultimo); ultimo = agora;
          while (acum >= 1000 / 60 && !fim) { passo(); acum -= 1000 / 60; }
          if (!fim) desenhar();
        }
        desenhar(); raf = requestAnimationFrame(loop);
      }
      inicio();
    },
  };
})();
