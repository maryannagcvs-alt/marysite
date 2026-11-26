// Central Jurídica (MA RY) e "Documentos e Autorizações" (cliente): registra os programas no lançador,
// coloca os atalhos no menu Iniciar, abre pelos avisos do sino e acrescenta a seção na ficha do cliente.
// Não altera os-apps.js: usa o registro público window.MaryApps.APPS.
(function juridicoLoader() {
  if (window.MaryJuridicoLoader || !document.body.classList.contains('client-os')) return;
  window.MaryJuridicoLoader = true;
  // Versão própria dos arquivos da Central: troque ao mudar apps/juridico.js ou juridico.css (em produção o cache é longo).
  const VERSAO = '4';
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = '/assets/juridico.css?v=' + VERSAO; document.head.append(css);
  const SRC = '/assets/apps/juridico.js?jv=' + VERSAO; // o lançador acrescenta "?v=1"; o "jv" garante endereço novo a cada versão
  function registrar() {
    const A = window.MaryApps?.APPS; if (!A) return false;
    A.juridico ||= { nome: 'Central Jurídica', icone: '⚖️', desc: 'Modelos, contratos, aceites e autorizações', src: SRC, largura: 1040, admin: true };
    A['documentos-autorizacoes'] ||= { nome: 'Documentos e Autorizações', icone: '📜', desc: 'Contratos, termos, aceites e portfólio', src: SRC, largura: 820 };
    return true;
  }
  const abrir = id => { if (registrar()) window.MaryApps.abrir(id); const m = document.querySelector('#xp-start-menu'); if (m) m.hidden = true; };
  function itemMenu(id, ico, nome, desc) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'os-menu-item jur-menu-item'; b.dataset.jurApp = id;
    b.innerHTML = `<span class="xp-ico os-emoji" aria-hidden="true">${ico}</span><span><b>${nome}</b><small>${desc}</small></span>`;
    b.addEventListener('click', e => { e.stopPropagation(); abrir(id); });
    return b;
  }
  let papel = null;
  fetch('/api/membro/eu', { cache: 'no-store' }).then(r => r.json()).then(d => {
    papel = d.conta?.papel || null;
    if (papel === 'admin' && new URLSearchParams(location.search).get('visao') === 'cliente') papel = 'client'; // "Ver como cliente"
    if (!registrar()) return;
    const col = document.querySelector('#xp-start-menu .xp-start-left'); if (!col || col.querySelector('[data-jur-app]')) return;
    if (papel === 'admin') col.append(itemMenu('juridico', '⚖️', 'Central Jurídica', 'Modelos, contratos, aceites e portfólio'));
    else if (papel) col.append(itemMenu('documentos-autorizacoes', '📜', 'Documentos e Autorizações', 'Contratos, termos e portfólio'));
  }).catch(() => {});

  // Avisos do sino que pertencem à Central Jurídica abrem o programa certo.
  document.addEventListener('click', e => {
    const n = e.target.closest('[data-janela="juridico"], [data-janela="documentos-autorizacoes"]'); if (!n) return;
    setTimeout(() => abrir(n.dataset.janela === 'juridico' && papel === 'admin' ? 'juridico' : 'documentos-autorizacoes'), 0);
  });

  // Ficha do cliente (janela Clientes da MA RY): nova aba "Documentos, Termos e Autorizações".
  const boxC = document.querySelector('#central-clientes');
  if (boxC) new MutationObserver(() => {
    const filtros = boxC.querySelector('.at-filters'); if (!filtros || filtros.querySelector('[data-jur-aba]')) return;
    const b = document.createElement('button'); b.type = 'button'; b.dataset.jurAba = '1'; b.setAttribute('aria-pressed', 'false'); b.textContent = 'Documentos, Termos e Autorizações';
    b.addEventListener('click', async () => {
      const atual = boxC.querySelector('.cl-item.is-current')?.dataset.cliente, body = boxC.querySelector('.cl-body'); if (!atual || !body) return;
      filtros.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      body.innerHTML = '<p class="os-carregando">Carregando…</p>';
      try { if (registrar()) await window.MaryApps.carregar('juridico'); window.MaryJuridico.secaoCliente(body, atual); } catch (err) { body.textContent = err.message; }
    });
    filtros.append(b);
  }).observe(boxC, { childList: true, subtree: true });
})();
