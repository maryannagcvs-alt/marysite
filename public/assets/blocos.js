// Blocos da MA RY: jogo de encaixar peças que caem (setas/WASD, espaço derruba, P pausa; botões no celular).
(function blocos() {
  const box = document.getElementById('jogo-blocos');
  if (!box) return;
  const L = 20, C = 10;
  const PECAS = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
  const COR = { I: '#ff7cc3', O: '#feffc7', T: '#b03d9f', S: '#ffb3da', Z: '#e41486', J: '#8a5cf0', L: '#ff9a62' };
  const NOMES = Object.keys(PECAS);
  let grade, peca, proxima, saco, pontos, linhas, nivel, fim, pausado, timer, recorde = 0;
  try { recorde = Number(localStorage.getItem('mary-blocos')) || 0; } catch {}

  box.innerHTML = `<div class="bl-wrap"><canvas class="bl-tela" width="200" height="400" data-tela aria-label="Tabuleiro"></canvas>
    <aside class="bl-lado"><p>Próxima</p><canvas width="80" height="60" data-prox></canvas><p>Pontos<b data-pontos>0</b></p><p>Linhas<b data-linhas>0</b></p><p>Nível<b data-nivel>1</b></p><p>Recorde<b data-recorde>0</b></p>
    <button type="button" data-novo>Novo jogo</button><button type="button" data-pausa>Pausar</button></aside></div>
    <div class="bl-controles"><button type="button" data-k="esq" aria-label="Esquerda">◀</button><button type="button" data-k="gira" aria-label="Girar">⟳</button><button type="button" data-k="dir" aria-label="Direita">▶</button><button type="button" data-k="desce" aria-label="Descer">▼</button><button type="button" data-k="cai" aria-label="Derrubar">⤓</button></div>
    <p class="bl-dica">Setas movem e giram · espaço derruba · P pausa</p><p class="bl-msg" data-msg role="status"></p>`;
  const $ = s => box.querySelector(s), ctx = $('[data-tela]').getContext('2d'), cpx = $('[data-prox]').getContext('2d');

  const sortear = () => { if (!saco?.length) { saco = [...NOMES]; for (let i = saco.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [saco[i], saco[j]] = [saco[j], saco[i]]; } } return saco.pop(); };
  const criar = t => ({ t, b: PECAS[t].map(c => [...c]), x: 3, y: t === 'I' ? -1 : 0 });
  const cabe = (b, x, y) => b.every(([cx, cy]) => { const X = cx + x, Y = cy + y; return X >= 0 && X < C && Y < L && (Y < 0 || !grade[Y][X]); });
  function girar() {
    if (peca.t === 'O') return;
    const n = peca.t === 'I' ? 3 : 2, b = peca.b.map(([x, y]) => [n - y, x]);
    for (const dx of [0, -1, 1, -2, 2]) if (cabe(b, peca.x + dx, peca.y)) { peca.b = b; peca.x += dx; return; }
  }
  function fixar() {
    peca.b.forEach(([x, y]) => { if (y + peca.y < 0) fim = true; else grade[y + peca.y][x + peca.x] = peca.t; });
    let n = 0;
    for (let y = L - 1; y >= 0; y--) if (grade[y].every(Boolean)) { grade.splice(y, 1); grade.unshift(Array(C).fill(null)); n++; y++; }
    window.MarySons?.tocar(n ? 'linha' : 'encaixe');
    if (n) { linhas += n; pontos += [0, 100, 300, 500, 800][n] * nivel; nivel = 1 + Math.floor(linhas / 10); }
    peca = criar(proxima); proxima = sortear();
    if (!cabe(peca.b, peca.x, peca.y)) fim = true;
    if (fim) acabar(); else ritmo();
  }
  function acabar() {
    clearInterval(timer); window.MarySons?.tocar('derrota');
    if (pontos > recorde) { recorde = pontos; try { localStorage.setItem('mary-blocos', recorde); } catch {} $('[data-msg]').textContent = `Fim de jogo! Novo recorde: ${pontos} 💗`; }
    else $('[data-msg]').textContent = `Fim de jogo! ${pontos} pontos.`;
    desenhar();
  }
  function cair() { if (fim || pausado) return; if (cabe(peca.b, peca.x, peca.y + 1)) peca.y++; else fixar(); desenhar(); }
  const ritmo = () => { clearInterval(timer); timer = setInterval(cair, Math.max(90, 650 - (nivel - 1) * 55)); };
  function acao(k) {
    if (fim || pausado) return;
    if (k === 'esq' && cabe(peca.b, peca.x - 1, peca.y)) peca.x--;
    if (k === 'dir' && cabe(peca.b, peca.x + 1, peca.y)) peca.x++;
    if (k === 'gira') { girar(); window.MarySons?.tocar('tique'); }
    if (k === 'desce') { if (cabe(peca.b, peca.x, peca.y + 1)) { peca.y++; pontos++; } else return fixar(), desenhar(); }
    if (k === 'cai') { while (cabe(peca.b, peca.x, peca.y + 1)) { peca.y++; pontos += 2; } fixar(); }
    desenhar();
  }
  function quadrado(c, x, y, s, cor) {
    c.fillStyle = cor; c.fillRect(x * s, y * s, s, s);
    c.fillStyle = '#ffffff70'; c.fillRect(x * s, y * s, s, 3); c.fillRect(x * s, y * s, 3, s);
    c.fillStyle = '#00000030'; c.fillRect(x * s, y * s + s - 3, s, 3); c.fillRect(x * s + s - 3, y * s, 3, s);
  }
  function desenhar() {
    const s = 20;
    ctx.fillStyle = '#2b0a22'; ctx.fillRect(0, 0, 200, 400);
    ctx.strokeStyle = '#ffffff0d'; for (let x = 0; x <= C; x++) { ctx.beginPath(); ctx.moveTo(x * s, 0); ctx.lineTo(x * s, 400); ctx.stroke(); }
    grade.forEach((row, y) => row.forEach((t, x) => { if (t) quadrado(ctx, x, y, s, COR[t]); }));
    if (!fim) {
      let gy = peca.y; while (cabe(peca.b, peca.x, gy + 1)) gy++;
      ctx.strokeStyle = COR[peca.t]; peca.b.forEach(([x, y]) => { if (y + gy >= 0) ctx.strokeRect((x + peca.x) * s + 1.5, (y + gy) * s + 1.5, s - 3, s - 3); });
      peca.b.forEach(([x, y]) => { if (y + peca.y >= 0) quadrado(ctx, x + peca.x, y + peca.y, s, COR[peca.t]); });
    }
    if (pausado || fim) { ctx.fillStyle = '#000a'; ctx.fillRect(0, 170, 200, 60); ctx.fillStyle = '#ff7cc3'; ctx.font = 'bold 20px Tahoma'; ctx.textAlign = 'center'; ctx.fillText(fim ? 'FIM DE JOGO' : 'PAUSADO', 100, 207); }
    cpx.fillStyle = '#2b0a22'; cpx.fillRect(0, 0, 80, 60); PECAS[proxima].forEach(([x, y]) => quadrado(cpx, x + (proxima === 'I' ? 0 : .5), y + (proxima === 'I' ? .5 : 1), 16, COR[proxima]));
    $('[data-pontos]').textContent = pontos; $('[data-linhas]').textContent = linhas; $('[data-nivel]').textContent = nivel; $('[data-recorde]').textContent = recorde;
  }
  function novo() { grade = Array.from({ length: L }, () => Array(C).fill(null)); saco = []; peca = criar(sortear()); proxima = sortear(); pontos = 0; linhas = 0; nivel = 1; fim = false; pausado = false; $('[data-msg]').textContent = ''; $('[data-pausa]').textContent = 'Pausar'; ritmo(); desenhar(); }
  const pausar = v => { if (fim) return; pausado = v ?? !pausado; $('[data-pausa]').textContent = pausado ? 'Continuar' : 'Pausar'; desenhar(); };

  const TECLAS = { ArrowLeft: 'esq', a: 'esq', ArrowRight: 'dir', d: 'dir', ArrowUp: 'gira', w: 'gira', ArrowDown: 'desce', s: 'desce', ' ': 'cai' };
  document.addEventListener('keydown', e => {
    const win = box.closest('[data-xp-window]');
    if (!win || win.hidden || win.classList.contains('is-minimized')) return;
    if (e.target.closest?.('input,textarea,select')) return;
    if (e.key === 'p' || e.key === 'P') { pausar(); e.preventDefault(); return; }
    const k = TECLAS[e.key]; if (k) { e.preventDefault(); acao(k); }
  });
  box.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) acao(b.dataset.k); if (e.target.closest('[data-novo]')) novo(); if (e.target.closest('[data-pausa]')) pausar(); });
  // pausa sozinho quando a janela é fechada ou minimizada
  new MutationObserver(() => { const w = box.closest('[data-xp-window]'); if (w && (w.hidden || w.classList.contains('is-minimized'))) pausar(true); }).observe(box.closest('[data-xp-window]') || box, { attributes: true, attributeFilter: ['hidden', 'class'] });
  novo(); pausar(true);
})();
