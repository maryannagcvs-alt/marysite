// Criador de memes MA RY: modelos próprios (sem imagens de terceiros), legendas e imagem do computador ou do Paint.
// Tudo acontece no navegador; "Salvar" baixa um PNG.
(function () {
  const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/memes.css?v=1'; document.head.append(L);
  const T = 600;
  const MODELOS = {
    classico: { nome: 'Clássico', cima: 'QUANDO O CLIENTE DIZ', baixo: '"É SÓ UM AJUSTEZINHO"' },
    ninguem: { nome: 'Ninguém: / Eu:', cima: 'Ninguém:\nEu às 3h da manhã:', baixo: 'criando um sistema inteiro' },
    expectativa: { nome: 'Expectativa × Realidade', cima: 'EXPECTATIVA', baixo: 'REALIDADE' },
    plaquinha: { nome: 'Plaquinha', cima: 'EU ODEIO BUROCRACIA', baixo: '— comunidade oficial' },
    tela_azul: { nome: 'Tela azul', cima: 'ERRO FATAL:', baixo: 'criatividade demais detectada' },
  };
  let atual = null; // imagem carregada
  let editado = false;

  window.MaryAppsRegistro.memes = {
    temAlteracao: () => editado,
    aoFechar: () => !editado || confirm('Fechar sem salvar o meme?') ? (editado = false, true) : false,
    receber(w, dados) { if (dados?.imagem) carregarImg(w, dados.imagem); },
    montar(w, { dados, evento }) {
      const c = w.corpo; c.classList.add('mm');
      c.innerHTML = `<div class="mm-lado">
          <label>Modelo <select data-m="modelo">${Object.entries(MODELOS).map(([k, m]) => `<option value="${k}">${m.nome}</option>`).join('')}</select></label>
          <label>Texto de cima <textarea data-m="cima" rows="2" maxlength="120"></textarea></label>
          <label>Texto de baixo <textarea data-m="baixo" rows="2" maxlength="120"></textarea></label>
          <label class="mm-arquivo">Imagem do computador <input type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label>
          <div class="mm-linha"><label>Fundo <input type="color" data-m="fundo" value="#ffd1ea"></label><label>Letra <input type="range" data-m="tam" min="24" max="72" value="48"></label></div>
          <button type="button" class="mm-tirar" hidden>Tirar a imagem</button>
          <button type="button" class="os-btn mm-salvar">💾 Salvar meme (PNG)</button>
          <button type="button" class="mm-tirar mm-publicar">📤 Publicar no Livro do Arraso ou num desafio</button>
        </div>
        <div class="mm-palco"><canvas width="${T}" height="${T}" aria-label="Prévia do meme"></canvas></div>`;
      const cv = c.querySelector('canvas'), g = cv.getContext('2d');
      const v = k => c.querySelector(`[data-m="${k}"]`);
      const preencher = () => { const m = MODELOS[v('modelo').value]; v('cima').value = m.cima; v('baixo').value = m.baixo; };
      preencher();
      w._desenhar = () => desenhar(g, v, c);
      v('modelo').addEventListener('change', () => { preencher(); w._desenhar(); });
      c.querySelector('.mm-lado').addEventListener('input', e => { if (e.target.type !== 'file') { editado = true; w._desenhar(); } });
      c.querySelector('.mm-arquivo input').addEventListener('change', e => {
        const f = e.target.files[0]; e.target.value = ''; if (!f) return;
        if (f.size > 15 * 1024 * 1024) { alert('Imagem grande demais (máximo 15 MB).'); return; }
        const u = URL.createObjectURL(f); carregarImg(w, u, () => URL.revokeObjectURL(u));
      });
      c.querySelector('.mm-tirar').addEventListener('click', () => { atual = null; c.querySelector('.mm-tirar').hidden = true; w._desenhar(); });
      c.querySelector('.mm-publicar').addEventListener('click', () => cv.toBlob(b => { editado = false; evento('meme_publicado'); MaryApps.publicar(b, 'meme'); }, 'image/png'));
      c.querySelector('.mm-salvar').addEventListener('click', () => {
        cv.toBlob(b => { const u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = 'meme-ma-ry-os.png'; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); editado = false; evento('meme_publicado'); }, 'image/png');
      });
      w._desenhar();
      if (dados?.imagem) carregarImg(w, dados.imagem);
    },
  };

  function carregarImg(w, src, depois) {
    const img = new Image();
    img.onload = () => { atual = img; editado = true; w.corpo.querySelector('.mm-tirar').hidden = false; w._desenhar(); depois?.(); };
    img.onerror = () => { alert('Não deu para abrir essa imagem.'); depois?.(); };
    img.src = src;
  }
  function cobrir(g, img, x, y, w, h) {
    const k = Math.max(w / img.width, h / img.height), iw = img.width * k, ih = img.height * k;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore();
  }
  function quebrar(g, texto, larg) {
    const linhas = [];
    for (const par of String(texto).split('\n')) {
      let l = '';
      for (const p of par.split(' ')) { const t = l ? l + ' ' + p : p; if (g.measureText(t).width > larg && l) { linhas.push(l); l = p; } else l = t; }
      linhas.push(l);
    }
    return linhas;
  }
  function escrever(g, texto, x, y, larg, tam, { alinhar = 'center', base = 'top', estilo = 'impacto', cor = '#fff' } = {}) {
    g.font = estilo === 'impacto' ? `900 ${tam}px Impact, "Arial Black", "Anton", sans-serif` : estilo === 'mono' ? `${tam}px "Lucida Console", Consolas, monospace` : `700 ${tam}px Tahoma, Verdana, sans-serif`;
    g.textAlign = alinhar; g.textBaseline = 'top'; g.lineJoin = 'round';
    const linhas = quebrar(g, texto, larg), alt = tam * 1.12;
    let yy = base === 'bottom' ? y - linhas.length * alt : y;
    for (const l of linhas) {
      if (estilo === 'impacto') { g.lineWidth = Math.max(3, tam / 9); g.strokeStyle = '#000'; g.strokeText(l, x, yy); }
      g.fillStyle = cor; g.fillText(l, x, yy); yy += alt;
    }
  }
  function desenhar(g, v) {
    const m = v('modelo').value, fundo = v('fundo').value, tam = Number(v('tam').value), cima = v('cima').value, baixo = v('baixo').value;
    g.clearRect(0, 0, T, T);
    if (m === 'classico') {
      g.fillStyle = fundo; g.fillRect(0, 0, T, T);
      if (atual) cobrir(g, atual, 0, 0, T, T); else padrao(g);
      escrever(g, cima.toUpperCase(), T / 2, 16, T - 40, tam);
      escrever(g, baixo.toUpperCase(), T / 2, T - 16, T - 40, tam, { base: 'bottom' });
    } else if (m === 'ninguem') {
      g.fillStyle = '#fff'; g.fillRect(0, 0, T, T);
      escrever(g, cima, 24, 20, T - 48, Math.round(tam * .6), { alinhar: 'left', estilo: 'sans', cor: '#111' });
      const y0 = 20 + quebrarAltura(g, cima, tam) + 14;
      if (atual) cobrir(g, atual, 0, y0, T, T - y0); else { g.fillStyle = fundo; g.fillRect(0, y0, T, T - y0); padrao(g, y0); }
      if (baixo) escrever(g, baixo.toUpperCase(), T / 2, T - 16, T - 40, tam, { base: 'bottom' });
    } else if (m === 'expectativa') {
      g.fillStyle = '#fff'; g.fillRect(0, 0, T, T);
      const meio = T / 2;
      g.fillStyle = '#ffe6f3'; g.fillRect(0, 70, meio - 3, T - 70);
      if (atual) { cobrir(g, atual, meio + 3, 70, meio - 3, T - 70); } else { g.fillStyle = fundo; g.fillRect(meio + 3, 70, meio - 3, T - 70); }
      desenharBonito(g, 0, 70, meio - 3, T - 70);
      escrever(g, cima, meio / 2, 18, meio - 20, Math.round(tam * .7), { estilo: 'sans', cor: '#a4086b' });
      escrever(g, baixo, meio + meio / 2, 18, meio - 20, Math.round(tam * .7), { estilo: 'sans', cor: '#3b0a2c' });
    } else if (m === 'plaquinha') {
      g.fillStyle = fundo; g.fillRect(0, 0, T, T);
      if (atual) { g.globalAlpha = .35; cobrir(g, atual, 0, 0, T, T); g.globalAlpha = 1; }
      g.fillStyle = '#fff'; g.strokeStyle = '#3b0a2c'; g.lineWidth = 6; g.beginPath(); g.roundRect(60, 170, T - 120, 260, 18); g.fill(); g.stroke();
      escrever(g, cima, T / 2, 205, T - 170, Math.round(tam * .8), { estilo: 'sans', cor: '#e4148a' });
      escrever(g, baixo, T / 2, 380, T - 170, Math.round(tam * .45), { estilo: 'sans', cor: '#3b0a2c', base: 'bottom' });
    } else {
      g.fillStyle = '#0000aa'; g.fillRect(0, 0, T, T);
      if (atual) { g.globalAlpha = .25; cobrir(g, atual, 0, 0, T, T); g.globalAlpha = 1; }
      g.fillStyle = '#aaa'; g.fillRect(T / 2 - 90, 60, 180, 34); escrever(g, 'MA RY', T / 2, 64, 200, 26, { estilo: 'mono', cor: '#0000aa' });
      escrever(g, cima, 40, 150, T - 80, Math.round(tam * .6), { alinhar: 'left', estilo: 'mono' });
      escrever(g, baixo, 40, 260, T - 80, Math.round(tam * .5), { alinhar: 'left', estilo: 'mono' });
      escrever(g, 'Pressione qualquer tecla para continuar o caos _', 40, T - 50, T - 80, 16, { alinhar: 'left', estilo: 'mono' });
    }
    // marca discreta
    g.font = '700 13px Tahoma, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillStyle = 'rgba(255,255,255,.85)'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3;
    g.strokeText('MA RY', T - 8, T - 6); g.fillText('MA RY', T - 8, T - 6);
  }
  function quebrarAltura(g, texto, tam) { g.font = `700 ${Math.round(tam * .6)}px Tahoma, sans-serif`; return quebrar(g, texto, T - 48).length * Math.round(tam * .6) * 1.12; }
  function padrao(g, y0 = 0) {
    // fundo próprio quando não há imagem: estrelinhas e corações em pixel
    for (let i = 0; i < 40; i++) { const x = (i * 97) % T, y = y0 + ((i * 53) % (T - y0)); g.fillStyle = i % 2 ? 'rgba(228,20,138,.35)' : 'rgba(255,255,255,.7)'; g.font = `${14 + (i % 3) * 8}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(i % 3 ? '✦' : '♥', x, y); }
  }
  function desenharBonito(g, x, y, w, h) {
    // "expectativa": cena própria e fofa (céu, sol, coração), sem imagens de terceiros
    const grd = g.createLinearGradient(0, y, 0, y + h); grd.addColorStop(0, '#ffd1ea'); grd.addColorStop(1, '#fff7fc'); g.fillStyle = grd; g.fillRect(x, y, w, h);
    g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(x + w * .72, y + h * .25, 40, 0, 7); g.fill();
    g.fillStyle = '#e4148a'; g.font = '120px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('💖', x + w / 2, y + h * .6);
  }
})();
