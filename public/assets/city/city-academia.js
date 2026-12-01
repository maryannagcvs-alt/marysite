// Academia MA RY · The Mary City. Pergunta do lugar: "O que eu preciso fazer?"
// Lê /api/academia/:projeto (tudo que já está pendente com o cliente em outros módulos) e leva até onde resolver.
// A única coisa que se faz aqui mesmo é marcar como feita uma tarefa do quadro que é do cliente (mesma rota do projeto).
(() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dmy = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  const ICONE = { aprovar: '🎬', responder: '💬', briefing: '🗺️', tarefas: '✅', documentos: '📜', pagamentos: '💳', escola: '🎓' };
  let el, dados, projeto, opcoes = {}, ocupado = false;

  async function carregar() {
    const r = await fetch('/api/academia/' + encodeURIComponent(projeto), { cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || 'Não foi possível abrir a Academia.');
    dados = d; opcoes.onCount?.(d.total);
  }

  function desenhar() {
    const c = el.querySelector('#aca-conteudo');
    if (!dados.total) { c.innerHTML = `<div class="aca-vazio"><p class="aca-fim">Treino em dia! 💪</p><p>Nada pendente com você agora. Quando a MA RY precisar de algo, aparece aqui.</p></div>`; return; }
    c.innerHTML = `<p class="aca-resumo"><b>${dados.total}</b> ${dados.total === 1 ? 'coisa para fazer' : 'coisas para fazer'}</p>
      <div class="aca-ficha">${dados.grupos.map(g => `<section class="aca-aparelho">
        <h2><span aria-hidden="true">${ICONE[g.id] || '⭐'}</span> ${esc(g.nome)} <b>${g.itens.length}</b><small>${esc(g.desc)}</small></h2>
        <ul>${g.itens.map(it => `<li class="aca-item${it.atrasada ? ' atrasada' : ''}">
          <div><strong>${esc(it.titulo)}</strong>${it.detalhe ? `<small>${esc(it.detalhe)}</small>` : ''}${it.prazo ? `<span class="aca-prazo">${it.atrasada ? 'Atrasado · ' : 'Prazo '}${dmy(it.prazo)}</span>` : ''}</div>
          ${it.acao.tipo === 'tarefa' && !dados.podeMarcar ? '<span class="aca-so-cliente">Só o cliente marca</span>' : `<button type="button" class="aca-btn" data-aca="${esc(it.id)}">${esc(it.acao.rotulo)}</button>`}
        </li>`).join('')}</ul></section>`).join('')}</div>`;
  }

  function item(id) { for (const g of dados.grupos) { const it = g.itens.find(x => x.id === id); if (it) return it; } return null; }
  async function agir(id) {
    const it = item(id); if (!it || ocupado) return;
    const a = it.acao, embed = opcoes.embed;
    if (a.tipo === 'tarefa') {
      ocupado = true;
      try {
        const r = await fetch('/api/project/' + encodeURIComponent(projeto), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'task_feita', id: it.tarefa }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw Error(d.error || 'Não foi possível marcar.');
        await carregar(); desenhar(); aviso('Tarefa feita! A MA RY foi avisada. 💪');
      } catch (e) { aviso(e.message); } finally { ocupado = false; }
      return;
    }
    if (a.tipo === 'cinema') { fechar(); return opcoes.abrirCinema?.(); }
    if (a.tipo === 'escola') { fechar(); return opcoes.abrirEscola?.(); }
    if (a.tipo === 'cidade') { fechar(); return opcoes.abrirLocal?.(a.building, a.question || null); }
    if (a.tipo === 'nany') { fechar(); return opcoes.ajuda?.(); }
    if (a.tipo === 'projeto') { if (embed) parent.postMessage({ tipo: 'mary-city-projeto', projeto }, location.origin); else location.href = '/cliente?projeto=' + encodeURIComponent(projeto); return; }
    if (a.tipo === 'janela') { if (embed) parent.postMessage({ tipo: 'mary-city-academia', alvo: a.alvo }, location.origin); else location.href = '/cliente'; }
  }
  function aviso(t) { const b = el.querySelector('#aca-aviso'); b.textContent = t; b.hidden = false; clearTimeout(b._t); b._t = setTimeout(() => (b.hidden = true), 5000); }

  function montar() {
    el = document.createElement('section');
    el.className = 'aca'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Academia MA RY');
    el.innerHTML = `<header class="aca-topo"><div class="aca-placa"><span aria-hidden="true">🏋️</span><div><h1>Academia MA RY</h1><p>O que eu preciso fazer?</p></div></div>
      <button type="button" class="city-pill" data-aca-fechar>Voltar à cidade</button></header>
      <p class="aca-sobre">Sua ficha de treino: tudo o que está esperando por você, juntado de cada canto da Área do Cliente. Cada botão leva direto ao lugar de resolver.</p>
      <div id="aca-conteudo" class="aca-conteudo"><p class="aca-vazio">Montando sua ficha…</p></div><div class="aca-aviso" id="aca-aviso" role="status" hidden></div>`;
    el.addEventListener('click', e => {
      if (e.target.closest('[data-aca-fechar]')) return fechar();
      const b = e.target.closest('[data-aca]'); if (b) agir(b.dataset.aca);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.isConnected && !el.hidden) fechar(); });
  }
  function fechar() { if (el) el.hidden = true; }

  window.MaryCityAcademia = {
    async open(o) {
      opcoes = o; projeto = o.projectId;
      if (!el) montar();
      (o.root.querySelector('.city-shell') || o.root).append(el);
      el.hidden = false;
      try { await carregar(); desenhar(); el.querySelector('.aca-btn')?.focus(); }
      catch (e) { el.querySelector('#aca-conteudo').innerHTML = `<p class="aca-vazio">${esc(e.message)}</p>`; }
    },
    async contar(projectId) { const r = await fetch('/api/academia/' + encodeURIComponent(projectId), { cache: 'no-store' }); if (!r.ok) return 0; return (await r.json()).total || 0; },
  };
})();
