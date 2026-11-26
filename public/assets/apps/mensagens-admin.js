// Caixa de entrada da Mary: todas as conversas com clientes (uma por projeto), com não lidas primeiro.
// Só a administradora abre (o servidor confere em /api/mensagens). A conversa em si é a mesma que o cliente vê.
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.MaryAppsRegistro.mensagens = {
    receber(w, dados) { if (dados?.projetoId) w._abrirConversa?.(dados.projetoId); }, // aviso "nova mensagem" com a caixa já aberta
    async montar(w, { dados } = {}) {
      const c = w.corpo;
      if (!window.MaryMensagens) await new Promise((ok, erro) => { const s = document.createElement('script'); s.src = '/assets/mensagens.js'; s.onload = ok; s.onerror = erro; document.body.append(s); }).catch(() => {});
      c.innerHTML = '<div class="mi-inbox"><nav class="mi-inbox-lista" aria-label="Conversas"><p>Carregando…</p></nav><section class="mi-inbox-conversa"><p class="msg-vazio">Escolha uma conversa.</p></section></div>';
      const lista = c.querySelector('.mi-inbox-lista'), conv = c.querySelector('.mi-inbox-conversa');
      let atual = dados?.projetoId || null, ultimos = [];
      async function carregar() {
        if (!c.isConnected) return clearInterval(t);
        let d; try { d = await fetch('/api/mensagens', { cache: 'no-store' }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }); }
        catch (e) { lista.innerHTML = `<p>${esc(e.message)}</p>`; return; }
        const itens = d.items.filter(i => !i.demonstracao); ultimos = itens;
        if (!itens.length) { lista.innerHTML = '<p>Nenhum projeto de cliente ainda.</p>'; return; }
        lista.innerHTML = itens.map(i => `<button type="button" data-p="${esc(i.projetoId)}" aria-current="${i.projetoId === atual}"><b><span>${esc(i.cliente || i.titulo)}</span>${i.naoLidas ? `<span class="mi-badge" aria-label="${i.naoLidas} não lidas">${i.naoLidas}</span>` : ''}</b><small>${esc(i.titulo)}</small><small>${i.ultima ? (i.ultima.de === 'mary' ? 'Você: ' : '') + esc(i.ultima.texto) : 'Sem mensagens ainda'}</small></button>`).join('');
        if (!atual) abrir(itens[0].projetoId);
      }
      function abrir(pid) {
        atual = pid;
        lista.querySelectorAll('[data-p]').forEach(b => b.setAttribute('aria-current', String(b.dataset.p === pid)));
        const item = ultimos.find(i => i.projetoId === pid);
        conv.innerHTML = `<div class="msg-chat" data-chat-projeto="${esc(pid)}" data-chat-cliente="${esc(item?.cliente || item?.titulo || 'Cliente')}"></div>`;
        window.MaryMensagens?.varrer(conv);
        setTimeout(carregar, 1500);
      }
      lista.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) abrir(b.dataset.p); });
      const t = setInterval(() => { if (!document.hidden) carregar(); }, 5000); // ao vivo: números e prévias em poucos segundos
      w._abrirConversa = pid => { abrir(pid); carregar(); };
      await carregar();
      if (atual) abrir(atual);
    },
  };
})();
