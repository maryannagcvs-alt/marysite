// Janela "Lixeira" da área de trabalho (MA RY e clientes): restaurar, apagar de vez e esvaziar.
(function lixeiraXP() {
  const box = document.getElementById('central-lixeira');
  if (!box) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const quando = iso => iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
  async function api(path, body) {
    const r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.error || 'Erro'); return d;
  }
  let itens = [], dias = 30, selecionado = null;

  function icone(cheia) {
    document.querySelectorAll('[data-lixeira-ico]').forEach(el => { el.dataset.cheia = cheia ? '1' : '0'; });
  }
  async function carregar() {
    try { const d = await api('lixeira'); itens = d.itens; dias = d.dias; } catch { return; }
    icone(itens.length > 0);
    if (!box.closest('[hidden]')) desenhar();
  }
  function desenhar() {
    const sel = itens.find(i => i.id === selecionado);
    box.innerHTML = `<div class="lx">
      <div class="xpe-toolbar lx-barra"><button type="button" data-lx="restaurar" ${sel?.podeRestaurar ? '' : 'disabled'}>↩ Restaurar</button><button type="button" data-lx="apagar" ${sel ? '' : 'disabled'}>✖ Apagar de vez</button><span class="xpe-sep"></span><button type="button" data-lx="esvaziar" ${itens.length ? '' : 'disabled'}>🗑 Esvaziar Lixeira</button><button type="button" data-lx="atualizar">⟳</button></div>
      <p class="lx-info">${itens.length ? `${itens.length} item(ns). O que fica aqui é apagado de vez automaticamente depois de ${dias} dias.` : 'A Lixeira está vazia. 💗'}</p>
      <div class="lx-lista" role="listbox" aria-label="Itens na Lixeira">${itens.map(i => `<div class="lx-item ${i.id === selecionado ? 'is-sel' : ''}" role="option" tabindex="0" aria-selected="${i.id === selecionado}" data-item="${esc(i.id)}">
        <span class="lx-ico lx-ico-${esc(i.tipo)}" aria-hidden="true"></span>
        <span class="lx-txt"><strong>${esc(i.titulo)}</strong><small>${esc(i.tipoNome)}${i.detalhe ? ' · ' + esc(i.detalhe) : ''}</small></span>
        <span class="lx-data">${i.tipo === 'entrega' ? 'não aprovado em ' : 'apagado em '}${esc(quando(i.apagado_em))}${i.abrir ? ` · <a href="${esc(i.abrir)}" target="_blank" rel="noopener">abrir</a>` : ''}</span></div>`).join('')}</div>
      <p class="lx-status" role="status"></p></div>`;
  }
  const status = t => { const s = box.querySelector('.lx-status'); if (s) s.textContent = t; };

  box.addEventListener('click', async e => {
    const it = e.target.closest('[data-item]'), b = e.target.closest('[data-lx]');
    if (it && !e.target.closest('a')) { selecionado = it.dataset.item; return desenhar(); }
    if (!b) return;
    const sel = itens.find(i => i.id === selecionado);
    try {
      if (b.dataset.lx === 'atualizar') return carregar();
      if (b.dataset.lx === 'restaurar' && sel) { await api(`lixeira/${encodeURIComponent(sel.id)}/restaurar`, {}); selecionado = null; await carregar(); status(`"${sel.titulo}" voltou para o lugar original.`); }
      if (b.dataset.lx === 'apagar' && sel) { if (!confirm(`Apagar "${sel.titulo}" de vez? Não dá para desfazer.`)) return; await api(`lixeira/${encodeURIComponent(sel.id)}/apagar`, {}); selecionado = null; await carregar(); status('Apagado de vez.'); }
      if (b.dataset.lx === 'esvaziar') { if (!confirm(`Esvaziar a Lixeira? ${itens.length} item(ns) serão apagados de vez. Não dá para desfazer.`)) return; await api('lixeira/esvaziar', {}); selecionado = null; await carregar(); status('Lixeira esvaziada.'); }
    } catch (error) { status(error.message); }
  });
  box.addEventListener('dblclick', e => { const it = e.target.closest('[data-item]'); if (it) { selecionado = it.dataset.item; box.querySelector('[data-lx="restaurar"]:not([disabled])')?.click(); } });
  document.addEventListener('click', e => { if (e.target.closest('[data-xp-action="lixeira"]')) carregar(); });
  // Depois de qualquer "apagar" no sistema, o ícone já mostra a lixeira cheia.
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const r = await fetchOriginal(...args);
    try { const [url, opt] = args; if (opt?.method === 'POST' && /\/api\//.test(String(url)) && /excluir|delete|apagar|restaurar|esvaziar|review/.test(String(url) + String(opt.body || ''))) setTimeout(carregar, 300); } catch {}
    return r;
  };
  carregar(); setInterval(carregar, 60000);
})();
