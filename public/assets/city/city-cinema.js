// Cinema MA RY · The Mary City. Pergunta do lugar: "O que preciso aprovar?"
// Lê a bilheteria em /api/cinema/:projeto e grava a decisão na MESMA rota das Aprovações do projeto
// (POST /api/project/:id, kind "review"). Nada aqui é inventado: sem entrega liberada, a sala fica vazia.
(() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dm = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] : ''; };
  const dmy = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  const n2 = n => String(n).padStart(2, '0');
  const DECISAO = { 'Aprovado': 'Aprovado', 'Destaque': 'Amei!', 'Ajuste solicitado': 'Ajuste solicitado' };
  let el, dados, projeto, sessao = 'pre_estreia', indice = 0, aoMudar = () => {}, enviando = false;

  async function carregar() {
    const r = await fetch('/api/cinema/' + encodeURIComponent(projeto), { cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || 'Não foi possível abrir o Cinema.');
    dados = d; aoMudar(contar());
  }
  const contar = () => dados?.sessoes.find(s => s.id === 'pre_estreia')?.itens.length || 0;
  const formato = it => 'Formato: ' + it.tipoNome.toLowerCase().replace(/^./, c => c.toUpperCase()) + (it.plataforma ? ' · ' + it.plataforma : '');
  const legenda = (it, i, nome) => `Cinema MA RY · ${nome}${it.data ? ' · ' + dm(it.data) : ''} — Conteúdo ${n2(i + 1)} — ${it.titulo} — ${formato(it)}`;

  function preview(it) {
    if (it.link) return `<a class="cin-abrir" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">Abrir o link do material ↗</a>`;
    if (/^image\//.test(it.mime)) return `<img src="${esc(it.url)}" alt="${esc(it.titulo)}">`;
    if (/^video\//.test(it.mime)) return `<video src="${esc(it.url)}" controls playsinline preload="metadata"></video>`;
    return `<div class="cin-arquivo"><span aria-hidden="true">🎞️</span><strong>${esc(it.arquivo || it.titulo)}</strong><a class="cin-abrir" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">Abrir arquivo ↗</a></div>`;
  }

  function tela() {
    const s = dados.sessoes.find(x => x.id === 'pre_estreia'), lista = s.itens;
    if (!lista.length) return `<div class="cin-vazio"><p class="cin-fim">Sem pré-estreias agora 🍿</p><p>Quando a MA RY liberar um material para você aprovar, ele estreia aqui.</p></div>`;
    indice = Math.min(indice, lista.length - 1);
    const it = lista[indice];
    return `<div class="cin-sala">
      <p class="cin-cartela">${esc(legenda(it, indice, s.nome))}</p>
      <div class="cin-tela" id="cin-tela" tabindex="0" aria-label="Material em exibição. Setas: esquerda pede ajuste, direita aprova, para cima é Amei!">
        <div class="cin-midia">${preview(it)}</div>
        ${it.legenda || it.cta || it.hashtags ? `<div class="cin-texto"><strong>Legenda</strong><p>${esc(it.legenda)}</p>${it.cta ? `<p><b>Chamada:</b> ${esc(it.cta)}</p>` : ''}${it.hashtags ? `<p class="cin-tags">${esc(it.hashtags)}</p>` : ''}</div>` : ''}
        <span class="cin-carimbo" id="cin-carimbo" hidden></span>
      </div>
      <p class="cin-info">${indice + 1} de ${lista.length} em pré-estreia · versão ${it.versao}${it.ajusteExtra && it.revisoesIncluidas !== null ? ` · <span class="cin-alerta">as ${it.revisoesIncluidas} revisões do contrato já foram usadas: um novo ajuste fica fora do escopo e pode ser orçado à parte</span>` : ''}</p>
      ${dados.podeDecidir ? `<form class="cin-acoes" id="cin-form">
        <label class="cin-coment" id="cin-coment" hidden>O que precisa mudar? <textarea name="comment" maxlength="4000" placeholder="Ex.: trocar a foto da capa e deixar o título mais curto"></textarea></label>
        <div class="cin-botoes">
          <button type="button" class="cin-btn ajuste" data-cin="Ajuste solicitado">✎ Solicitar ajuste</button>
          <button type="button" class="cin-btn aprovado" data-cin="Aprovado">✓ Aprovado</button>
          <button type="button" class="cin-btn amei" data-cin="Destaque">♥ Amei!</button>
        </div>
        <p class="cin-dica">Arraste a tela: para a esquerda pede ajuste, para a direita aprova, para cima é Amei! (Amei! também aprova.)</p>
      </form>` : `<p class="cin-dica">Prévia da administradora: só o cliente decide. Aqui você vê exatamente o que ele vê.</p>`}
      ${lista.length > 1 ? `<div class="cin-nav"><button type="button" class="cin-btn mini" data-cin-nav="-1" ${indice === 0 ? 'disabled' : ''}>◀ Anterior</button><button type="button" class="cin-btn mini" data-cin-nav="1" ${indice === lista.length - 1 ? 'disabled' : ''}>Próximo ▶</button></div>` : ''}
    </div>`;
  }

  function cartaz(s) {
    if (!s.itens.length) return `<div class="cin-vazio"><p>Nada nesta sessão por enquanto.</p></div>`;
    return `<ul class="cin-posteres">${s.itens.map((it, i) => `<li class="cin-poster">
      <span class="cin-poster-tipo">${esc(it.tipoNome)}</span>
      <strong>${esc(it.titulo)}</strong>
      <small>${esc(legenda(it, i, s.nome))}</small>
      <span class="cin-poster-estado">${esc(estado(s.id, it))}</span>
      ${it.comentario ? `<p class="cin-poster-coment">“${esc(it.comentario)}”</p>` : ''}
      ${it.origem === 'entrega' ? `<a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">Ver material ↗</a>` : ''}
      ${it.publicadoLink && /^https?:\/\//.test(it.publicadoLink) ? `<a href="${esc(it.publicadoLink)}" target="_blank" rel="noopener noreferrer">Ver publicação ↗</a>` : ''}
    </li>`).join('')}</ul>`;
  }
  function estado(id, it) {
    if (id === 'em_cartaz') return (DECISAO[it.decisao] ? DECISAO[it.decisao] + (it.decididoEm ? ' em ' + dmy(it.decididoEm) : '') : 'Aprovado') + (it.programado ? ` · programado${it.data ? ' para ' + dmy(it.data) : ''}${it.horario ? ' às ' + it.horario : ''}` : ' · aguardando data de publicação');
    if (id === 'producao') return 'Você pediu ajuste' + (it.decididoEm ? ' em ' + dmy(it.decididoEm) : '') + ' · a nova versão volta para a Pré-estreia';
    if (id === 'sucessos') return 'Publicado' + (it.data ? ' em ' + dmy(it.data) : '');
    if (id === 'proximos') return (it.etapa || 'Em produção') + (it.data ? ' · previsto para ' + dmy(it.data) : '');
    return '';
  }

  function desenhar() {
    const atual = dados.sessoes.find(s => s.id === sessao);
    el.querySelector('#cin-conteudo').innerHTML = `
      <nav class="cin-bilheteria" aria-label="Bilheteria">${dados.sessoes.map(s => `<button type="button" class="cin-ingresso" data-sessao="${s.id}" aria-pressed="${s.id === sessao}"><span>${esc(s.nome)}</span><b>${s.itens.length}</b><small>${esc(s.desc)}</small></button>`).join('')}</nav>
      <section class="cin-palco" aria-live="polite"><h2>${esc(atual.nome)} <small>${esc(atual.desc)}</small></h2>${sessao === 'pre_estreia' ? tela() : cartaz(atual)}</section>`;
    ligarArraste();
  }

  function carimbar(decisao) {
    const c = el.querySelector('#cin-carimbo'); if (!c) return;
    c.textContent = DECISAO[decisao]; c.dataset.tipo = decisao; c.hidden = false;
    el.querySelector('#cin-tela')?.classList.add('saindo-' + (decisao === 'Aprovado' ? 'dir' : decisao === 'Destaque' ? 'cima' : 'esq'));
  }
  async function decidir(decisao) {
    if (enviando || !dados.podeDecidir) return;
    const it = dados.sessoes.find(s => s.id === 'pre_estreia').itens[indice]; if (!it) return;
    const caixa = el.querySelector('#cin-coment'), texto = caixa?.querySelector('textarea');
    if (decisao === 'Ajuste solicitado' && !texto.value.trim()) { caixa.hidden = false; texto.focus(); aviso('Conte o que precisa mudar e toque em "Solicitar ajuste" de novo.'); return; }
    enviando = true;
    try {
      const r = await fetch('/api/project/' + encodeURIComponent(projeto), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'review', file: it.id, decision: decisao, comment: texto?.value.trim() || '' }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || 'Não foi possível registrar.');
      carimbar(decisao);
      await new Promise(ok => setTimeout(ok, 650));
      await carregar(); desenhar();
      aviso(decisao === 'Ajuste solicitado' ? 'Pedido de ajuste enviado para a MA RY. Ele está em "De volta à produção".' : decisao === 'Destaque' ? 'Amei! registrado 💖 O material foi aprovado e está em cartaz.' : 'Aprovado! O material está em cartaz.');
    } catch (e) { aviso(e.message); } finally { enviando = false; }
  }
  function aviso(t) { const b = el.querySelector('#cin-aviso'); b.textContent = t; b.hidden = false; clearTimeout(b._t); b._t = setTimeout(() => (b.hidden = true), 5000); }

  function ligarArraste() {
    const t = el.querySelector('#cin-tela'); if (!t || !dados.podeDecidir) return;
    let p = null;
    t.addEventListener('pointerdown', e => { if (e.target.closest('video,a')) return; p = { x: e.clientX, y: e.clientY, id: e.pointerId }; t.setPointerCapture(e.pointerId); });
    t.addEventListener('pointermove', e => { if (!p || p.id !== e.pointerId) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; t.style.transform = `translate(${dx}px,${Math.min(0, dy)}px) rotate(${dx / 25}deg)`; });
    const fim = e => {
      if (!p || p.id !== e.pointerId) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p = null; t.style.transform = '';
      if (dy < -110 && Math.abs(dy) > Math.abs(dx)) decidir('Destaque'); else if (dx > 110) decidir('Aprovado'); else if (dx < -110) decidir('Ajuste solicitado');
    };
    t.addEventListener('pointerup', fim); t.addEventListener('pointercancel', () => { p = null; t.style.transform = ''; });
    t.addEventListener('keydown', e => { const k = { ArrowLeft: 'Ajuste solicitado', ArrowRight: 'Aprovado', ArrowUp: 'Destaque' }[e.key]; if (k) { e.preventDefault(); decidir(k); } });
  }

  function montar() {
    el = document.createElement('section');
    el.className = 'cin'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Cinema MA RY');
    el.innerHTML = `<header class="cin-topo"><div class="cin-letreiro"><span class="cin-luzes" aria-hidden="true"></span><h1>Cinema MA RY</h1><p>O que preciso aprovar?</p></div>
      <button type="button" class="city-pill" data-cin-fechar>Voltar à cidade</button></header>
      <p class="cin-sobre">Aqui você aprova o que a MA RY produziu para você: Reels e vídeos, carrosséis, stories, artes para o feed, legendas, campanhas, identidades visuais, apresentações de sites e materiais gráficos. Suas decisões são as mesmas do item "Aprovações" do seu projeto.</p>
      <div id="cin-conteudo" class="cin-conteudo"><p class="cin-vazio">Abrindo a bilheteria…</p></div><div class="cin-aviso" id="cin-aviso" role="status" hidden></div>`;
    el.addEventListener('click', e => {
      if (e.target.closest('[data-cin-fechar]')) return fechar();
      const s = e.target.closest('[data-sessao]'); if (s) { sessao = s.dataset.sessao; indice = 0; return desenhar(); }
      const nav = e.target.closest('[data-cin-nav]'); if (nav) { indice += Number(nav.dataset.cinNav); return desenhar(); }
      const d = e.target.closest('[data-cin]'); if (d) decidir(d.dataset.cin);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.isConnected && !el.hidden) fechar(); });
  }
  function fechar() { el.hidden = true; }

  window.MaryCityCinema = {
    async open({ root, projectId, onCount }) {
      projeto = projectId; aoMudar = onCount || aoMudar;
      if (!el) montar();
      (root.querySelector('.city-shell') || root).append(el);
      el.hidden = false; sessao = 'pre_estreia'; indice = 0;
      try { await carregar(); desenhar(); el.querySelector('#cin-tela')?.focus(); }
      catch (e) { el.querySelector('#cin-conteudo').innerHTML = `<p class="cin-vazio">${esc(e.message)}</p>`; }
    },
    async contar(projectId) { projeto = projectId; await carregar(); return contar(); },
  };
})();
