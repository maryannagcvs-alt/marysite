// Protetores de tela clássicos do MA RY OS: canos, logo quicando, estrelas e labirinto.
// Abre só por escolha (Visualizar) ou por ociosidade, se a pessoa ligar. Qualquer movimento, tecla ou toque fecha.
(function () {
  const TIPOS = { canos: 'Canos 3D', logo: 'Logo quicando', estrelas: 'Estrelas', labirinto: 'Labirinto' };
  const ler = () => { try { return JSON.parse(localStorage.getItem('mary-protetor') || '{}'); } catch { return {}; } };
  const gravar = c => { try { localStorage.setItem('mary-protetor', JSON.stringify(c)); } catch {} };
  const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ativo = null;

  function iniciar(tipo) {
    if (ativo) return;
    const cv = document.createElement('canvas'); cv.className = 'os-protetor'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Protetor de tela: ' + (TIPOS[tipo] || '') + '. Mexa o mouse ou aperte uma tecla para sair.');
    Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100vw', height: '100dvh', zIndex: '390000', background: '#000', cursor: 'none' });
    document.body.append(cv);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const ajustar = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    ajustar(); addEventListener('resize', ajustar);
    const g = cv.getContext('2d');
    const anim = (ANIM[tipo] || ANIM.estrelas)(g, cv);
    let raf = 0, t0 = performance.now();
    const passo = t => { anim(t - t0); if (!reduz()) raf = requestAnimationFrame(passo); };
    raf = requestAnimationFrame(passo);
    const inicio = Date.now(); let mx = null, my = null;
    const sair = e => {
      if (Date.now() - inicio < 600) return;
      if (e.type === 'pointermove') { if (mx === null) { mx = e.clientX; my = e.clientY; return; } if (Math.hypot(e.clientX - mx, e.clientY - my) < 12) return; }
      cancelAnimationFrame(raf); cv.remove(); removeEventListener('resize', ajustar);
      ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => removeEventListener(ev, sair, true));
      ativo = null;
    };
    ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, sair, { capture: true, passive: true }));
    ativo = tipo;
  }

  const ANIM = {
    estrelas(g, cv) {
      const N = 260, est = Array.from({ length: N }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }));
      return dt => {
        const w = cv.width, h = cv.height; g.fillStyle = 'rgba(0,0,10,.45)'; g.fillRect(0, 0, w, h);
        for (const s of est) {
          s.z -= reduz() ? 0 : .006; if (s.z <= .01) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 1; }
          const x = w / 2 + s.x / s.z * w / 2, y = h / 2 + s.y / s.z * h / 2, r = (1 - s.z) * 3;
          g.fillStyle = s.z < .3 ? '#ffd1ea' : '#fff'; g.fillRect(x, y, r, r);
        }
      };
    },
    logo(g, cv) {
      const img = new Image(); img.src = '/assets/ma-ry-logo-transparente.png';
      let x = 50, y = 50, vx = 2.2, vy = 1.8, hue = 0;
      return () => {
        const w = cv.width, h = cv.height, lw = Math.min(360, w * .4), lh = lw / 3;
        g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
        if (reduz()) { x = (w - lw) / 2; y = (h - lh) / 2; }
        else { x += vx * 2; y += vy * 2; if (x <= 0 || x + lw >= w) { vx *= -1; hue = (hue + 67) % 360; } if (y <= 0 || y + lh >= h) { vy *= -1; hue = (hue + 67) % 360; } x = Math.max(0, Math.min(w - lw, x)); y = Math.max(0, Math.min(h - lh, y)); }
        if (img.complete) { g.filter = `hue-rotate(${hue}deg) saturate(1.4)`; g.drawImage(img, x, y, lw, lh); g.filter = 'none'; }
      };
    },
    canos(g, cv) {
      const C = 34; let canos = [], quadros = 0;
      const CORES = ['#e4148a', '#ff9ccf', '#8a4fd1', '#2e63c9', '#14a37f', '#ffd84d'];
      const novo = () => ({ x: Math.floor(Math.random() * cv.width / C), y: Math.floor(Math.random() * cv.height / C), dir: Math.floor(Math.random() * 4), cor: CORES[Math.floor(Math.random() * CORES.length)], vida: 60 + Math.random() * 120 });
      g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
      const seg = (x1, y1, x2, y2, cor) => {
        const grd = x1 === x2 ? g.createLinearGradient(x1 - C / 3, 0, x1 + C / 3, 0) : g.createLinearGradient(0, y1 - C / 3, 0, y1 + C / 3);
        grd.addColorStop(0, '#000'); grd.addColorStop(.45, cor); grd.addColorStop(.55, '#fff'); grd.addColorStop(1, '#000');
        g.strokeStyle = grd; g.lineWidth = C * .55; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      };
      return () => {
        if (reduz()) return;
        if (++quadros % 3) return;
        if (canos.length < 3) canos.push(novo());
        for (const p of canos) {
          if (Math.random() < .2) p.dir = (p.dir + (Math.random() < .5 ? 1 : 3)) % 4;
          const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][p.dir];
          const x1 = p.x * C + C / 2, y1 = p.y * C + C / 2; p.x += dx; p.y += dy;
          if (p.x < 0 || p.y < 0 || p.x * C > cv.width || p.y * C > cv.height) { p.vida = 0; continue; }
          seg(x1, y1, p.x * C + C / 2, p.y * C + C / 2, p.cor);
          if (p.ult !== undefined && p.ult !== p.dir) { g.fillStyle = p.cor; g.beginPath(); g.arc(x1, y1, C * .34, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.45)"; g.beginPath(); g.arc(x1 - 3, y1 - 3, C * .1, 0, 7); g.fill(); }
          p.ult = p.dir;
          p.vida--;
        }
        canos = canos.filter(p => p.vida > 0);
        if (quadros > 3000) { quadros = 0; g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height); }
      };
    },
    labirinto(g, cv) {
      const C = 28; let cols, lins, paredes, caminho, idx, visto;
      const gerar = () => {
        cols = Math.floor(cv.width / C); lins = Math.floor(cv.height / C);
        paredes = Array.from({ length: cols * lins }, () => [true, true, true, true]); visto = new Set();
        const pilha = [0], vis = new Set([0]);
        while (pilha.length) {
          const a = pilha[pilha.length - 1], ax = a % cols, ay = Math.floor(a / cols);
          const viz = [[0, -1, 0, 2], [1, 0, 1, 3], [0, 1, 2, 0], [-1, 0, 3, 1]].map(([dx, dy, pa, pb]) => [ax + dx, ay + dy, pa, pb]).filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < lins && !vis.has(y * cols + x));
          if (!viz.length) { pilha.pop(); continue; }
          const [x, y, pa, pb] = viz[Math.floor(Math.random() * viz.length)], b = y * cols + x;
          paredes[a][pa] = false; paredes[b][pb] = false; vis.add(b); pilha.push(b);
        }
        // caminho do canto ao canto (busca em largura)
        const fim = cols * lins - 1, ant = new Map([[0, -1]]), fila = [0];
        while (fila.length) { const a = fila.shift(); if (a === fim) break; const ax = a % cols, ay = Math.floor(a / cols); [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]].forEach(([dx, dy, p]) => { const b = (ay + dy) * cols + ax + dx; if (!paredes[a][p] && !ant.has(b)) { ant.set(b, a); fila.push(b); } }); }
        caminho = []; for (let a = fim; a !== -1; a = ant.get(a)) caminho.unshift(a); idx = 0;
      };
      gerar();
      let q = 0;
      return () => {
        g.fillStyle = '#12001a'; g.fillRect(0, 0, cv.width, cv.height);
        g.strokeStyle = '#e4148a'; g.lineWidth = 2;
        for (let i = 0; i < paredes.length; i++) { const x = (i % cols) * C, y = Math.floor(i / cols) * C, p = paredes[i]; g.beginPath(); if (p[0]) { g.moveTo(x, y); g.lineTo(x + C, y); } if (p[1]) { g.moveTo(x + C, y); g.lineTo(x + C, y + C); } if (p[2]) { g.moveTo(x, y + C); g.lineTo(x + C, y + C); } if (p[3]) { g.moveTo(x, y); g.lineTo(x, y + C); } g.stroke(); }
        g.fillStyle = 'rgba(255,209,234,.35)';
        for (let i = 0; i < idx; i++) { const a = caminho[i]; g.fillRect((a % cols) * C + 8, Math.floor(a / cols) * C + 8, C - 16, C - 16); }
        const a = caminho[Math.min(idx, caminho.length - 1)];
        g.font = `${C - 6}px "Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💗', (a % cols) * C + C / 2, Math.floor(a / cols) * C + C / 2);
        if (reduz()) return;
        if (++q % 6 === 0) { idx++; if (idx > caminho.length + 30) gerar(); }
      };
    },
  };

  window.MaryProtetor = { iniciar, ativo: () => ativo };
  window.MaryAppsRegistro.protetor = {
    montar(w, { el }) {
      const cfg = ler();
      const c = w.corpo; c.classList.add('os-prot');
      c.innerHTML = `<div class="os-prot-tela" aria-hidden="true"><div></div></div>
        <label>Protetor de tela <select data-p="tipo">${Object.entries(TIPOS).map(([k, n]) => `<option value="${k}"${(cfg.tipo || 'estrelas') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>Ligar sozinho depois de <select data-p="minutos">${[[0, 'Nunca (só quando eu pedir)'], [1, '1 minuto parado'], [3, '3 minutos parado'], [5, '5 minutos parado'], [10, '10 minutos parado']].map(([v, n]) => `<option value="${v}"${Number(cfg.minutos || 0) === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <button type="button" class="os-btn">Visualizar</button>`;
      const atualizar = () => {
        const n = { tipo: c.querySelector('[data-p=tipo]').value, minutos: Number(c.querySelector('[data-p=minutos]').value) }; gravar(n);
      };
      c.addEventListener('change', atualizar); atualizar();
      c.querySelector('.os-btn').addEventListener('click', () => iniciar(c.querySelector('[data-p=tipo]').value));
      void el;
    },
  };
})();
