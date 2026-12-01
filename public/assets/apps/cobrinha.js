// Jogo das Amigas (MA RY): o jogo da cobrinha em pixel, na telinha de celular antigo.
// Computador: setas ou W A S D; Espaço ou P pausa. Celular: deslize o dedo na tela ou use o direcional embaixo.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/cobrinha.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/cobrinha.css?v=1'; document.head.append(L); }
  const COLS = 20, ROWS = 16, T = 12;              // grade de pixels grandes
  const RECORDE = 'mary-cobrinha-recorde';
  const COR = { fundo: '#c7e3a4', grade: '#bcd998', tinta: '#2c3a18', cobra: '#2c3a18', cabeca: '#1b2410', comida: '#e41486', bonus: '#b8007a' };
  const DIRS = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] };
  const CORACAO = ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'];
  let parar = () => {};

  window.MaryAppsRegistro.cobrinha = {
    aoFechar: () => { parar(); return true; },
    montar(w) {
      const c = w.corpo; c.classList.add('cb2');
      const recorde = () => { try { return Number(localStorage.getItem(RECORDE)) || 0; } catch { return 0; } };
      c.innerHTML = `<div class="cb2-aparelho">
          <div class="cb2-topo"><span>MA RY</span><b data-pontos>0</b></div>
          <div class="cb2-tela"><canvas width="${COLS * T}" height="${ROWS * T}" aria-label="Jogo das Amigas"></canvas><div class="cb2-aviso" data-aviso></div></div>
          <div class="cb2-rodape"><span>Recorde <b data-recorde>${recorde()}</b></span><button type="button" data-pausa>Pausar</button></div>
        </div>
        <div class="cb2-controles" aria-label="Direcional">
          <button type="button" data-dir="cima" aria-label="Para cima">▲</button>
          <button type="button" data-dir="esq" aria-label="Para a esquerda">◀</button>
          <button type="button" data-dir="ok" aria-label="Começar ou pausar">●</button>
          <button type="button" data-dir="dir" aria-label="Para a direita">▶</button>
          <button type="button" data-dir="baixo" aria-label="Para baixo">▼</button>
        </div>
        <p class="cb2-ajuda">Setas ou W A S D · Espaço pausa · as bordas são passagens · no celular, deslize na tela ou use o direcional</p>`;
      const cv = c.querySelector('canvas'), g = cv.getContext('2d'), aviso = c.querySelector('[data-aviso]');
      const $p = c.querySelector('[data-pontos]'), $r = c.querySelector('[data-recorde]'), $pausa = c.querySelector('[data-pausa]');
      let cobra, dir, filaDir, comida, bonus, pontos, vel, estado = 'inicio', ult = 0, raf = 0, comeu = 0;

      function novo() {
        cobra = [[6, 8], [5, 8], [4, 8]]; dir = [1, 0]; filaDir = []; pontos = 0; vel = 150; comeu = 0; bonus = null;
        comida = livre(); $p.textContent = '0';
      }
      function livre() {
        let p; do p = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)]; while (cobra.some(s => s[0] === p[0] && s[1] === p[1]) || (comida && comida[0] === p[0] && comida[1] === p[1]));
        return p;
      }
      function mostrar(txt) { aviso.innerHTML = txt; aviso.hidden = !txt; }
      function virar(d) {
        // qualquer seta começa o jogo (antes, a seta → era ignorada por ser a direção inicial); depois vale a direção escolhida
        if (estado === 'inicio' || estado === 'fim') comecar();
        const ultima = filaDir.length ? filaDir[filaDir.length - 1] : dir;
        if (d[0] === -ultima[0] && d[1] === -ultima[1]) return; // não volta por cima do corpo
        if (d[0] === ultima[0] && d[1] === ultima[1]) return;
        if (filaDir.length < 3) filaDir.push(d);
      }
      function comecar() { novo(); window.MarySons?.tocar('fase'); estado = 'jogando'; mostrar(''); $pausa.textContent = 'Pausar'; ult = performance.now(); }
      function pausar() {
        if (estado === 'jogando') { estado = 'pausa'; mostrar('<b>Pausa</b><small>Espaço ou ● para continuar</small>'); $pausa.textContent = 'Continuar'; }
        else if (estado === 'pausa') { estado = 'jogando'; mostrar(''); $pausa.textContent = 'Pausar'; ult = performance.now(); }
        else comecar();
      }
      function fim() {
        estado = 'fim'; window.MarySons?.tocar('derrota');
        if (pontos) window.MaryApps?.pontuar?.('amigas', pontos * 2); // pontos MA RY
        const rec = recorde(), novoRec = pontos > rec;
        if (novoRec) { try { localStorage.setItem(RECORDE, String(pontos)); } catch {} $r.textContent = pontos; }
        mostrar(`<b>Fim de jogo!</b><small>${pontos} pontos${novoRec ? ' · novo recorde! 🏆' : ''}</small><small>Aperte uma seta ou ● para jogar de novo</small>`);
      }
      function passo() {
        if (filaDir.length) dir = filaDir.shift();
        // as bordas são passagens: sai por um lado e entra pelo lado oposto; só perde ao bater no próprio corpo
        const cab = [(cobra[0][0] + dir[0] + COLS) % COLS, (cobra[0][1] + dir[1] + ROWS) % ROWS];
        if (cobra.some((s, i) => i < cobra.length - 1 && s[0] === cab[0] && s[1] === cab[1])) return fim();
        cobra.unshift(cab);
        if (cab[0] === comida[0] && cab[1] === comida[1]) {
          pontos += 1; comeu += 1; window.MarySons?.tocar('comer'); comida = livre(); vel = Math.max(70, vel - 4);
          if (comeu % 5 === 0) bonus = { p: livre(), ate: performance.now() + 6000 };
        } else if (bonus && cab[0] === bonus.p[0] && cab[1] === bonus.p[1]) { pontos += 5; bonus = null; window.MarySons?.tocar('poder'); }
        else cobra.pop();
        $p.textContent = pontos;
      }
      function bloco(x, y, cor, m = 1) { g.fillStyle = cor; g.fillRect(x * T + m, y * T + m, T - m * 2, T - m * 2); }
      function desenhar(t) {
        g.fillStyle = COR.fundo; g.fillRect(0, 0, cv.width, cv.height);
        g.fillStyle = COR.grade; for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if ((x + y) % 2) g.fillRect(x * T, y * T, T, T);
        if (!cobra) return;
        // comida: coraçãozinho de pixel
        CORACAO.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') { g.fillStyle = COR.comida; g.fillRect(comida[0] * T + 1 + i * 2, comida[1] * T + 1 + j * 2, 2, 2); } }));
        if (bonus) { if (t > bonus.ate) bonus = null; else if (Math.floor(t / 200) % 2 || bonus.ate - t > 2000) { bloco(bonus.p[0], bonus.p[1], COR.bonus, 2); g.fillStyle = '#ffd84d'; g.fillRect(bonus.p[0] * T + 5, bonus.p[1] * T + 5, 2, 2); } }
        cobra.forEach((s, i) => bloco(s[0], s[1], i ? COR.cobra : COR.cabeca, i ? 1 : 0));
        // olhinhos na cabeça
        const [hx, hy] = cobra[0]; g.fillStyle = COR.fundo;
        const ox = dir[0] ? (dir[0] > 0 ? 7 : 3) : 3, oy = dir[1] ? (dir[1] > 0 ? 7 : 3) : 3;
        if (dir[0]) { g.fillRect(hx * T + ox, hy * T + 3, 2, 2); g.fillRect(hx * T + ox, hy * T + 7, 2, 2); } else { g.fillRect(hx * T + 3, hy * T + oy, 2, 2); g.fillRect(hx * T + 7, hy * T + oy, 2, 2); }
      }
      function loop(t) {
        if (!cv.isConnected) return parar();
        if (estado === 'jogando' && t - ult >= vel) { ult = t; passo(); }
        desenhar(t);
        raf = requestAnimationFrame(loop);
      }
      // teclado
      function tecla(e) {
        if (!cv.isConnected) return parar();
        if (w.hidden || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
        if (DIRS[e.key]) { e.preventDefault(); const d = DIRS[e.key]; virar(d); }
        else if (e.key === ' ' || e.key === 'p' || e.key === 'P') { e.preventDefault(); pausar(); }
      }
      // celular: deslizar na tela
      let toque = null;
      cv.addEventListener('touchstart', e => { const t0 = e.touches[0]; toque = [t0.clientX, t0.clientY]; e.preventDefault(); }, { passive: false });
      cv.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
      cv.addEventListener('touchend', e => {
        if (!toque) return; const t1 = e.changedTouches[0], dx = t1.clientX - toque[0], dy = t1.clientY - toque[1]; toque = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return pausar();
        virar(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
      });
      cv.addEventListener('click', () => { if (estado !== 'jogando') pausar(); });
      // direcional na tela (serve para mouse e dedo)
      const MAPA = { cima: [0, -1], baixo: [0, 1], esq: [-1, 0], dir: [1, 0] };
      c.querySelector('.cb2-controles').addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-dir]'); if (!b) return; e.preventDefault();
        if (b.dataset.dir === 'ok') pausar(); else virar(MAPA[b.dataset.dir]);
        b.classList.add('is-on'); setTimeout(() => b.classList.remove('is-on'), 120);
      });
      $pausa.addEventListener('click', pausar);
      const vis = () => { if (document.hidden && estado === 'jogando') pausar(); };
      document.addEventListener('keydown', tecla, true);
      document.addEventListener('visibilitychange', vis);
      parar = () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', tecla, true); document.removeEventListener('visibilitychange', vis); parar = () => {}; };
      novo(); cobra = null; mostrar('<b>🐍 Jogo das Amigas</b><small>Aperte uma seta (ou ●) para começar</small>');
      cobra = [[6, 8], [5, 8], [4, 8]];
      raf = requestAnimationFrame(loop);
      setTimeout(() => cv.focus?.(), 50);
    },
  };
})();
