// Copiadora MA RY · The Mary City. Pergunta do lugar: "O que posso utilizar?"
// Lê /api/copiadora/:projeto: só o que já foi aprovado/liberado em outros módulos (legendas, roteiros, artes, stories,
// materiais e documentos). Copiar e baixar; busca e filtros. Não guarda nada novo.
(() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dmy = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  const ICONE = { legenda: '✍️', roteiro: '🎬', arte: '🖼️', stories: '⭕', material: '📎', documento: '📜' };
  let el, dados, projeto, opcoes = {}, filtro = '', busca = '';

  async function carregar() {
    const r = await fetch('/api/copiadora/' + encodeURIComponent(projeto), { cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || 'Não foi possível abrir a Copiadora.');
    dados = d;
  }
  function desenhar() {
    const c = el.querySelector('#cop-conteudo');
    const q = busca.trim().toLowerCase();
    const itens = dados.itens.filter(i => (!filtro || i.tipo === filtro) && (!q || [i.titulo, i.texto, i.extras, i.formato, i.plataforma].join(' ').toLowerCase().includes(q)));
    c.innerHTML = `<div class="cop-filtros"><input type="search" placeholder="Buscar legenda, título, hashtag…" value="${esc(busca)}" data-busca aria-label="Buscar">
        <button type="button" class="cop-filtro${filtro ? '' : ' on'}" data-filtro="">Tudo <b>${dados.total}</b></button>${dados.tipos.filter(t => t.total).map(t => `<button type="button" class="cop-filtro${filtro === t.id ? ' on' : ''}" data-filtro="${t.id}">${ICONE[t.id]} ${esc(t.nome)} <b>${t.total}</b></button>`).join('')}</div>
      ${!dados.total ? '<div class="aca-vazio"><p>Ainda não há material liberado. Quando você aprovar no Cinema e a MA RY agendar, as legendas e artes aparecem aqui prontas para usar.</p></div>' : ''}
      <ul class="cop-lista">${itens.map(i => `<li class="cop-item"><div class="cop-cab"><span aria-hidden="true">${ICONE[i.tipo]}</span><strong>${esc(i.titulo)}</strong><small>${esc([i.formato, i.plataforma, i.data && dmy(i.data), i.detalhe].filter(Boolean).join(' · '))}</small></div>
        ${i.texto ? `<pre class="cop-texto">${esc(i.texto)}${i.extras ? '\n\n' + esc(i.extras) : ''}</pre>` : ''}
        ${i.arquivo && /^image\//.test(i.arquivo.mime) ? `<img class="cop-img" src="${esc(i.arquivo.url)}" alt="" loading="lazy">` : ''}
        <div class="esc-acoes">${i.texto ? `<button type="button" class="aca-btn" data-copiar="${esc(i.id)}">Copiar</button>` : ''}${i.arquivo ? `<a class="aca-btn" href="${esc(i.arquivo.url)}" ${i.arquivo.link ? 'target="_blank" rel="noopener"' : 'download'}>${i.arquivo.link ? 'Abrir link' : 'Baixar'}</a>` : ''}${i.abrir ? `<button type="button" class="aca-btn" data-abrir="${esc(i.abrir)}">Abrir em ${esc(i.detalhe)}</button>` : ''}</div></li>`).join('') || (dados.total ? '<li class="aca-vazio">Nada encontrado com esse filtro.</li>' : '')}</ul>`;
  }
  function aviso(t) { const b = el.querySelector('#cop-aviso'); b.textContent = t; b.hidden = false; clearTimeout(b._t); b._t = setTimeout(() => (b.hidden = true), 3000); }
  function montar() {
    el = document.createElement('section');
    el.className = 'aca cop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Copiadora MA RY');
    el.innerHTML = `<header class="aca-topo"><div class="aca-placa cop-placa"><span aria-hidden="true">🖨️</span><div><h1>Copiadora MA RY</h1><p>O que posso utilizar?</p></div></div>
      <button type="button" class="city-pill" data-cop-fechar>Voltar à cidade</button></header>
      <p class="aca-sobre">Tudo o que já foi aprovado e liberado para você usar: legendas prontas, roteiros, artes, stories, materiais e documentos.</p>
      <div id="cop-conteudo" class="aca-conteudo"><p class="aca-vazio">Ligando a copiadora…</p></div><div class="aca-aviso" id="cop-aviso" role="status" hidden></div>`;
    el.addEventListener('click', async e => {
      if (e.target.closest('[data-cop-fechar]')) return fechar();
      const f = e.target.closest('[data-filtro]'); if (f) { filtro = f.dataset.filtro; return desenhar(); }
      const cp = e.target.closest('[data-copiar]');
      if (cp) { const i = dados.itens.find(x => x.id === cp.dataset.copiar); const txt = i.texto + (i.extras ? '\n\n' + i.extras : ''); try { await navigator.clipboard.writeText(txt); aviso('Copiado! 📋'); } catch { aviso('Selecione o texto e copie com Ctrl+C.'); } return; }
      const ab = e.target.closest('[data-abrir]'); if (ab) { if (opcoes.embed) parent.postMessage({ tipo: 'mary-city-academia', alvo: ab.dataset.abrir }, location.origin); else location.href = '/cliente'; }
    });
    el.addEventListener('input', e => { if (e.target.matches('[data-busca]')) { busca = e.target.value; const pos = e.target.selectionStart; desenhar(); const b = el.querySelector('[data-busca]'); b.focus(); b.setSelectionRange(pos, pos); } });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.isConnected && !el.hidden) fechar(); });
  }
  function fechar() { if (el) el.hidden = true; }
  window.MaryCityCopiadora = {
    async open(o) {
      opcoes = o; projeto = o.projectId;
      if (!el) montar();
      (o.root.querySelector('.city-shell') || o.root).append(el);
      el.hidden = false;
      try { await carregar(); desenhar(); } catch (e) { el.querySelector('#cop-conteudo').innerHTML = `<p class="aca-vazio">${esc(e.message)}</p>`; }
    },
  };
})();
