// Campo Minado da MA RY: jogo de campo minado original para a área de trabalho.
// Clique abre a casa; botão direito (ou toque longo) marca com coração.
(function campoMinado() {
  const box = document.getElementById('jogo-campo');
  if (!box) return;
  const NIVEIS = { facil: [9, 9, 10], medio: [16, 16, 40], dificil: [16, 30, 99] };
  let nivel = 'facil', L, C, M, campo, abertas, marcadas, fim, inicio, timer, primeira;
  const recorde = n => { try { return Number(localStorage.getItem('mary-campo-' + n)) || 0; } catch { return 0; } };
  const salvarRecorde = (n, t) => { try { localStorage.setItem('mary-campo-' + n, t); } catch {} };

  box.innerHTML = `<div class="cm-menu"><label>Nível <select data-nivel><option value="facil">Iniciante (9×9 · 10)</option><option value="medio">Intermediário (16×16 · 40)</option><option value="dificil">Avançado (16×30 · 99)</option></select></label><button type="button" class="cm-modo" data-modo aria-pressed="false" title="No celular: toque para alternar entre abrir e marcar">⛏️ Abrir</button></div>
    <p class="cm-recordes" data-recordes></p>
    <div class="cm-painel"><output data-restam>010</output><button type="button" class="cm-cara" data-novo aria-label="Novo jogo"></button><output data-tempo>000</output></div>
    <div class="cm-area"><div class="cm-grade" data-grade role="grid" aria-label="Campo minado"></div><div class="cm-fim" data-fim hidden role="status"></div></div><p class="cm-dica">Clique para abrir · botão direito, toque longo, tecla F ou o botão ⛏️/♥ para marcar · clique num número para abrir os vizinhos</p>`;
  const $ = s => box.querySelector(s);
  const grade = $('[data-grade]'), cara = $('[data-novo]');
  const pad = n => String(Math.max(-99, Math.min(999, n))).padStart(3, '0');

  function novo() {
    [L, C, M] = NIVEIS[nivel];
    campo = Array(L * C).fill(0); abertas = new Set(); marcadas = new Set(); fim = false; primeira = true;
    clearInterval(timer); inicio = 0; $('[data-tempo]').value = '000';
    cara.dataset.estado = 'ok';
    grade.style.gridTemplateColumns = `repeat(${C}, var(--cm-casa))`;
    grade.innerHTML = campo.map((_, i) => `<button type="button" class="cm-casa" data-i="${i}" aria-label="Casa fechada"></button>`).join('');
    $('[data-fim]').hidden = true; grade.classList.remove('is-ganhou', 'is-perdeu');
    mostrarRecordes();
    atualizar();
  }
  const viz = i => { const l = Math.floor(i / C), c = i % C, out = []; for (let dl = -1; dl <= 1; dl++) for (let dc = -1; dc <= 1; dc++) { if (!dl && !dc) continue; const a = l + dl, b = c + dc; if (a >= 0 && a < L && b >= 0 && b < C) out.push(a * C + b); } return out; };
  const NOME = { facil: 'Iniciante', medio: 'Intermediário', dificil: 'Avançado' };
  function mostrarRecordes(novoNivel) {
    $('[data-recordes]').innerHTML = '🏆 Recordes: ' + Object.keys(NIVEIS).map(n => { const r = recorde(n); return `<span class="${n === nivel ? 'is-atual' : ''}${n === novoNivel ? ' is-novo' : ''}">${NOME[n]} ${r ? r + 's' : '—'}</span>`; }).join(' · ');
  }
  function telaFim(ganhou, texto) {
    const fimEl = $('[data-fim]');
    fimEl.innerHTML = `<b>${ganhou ? '💗 Você venceu!' : '💔 Coração partido!'}</b><span>${texto}</span><button type="button" data-de-novo>Jogar de novo</button>`;
    fimEl.hidden = false; grade.classList.add(ganhou ? 'is-ganhou' : 'is-perdeu');
    fimEl.querySelector('[data-de-novo]').addEventListener('click', novo);
    setTimeout(() => fimEl.querySelector('[data-de-novo]')?.focus(), 50);
  }
  function plantar(seguro) {
    const proibidas = new Set([seguro, ...viz(seguro)]);
    let n = 0;
    while (n < M) { const i = Math.floor(Math.random() * L * C); if (campo[i] === -1 || proibidas.has(i)) continue; campo[i] = -1; n++; }
    campo.forEach((v, i) => { if (v !== -1) campo[i] = viz(i).filter(j => campo[j] === -1).length; });
  }
  function abrir(i) {
    if (fim || abertas.has(i) || marcadas.has(i)) return;
    if (campo[i] !== -1 || primeira) window.MarySons?.tocar('clique');
    if (primeira) { plantar(i); primeira = false; inicio = Date.now(); timer = setInterval(() => { $('[data-tempo]').value = pad(Math.floor((Date.now() - inicio) / 1000)); }, 500); }
    if (campo[i] === -1) return perder(i);
    const fila = [i];
    while (fila.length) { const k = fila.pop(); if (abertas.has(k) || marcadas.has(k)) continue; abertas.add(k); if (campo[k] === 0) fila.push(...viz(k)); }
    if (abertas.size === L * C - M) ganhar();
    atualizar();
  }
  function acorde(i) { // clicar num número já aberto abre os vizinhos quando os corações batem
    if (!abertas.has(i) || campo[i] < 1) return;
    const v = viz(i); if (v.filter(j => marcadas.has(j)).length === campo[i]) v.forEach(abrir);
  }
  function marcar(i) { if (fim || abertas.has(i)) return; window.MarySons?.tocar('tecla'); marcadas.has(i) ? marcadas.delete(i) : marcadas.add(i); atualizar(); }
  function perder(i) { fim = true; clearInterval(timer); window.MarySons?.tocar('explosao'); setTimeout(() => window.MarySons?.tocar('derrota'), 700); cara.dataset.estado = 'perdeu'; campo.forEach((v, k) => { if (v === -1) abertas.add(k); }); atualizar(i); setTimeout(() => telaFim(false, 'Achou uma mina. Respira, toma uma água e tenta de novo.'), 700); }
  function ganhar() {
    fim = true; clearInterval(timer); cara.dataset.estado = 'ganhou'; window.MarySons?.tocar('vitoria');
    const t = Math.floor((Date.now() - inicio) / 1000), r = recorde(nivel);
    campo.forEach((v, k) => { if (v === -1) marcadas.add(k); });
    const bateu = !r || t < r;
    window.MaryApps?.pontuar?.('campo', { facil: 10, medio: 25, dificil: 40 }[nivel]); // pontos MA RY por vitória
    if (bateu) salvarRecorde(nivel, t);
    mostrarRecordes(bateu ? nivel : null);
    setTimeout(() => telaFim(true, `Nível ${NOME[nivel]} em ${t}s.${bateu ? ' Novo recorde! 🏆' : r ? ` Seu recorde é ${r}s.` : ''}`), 300);
  }
  function atualizar(explodiu) {
    $('[data-restam]').value = pad(M - marcadas.size);
    grade.querySelectorAll('.cm-casa').forEach(b => {
      const i = +b.dataset.i, aberta = abertas.has(i), v = campo[i];
      b.className = 'cm-casa' + (aberta ? ' is-aberta' : '') + (aberta && v > 0 ? ' n' + v : '') + (aberta && v === -1 ? ' is-mina' : '') + (i === explodiu ? ' is-explodiu' : '') + (!aberta && marcadas.has(i) ? ' is-marcada' : '') + (fim && marcadas.has(i) && v !== -1 ? ' is-errada' : '');
      b.textContent = aberta && v > 0 ? v : '';
      b.setAttribute('aria-label', aberta ? (v === -1 ? 'Mina' : v ? v + ' minas por perto' : 'Vazia') : marcadas.has(i) ? 'Marcada' : 'Casa fechada');
    });
  }

  let toque = null, longo = false;
  grade.addEventListener('pointerdown', e => {
    const b = e.target.closest('.cm-casa'); if (!b) return;
    if (!fim && e.button === 0) cara.dataset.estado = 'tenso';
    if (e.pointerType !== 'mouse') { longo = false; toque = setTimeout(() => { longo = true; marcar(+b.dataset.i); navigator.vibrate?.(30); }, 450); }
  });
  const soltar = () => { clearTimeout(toque); if (!fim) cara.dataset.estado = 'ok'; };
  grade.addEventListener('pointerup', soltar); grade.addEventListener('pointerleave', soltar);
  let modoMarcar = false;
  const btnModo = $('[data-modo]');
  btnModo.addEventListener('click', () => { modoMarcar = !modoMarcar; btnModo.setAttribute('aria-pressed', String(modoMarcar)); btnModo.textContent = modoMarcar ? '♥ Marcar' : '⛏️ Abrir'; });
  grade.addEventListener('click', e => { const b = e.target.closest('.cm-casa'); if (!b) return; if (longo) { longo = false; return; } const i = +b.dataset.i; if (modoMarcar && !abertas.has(i)) return marcar(i); abertas.has(i) ? acorde(i) : abrir(i); });
  grade.addEventListener('keydown', e => { const b = e.target.closest('.cm-casa'); if (!b) return; if (e.key === 'f' || e.key === 'F') { e.preventDefault(); marcar(+b.dataset.i); } });
  grade.addEventListener('contextmenu', e => { const b = e.target.closest('.cm-casa'); if (!b) return; e.preventDefault(); marcar(+b.dataset.i); });
  cara.addEventListener('click', novo);
  $('[data-nivel]').addEventListener('change', e => { nivel = e.target.value; box.closest('[data-xp-window]')?.classList.toggle('cm-largo', nivel === 'dificil'); novo(); });
  novo();
})();

// Submenu "Jogos" do menu Iniciar (abre ao passar o mouse ou clicar, como no XP).
(function submenuJogos() {
  const btn = document.querySelector('.xp-jogos-btn'), sub = document.getElementById('xp-jogos-sub');
  if (!btn || !sub) return;
  const abrir = v => { sub.hidden = !v; btn.setAttribute('aria-expanded', String(v)); };
  btn.addEventListener('click', e => { e.stopPropagation(); abrir(sub.hidden); });
  const wrap = btn.parentElement;
  if (matchMedia('(hover: hover)').matches) { wrap.addEventListener('mouseenter', () => abrir(true)); wrap.addEventListener('mouseleave', () => abrir(false)); }
  sub.addEventListener('click', () => abrir(false));
  new MutationObserver(() => { if (document.getElementById('xp-start-menu')?.hidden) abrir(false); }).observe(document.getElementById('xp-start-menu'), { attributes: true, attributeFilter: ['hidden'] });
})();
