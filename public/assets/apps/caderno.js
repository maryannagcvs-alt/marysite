// Caderno de perguntas (anos 2000): uma pergunta por página, desenho e assinatura no final.
// Visitante: cada envio é um caderno novo. Cliente: um caderno só, que dá para editar. Só a Mary lê.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/caderno.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/caderno.css?v=1'; document.head.append(L); }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CAPAS = ['#ff9ccf', '#b9a3f0', '#9fd8f5', '#ffd84d', '#a8e6b8'];

  // capa estilo scrapbook: letras recortadas, estrelas de papel, corações de canetinha, strass e figurinhas
  const STRASS = ['#ff4fa8', '#4fd6ff', '#b98cff', '#ff3b4f', '#7ee2a8', '#ffd84d', '#c9d6ff'];
  const FIGURINHAS = ['🐶', '🐱', '🐠', '🦋', '🌸', '🐰', '🍓', '🦄'];
  function capaScrap(linhas, sub) {
    const rnd = (a, b) => a + Math.random() * (b - a);
    const letras = linhas.map(l => '<span class="cd-linha-letras">' + [...l].map(ch => ch === ' ' ? '<i class="cd-esp"></i>' : '<b style="--r:' + rnd(-9, 9).toFixed(1) + 'deg;--y:' + rnd(-3, 3).toFixed(1) + 'px">' + ch + '</b>').join('') + '</span>').join('');
    const pos = [[6, 8], [80, 6], [4, 70], [86, 64], [14, 40], [90, 34], [48, 4], [40, 86], [70, 84], [24, 88], [62, 14], [30, 14]];
    const deco = pos.map(([x, y], i) => {
      const est = 'left:' + (x + rnd(-2, 2)) + '%;top:' + (y + rnd(-2, 2)) + '%;--r:' + rnd(-25, 25).toFixed(0) + 'deg';
      if (i % 4 === 0) return '<span class="cd-estrela" style="' + est + ';--t:' + rnd(34, 58).toFixed(0) + 'px"></span>';
      if (i % 4 === 1) return '<span class="cd-strass" style="' + est + ';--c:' + STRASS[i % STRASS.length] + ';--t:' + rnd(14, 30).toFixed(0) + 'px"></span>';
      if (i % 4 === 2) return '<span class="cd-coracao" style="' + est + '">♥</span>';
      return '<span class="cd-figurinha" style="' + est + '">' + FIGURINHAS[i % FIGURINHAS.length] + '</span>';
    }).join('') + STRASS.map((cor, i) => '<span class="cd-strass" style="left:' + (i % 2 ? rnd(4, 18) : rnd(82, 94)) + '%;top:' + rnd(8, 88) + '%;--c:' + cor + ';--t:' + rnd(8, 14).toFixed(0) + 'px"></span>').join('');
    return '<div class="cd-scrap"><div class="cd-deco" aria-hidden="true">' + deco + '<svg class="cd-rabisco" viewBox="0 0 200 20"><path d="M4 10 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"/></svg><svg class="cd-espiral-desenho" viewBox="0 0 40 40"><path d="M20 20 m0 -2 a2 2 0 1 1 -2 2 a5 5 0 1 1 5 5 a9 9 0 1 1 -9 -9"/></svg></div>'
      + '<h3 class="cd-titulo" aria-label="' + linhas.join(' ') + ' ' + sub + '">' + letras + '</h3><p class="cd-sub">' + sub + '</p><button type="button" class="cd-abrir" data-ir="0">abrir ✏️</button></div>';
  }

  async function montar(w) {
    const c = w.corpo; c.className = 'os-win-corpo cd';
    const [perg, eu] = await Promise.all([fetch('/api/caderno/perguntas').then(r => r.json()), fetch('/api/membro/eu', { cache: 'no-store' }).then(r => r.json()).catch(() => ({}))]);
    const papel = eu.conta?.papel || 'visitante';
    if (papel === 'admin') {
      c.innerHTML = `<div class="cd-capa" style="--capa:#ff9ccf"><b>📔 Caderno de perguntas</b><button type="button" class="os-btn">Ler os cadernos recebidos</button></div>`;
      c.querySelector('button').addEventListener('click', () => MaryApps.abrir('cadernos'));
      return;
    }
    const tipo = papel === 'client' ? 'cliente' : 'visitante';
    const qs = perg[tipo];
    let atual = { respostas: {}, assinatura: '' };
    if (tipo === 'cliente') atual = await fetch('/api/caderno/meu', { cache: 'no-store' }).then(r => r.json()).catch(() => atual);
    const resp = { ...atual.respostas };
    if (tipo === 'visitante' && eu.conta?.nome && !resp.nome) resp.nome = eu.conta.nome;
    let pag = -1; // -1 = capa
    const total = qs.length + 1; // perguntas + página final (desenho e assinatura)
    let desenhou = false;
    const capa = CAPAS[Math.floor(Math.random() * CAPAS.length)];

    const render = () => {
      if (pag < 0) {
        c.innerHTML = capaScrap(tipo === 'cliente' ? ['MEU', 'CADERNO'] : ['CADERNO DE', 'PERGUNTAS'], tipo === 'cliente' ? 'com a MA RY' : 'da Mary');
        c.querySelector('[data-ir]').addEventListener('click', () => { pag = 0; render(); });
        return;
      }
      const ultima = pag === qs.length;
      c.innerHTML = `<div class="cd-folha"><div class="cd-espiral" aria-hidden="true">${'<i></i>'.repeat(12)}</div><div class="cd-papel">
        <div class="cd-topo"><span>${tipo === 'cliente' ? 'caderno com a MA RY' : 'caderno da Mary'}</span><span>página ${pag + 1} de ${total}</span></div>
        ${ultima ? `<label class="cd-q">Deixe um desenho para a Mary (opcional)</label><canvas class="cd-desenho" width="420" height="200" aria-label="Espaço para desenhar"></canvas>
            <div class="cd-pinceis"><button type="button" data-cor="#3b0a2c" aria-pressed="true">⚫</button><button type="button" data-cor="#fb0790">🩷</button><button type="button" data-cor="#2e63c9">🔵</button><button type="button" data-cor="#14a37f">🟢</button><button type="button" data-cor="#ffffff">🧽</button><button type="button" data-limpar>limpar</button></div>
            <label class="cd-q" for="cd-ass">Assinatura</label><input id="cd-ass" class="cd-linha" maxlength="60" value="${esc(atual.assinatura || resp.nome || resp.chamar || '')}" placeholder="assine aqui ✍️">`
          : `<label class="cd-q" for="cd-r">${pag + 1}. ${esc(qs[pag][1])}</label><textarea id="cd-r" class="cd-resp" maxlength="600" rows="5" placeholder="escreva aqui…">${esc(resp[qs[pag][0]] || '')}</textarea>`}
        <div class="cd-nav"><button type="button" class="sc-b2" data-nav="-1">◀ voltar</button><span class="cd-pontos">${Array.from({ length: total }, (_, i) => `<i class="${i === pag ? 'is-on' : (i < qs.length && resp[qs[i][0]]) ? 'is-feito' : ''}"></i>`).join('')}</span>
          ${ultima ? `<button type="button" class="os-btn" data-enviar>${tipo === 'cliente' ? 'Salvar no meu caderno 💾' : 'Entregar o caderno 💌'}</button>` : `<button type="button" class="os-btn" data-nav="1">${resp[qs[pag][0]] ? 'próxima ▶' : 'pular ▶'}</button>`}</div>
        <p class="sc-msg" role="status"></p></div></div>`;
      const ta = c.querySelector('.cd-resp');
      if (ta) { ta.focus(); ta.addEventListener('input', () => { resp[qs[pag][0]] = ta.value; const b = c.querySelector('[data-nav="1"]'); if (b) b.textContent = ta.value.trim() ? 'próxima ▶' : 'pular ▶'; }); }
      c.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', () => { if (ta) resp[qs[pag][0]] = ta.value; pag = Math.max(-1, Math.min(qs.length, pag + Number(b.dataset.nav))); render(); }));
      if (ultima) desenho();
      c.querySelector('[data-enviar]')?.addEventListener('click', enviar);
    };
    let cvDesenho = null;
    function desenho() {
      const cv = c.querySelector('.cd-desenho'), g = cv.getContext('2d'); cvDesenho = cv;
      g.fillStyle = '#fffef8'; g.fillRect(0, 0, cv.width, cv.height); let cor = '#3b0a2c', ant = null;
      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ant = pos(e); desenhou = true; });
      cv.addEventListener('pointermove', e => { if (!ant) return; const p = pos(e); g.strokeStyle = cor; g.lineWidth = cor === '#ffffff' ? 14 : 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(...ant); g.lineTo(...p); g.stroke(); ant = p; });
      cv.addEventListener('pointerup', () => { ant = null; });
      c.querySelector('.cd-pinceis').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.limpar !== undefined) { g.fillStyle = '#fffef8'; g.fillRect(0, 0, cv.width, cv.height); desenhou = false; return; } cor = b.dataset.cor; c.querySelectorAll('[data-cor]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    }
    async function enviar() {
      const msg = c.querySelector('.sc-msg'), b = c.querySelector('[data-enviar]');
      const fd = new FormData(); fd.set('respostas', JSON.stringify(resp)); fd.set('assinatura', c.querySelector('#cd-ass')?.value || '');
      if (desenhou && cvDesenho) fd.set('desenho', await new Promise(r => cvDesenho.toBlob(r, 'image/png')), 'desenho.png');
      b.disabled = true; msg.textContent = 'Entregando…';
      try {
        const r = await fetch(tipo === 'cliente' ? '/api/caderno/meu' : '/api/caderno', { method: 'POST', body: fd });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Não deu para entregar agora.');
        window.MaryConquistas?.mostrar?.(d.conquistas);
        if (tipo === 'visitante' && !eu.conta) window.MaryConquistas?.registrar?.('caderno_preenchido');
        c.innerHTML = `<div class="cd-capa" style="--capa:${capa}"><span class="cd-adesivos" aria-hidden="true">💌 ✨</span><b>${tipo === 'cliente' ? 'Caderno salvo! 💾' : 'Caderno entregue! 💌'}</b></div>`;
      } catch (err) { msg.textContent = err.message; b.disabled = false; }
    }
    render();
  }

  // ---------- leitura (só a administradora) ----------
  async function cadernos(w) {
    const c = w.corpo; c.className = 'os-win-corpo sc';
    let d; try { d = await fetch('/api/caderno-admin', { cache: 'no-store' }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }); } catch (e) { c.innerHTML = `<p class="sc-nota">${esc(e.message)}</p>`; return; }
    const rotulo = (tipo, k) => d.perguntas[tipo].find(p => p[0] === k)?.[1] || k;
    c.innerHTML = `<h3>📔 Cadernos de perguntas (${d.itens.length})</h3>
      ${d.itens.sort((a, b) => a.lido - b.lido).map(x => `<details class="cd-lido${x.lido ? '' : ' is-novo'}" data-id="${esc(x.id)}"><summary>${x.lido ? '' : '🩷 '}<b>${esc(x.nome)}</b> · ${x.tipo === 'cliente' ? 'cliente' : 'visitante'} · <small>${new Date(x.atualizado_em).toLocaleString('pt-BR')}</small></summary>
        <dl>${Object.entries(x.respostas).map(([k, v]) => `<dt>${esc(rotulo(x.tipo, k))}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        ${x.desenho ? `<img class="cd-img" src="/api/caderno/desenho/${esc(x.id)}" alt="Desenho de ${esc(x.nome)}">` : ''}${x.assinatura ? `<p class="cd-ass">— ${esc(x.assinatura)}</p>` : ''}
        <button type="button" class="sc-b2" data-apagar="${esc(x.id)}">🗑 Mandar para a Lixeira</button></details>`).join('') || '<p class="sc-nota">Nenhum caderno ainda.</p>'}`;
    c.querySelectorAll('details').forEach(el => el.addEventListener('toggle', () => { if (el.open && el.classList.contains('is-novo')) { el.classList.remove('is-novo'); fetch('/api/caderno-admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'lido', id: el.dataset.id }) }); } }));
    c.querySelectorAll('[data-apagar]').forEach(b => b.addEventListener('click', async () => { if (!confirm('Mandar este caderno para a Lixeira?')) return; await fetch('/api/caderno-admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acao: 'apagar', id: b.dataset.apagar }) }); cadernos(w); }));
  }

  window.MaryAppsRegistro.caderno = { montar: w => montar(w) };
  window.MaryAppsRegistro.cadernos = { montar: w => cadernos(w) };
})();
