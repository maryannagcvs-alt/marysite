// Paint MA RY: desenho no navegador (nada é enviado). Salvar baixa um PNG; "Usar no meme" manda para o Criador de memes.
(function () {
  const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/paint.css?v=1'; document.head.append(L);
  // stickers pré-carregados (desenhos próprios da MA RY), na categoria "Stickers MA RY" do carimbo
  if (!window.MaryStickers && !document.querySelector('script[src^="/assets/apps/paint-stickers.js"]')) { const s = document.createElement('script'); s.src = '/assets/apps/paint-stickers.js?v=1'; document.head.append(s); }
  const STK = 'Stickers MA RY';
  const stickerDe = v => String(v).startsWith('stk:') && (window.MaryStickers || []).find(s => s.id === v.slice(4));
  const W = 640, H = 400;
  const CORES = ['#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4', '#e4148a', '#ff5fae', '#3b0a2c', '#ffd1ea',
    '#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7', '#f8c5e1', '#fb0790', '#8a4fd1', '#14a37f'];
  const FERR = [['lapis', '✏️', 'Lápis'], ['pincel', '🖌️', 'Pincel'], ['spray', '💨', 'Spray'], ['borracha', '🧽', 'Borracha'], ['balde', '🪣', 'Balde de tinta'], ['conta', '💧', 'Conta-gotas'],
    ['linha', '📏', 'Linha'], ['ret', '▭', 'Retângulo'], ['elipse', '◯', 'Elipse'], ['texto', '🔤', 'Texto'], ['carimbo', '⭐', 'Carimbo']];
  const EMOJIS = {
    'Favoritos MA RY': ['💗', '✨', '⭐', '💾', '📼', '🎀', '😎', '🌸', '🦋', '💿', '📟', '🖱️'],
    'Fofos': ['💖', '💘', '💝', '💕', '💞', '💓', '💌', '💋', '🌷', '🌹', '🌺', '🌈', '☁️', '🍓', '🍒', '🧁', '🍭', '🍬', '🍰', '🍩', '🧸', '🎠', '🫧', '🪩'],
    'Carinhas': ['😀', '😂', '🤣', '😍', '🥰', '😘', '🤩', '🥺', '😭', '😡', '🤯', '😱', '🤔', '🙄', '😴', '🤪', '😜', '😇', '🤠', '🥳', '😏', '🫠', '👻', '💀', '👽', '🤖', '💩', '🙈'],
    'Anos 2000': ['📀', '📠', '☎️', '📞', '📱', '🖥️', '💻', '⌨️', '📺', '📻', '🎮', '🕹️', '📷', '📸', '🎧', '🎤', '🛼', '💅', '👛', '👜', '🕶️', '💄', '👠', '🧃', '🍿', '🎞️'],
    'Gestos e coisas': ['👍', '👎', '👏', '🙌', '🤘', '✌️', '🤞', '👋', '💪', '🫶', '👑', '💎', '💍', '🔥', '⚡', '💥', '💣', '🎉', '🎊', '🎈', '🎁', '🏆', '🎯', '📌', '📎', '✏️', '🖌️', '🎨'],
    'Bichos e natureza': ['🐱', '🐶', '🐰', '🐻', '🐼', '🐨', '🦄', '🐸', '🐵', '🐧', '🐣', '🦊', '🐝', '🐞', '🌻', '🌼', '🍀', '🌙', '☀️', '🌊', '🌵', '🍄', '🌴', '❄️'],
    'Símbolos': ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '✔️', '❌', '❓', '❗', '💯', '♻️', '⚠️', '🚫', '🆒', '🆕', '🆗', '🔝', '➡️', '⬅️', '⬆️', '⬇️', '♀️', '♂️', '☮️', '☯️'],
  };
  const CARIMBOS = EMOJIS['Favoritos MA RY'];
  // fontes básicas do Windows (Comic Sans é a padrão); o site não baixa fontes de fora
  const FONTES = [
    ['Comic Sans MS', '"Comic Sans MS", "Comic Neue", "Chalkboard SE", cursive'], ['Arial', 'Arial, Helvetica, sans-serif'], ['Arial Black', '"Arial Black", Arial, sans-serif'],
    ['Courier New', '"Courier New", Courier, monospace'], ['Georgia', 'Georgia, serif'], ['Impact', 'Impact, "Arial Black", sans-serif'], ['Tahoma', 'Tahoma, Verdana, sans-serif'],
    ['Times New Roman', '"Times New Roman", Times, serif'], ['Trebuchet MS', '"Trebuchet MS", Tahoma, sans-serif'], ['Verdana', 'Verdana, Tahoma, sans-serif'],
  ];
  let alterado = false;

  window.MaryAppsRegistro.paint = {
    temAlteracao: () => alterado,
    // Pergunta dentro da própria janela (alguns navegadores bloqueiam o confirm() e a janela nunca fechava).
    aoFechar: w => {
      if (!alterado) return true;
      if (w?.querySelector('.pt-sair')) return false;
      const caixa = document.createElement('div'); caixa.className = 'pt-sair'; caixa.setAttribute('role', 'alertdialog'); caixa.setAttribute('aria-label', 'Fechar o Paint');
      caixa.innerHTML = `<div class="pt-sair-box"><p><b>Fechar o Paint?</b><br>Seu desenho ainda não foi salvo.</p>
        <div class="pt-sair-bts"><button type="button" data-s="salvar" class="pt-forte">💾 Salvar e fechar</button><button type="button" data-s="sair">Fechar sem salvar</button><button type="button" data-s="voltar">Voltar</button></div></div>`;
      w.corpo.append(caixa); caixa.querySelector('[data-s="voltar"]').focus();
      caixa.addEventListener('click', e => {
        const b = e.target.closest('[data-s]'); if (!b) return;
        if (b.dataset.s === 'voltar') { caixa.remove(); return; }
        if (b.dataset.s === 'salvar') w.corpo.querySelector('[data-a="salvar"]')?.click();
        alterado = false; caixa.remove(); w.fechar();
      });
      caixa.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); caixa.remove(); } });
      return false;
    },
    montar(w, { evento, abrir, el }) {
      const c = w.corpo; c.classList.add('pt');
      c.innerHTML = `<div class="pt-menu">
          <button type="button" data-a="novo">Novo</button><label class="pt-abrir">Abrir imagem…<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden></label>
          <button type="button" data-a="desfazer" title="Ctrl+Z">↶ Desfazer</button><button type="button" data-a="refazer" title="Ctrl+Y">↷ Refazer</button>
          <button type="button" data-a="salvar" class="pt-forte">💾 Salvar PNG</button><button type="button" data-a="meme">😂 Usar no meme</button><button type="button" data-a="publicar">📤 Publicar</button></div>
        <div class="pt-meio"><div class="pt-ferr" role="toolbar" aria-label="Ferramentas"></div>
          <div class="pt-area"><div class="pt-telas"><canvas class="pt-c" width="${W}" height="${H}" aria-label="Área de desenho"></canvas><canvas class="pt-pre" width="${W}" height="${H}" aria-hidden="true"></canvas></div></div></div>
        <div class="pt-opcoes"><label>Espessura <select data-o="esp"><option value="1">1</option><option value="3" selected>3</option><option value="6">6</option><option value="12">12</option><option value="24">24</option></select></label>
          <label class="pt-op-forma"><input type="checkbox" data-o="cheio"> Preencher forma</label>
          <label class="pt-op-texto">Texto <input data-o="texto" maxlength="60" value="MA RY"></label>
          <label class="pt-op-texto">Fonte <select data-o="familia">${FONTES.map(([n, st], i) => `<option value="${i}" style="font-family:${st === 'pixel' ? 'monospace' : st.replace(/"/g, "'")}">${n}</option>`).join('')}</select></label>
          <label class="pt-op-texto">Tamanho <select data-o="fonte">${[12, 16, 20, 28, 36, 44, 56, 72, 96, 120].map(n => `<option${n === 28 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <span class="pt-op-estilo" role="group" aria-label="Estilo do texto"><label title="Negrito"><input type="checkbox" data-o="negrito" checked><b>N</b></label><label title="Itálico"><input type="checkbox" data-o="italico"><i>I</i></label><label title="Sublinhado"><input type="checkbox" data-o="sublinhado"><u>S</u></label><label title="Contorno na cor 2"><input type="checkbox" data-o="contorno">Contorno</label><label title="Sombra"><input type="checkbox" data-o="sombra">Sombra</label></span>
          <label class="pt-op-cat">Emojis <select data-o="categoria">${Object.keys(EMOJIS).flatMap((k, i) => i === 0 ? [k, STK] : [k]).map(k => `<option>${k}</option>`).join('')}</select></label><span class="pt-op-carimbo" role="group" aria-label="Carimbos">${CARIMBOS.map((s, i) => `<button type="button" data-car="${s}"${i ? '' : ' aria-pressed="true"'}>${s}</button>`).join('')}</span></div>
        <div class="pt-rodape"><div class="pt-atuais" title="Cor 1 (clique esquerdo) e cor 2 (clique direito)"><i class="pt-c1"></i><i class="pt-c2"></i></div>
          <div class="pt-paleta" role="group" aria-label="Cores">${CORES.map(c => `<button type="button" style="background:${c}" data-cor="${c}" aria-label="Cor ${c}"></button>`).join('')}</div>
          <label class="pt-outra" title="Outra cor"><input type="color" value="#e4148a" aria-label="Outra cor"></label><span class="pt-pos" aria-live="off"></span></div>`;
      const tela = c.querySelector('.pt-c'), pre = c.querySelector('.pt-pre');
      const g = tela.getContext('2d', { willReadFrequently: true }), gp = pre.getContext('2d');
      const op = k => c.querySelector(`[data-o="${k}"]`);
      let ferr = 'pincel', cor1 = '#e4148a', cor2 = '#ffffff', carimbo = CARIMBOS[0];
      const hist = [], futuro = [];
      const limpar = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); };
      limpar();
      const guardar = () => { hist.push(g.getImageData(0, 0, W, H)); if (hist.length > 30) hist.shift(); futuro.length = 0; };
      const pintarAtuais = () => { c.querySelector('.pt-c1').style.background = cor1; c.querySelector('.pt-c2').style.background = cor2; };
      pintarAtuais();

      // ferramentas
      const barra = c.querySelector('.pt-ferr');
      for (const [id, ico, nome] of FERR) { const b = el('button', '', ico); b.type = 'button'; b.dataset.f = id; b.title = nome; b.setAttribute('aria-label', nome); if (id === ferr) b.setAttribute('aria-pressed', 'true'); barra.append(b); }
      const escolher = id => { ferr = id; barra.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === id))); c.dataset.ferr = id; };
      escolher(ferr);
      barra.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) escolher(b.dataset.f); });
      op('categoria').addEventListener('change', () => {
        const grade = c.querySelector('.pt-op-carimbo');
        grade.classList.toggle('pt-stickers', op('categoria').value === STK);
        if (op('categoria').value === STK) {
          const lista = (window.MaryStickers || []).filter(s2 => !s2.carregando);
          if (window.MaryStickers?.some(s2 => s2.carregando)) window.MaryStickersPronto?.then(() => { if (op('categoria').value === STK) op('categoria').dispatchEvent(new Event('change')); });
          grade.innerHTML = lista.length ? lista.map(s2 => `<button type="button" data-car="stk:${s2.id}" title="${s2.nome}" aria-label="Sticker: ${s2.nome}" aria-pressed="${'stk:' + s2.id === carimbo}"><img src="${s2.src}" alt=""></button>`).join('') : '<small>Carregando stickers…</small>';
          if (!lista.length) setTimeout(() => op('categoria').dispatchEvent(new Event('change')), 400);
          return;
        }
        grade.innerHTML = EMOJIS[op('categoria').value].map(s2 => `<button type="button" data-car="${s2}" aria-pressed="${s2 === carimbo}">${s2}</button>`).join('');
      });
      c.querySelector('.pt-op-carimbo').addEventListener('click', e => { const b = e.target.closest('[data-car]'); if (!b) return; carimbo = b.dataset.car; c.querySelectorAll('[data-car]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); escolher('carimbo'); });
      const paleta = c.querySelector('.pt-paleta');
      paleta.addEventListener('click', e => { const b = e.target.closest('[data-cor]'); if (b) { cor1 = b.dataset.cor; pintarAtuais(); } });
      paleta.addEventListener('contextmenu', e => { const b = e.target.closest('[data-cor]'); if (b) { e.preventDefault(); cor2 = b.dataset.cor; pintarAtuais(); } });
      c.querySelector('.pt-outra input').addEventListener('input', e => { cor1 = e.target.value; pintarAtuais(); });

      // coordenadas na escala do canvas
      const pos = e => { const r = tela.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * W / r.width), Math.round((e.clientY - r.top) * H / r.height)]; };
      const hex = (r, gg, b) => '#' + [r, gg, b].map(v => v.toString(16).padStart(2, '0')).join('');
      function balde(x, y, cor) {
        const img = g.getImageData(0, 0, W, H), d = img.data, i0 = (y * W + x) * 4;
        const alvo = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
        const nv = [parseInt(cor.slice(1, 3), 16), parseInt(cor.slice(3, 5), 16), parseInt(cor.slice(5, 7), 16), 255];
        if (alvo.every((v, k) => v === nv[k])) return;
        const igual = i => Math.abs(d[i] - alvo[0]) + Math.abs(d[i + 1] - alvo[1]) + Math.abs(d[i + 2] - alvo[2]) + Math.abs(d[i + 3] - alvo[3]) < 24;
        const pilha = [[x, y]];
        while (pilha.length) {
          let [px, py] = pilha.pop(); let i = (py * W + px) * 4;
          while (px >= 0 && igual(i)) { px--; i -= 4; }
          px++; i += 4; let cima = false, baixo = false;
          while (px < W && igual(i)) {
            d[i] = nv[0]; d[i + 1] = nv[1]; d[i + 2] = nv[2]; d[i + 3] = 255;
            if (py > 0) { const s = igual(i - W * 4); if (s && !cima) pilha.push([px, py - 1]); cima = s; }
            if (py < H - 1) { const s = igual(i + W * 4); if (s && !baixo) pilha.push([px, py + 1]); baixo = s; }
            px++; i += 4;
          }
        }
        g.putImageData(img, 0, 0);
      }
      function forma(ctx, tipo, a, b, cor, corFundo) {
        ctx.lineWidth = Number(op('esp').value); ctx.strokeStyle = cor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        if (tipo === 'linha') { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); return; }
        const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w2 = Math.abs(b[0] - a[0]), h2 = Math.abs(b[1] - a[1]);
        if (tipo === 'ret') ctx.rect(x, y, w2, h2); else ctx.ellipse(x + w2 / 2, y + h2 / 2, Math.max(1, w2 / 2), Math.max(1, h2 / 2), 0, 0, Math.PI * 2);
        if (op('cheio').checked) { ctx.fillStyle = corFundo; ctx.fill(); }
        ctx.stroke();
      }

      let ini = null, ult = null, corAtual = cor1, spray = null;
      tela.addEventListener('contextmenu', e => e.preventDefault());
      tela.addEventListener('pointerdown', e => {
        e.preventDefault(); tela.setPointerCapture(e.pointerId);
        const p = pos(e); corAtual = e.button === 2 ? cor2 : cor1; const outra = e.button === 2 ? cor1 : cor2;
        if (ferr === 'conta') { const d = g.getImageData(p[0], p[1], 1, 1).data; if (e.button === 2) cor2 = hex(d[0], d[1], d[2]); else cor1 = hex(d[0], d[1], d[2]); pintarAtuais(); return; }
        guardar(); alterado = true;
        if (ferr === 'balde') { balde(p[0], p[1], corAtual); return; }
        if (ferr === 'texto') { const t = op('texto').value.trim(); if (t) escreverTexto(t, p[0], p[1], corAtual, e.button === 2 ? cor1 : cor2); return; }
        const stk = ferr === 'carimbo' && stickerDe(carimbo);
        if (stk) { const lado = (Number(op('fonte').value) + 8) * 2.6; if (stk.img.complete) g.drawImage(stk.img, p[0] - lado / 2, p[1] - lado / 2, lado, lado); else stk.img.onload = () => g.drawImage(stk.img, p[0] - lado / 2, p[1] - lado / 2, lado, lado); return; }
        if (ferr === 'carimbo') { const s = Number(op('fonte').value) + 8; g.font = `${s}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(carimbo, p[0], p[1]); g.textAlign = 'start'; return; }
        ini = ult = p; pre.dataset.outra = outra;
        if (['lapis', 'pincel', 'borracha'].includes(ferr)) traco(p, p);
        if (ferr === 'spray') { borrifar(p); spray = setInterval(() => borrifar(ult), 30); }
      });
      function escreverTexto(t, x, y, cor, corContorno) {
        const tam = Number(op('fonte').value), [, pilha] = FONTES[Number(op('familia').value)] || FONTES[0];
        const estilo = `${op('italico').checked ? 'italic ' : ''}${op('negrito').checked ? 'bold ' : ''}`;
        const desenhar = (ctx, px0, py0, escala) => {
          const tm = Math.round(tam * escala);
          ctx.font = `${estilo}${tm}px ${pilha === 'pixel' ? '"Lucida Console", Consolas, monospace' : pilha}`;
          ctx.textBaseline = 'top'; ctx.textAlign = 'left';
          if (op('sombra').checked) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowOffsetX = ctx.shadowOffsetY = Math.max(1, Math.round(tm / 14)); ctx.shadowBlur = Math.round(tm / 10); }
          if (op('contorno').checked) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, tm / 8); ctx.strokeStyle = corContorno; ctx.strokeText(t, px0, py0); ctx.shadowColor = 'transparent'; }
          ctx.fillStyle = cor; ctx.fillText(t, px0, py0);
          ctx.shadowColor = 'transparent';
          if (op('sublinhado').checked) { const lw = ctx.measureText(t).width, esp = Math.max(1, Math.round(tm / 14)); ctx.fillRect(px0, py0 + tm * 1.02, lw, esp); }
        };
        if (pilha !== 'pixel') { desenhar(g, x, y, 1); return; }
        // Pixel 8-bit: escreve pequeno e amplia sem suavizar (fica quadriculado)
        const F = Math.max(2, Math.round(tam / 10));
        const tmp = document.createElement('canvas'); tmp.width = Math.ceil(W / F); tmp.height = Math.ceil(H / F);
        const gt = tmp.getContext('2d'); gt.imageSmoothingEnabled = false;
        desenhar(gt, Math.round(x / F), Math.round(y / F), 1 / F);
        // tira o meio-tom da suavização para ficar com cara de pixel
        const im = gt.getImageData(0, 0, tmp.width, tmp.height), d = im.data;
        for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
        gt.putImageData(im, 0, 0);
        const antes = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(tmp, 0, 0, tmp.width * F, tmp.height * F); g.imageSmoothingEnabled = antes;
      }
      function traco(a, b) {
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.lineWidth = ferr === 'lapis' ? 1 : ferr === 'borracha' ? Math.max(8, Number(op('esp').value) * 2) : Number(op('esp').value);
        g.strokeStyle = ferr === 'borracha' ? cor2 : corAtual;
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + .01, b[1]); g.stroke();
      }
      function borrifar(p) { const r = Number(op('esp').value) * 3 + 6; g.fillStyle = corAtual; for (let i = 0; i < 18; i++) { const ang = Math.random() * 6.283, rr = Math.random() * r; g.fillRect(p[0] + Math.cos(ang) * rr, p[1] + Math.sin(ang) * rr, 1, 1); } }
      tela.addEventListener('pointermove', e => {
        const p = pos(e); c.querySelector('.pt-pos').textContent = `${Math.max(0, p[0])}, ${Math.max(0, p[1])} px`;
        if (!ini) return;
        if (['lapis', 'pincel', 'borracha'].includes(ferr)) traco(ult, p);
        if (['linha', 'ret', 'elipse'].includes(ferr)) { gp.clearRect(0, 0, W, H); forma(gp, ferr, ini, p, corAtual, pre.dataset.outra); }
        ult = p;
      });
      const soltar = e => {
        if (!ini) return;
        clearInterval(spray); spray = null;
        if (['linha', 'ret', 'elipse'].includes(ferr)) { gp.clearRect(0, 0, W, H); forma(g, ferr, ini, pos(e), corAtual, pre.dataset.outra); }
        ini = ult = null;
      };
      tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar);

      const desfazer = () => { if (!hist.length) return; futuro.push(g.getImageData(0, 0, W, H)); g.putImageData(hist.pop(), 0, 0); };
      const refazer = () => { if (!futuro.length) return; hist.push(g.getImageData(0, 0, W, H)); g.putImageData(futuro.pop(), 0, 0); };
      w.addEventListener('keydown', e => {
        if (e.target.closest('input,select')) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); desfazer(); }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); refazer(); }
      });
      c.querySelector('.pt-menu').addEventListener('click', e => {
        const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
        if (a === 'novo') { if (!alterado || confirm('Começar um desenho novo? O atual não salvo será perdido.')) { guardar(); limpar(); alterado = false; } }
        if (a === 'desfazer') desfazer();
        if (a === 'refazer') refazer();
        if (a === 'salvar') tela.toBlob(b => { const u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'arte-ma-ry-os.png'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); alterado = false; evento('arte_criada'); }, 'image/png');
        if (a === 'publicar') { evento('arte_criada'); alterado = false; tela.toBlob(bl => MaryApps.publicar(bl, 'paint'), 'image/png'); }
        if (a === 'meme') { evento('arte_criada'); alterado = false; abrir('memes', { imagem: tela.toDataURL('image/png') }); }
      });
      // abrir imagem do computador (fica só no navegador)
      c.querySelector('.pt-abrir input').addEventListener('change', e => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        if (f.size > 15 * 1024 * 1024) { alert('Imagem grande demais (máximo 15 MB).'); return; }
        const img = new Image(), u = URL.createObjectURL(f);
        img.onload = () => { guardar(); limpar(); const k = Math.min(W / img.width, H / img.height, 1); const iw = img.width * k, ih = img.height * k; g.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih); URL.revokeObjectURL(u); alterado = true; };
        img.onerror = () => { URL.revokeObjectURL(u); alert('Não deu para abrir essa imagem.'); };
        img.src = u;
      });
    },
  };
})();
