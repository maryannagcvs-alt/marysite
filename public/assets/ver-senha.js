// Botão de olho em todo campo de senha do site (login, criar senha, contas das crianças e dos clientes):
// mostra ou esconde o que foi digitado. Funciona também em campos que aparecem depois (janelas e apps).
(function verSenha() {
  if (window.__maryVerSenha) return; window.__maryVerSenha = true;
  const estilo = document.createElement('style');
  estilo.textContent = '.vs-caixa{position:relative;display:block}.vs-caixa>input{width:100%;box-sizing:border-box;padding-right:2rem!important}' +
    '.vs-olho{all:unset;position:absolute;right:.4rem;top:50%;transform:translateY(-50%);width:1.25rem;height:1.25rem;display:grid;place-items:center;cursor:pointer;color:#8a6a7e;opacity:.7;border-radius:4px;transition:opacity .15s,color .15s}' +
    '.vs-olho svg{width:16px;height:16px;display:block}' +
    '.vs-olho:hover{opacity:1;color:#b03d9f}.vs-olho:focus-visible{opacity:1;outline:2px solid #fb0790;outline-offset:1px}';
  document.head.append(estilo);
  function preparar(campo) {
    if (campo.dataset.vs) return; campo.dataset.vs = '1';
    const caixa = document.createElement('span'); caixa.className = 'vs-caixa';
    campo.parentNode.insertBefore(caixa, campo); caixa.append(campo);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vs-olho';
    const OLHO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>';
    const FECHADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 20 20 4"/></svg>';
    const marcar = vis => { b.innerHTML = vis ? FECHADO : OLHO; b.setAttribute('aria-label', vis ? 'Esconder senha' : 'Mostrar senha'); b.setAttribute('aria-pressed', String(vis)); b.title = b.getAttribute('aria-label'); };
    marcar(false);
    b.addEventListener('click', () => { const vis = campo.type === 'password'; campo.type = vis ? 'text' : 'password'; marcar(vis); campo.focus(); });
    // ao enviar o formulário, volta a esconder
    campo.form?.addEventListener('submit', () => { campo.type = 'password'; marcar(false); });
    caixa.append(b);
  }
  const varrer = raiz => raiz.querySelectorAll?.('input[type=password]').forEach(preparar);
  const iniciar = () => { varrer(document); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches?.('input[type=password]')) preparar(n); else varrer(n); } }).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
