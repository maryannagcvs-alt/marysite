// Cabine de webcam retrô (visual de câmera digital rosa): câmera só depois do clique e da autorização do navegador;
// funciona sem webcam (usar uma foto). Tudo é processado no aparelho. Nada é gravado nem enviado sozinho.
(function () {
  for (const h of ['/assets/apps/social.css', '/assets/apps/cabine.css']) if (!document.querySelector(`link[href^="${h}"]`)) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = h + '?v=2'; document.head.append(L); }
  const FILTROS = { normal: 'Normal', y2k: 'Y2K', filme: 'Filme', pb: 'P&B', sepia: 'Sépia', rosa: 'Rosa MA RY', vhs: 'VHS', webcam2005: 'Webcam 2005', pixel: 'Pixel', sonho: 'Sonho' };
  const MOLDURAS = {
    nenhuma: 'Nenhuma', adesivos: 'Adesivos brilhantes', 'tv-rosa': 'TV rosa', 'camera-rosa': 'Câmera rosa', digicam: 'Câmera digital', filmadora: 'Filmadora Y2K', memphis: 'Quadro memphis', polaroid: 'Polaroid', fotolog: 'Livro do Arraso (fotolog)',
    figurinha: 'Figurinha', fita: 'Fita adesiva', neon: 'Neon MA RY', revista: 'Capa de revista', celular: 'Celular flip', janela: 'Janela XP',
    webcam: 'Webcam 2005', pixel: 'Corações 8-bit', coracoes: 'Corações', glitter: 'Glitter', cd: 'Capa de CD', ticket: 'Ingresso de show', scrapbook: 'Scrapbook', perfil: 'Perfil 2004', chat: 'Janela de chat', vhs: 'Fita VHS', selo: 'Selo de carta', arcoiris: 'Arco-íris', estrelas: 'Noite de estrelas', bolhas: 'Bolhas de sabão', lacinhos: 'Lacinhos e pérolas', cupcake: 'Docinho',
  };
  const ADESIVOS = ['💗', '✨', '⭐', '😎', '🎀', '💾', '📼', '🦋', '👑', '🌸', '💋', '🔥', '💿', '📱', '🌈', '🍓'];
  const ZOOMS = [1, 1.5, 2];
  const IMGS = { adesivos: { src: '/assets/molduras/adesivos.webp', modo: 'preto' }, 'tv-rosa': { src: '/assets/molduras/tv-rosa.webp', modo: 'verde' }, 'camera-rosa': { src: '/assets/molduras/camera-rosa.webp', modo: 'verde' } };
  const prontas = {};
  function prepararMoldura(id) {
    if (prontas[id]) return prontas[id];
    return (prontas[id] = new Promise(ok => {
      const im = new Image();
      im.onload = () => {
        const max = 900, k = Math.min(1, max / Math.max(im.width, im.height)), W = Math.round(im.width * k), H = Math.round(im.height * k);
        const cvm = document.createElement('canvas'); cvm.width = W; cvm.height = H; const g = cvm.getContext('2d', { willReadFrequently: true });
        g.drawImage(im, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H), px = d.data;
        let x0 = W, y0 = H, x1 = 0, y1 = 0;
        if (IMGS[id].modo === 'verde') {
          for (let i = 0; i < px.length; i += 4) {
            const r = px[i], gg = px[i + 1], b = px[i + 2];
            const verde = gg - Math.max(r, b);
            if (gg > 90 && verde > 40) { px[i + 3] = 0; const p = i / 4, x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
            else if (verde > 12) { px[i + 3] = Math.max(0, 255 - verde * 5); px[i + 1] = Math.max(r, b); } // borda suave, sem reflexo verde
          }
        } else {
          // preto ligado ao centro vira transparente (detalhes escuros dentro dos adesivos ficam)
          const escuro = i => px[i] + px[i + 1] + px[i + 2] < 75;
          const visto = new Uint8Array(W * H), pilha = [((H / 2) | 0) * W + ((W / 2) | 0)];
          for (let x = 0; x < W; x++) pilha.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) pilha.push(y * W, y * W + W - 1); // também o preto que encosta nas bordas
          while (pilha.length) {
            const p = pilha.pop(); if (visto[p]) continue; visto[p] = 1;
            if (!escuro(p * 4)) continue;
            px[p * 4 + 3] = 0;
            const x = p % W, y = (p / W) | 0;
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            if (x > 0) pilha.push(p - 1); if (x < W - 1) pilha.push(p + 1); if (y > 0) pilha.push(p - W); if (y < H - 1) pilha.push(p + W);
          }
        }
        g.putImageData(d, 0, 0);
        ok({ canvas: cvm, W, H, area: IMGS[id].modo === 'verde' ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : [0, 0, W, H] });
      };
      im.onerror = () => ok(null);
      im.src = IMGS[id].src;
    }));
  }
  const molduraImg = {};
  Object.keys(IMGS).forEach(id => prepararMoldura(id).then(r => { molduraImg[id] = r; }));
  let stream = null;
  const parar = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
  const dataFoto = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')} ${String(d.getMonth() + 1).padStart(2, '0')} '${String(d.getFullYear()).slice(2)}`; };

  window.MaryAppsRegistro.cabine = {
    aoFechar: () => { parar(); return true; },
    montar(w, { evento }) {
      const c = w.corpo; c.className = 'os-win-corpo sc cb';
      c.innerHTML = `<div class="cb-camera">
          <div class="cb-alca" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
          <div class="cb-corpo">
            <div class="cb-visor">
              <canvas class="cb-tela" width="360" height="480" aria-label="Tela da câmera"></canvas>
              <div class="cb-hud" aria-hidden="true">
                <span class="cb-rec"><i></i>REC <b class="cb-tempo">00:00</b></span>
                <span class="cb-icones"><span>▮▮▮</span><span>HD</span><span>⚡OFF</span><span>⏱OFF</span></span>
                <span class="cb-painel"><span><small>FILTRO</small><b data-hud="filtro">Normal</b></span><span><small>MOLDURA</small><b data-hud="moldura">Nenhuma</b></span><span><small>ZOOM</small><b data-hud="zoom">1.0</b></span></span>
              </div>
              <div class="cb-contagem" aria-live="assertive"></div>
              <p class="cb-dica" aria-hidden="true">📷</p>
              <div class="cb-permissao" hidden role="dialog" aria-label="Permissão da câmera"><span aria-hidden="true">📷</span><b>Posso abrir a sua webcam?</b><small>Ela liga só agora, a imagem fica no seu aparelho e a câmera desliga quando você tirar a foto. Depois o navegador também vai pedir a sua autorização.</small><div><button type="button" class="os-btn" data-a="permitir">Sim, abrir a câmera</button><button type="button" class="sc-b2" data-a="negar">Agora não</button></div></div>
            </div>
            <span class="cb-marca" aria-hidden="true">MA RY cam</span>
            <div class="cb-controles">
              <button type="button" class="cb-redondo" data-a="camera" title="Ligar ou desligar a câmera" aria-label="Ligar ou desligar a câmera">📷</button>
              <div class="cb-anel">
                <button type="button" class="cb-seta cb-cima" data-a="disp" title="Mostrar ou esconder as informações da tela">DISP.</button>
                <button type="button" class="cb-seta cb-esq" data-a="filtro-" aria-label="Filtro anterior" title="Filtro anterior">◀</button>
                <button type="button" class="cb-disparo" data-a="foto" aria-label="Tirar foto" title="Tirar foto">💗</button>
                <button type="button" class="cb-seta cb-dir" data-a="filtro+" aria-label="Próximo filtro" title="Próximo filtro">▶</button>
                <button type="button" class="cb-seta cb-baixo" data-a="moldura+" aria-label="Próxima moldura" title="Próxima moldura">▼</button>
              </div>
              <div class="cb-direita">
                <button type="button" class="cb-redondo cb-peq" data-a="zoom" title="Zoom" aria-label="Mudar o zoom">🔍</button>
                <button type="button" class="cb-redondo cb-peq" data-a="tirinha" title="Tirinha com 4 fotos" aria-label="Tirinha com 4 fotos">🎞️</button>
                <span class="cb-miniatura" aria-label="Última foto"></span>
              </div>
            </div>
          </div>
        </div>
        <div class="cb-ops">
          <label>Filtro <select data-o="filtro">${Object.entries(FILTROS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
          <label>Moldura <select data-o="moldura">${Object.entries(MOLDURAS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
          <label>Formato <select data-o="formato"><option value="retrato">Retrato</option><option value="paisagem">Paisagem</option><option value="quadrado">Quadrado</option></select></label>
          <label class="sc-b2 sc-up">🖼️ Usar uma foto<input type="file" accept="image/png,image/jpeg,image/webp" hidden></label>
        </div>
        <div class="cb-galeria-tit"><b>Molduras</b></div>
        <div class="cb-galeria" role="listbox" aria-label="Molduras"></div>
        <div class="cb-ades" role="group" aria-label="Adesivos: escolha e clique na foto">${ADESIVOS.map(a => `<button type="button" data-ad="${a}">${a}</button>`).join('')}</div>
        <div class="sc-acoes"><button type="button" class="os-btn" data-a="baixar" disabled>💾 Baixar</button><button type="button" class="sc-b2" data-a="publicar" disabled>📤 Publicar no Livro do Arraso ou num desafio</button><button type="button" class="sc-b2" data-a="limpar" disabled>Limpar adesivos</button></div>
        <p class="sc-msg" role="status"></p>`;

      const v = document.createElement('video'); v.playsInline = true; v.muted = true;
      v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.className = 'cb-video-oculto';
      c.querySelector('.cb-visor').append(v);
      const cv = c.querySelector('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), msg = c.querySelector('.sc-msg'), cont = c.querySelector('.cb-contagem');
      const sel = k => c.querySelector(`[data-o="${k}"]`), op = k => sel(k).value, bt = a => c.querySelector(`[data-a="${a}"]`);
      let fonte = null, pronta = false, adesivo = null, adesivos = [], raf = 0, zoom = 0, inicioRec = 0, timer = 0;
      const hud = () => {
        c.querySelector('[data-hud=filtro]').textContent = FILTROS[op('filtro')];
        c.querySelector('[data-hud=moldura]').textContent = MOLDURAS[op('moldura')];
        c.querySelector('[data-hud=zoom]').textContent = ZOOMS[zoom].toFixed(1);
        c.querySelector('.cb-dica').hidden = Boolean(fonte);
        c.querySelector('.cb-camera').classList.toggle('is-gravando', Boolean(stream));
        c.querySelector('.cb-camera').classList.toggle('hud-na-foto', ['digicam', 'filmadora', 'webcam', 'janela', 'fotolog', 'revista', 'celular', 'adesivos', 'tv-rosa', 'camera-rosa'].includes(op('moldura')));
        ['baixar', 'publicar', 'limpar'].forEach(a => (bt(a).disabled = !pronta));
        bt('tirinha').disabled = !stream;
      };
      const tamanho = () => { const mi = molduraImg[op('moldura')]; if (mi) { const k = 480 / Math.max(mi.W, mi.H), W = Math.round(mi.W * k), H = Math.round(mi.H * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } return; } const f = op('formato'); const [W, H] = f === 'paisagem' ? [480, 360] : f === 'quadrado' ? [420, 420] : [360, 480]; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } };

      // ---------- filtros ----------
      function filtro(ctx, W, H) {
        const f = op('filtro');
        if (f === 'normal') return;
        if (f === 'pixel') { const t = document.createElement('canvas'); t.width = Math.ceil(W / 8); t.height = Math.ceil(H / 8); t.getContext('2d').drawImage(ctx.canvas, 0, 0, W, H, 0, 0, t.width, t.height); ctx.imageSmoothingEnabled = false; ctx.drawImage(t, 0, 0, t.width, t.height, 0, 0, W, H); ctx.imageSmoothingEnabled = true; return; }
        const im = ctx.getImageData(0, 0, W, H), d = im.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], gg = d[i + 1], b = d[i + 2], l = .3 * r + .59 * gg + .11 * b, ruido = (Math.random() - .5) * 18;
          if (f === 'pb') d[i] = d[i + 1] = d[i + 2] = l;
          else if (f === 'sepia') { d[i] = Math.min(255, l * 1.07 + 40); d[i + 1] = Math.min(255, l * .95 + 20); d[i + 2] = l * .8; }
          else if (f === 'rosa') { d[i] = Math.min(255, l * .8 + 90); d[i + 1] = l * .55 + 20; d[i + 2] = Math.min(255, l * .7 + 60); }
          else if (f === 'vhs') { const row = Math.floor(i / 4 / W); const k = row % 3 === 0 ? .82 : 1; d[i] = Math.min(255, r * k + 18); d[i + 1] = gg * k; d[i + 2] = Math.min(255, b * k + 12); }
          else if (f === 'webcam2005') { const q = 24; d[i] = Math.round(Math.min(255, r * 1.1 + 10) / q) * q; d[i + 1] = Math.round(Math.min(255, gg * 1.05 + 5) / q) * q; d[i + 2] = Math.round(b * .85 / q) * q; }
          else if (f === 'y2k') { d[i] = Math.min(255, r * .92 + 34 + ruido); d[i + 1] = Math.min(255, gg * .9 + 30 + ruido); d[i + 2] = Math.min(255, b * .78 + 24 + ruido); }
          else if (f === 'filme') { const s = l < 110 ? 1 : 0; d[i] = Math.min(255, r * 1.04 + 12 - s * 10 + ruido); d[i + 1] = Math.min(255, gg * 1.0 + 6 + ruido); d[i + 2] = Math.min(255, b * .9 + s * 22 + ruido); }
          else if (f === 'sonho') { d[i] = Math.min(255, r * .85 + 60); d[i + 1] = Math.min(255, gg * .8 + 45); d[i + 2] = Math.min(255, b * .85 + 70); }
        }
        ctx.putImageData(im, 0, 0);
        if (f === 'sonho' || f === 'y2k') { ctx.save(); ctx.globalAlpha = f === 'sonho' ? .25 : .12; ctx.filter = 'blur(6px)'; ctx.drawImage(ctx.canvas, 0, 0); ctx.restore(); }
      }

      // ---------- molduras ----------
      const texto = (ctx, t, x, y, { font = 'bold 16px Tahoma, sans-serif', cor = '#fff', borda, alinhar = 'left', base = 'alphabetic' } = {}) => { ctx.font = font; ctx.textAlign = alinhar; ctx.textBaseline = base; if (borda) { ctx.lineJoin = 'round'; ctx.lineWidth = borda[1]; ctx.strokeStyle = borda[0]; ctx.strokeText(t, x, y); } ctx.fillStyle = cor; ctx.fillText(t, x, y); };
      const emoji = (ctx, e, x, y, s) => texto(ctx, e, x, y, { font: `${s}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`, alinhar: 'center', base: 'middle' });
      const cantos = (ctx, x, y, w2, h2, l, cor, esp = 3) => { ctx.strokeStyle = cor; ctx.lineWidth = esp; ctx.beginPath(); [[x, y, 1, 1], [x + w2, y, -1, 1], [x, y + h2, 1, -1], [x + w2, y + h2, -1, -1]].forEach(([a, b, sx, sy]) => { ctx.moveTo(a, b + sy * l); ctx.lineTo(a, b); ctx.lineTo(a + sx * l, b); }); ctx.stroke(); };
      // moldura "por dentro": a foto encolhe para dentro de um quadro
      // margens na ordem [cima, direita, baixo, esquerda] (com 2 valores: [lados, cima/baixo])
      const encaixe = { memphis: [0.1, 0.12], polaroid: [0.045, 0.045, 0.17, 0.045], figurinha: [0.06], revista: [0.18, 0, 0, 0], celular: [0.2, 0.14, 0.16, 0.14], cd: [0.07], ticket: [0.06, 0.06, 0.22, 0.06], scrapbook: [0.09], perfil: [0.13, 0.05, 0.17, 0.05], chat: [0.1, 0.035, 0.16, 0.035], selo: [0.1], arcoiris: [0.055], estrelas: [0.08], lacinhos: [0.07], cupcake: [0.08, 0.08, 0.15, 0.08] };
      function area(W, H) {
        const mi = molduraImg[op('moldura')]; if (mi) { const k = W / mi.W; return mi.area.map(n => Math.round(n * k)); }
        const e = encaixe[op('moldura')]; if (!e) return [0, 0, W, H];
        const [t, r = t, b = t, l = r] = e.length === 2 ? [e[1], e[0], e[1], e[0]] : e;
        return [Math.round(W * l), Math.round(H * t), Math.round(W * (1 - l - r)), Math.round(H * (1 - t - b))];
      }
      function fundoMoldura(ctx, W, H) {
        const m = op('moldura');
        if (m === 'memphis') {
          ctx.fillStyle = '#f9c6d3'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          for (let x = 0; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        } else if (m === 'polaroid' || m === 'ticket') { ctx.fillStyle = '#fffdf6'; ctx.fillRect(0, 0, W, H); }
        else if (m === 'figurinha') { ctx.fillStyle = '#ffe3f1'; ctx.fillRect(0, 0, W, H); }
        else if (m === 'revista') { ctx.fillStyle = '#fb0790'; ctx.fillRect(0, 0, W, H); }
        else if (m === 'celular') { ctx.fillStyle = '#2b0a22'; ctx.fillRect(0, 0, W, H); }
        else if (m === 'scrapbook') { ctx.fillStyle = '#e9d5b3'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#d9bf95'; for (let i = 0; i < 260; i++) ctx.fillRect((i * 97) % W, (i * 53) % H, 2, 2); }
        else if (m === 'perfil') { ctx.fillStyle = '#e8eefc'; ctx.fillRect(0, 0, W, H); }
        else if (m === 'chat') { const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f2f6fd'); gr.addColorStop(1, '#d6e2f5'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
        else if (m === 'selo') {
          ctx.fillStyle = '#ffe3f1'; ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#fffaf0'; ctx.fillRect(8, 8, W - 16, H - 16);
          ctx.fillStyle = '#ffe3f1'; const r = 7; for (let a = 8; a <= W - 8; a += 18) { ctx.beginPath(); ctx.arc(a, 8, r, 0, 7); ctx.arc(a, H - 8, r, 0, 7); ctx.fill(); } for (let b = 8; b <= H - 8; b += 18) { ctx.beginPath(); ctx.arc(8, b, r, 0, 7); ctx.arc(W - 8, b, r, 0, 7); ctx.fill(); }
        }
        else if (m === 'arcoiris') { const gr = ctx.createLinearGradient(0, 0, W, H); ['#ff5fa8', '#ffb35c', '#ffe45c', '#7ee08a', '#6cc6ff', '#b07ce8'].forEach((c, i, l) => gr.addColorStop(i / (l.length - 1), c)); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
        else if (m === 'estrelas') { const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1d0b3a'); gr.addColorStop(1, '#5a1b6e'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
        else if (m === 'lacinhos') { ctx.fillStyle = '#ffd1ea'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#ffffff55'; for (let a = 0; a < W; a += 14) for (let b = 0; b < H; b += 14) if ((a + b) % 28 === 0) { ctx.beginPath(); ctx.arc(a, b, 3, 0, 7); ctx.fill(); } }
        else if (m === 'cupcake') { ctx.fillStyle = '#fff3e0'; ctx.fillRect(0, 0, W, H); for (let a = 0; a < W; a += 22) { ctx.fillStyle = ['#ff9ccf', '#a9dcf5', '#ffe45c', '#b8f2c9'][(a / 22) % 4]; ctx.fillRect(a, H * .87, 11, H * .13); } }
        else if (m === 'cd') { const gr = ctx.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#d9e8ff'); gr.addColorStop(.5, '#ffd1ea'); gr.addColorStop(1, '#e8fff3'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); }
      }
      function moldura(ctx, W, H, [x, y, w2, h2]) {
        const m = op('moldura'); ctx.save();
        if (molduraImg[m]) { ctx.drawImage(molduraImg[m].canvas, 0, 0, W, H); ctx.restore(); return; }
        if (m === 'digicam') {
          const tempo = stream ? (() => { const s = Math.floor((Date.now() - inicioRec) / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; })() : '00:01';
          ctx.fillStyle = '#ff2b4a'; ctx.beginPath(); ctx.arc(22, 24, 6, 0, 7); ctx.fill();
          texto(ctx, 'REC ' + tempo, 34, 30, { font: 'bold 17px "Courier New", monospace', borda: ['#0008', 3] });
          texto(ctx, '▮▮▮ HD', 14, 58, { font: 'bold 13px "Courier New", monospace', borda: ['#0008', 3] });
          cantos(ctx, 10, 10, W - 20, H - 20, 26, '#ffffffcc', 2);
          texto(ctx, dataFoto(), W - 16, H - 18, { font: 'bold 20px "Courier New", monospace', cor: '#ff9a3c', borda: ['#0006', 3], alinhar: 'right' });
        } else if (m === 'filmadora') {
          texto(ctx, '▶ PLAY', 16, 32, { font: 'bold 18px "Courier New", monospace', borda: ['#0008', 3] });
          cantos(ctx, W * .32, H * .28, W * .36, H * .26, 18, '#3cff5a', 3);
          ctx.save(); ctx.translate(W - 92, 44); ctx.fillStyle = '#1f6bff';
          texto(ctx, 'MA RY', 0, 0, { font: 'italic 900 30px "Arial Black", Arial, sans-serif', cor: '#1f6bff', alinhar: 'center' });
          ctx.beginPath(); ctx.ellipse(0, 16, 62, 11, 0, 0, 7); ctx.fill(); texto(ctx, 'V I D E O', 0, 21, { font: 'bold 12px Arial, sans-serif', alinhar: 'center' }); ctx.restore();
          texto(ctx, 'Y2K', 16, H - 66, { font: '900 44px "Arial Black", Arial, sans-serif', borda: ['#111', 7] });
          texto(ctx, 'STYLE', 16, H - 20, { font: '900 44px "Arial Black", Arial, sans-serif', borda: ['#111', 7] });
        } else if (m === 'memphis') {
          ctx.strokeStyle = '#3b2a7a'; ctx.lineWidth = 4; ctx.fillStyle = 'transparent';
          ctx.strokeStyle = '#a9dcf5'; ctx.lineWidth = 10; ctx.strokeRect(x - 7, y - 7, w2 + 14, h2 + 14);
          ctx.strokeStyle = '#3b2a7a'; ctx.lineWidth = 3; ctx.strokeRect(x - 13, y - 13, w2 + 26, h2 + 26); ctx.strokeRect(x - 1, y - 1, w2 + 2, h2 + 2);
          ['#d7b4f7', '#d7b4f7', '#d7b4f7'].forEach((cor, i) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.arc(x - 6 + 0, y + 20 + i * 12, 4, 0, 7); ctx.fill(); ctx.stroke(); });
          ctx.fillStyle = '#d7b4f7'; ctx.fillRect(x + w2 - 2, y + h2 - 60, 6, 50); ctx.strokeRect(x + w2 - 2, y + h2 - 60, 6, 50);
          const tri = (a, b, s, rot, cor) => { ctx.save(); ctx.translate(a, b); ctx.rotate(rot); ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s, s); ctx.lineTo(-s, s); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3b2a7a'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); };
          tri(26, 30, 22, -.4, '#b8f2c9'); tri(W - 30, 26, 20, .5, '#a9dcf5'); tri(W - 26, H - 40, 18, 2.4, '#b8f2c9'); tri(40, H - 30, 22, 2, '#a9dcf5'); tri(W * .5, H - 14, 14, .8, '#d7b4f7');
        } else if (m === 'polaroid') {
          texto(ctx, 'MA RY · ' + new Date().toLocaleDateString('pt-BR'), W / 2, H - H * .07, { font: '22px "Comic Sans MS", cursive', cor: '#3b0a2c', alinhar: 'center' });
        } else if (m === 'fotolog') {
          ctx.fillStyle = '#fb0790'; ctx.fillRect(0, 0, W, 30); texto(ctx, '📸 foto do dia · livro do arraso MA RY', 10, 21, { font: 'bold 15px Tahoma, sans-serif' });
          ctx.strokeStyle = '#fb0790'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, W - 8, H - 8);
        } else if (m === 'figurinha') {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 12; ctx.strokeRect(x - 4, y - 4, w2 + 8, h2 + 8); ctx.shadowColor = '#0003'; ctx.shadowBlur = 10;
          emoji(ctx, '⭐', x + w2 - 4, y + 4, 34); emoji(ctx, '💗', x + 6, y + h2 - 6, 30);
        } else if (m === 'fita') {
          const fita = (a, b, rot) => { ctx.save(); ctx.translate(a, b); ctx.rotate(rot); ctx.fillStyle = 'rgba(255,192,224,.85)'; ctx.fillRect(-46, -12, 92, 24); ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = -40; i < 46; i += 12) ctx.fillRect(i, -12, 4, 24); ctx.restore(); };
          fita(30, 22, -.6); fita(W - 30, 22, .6); fita(30, H - 22, .6); fita(W - 30, H - 22, -.6);
        } else if (m === 'neon') {
          ctx.shadowColor = '#ff3fb4'; ctx.shadowBlur = 18; ctx.strokeStyle = '#ff7fd0'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, W - 24, H - 24);
          texto(ctx, 'MA RY', W / 2, 52, { font: 'italic 900 38px "Comic Sans MS", cursive', cor: '#ffe0f5', alinhar: 'center' });
        } else if (m === 'revista') {
          texto(ctx, 'MA RY', W / 2, H * .13, { font: '900 52px Georgia, serif', alinhar: 'center' });
          texto(ctx, 'edição especial · caos & criatividade', W / 2, H * .155, { font: 'bold 12px Tahoma, sans-serif', alinhar: 'center', cor: '#ffe3f1' });
          texto(ctx, 'EXCLUSIVO:', 16, H - 60, { font: '900 18px "Arial Black", Arial, sans-serif', cor: '#feffc7', borda: ['#3b0a2c', 4] });
          texto(ctx, 'a foto do ano', 16, H - 34, { font: 'bold 22px Georgia, serif', borda: ['#3b0a2c', 4] });
        } else if (m === 'celular') {
          ctx.strokeStyle = '#ff7cc3'; ctx.lineWidth = 6; ctx.strokeRect(x - 6, y - 6, w2 + 12, h2 + 12);
          ctx.fillStyle = '#ff7cc3'; ctx.fillRect(W * .5 - 24, y - 26, 48, 6);
          texto(ctx, '▮▮▮  12:05  ✉', x + 4, y - 12, { font: 'bold 12px "Courier New", monospace', cor: '#ffd1ea' });
          texto(ctx, 'MENU         SALVAR', W / 2, y + h2 + 30, { font: 'bold 14px "Courier New", monospace', cor: '#ffd1ea', alinhar: 'center' });
          texto(ctx, 'MA RY', W / 2, H - 12, { font: 'bold 14px Tahoma, sans-serif', cor: '#ff7cc3', alinhar: 'center' });
        } else if (m === 'janela') {
          ctx.fillStyle = '#e4148a'; ctx.fillRect(0, 0, W, 28); texto(ctx, 'webcam.exe', 10, 19, { font: 'bold 14px Tahoma, sans-serif' });
          ctx.fillStyle = '#e2512f'; ctx.fillRect(W - 26, 4, 20, 20); texto(ctx, '×', W - 16, 19, { font: 'bold 15px Tahoma', alinhar: 'center' });
          ctx.strokeStyle = '#8f2b79'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W - 4, H - 4);
        } else if (m === 'webcam') {
          ctx.fillStyle = '#ece9d8'; ctx.fillRect(0, H - 34, W, 34); ctx.fillStyle = '#3cb043'; ctx.beginPath(); ctx.arc(16, H - 17, 6, 0, 7); ctx.fill();
          texto(ctx, 'Webcam conectada · 15 fps · 160×120', 28, H - 12, { font: '12px Tahoma, sans-serif', cor: '#222' });
          texto(ctx, 'Mary está vendo sua webcam', 10, 22, { font: 'bold 13px Tahoma, sans-serif', borda: ['#0008', 3] });
        } else if (m === 'pixel') {
          const P = ['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], s = 3;
          const coracao = (a, b) => P.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'x') { ctx.fillStyle = '#fb0790'; ctx.fillRect(a + i * s, b + j * s, s, s); } }));
          for (let a = 4; a < W - 20; a += 28) { coracao(a, 4); coracao(a, H - 22); } for (let b = 30; b < H - 30; b += 26) { coracao(4, b); coracao(W - 25, b); }
        } else if (m === 'coracoes') { for (let i = 0; i < W; i += 40) { emoji(ctx, '💗', i + 16, 18, 26); emoji(ctx, '💗', i + 30, H - 16, 26); } for (let j = 56; j < H - 30; j += 40) { emoji(ctx, '💗', 16, j, 26); emoji(ctx, '💗', W - 16, j, 26); } }
        else if (m === 'glitter') { for (let i = 0; i < 220; i++) { const a = Math.random() * W, b = Math.random() < .5 ? Math.random() * 30 : H - Math.random() * 30; ctx.fillStyle = ['#fff', '#ffd84d', '#ff9ccf'][i % 3]; ctx.fillRect(a, b, 2, 2); } ctx.strokeStyle = '#ff9ccf'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6); }
        else if (m === 'cd') {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w2, h2);
          texto(ctx, 'MA RY HITS 2005', x + 10, y + 30, { font: '900 22px "Arial Black", Arial, sans-serif', borda: ['#3b0a2c', 5] });
          texto(ctx, 'faixa 1: caos · faixa 2: criatividade', x + 10, y + h2 - 12, { font: 'bold 12px Tahoma, sans-serif', borda: ['#3b0a2c', 3] });
        } else if (m === 'scrapbook') {
          const fita = (a, b, rot, cor) => { ctx.save(); ctx.translate(a, b); ctx.rotate(rot); ctx.fillStyle = cor; ctx.fillRect(-40, -11, 80, 22); ctx.fillStyle = '#ffffff66'; for (let i = -36; i < 40; i += 10) ctx.fillRect(i, -11, 3, 22); ctx.restore(); };
          fita(x + 18, y + 4, -.5, 'rgba(255,156,207,.85)'); fita(x + w2 - 18, y + h2 - 4, -.5, 'rgba(169,220,245,.85)');
          texto(ctx, 'dear diary', W - 14, y - 6 > 30 ? y - 6 : 30, { font: 'italic bold 22px "Comic Sans MS", cursive', cor: '#b8007a', alinhar: 'right' });
          emoji(ctx, '⭐', 18, H - 18, 22); emoji(ctx, '🌸', W - 18, 22, 22); emoji(ctx, '✂️', 20, 24, 18); emoji(ctx, '💌', W - 20, H - 18, 22);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(x - 3, y - 3, w2 + 6, h2 + 6);
        } else if (m === 'perfil') {
          ctx.fillStyle = '#6d8fd6'; ctx.fillRect(0, 0, W, H * .1); texto(ctx, 'MA RY · meu perfil', 12, H * .07, { font: 'bold 16px Tahoma, sans-serif' });
          ctx.strokeStyle = '#9fb3e3'; ctx.lineWidth = 2; ctx.strokeRect(x - 2, y - 2, w2 + 4, h2 + 4);
          texto(ctx, 'fãs 💗 1.284   confiável 😊 ✔✔✔   legal 🧊 ✔✔✔', W / 2, y + h2 + 24, { font: 'bold 12px Tahoma, sans-serif', cor: '#2b4a8f', alinhar: 'center' });
          texto(ctx, '“sou de humanas, mas faço miçanga”', W / 2, y + h2 + 46, { font: 'italic 12px Tahoma, sans-serif', cor: '#5a6b8f', alinhar: 'center' });
        } else if (m === 'chat') {
          const gr = ctx.createLinearGradient(0, 0, 0, H * .08); gr.addColorStop(0, '#5f9ee6'); gr.addColorStop(1, '#2f6fc4'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H * .08);
          ctx.fillStyle = '#3cd04a'; ctx.beginPath(); ctx.arc(16, H * .04, 6, 0, 7); ctx.fill();
          texto(ctx, 'você · online agora', 28, H * .055, { font: 'bold 13px Tahoma, sans-serif' });
          ctx.strokeStyle = '#7d9dcc'; ctx.lineWidth = 2; ctx.strokeRect(x - 1, y - 1, w2 + 2, h2 + 2);
          ctx.fillStyle = '#fff'; ctx.fillRect(x, y + h2 + 10, w2, H - (y + h2 + 10) - 8); ctx.strokeRect(x, y + h2 + 10, w2, H - (y + h2 + 10) - 8);
          texto(ctx, 'digita uma mensagem… 😘', x + 8, y + h2 + 32, { font: '13px Tahoma, sans-serif', cor: '#8899b3' });
        } else if (m === 'vhs') {
          ctx.fillStyle = '#0000001f'; for (let b = 0; b < H; b += 3) ctx.fillRect(0, b, W, 1);
          texto(ctx, 'PLAY ▶', 18, 36, { font: 'bold 22px "Courier New", monospace', cor: '#fff', borda: ['#0008', 3] });
          texto(ctx, 'SP', W - 18, 36, { font: 'bold 22px "Courier New", monospace', cor: '#fff', borda: ['#0008', 3], alinhar: 'right' });
          texto(ctx, 'AM 12:00  ' + dataFoto(), 18, H - 20, { font: 'bold 18px "Courier New", monospace', cor: '#fff', borda: ['#0008', 3] });
          texto(ctx, '0:00:00', W - 18, H - 20, { font: 'bold 18px "Courier New", monospace', cor: '#fff', borda: ['#0008', 3], alinhar: 'right' });
        } else if (m === 'selo') {
          ctx.strokeStyle = '#e4148a'; ctx.lineWidth = 3; ctx.strokeRect(x - 2, y - 2, w2 + 4, h2 + 4);
          texto(ctx, 'CORREIO MA RY', x + 8, y + 22, { font: '900 16px Georgia, serif', cor: '#fff', borda: ['#b8007a', 4] });
          texto(ctx, 'R$ 0,50', x + w2 - 8, y + h2 - 10, { font: '900 20px Georgia, serif', cor: '#fff', borda: ['#b8007a', 4], alinhar: 'right' });
          ctx.save(); ctx.globalAlpha = .55; ctx.strokeStyle = '#3b0a2c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + w2 - 46, y + 46, 30, 0, 7); ctx.stroke();
          for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + w2 - 120, y + 30 + i * 9); ctx.bezierCurveTo(x + w2 - 100, y + 24 + i * 9, x + w2 - 90, y + 36 + i * 9, x + w2 - 70, y + 30 + i * 9); ctx.stroke(); }
          texto(ctx, dataFoto(), x + w2 - 46, y + 51, { font: 'bold 11px "Courier New", monospace', cor: '#3b0a2c', alinhar: 'center' }); ctx.restore();
        } else if (m === 'arcoiris') {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(x - 2, y - 2, w2 + 4, h2 + 4);
          emoji(ctx, '🌈', 26, 24, 28); emoji(ctx, '☁️', W - 26, H - 22, 28); emoji(ctx, '✨', W - 22, 22, 22);
        } else if (m === 'estrelas') {
          for (let i = 0; i < 90; i++) { const a = (i * 137) % W, b = (i * 71) % H; if (a > x - 4 && a < x + w2 + 4 && b > y - 4 && b < y + h2 + 4) continue; ctx.fillStyle = i % 5 ? '#fff' : '#ffd84d'; ctx.fillRect(a, b, i % 7 ? 2 : 3, i % 7 ? 2 : 3); }
          emoji(ctx, '🌙', W - 24, 24, 28); emoji(ctx, '⭐', 22, H - 20, 24); emoji(ctx, '✨', 24, 22, 20);
          ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 2; ctx.strokeRect(x - 3, y - 3, w2 + 6, h2 + 6);
        } else if (m === 'bolhas') {
          const bolha = (a, b, r) => { const gr = ctx.createRadialGradient(a - r * .35, b - r * .35, 1, a, b, r); gr.addColorStop(0, '#ffffffcc'); gr.addColorStop(.6, '#ffd1ea33'); gr.addColorStop(.9, '#a9dcf588'); gr.addColorStop(1, '#ffffffaa'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 1.5; ctx.stroke(); };
          [[.08, .1, 26], [.22, .05, 14], [.9, .12, 30], [.78, .06, 12], [.06, .5, 16], [.95, .45, 20], [.1, .9, 30], [.28, .95, 14], [.88, .9, 26], [.7, .96, 12]].forEach(([a, b, r]) => bolha(a * W, b * H, r));
        } else if (m === 'lacinhos') {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.strokeRect(x - 3, y - 3, w2 + 6, h2 + 6);
          ctx.fillStyle = '#fffaf5'; for (let a = x; a <= x + w2; a += 12) { ctx.beginPath(); ctx.arc(a, y - 9, 4, 0, 7); ctx.arc(a, y + h2 + 9, 4, 0, 7); ctx.fill(); }
          emoji(ctx, '🎀', x + 2, y + 2, 34); emoji(ctx, '🎀', x + w2 - 2, y + 2, 34); emoji(ctx, '🎀', W / 2, y + h2 + 6, 30);
        } else if (m === 'cupcake') {
          ctx.strokeStyle = '#ff7cc3'; ctx.lineWidth = 5; ctx.strokeRect(x - 3, y - 3, w2 + 6, h2 + 6);
          emoji(ctx, '🧁', 22, 24, 28); emoji(ctx, '🍓', W - 22, 24, 26); emoji(ctx, '🍬', W - 22, H * .8, 24); emoji(ctx, '🍩', 22, H * .8, 26);
          texto(ctx, 'docinho', W / 2, y - 8 > 26 ? y - 8 : 26, { font: 'italic bold 20px "Comic Sans MS", cursive', cor: '#e4148a', alinhar: 'center' });
        } else if (m === 'ticket') {
          ctx.setLineDash([6, 6]); ctx.strokeStyle = '#e4148a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, y + h2 + 12); ctx.lineTo(W - 10, y + h2 + 12); ctx.stroke(); ctx.setLineDash([]);
          texto(ctx, 'ADMIT ONE · MA RY TOUR', W / 2, y + h2 + 40, { font: '900 16px "Arial Black", Arial, sans-serif', cor: '#e4148a', alinhar: 'center' });
          texto(ctx, 'pista vip · ' + new Date().toLocaleDateString('pt-BR'), W / 2, y + h2 + 62, { font: 'bold 13px "Courier New", monospace', cor: '#3b0a2c', alinhar: 'center' });
        }
        ctx.restore();
      }
      function compor(src) {
        tamanho();
        const W = cv.width, H = cv.height;
        g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
        fundoMoldura(g, W, H);
        const [x, y, w2, h2] = area(W, H);
        // a foto (com zoom e espelhada se for a câmera ao vivo)
        const t = document.createElement('canvas'); t.width = w2; t.height = h2; const tg = t.getContext('2d', { willReadFrequently: true });
        const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height, k = Math.max(w2 / sw, h2 / sh) * ZOOMS[zoom];
        tg.save(); if (src === v) { tg.translate(w2, 0); tg.scale(-1, 1); }
        tg.drawImage(src, (w2 - sw * k) / 2, (h2 - sh * k) / 2, sw * k, sh * k); tg.restore();
        filtro(tg, w2, h2);
        g.drawImage(t, x, y);
        moldura(g, W, H, [x, y, w2, h2]);
        for (const a of adesivos) emoji(g, a.e, a.x * W, a.y * H, 42);
      }
      const loop = () => { if (!stream) return; compor(v); raf = requestAnimationFrame(loop); };
      const tickRec = () => { const s = Math.floor((Date.now() - inicioRec) / 1000); c.querySelector('.cb-tempo').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
      const desligar = () => { cancelAnimationFrame(raf); clearInterval(timer); parar(); hud(); };
      let consentiu = false;
      function ligar() {
        if (stream) { desligar(); return; }
        if (!consentiu) { const p = c.querySelector('.cb-permissao'); p.hidden = false; p.querySelector('[data-a=permitir]').focus(); return; }
        return abrirCamera();
      }
      async function abrirCamera() {
        if (!navigator.mediaDevices?.getUserMedia) { msg.textContent = 'Este navegador não liberou câmera. Use "Usar uma foto".'; return; }
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false });
          v.srcObject = stream; await v.play(); fonte = v; pronta = false; adesivos = []; inicioRec = Date.now(); clearInterval(timer); timer = setInterval(tickRec, 1000); msg.textContent = ''; hud(); loop();
        } catch (err) {
          stream = null; hud();
          const n = err?.name || '';
          msg.textContent = n === 'NotAllowedError' || n === 'SecurityError' ? '📷 A câmera está bloqueada neste navegador. Clique no cadeado ao lado do endereço do site, permita a câmera e tente de novo. Enquanto isso, dá para usar uma foto do aparelho.'
            : n === 'NotFoundError' || n === 'OverconstrainedError' ? '📷 Nenhuma webcam foi encontrada neste aparelho. Use uma foto do aparelho em "Usar uma foto".'
            : n === 'NotReadableError' || n === 'AbortError' ? '📷 A webcam está sendo usada por outro programa (videochamada, por exemplo). Feche o outro programa e tente de novo.'
            : '📷 Não deu para abrir a câmera agora. Tente de novo ou use uma foto do aparelho.';
        }
      }
      const contagem = async () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; for (const n of ['3', '2', '1']) { cont.textContent = n; await new Promise(r => setTimeout(r, 650)); } cont.textContent = ''; };
      const congelar = () => new Promise(ok => { const s = document.createElement('canvas'); s.width = v.videoWidth; s.height = v.videoHeight; const sg = s.getContext('2d'); sg.translate(s.width, 0); sg.scale(-1, 1); sg.drawImage(v, 0, 0); const img = new Image(); img.onload = () => ok(img); img.src = s.toDataURL('image/png'); });
      const miniatura = () => { const m = c.querySelector('.cb-miniatura'); m.style.backgroundImage = `url(${cv.toDataURL('image/jpeg', .6)})`; };
      async function foto() {
        if (!fonte) { msg.textContent = 'Ligue a câmera ou use uma foto primeiro. 📷'; return; }
        if (stream) { await contagem(); const img = await congelar(); desligar(); fonte = img; }
        compor(fonte); pronta = true; hud(); miniatura(); evento('foto_cabine'); galeria();
        c.querySelector('.cb-camera').classList.remove('is-flash'); void cv.offsetWidth; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) c.querySelector('.cb-camera').classList.add('is-flash');
      }
      async function tirinha() {
        if (!stream) return;
        const quadros = [];
        for (let i = 0; i < 4; i++) { await contagem(); quadros.push(await congelar()); msg.textContent = `Foto ${i + 1} de 4 ✔`; }
        desligar();
        // cada foto da tirinha sai com a moldura escolhida (a mesma que aparece na tela), e é isso que vai no download
        const fotos = quadros.map(q => { compor(q); const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').drawImage(cv, 0, 0); return t; });
        const tw = 260, th = Math.round(tw * fotos[0].height / fotos[0].width), passo = th + 12;
        const T = document.createElement('canvas'); T.width = 300; T.height = 20 + 4 * passo + 50; const tg = T.getContext('2d');
        tg.fillStyle = '#fff5fb'; tg.fillRect(0, 0, T.width, T.height);
        for (const [i, q] of fotos.entries()) tg.drawImage(q, 20, 20 + i * passo, tw, th);
        texto(tg, 'MA RY cam · ' + new Date().toLocaleDateString('pt-BR'), 150, T.height - 22, { font: 'bold 18px "Comic Sans MS", cursive', cor: '#e4148a', alinhar: 'center' });
        cv.width = T.width; cv.height = T.height; g.drawImage(T, 0, 0);
        const img = new Image(); img.onload = () => { fonte = null; pronta = true; hud(); miniatura(); }; img.src = T.toDataURL('image/png');
        msg.textContent = 'Tirinha pronta! 🎞️'; evento('foto_cabine');
      }
      const modelo = (() => { const t = document.createElement('canvas'); t.width = 300; t.height = 400; const tg = t.getContext('2d'); const gr = tg.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, '#cfe9ff'); gr.addColorStop(1, '#ffc9e4'); tg.fillStyle = gr; tg.fillRect(0, 0, 300, 400); tg.font = '150px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.fillText('😊', 150, 210); return t; })();
      function galeria() {
        const box = c.querySelector('.cb-galeria'), s0 = sel('moldura'), atual = s0.value, base = fonte && fonte !== v ? fonte : modelo;
        const salvos = adesivos; adesivos = [];
        box.innerHTML = '';
        for (const [k, nome] of Object.entries(MOLDURAS)) {
          s0.value = k; compor(base);
          const b = document.createElement('button'); b.type = 'button'; b.className = 'cb-mold'; b.dataset.mold = k; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(k === atual)); b.title = nome;
          const t = document.createElement('canvas'); t.width = 72; t.height = Math.round(72 * cv.height / cv.width); t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
          const sm = document.createElement('small'); sm.textContent = nome;
          b.append(t, sm); box.append(b);
        }
        s0.value = atual; adesivos = salvos;
        if (fonte && fonte !== v) compor(fonte); else if (!stream) { g.fillStyle = '#1a0a14'; g.fillRect(0, 0, cv.width, cv.height); }
      }
      c.querySelector('.cb-galeria').addEventListener('click', e => { const b = e.target.closest('[data-mold]'); if (!b) return; const s0 = sel('moldura'); s0.value = b.dataset.mold; s0.dispatchEvent(new Event('change', { bubbles: true })); c.querySelectorAll('.cb-mold').forEach(x => x.setAttribute('aria-selected', String(x === b))); });
      const marcarGaleria = () => c.querySelectorAll('.cb-mold').forEach(x => x.setAttribute('aria-selected', String(x.dataset.mold === op('moldura'))));
      const ciclar = (k, passo) => { const s = sel(k), n = s.options.length; s.selectedIndex = (s.selectedIndex + passo + n) % n; s.dispatchEvent(new Event('change', { bubbles: true })); };

      c.addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
        if (a === 'camera') ligar();
        else if (a === 'permitir') { consentiu = true; c.querySelector('.cb-permissao').hidden = true; abrirCamera(); }
        else if (a === 'negar') { c.querySelector('.cb-permissao').hidden = true; msg.textContent = 'Tudo bem! Você pode usar uma foto do aparelho em "Usar uma foto". 🖼️'; }
        else if (a === 'foto') foto();
        else if (a === 'tirinha') tirinha();
        else if (a === 'filtro-') ciclar('filtro', -1);
        else if (a === 'filtro+') ciclar('filtro', 1);
        else if (a === 'moldura+') ciclar('moldura', 1);
        else if (a === 'zoom') { zoom = (zoom + 1) % ZOOMS.length; hud(); if (fonte && !stream) compor(fonte); }
        else if (a === 'disp') c.querySelector('.cb-camera').classList.toggle('sem-hud');
        else if (a === 'limpar') { adesivos = []; if (fonte && !stream) compor(fonte); }
        else if (a === 'baixar') cv.toBlob(b => { const u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'cabine-ma-ry-os.png'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); }, 'image/png');
        else if (a === 'publicar') cv.toBlob(b => MaryApps.publicar(b, 'cabine'), 'image/png');
      });
      c.addEventListener('change', e => {
        if (e.target.type === 'file') {
          const f = e.target.files[0]; e.target.value = ''; if (!f) return;
          if (f.size > 15 * 1024 * 1024) { msg.textContent = 'Foto grande demais (máx. 15 MB).'; return; }
          desligar();
          const img = new Image(), u = URL.createObjectURL(f);
          img.onload = () => { fonte = img; adesivos = []; compor(img); pronta = true; hud(); miniatura(); URL.revokeObjectURL(u); evento('foto_cabine'); galeria(); };
          img.onerror = () => { msg.textContent = 'Não deu para abrir essa foto.'; URL.revokeObjectURL(u); };
          img.src = u; return;
        }
        if (e.target.dataset.o) { hud(); marcarGaleria(); if (e.target.dataset.o === 'formato') galeria(); if (fonte && !stream) { compor(fonte); if (pronta) miniatura(); } }
      });
      c.querySelector('.cb-ades').addEventListener('click', e => { const b = e.target.closest('[data-ad]'); if (!b) return; adesivo = b.dataset.ad; c.querySelectorAll('[data-ad]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); msg.textContent = 'Agora clique na foto para colar o adesivo.'; });
      cv.addEventListener('click', e => { if (!adesivo || !fonte) return; const r = cv.getBoundingClientRect(); adesivos.push({ e: adesivo, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); if (!stream) { compor(fonte); pronta = true; hud(); miniatura(); } msg.textContent = ''; });
      // tela inicial
      tamanho(); g.fillStyle = '#1a0a14'; g.fillRect(0, 0, cv.width, cv.height); hud(); galeria();
      Promise.all(Object.keys(IMGS).map(prepararMoldura)).then(() => { if (c.isConnected) galeria(); });
    },
  };
})();
