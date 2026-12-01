// Janela "Meu Arquivo" do cliente e o sino de avisos (cliente e MA RY).
(function portalExtra() {
  const $ = s => document.querySelector(s);
  if (!$('.xp-desktop') || !window.MaryArquivo) return;
  const esc = MaryArquivo.esc;
  // Abre qualquer janela pelo mesmo caminho do menu Iniciar.
  const openWindow = w => {
    const map = { overview: 'projects', documentos: 'arquivo', 'documentos-admin': 'clientes', contratos: 'clientes', acessos: 'arquivo' };
    const key = map[w] || w;
    const el = $(`#xp-start-menu [data-xp-action="${key}"]`) || $(`#xp-start-menu [data-xp-section="${key}"]`) || $(`#xp-start-menu [data-os-app="${key}"]`);
    if (el) el.click();
    $('#xp-start-menu').hidden = true;
  };
  let arquivoUI = null;
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-xp-action="arquivo"]')) return;
    if (!arquivoUI) arquivoUI = MaryArquivo.render($('#central-arquivo'), { openWindow }); else arquivoUI.reload();
  });

  // ---------- Sino de avisos ----------
  const bell = $('#xp-bell'), panel = $('#xp-bell-panel');
  if (!bell) return;
  async function refresh() {
    try {
      const d = await MaryArquivo.api('notificacoes');
      bell.dataset.count = d.naoLidas || '';
      bell.setAttribute('aria-label', d.naoLidas ? `${d.naoLidas} avisos novos` : 'Avisos');
      panel.innerHTML = `<header><strong>Avisos</strong>${d.naoLidas ? '<button type="button" data-ler-todas>Marcar todos como lidos</button>' : ''}</header>` +
        (d.items.map(n => `<button type="button" class="bell-item ${n.lida ? '' : 'is-new'}" data-n="${esc(n.id)}" data-janela="${esc(n.janela)}"><strong>${esc(n.titulo)}</strong>${n.texto ? `<small>${esc(n.texto)}</small>` : ''}<small>${esc(MaryArquivo.when(n.criado))}</small></button>`).join('') || '<p class="bell-vazio">Nenhum aviso por aqui.</p>');
    } catch {}
  }
  bell.addEventListener('click', e => { e.stopPropagation(); panel.hidden = !panel.hidden; if (!panel.hidden) refresh(); });
  panel.addEventListener('click', async e => {
    e.stopPropagation();
    const it = e.target.closest('[data-n]');
    if (e.target.closest('[data-ler-todas]')) { await MaryArquivo.api('notificacoes/todas', {}); return refresh(); }
    if (!it) return;
    await MaryArquivo.api('notificacoes/' + it.dataset.n, {});
    panel.hidden = true; refresh();
    if (it.dataset.janela) openWindow(it.dataset.janela);
  });
  document.addEventListener('click', e => { if (!e.target.closest('#xp-bell-panel,#xp-bell')) panel.hidden = true; });
  refresh(); setInterval(refresh, 30000);
})();
