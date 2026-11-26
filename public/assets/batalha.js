// Batalha Naval da MA RY: você contra o computador, tabuleiros 10×10.
(function batalhaNaval() {
  const box = document.getElementById('jogo-batalha');
  if (!box) return;
  const N = 10, FROTA = [['Porta-aviões', 5], ['Encouraçado', 4], ['Cruzador', 3], ['Submarino', 3], ['Destróier', 2]];
  const LET = 'ABCDEFGHIJ';
  let eu, ele, fase, vez, alvos, msg;

  box.innerHTML = `<div class="bn-barra"><button type="button" data-novo>Novo jogo</button><button type="button" data-embaralhar>Reposicionar meus navios</button><span data-msg role="status"></span></div>
    <div class="bn-campos"><figure><figcaption>Seu mar</figcaption><div class="bn-grade" data-eu></div><small data-frota-eu></small></figure>
    <figure><figcaption>Mar do computador · clique para atirar</figcaption><div class="bn-grade bn-alvo" data-ele></div><small data-frota-ele></small></figure></div>`;
  const $ = s => box.querySelector(s);

  function posicionar() {
    const t = { navio: Array(N * N).fill(-1), tiro: Array(N * N).fill(false), vida: FROTA.map(([, n]) => n) };
    FROTA.forEach(([, tam], id) => {
      for (;;) {
        const h = Math.random() < .5, l = Math.floor(Math.random() * (h ? N : N - tam + 1)), c = Math.floor(Math.random() * (h ? N - tam + 1 : N));
        const casas = Array.from({ length: tam }, (_, k) => (l + (h ? 0 : k)) * N + c + (h ? k : 0));
        // não deixa navios encostados (nem na diagonal)
        const livre = casas.every(i => { const a = Math.floor(i / N), b = i % N; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { const p = a + x, q = b + y; if (p >= 0 && p < N && q >= 0 && q < N && t.navio[p * N + q] !== -1) return false; } return true; });
        if (livre) { casas.forEach(i => { t.navio[i] = id; }); break; }
      }
    });
    return t;
  }
  function novo() { eu = posicionar(); ele = posicionar(); fase = 'jogo'; vez = 'eu'; alvos = []; msg = 'Sua vez! Escolha uma casa no mar do computador.'; desenhar(); }

  const afundou = (t, id) => t.vida[id] === 0;
  function grade(t, mostrar) {
    let h = '<span></span>' + [...Array(N)].map((_, c) => `<span class="bn-rot">${c + 1}</span>`).join('');
    for (let l = 0; l < N; l++) {
      h += `<span class="bn-rot">${LET[l]}</span>`;
      for (let c = 0; c < N; c++) {
        const i = l * N + c, id = t.navio[i], tiro = t.tiro[i];
        const cls = ['bn-casa', mostrar && id >= 0 ? 'is-navio' : '', tiro && id >= 0 ? 'is-acerto' : '', tiro && id < 0 ? 'is-agua' : '', tiro && id >= 0 && afundou(t, id) ? 'is-afundado' : ''].join(' ');
        h += mostrar ? `<span class="${cls}"></span>` : `<button type="button" class="${cls}" data-i="${i}" ${tiro || fase !== 'jogo' ? 'disabled' : ''} aria-label="${LET[l]}${c + 1}"></button>`;
      }
    }
    return h + '<div class="bn-frota" aria-hidden="true">' + naviosSvg(t, mostrar ? 'todos' : 'afundados') + '</div>'; // no mar do computador, o navio só aparece depois de afundado
  }
  // ---------- navios ilustrados (rosa, estilo ilustração plana): um desenho por tipo, cobrindo as casas do navio ----------
  // Desenho horizontal num quadro de (tamanho×100) por 100; na vertical, o mesmo desenho girado.
  const COR = { casco: '#f5309e', borda: '#a4086b', conves: '#ffb3da', claro: '#ffd1ea', detalhe: '#b03d9f', janela: '#feffc7', faixa: '#5d2147' };
  const ondas = L => { let p = ''; for (let x = 8; x < L - 8; x += 16) p += `<path d="M${x} 90 q4 -5 8 0 q4 5 8 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`; return p; };
  const casco = (L, topo = 54) => `<path d="M6 ${topo} L${L - 4} ${topo - 4} L${L - 24} 82 L20 82 Z" fill="${COR.casco}" stroke="${COR.borda}" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 76 L${L - 20} 76 L${L - 24} 82 L20 82 Z" fill="${COR.faixa}"/>`;
  const janelas = (x0, x1, y) => { let s = ''; for (let x = x0; x < x1; x += 12) s += `<rect x="${x}" y="${y}" width="6" height="4" rx="1" fill="${COR.janela}"/>`; return s; };
  function desenhoNavio(tipo, L) {
    let s = '';
    if (tipo === 0) { // porta-aviões: convés comprido, torre de comando e aviõezinhos
      s += casco(L, 56) + `<rect x="4" y="44" width="${L - 10}" height="12" rx="3" fill="${COR.conves}" stroke="${COR.borda}" stroke-width="2"/>`;
      s += `<line x1="20" y1="50" x2="${L - 30}" y2="50" stroke="#fff" stroke-width="2" stroke-dasharray="10 8"/>`;
      const ix = L * .66; s += `<rect x="${ix}" y="18" width="40" height="26" rx="3" fill="${COR.claro}" stroke="${COR.borda}" stroke-width="2"/>${janelas(ix + 6, ix + 36, 26)}<line x1="${ix + 20}" y1="18" x2="${ix + 20}" y2="2" stroke="${COR.detalhe}" stroke-width="3"/><circle cx="${ix + 20}" cy="4" r="4" fill="${COR.detalhe}"/>`;
      for (let x = 30; x < L * .6; x += 46) s += `<path d="M${x} 44 l18 -4 l4 -8 l4 8 l10 2 l-10 2 l-4 6 l-4 -6 Z" fill="${COR.detalhe}"/>`;
    } else if (tipo === 1) { // encouraçado: superestrutura em degraus e duas torres de canhão
      s += casco(L) + `<rect x="${L * .3}" y="32" width="${L * .34}" height="20" rx="3" fill="${COR.claro}" stroke="${COR.borda}" stroke-width="2"/><rect x="${L * .38}" y="16" width="${L * .18}" height="18" rx="3" fill="${COR.conves}" stroke="${COR.borda}" stroke-width="2"/>${janelas(L * .32, L * .62, 40)}`;
      s += `<line x1="${L * .47}" y1="16" x2="${L * .47}" y2="0" stroke="${COR.detalhe}" stroke-width="3"/><line x1="${L * .42}" y1="6" x2="${L * .52}" y2="6" stroke="${COR.detalhe}" stroke-width="3"/>`;
      for (const tx of [L * .14, L * .78]) s += `<rect x="${tx - 14}" y="38" width="28" height="14" rx="6" fill="${COR.conves}" stroke="${COR.borda}" stroke-width="2"/><rect x="${tx + (tx > L / 2 ? 10 : -34)}" y="41" width="24" height="4" rx="2" fill="${COR.detalhe}"/>`;
    } else if (tipo === 2) { // cruzador: cabine e mastro treliçado com radar
      s += casco(L) + `<rect x="${L * .25}" y="30" width="${L * .42}" height="22" rx="4" fill="${COR.claro}" stroke="${COR.borda}" stroke-width="2"/>${janelas(L * .28, L * .64, 37)}`;
      s += `<path d="M${L * .45} 30 L${L * .5} 4 L${L * .55} 30" fill="none" stroke="${COR.detalhe}" stroke-width="3"/><path d="M${L * .47} 20 L${L * .53} 12 M${L * .53} 20 L${L * .47} 12" stroke="${COR.detalhe}" stroke-width="2"/><rect x="${L * .44}" y="2" width="${L * .12}" height="5" rx="2" fill="${COR.detalhe}"/>`;
      s += `<rect x="${L * .76}" y="42" width="22" height="10" rx="4" fill="${COR.conves}" stroke="${COR.borda}" stroke-width="2"/><rect x="${L * .76 + 18}" y="44" width="18" height="4" rx="2" fill="${COR.detalhe}"/>`;
    } else if (tipo === 3) { // submarino: corpo arredondado e torre
      s += `<rect x="8" y="48" width="${L - 16}" height="30" rx="15" fill="${COR.casco}" stroke="${COR.borda}" stroke-width="2.5"/><rect x="14" y="64" width="${L - 28}" height="6" rx="3" fill="${COR.faixa}" opacity=".7"/>`;
      s += `<path d="M${L * .38} 48 L${L * .42} 24 L${L * .6} 24 L${L * .64} 48 Z" fill="${COR.conves}" stroke="${COR.borda}" stroke-width="2"/><rect x="${L * .45}" y="30" width="8" height="5" rx="1" fill="${COR.janela}"/><line x1="${L * .54}" y1="24" x2="${L * .54}" y2="10" stroke="${COR.detalhe}" stroke-width="3"/>`;
      s += `<path d="M10 56 L0 46 L0 80 L10 70 Z" fill="${COR.detalhe}"/>`;
      for (let x = 30; x < L - 30; x += 30) s += `<circle cx="${x}" cy="56" r="3" fill="${COR.janela}"/>`;
    } else { // destróier: lancha rápida com cabine e radar
      s += casco(L, 58) + `<path d="M${L * .2} 56 L${L * .28} 34 L${L * .62} 34 L${L * .7} 56 Z" fill="${COR.claro}" stroke="${COR.borda}" stroke-width="2"/>${janelas(L * .3, L * .6, 42)}<line x1="${L * .45}" y1="34" x2="${L * .45}" y2="16" stroke="${COR.detalhe}" stroke-width="3"/><ellipse cx="${L * .45}" cy="16" rx="12" ry="4" fill="${COR.detalhe}"/>`;
    }
    return s + ondas(L);
  }
  function naviosSvg(t, so) {
    let h = '';
    FROTA.forEach(([nome, tam], id) => {
      if (so === 'afundados' && !afundou(t, id)) return;
      const casas = t.navio.map((v, i) => (v === id ? i : -1)).filter(i => i >= 0); if (!casas.length) return;
      const ini = casas[0], l = Math.floor(ini / N), c = ini % N, horiz = casas.length < 2 || casas[1] === ini + 1, L = tam * 100;
      const vb = horiz ? `0 8 ${L} 88` : `4 0 88 ${L}`, g = horiz ? '' : ' transform="translate(100,0) rotate(90)"';
      const area = horiz ? `grid-row:${l + 2};grid-column:${c + 2} / span ${tam}` : `grid-row:${l + 2} / span ${tam};grid-column:${c + 2}`;
      h += `<i class="bn-navio${afundou(t, id) ? ' is-afundado' : ''}" style="${area}" aria-hidden="true"><svg viewBox="${vb}" preserveAspectRatio="none"><g${g}>${desenhoNavio(id, L)}</g></svg></i>`;
    });
    return h;
  }
  const frota = t => FROTA.map(([nome], id) => `<span class="${afundou(t, id) ? 'is-fora' : ''}">${nome}</span>`).join(' · ');
  function desenhar() {
    $('[data-eu]').innerHTML = grade(eu, true); $('[data-ele]').innerHTML = grade(ele, false);
    $('[data-frota-eu]').innerHTML = frota(eu); $('[data-frota-ele]').innerHTML = frota(ele);
    $('[data-msg]').textContent = msg;
    $('[data-embaralhar]').disabled = eu.tiro.some(Boolean);
  }
  function atirar(t, i) {
    t.tiro[i] = true; const id = t.navio[i];
    if (id < 0) return 'agua';
    t.vida[id]--; return afundou(t, id) ? 'afundou' : 'acerto';
  }
  const fim = t => t.vida.every(v => v === 0);

  // Computador: atira ao acaso (em xadrez) até acertar; depois caça em volta do acerto.
  function jogadaDele() {
    let i;
    while (alvos.length && eu.tiro[alvos[0]]) alvos.shift();
    if (alvos.length) i = alvos.shift();
    else { const livres = eu.tiro.map((x, k) => !x && ((Math.floor(k / N) + k) % 2 === 0) ? k : -1).filter(k => k >= 0); const todas = eu.tiro.map((x, k) => x ? -1 : k).filter(k => k >= 0); const pool = livres.length ? livres : todas; i = pool[Math.floor(Math.random() * pool.length)]; }
    const r = atirar(eu, i), pos = LET[Math.floor(i / N)] + (i % N + 1);
    if (r === 'acerto') { const l = Math.floor(i / N), c = i % N; [[l - 1, c], [l + 1, c], [l, c - 1], [l, c + 1]].forEach(([a, b]) => { if (a >= 0 && a < N && b >= 0 && b < N && !eu.tiro[a * N + b]) alvos.unshift(a * N + b); }); }
    if (r === 'afundou') alvos = [];
    window.MarySons?.tocar(r === 'agua' ? 'agua' : 'explosao');
    msg = r === 'agua' ? `O computador atirou em ${pos}: água. Sua vez!` : r === 'acerto' ? `O computador acertou ${pos}! Sua vez.` : `O computador afundou seu ${FROTA[eu.navio[i]][0]} (${pos}).`;
    if (fim(eu)) { fase = 'fim'; setTimeout(() => window.MarySons?.tocar('derrota'), 500); msg = 'O computador venceu desta vez. Bora revanche? 💪'; }
    vez = 'eu'; desenhar();
  }
  box.addEventListener('click', e => {
    if (e.target.closest('[data-novo]')) return novo();
    if (e.target.closest('[data-embaralhar]')) { if (!eu.tiro.some(Boolean)) { eu = posicionar(); desenhar(); } return; }
    const b = e.target.closest('[data-ele] [data-i]'); if (!b || fase !== 'jogo' || vez !== 'eu') return;
    const i = +b.dataset.i; if (ele.tiro[i]) return;
    const r = atirar(ele, i), pos = LET[Math.floor(i / N)] + (i % N + 1);
    window.MarySons?.tocar(r === 'agua' ? 'agua' : 'explosao');
    msg = r === 'agua' ? `${pos}: água!` : r === 'acerto' ? `${pos}: acertou! 🔥` : `Você afundou o ${FROTA[ele.navio[i]][0]}! 💥`;
    if (fim(ele)) { fase = 'fim'; setTimeout(() => window.MarySons?.tocar('vitoria'), 500); msg = 'Você venceu a batalha! 💗🏆'; desenhar(); return; }
    vez = 'ele'; desenhar();
    setTimeout(jogadaDele, 650);
  });
  novo();
})();
