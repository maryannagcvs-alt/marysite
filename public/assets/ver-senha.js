// Botão de olho em todo campo de senha do site (login, criar senha, contas das crianças e dos clientes):
// mostra ou esconde o que foi digitado. Funciona também em campos que aparecem depois (janelas e apps).
(function verSenha() {
  if (window.__maryVerSenha) return; window.__maryVerSenha = true;
  const estilo = document.createElement('style');
  estilo.textContent = '.vs-caixa{position:relative;display:block}.vs-caixa>input{width:100%;box-sizing:border-box;padding-right:2.6rem!important}' +
    '.vs-olho{all:unset;position:absolute;right:.35rem;top:50%;transform:translateY(-50%);width:2rem;height:2rem;display:grid;place-items:center;cursor:pointer;border-radius:50%;font-size:1.05rem;line-height:1}' +
    '.vs-olho:hover,.vs-olho:focus-visible{background:#fb07901f;outline:2px solid #fb0790;outline-offset:1px}';
  document.head.append(estilo);
  function preparar(campo) {
    if (campo.dataset.vs) return; campo.dataset.vs = '1';
    const caixa = document.createElement('span'); caixa.className = 'vs-caixa';
    campo.parentNode.insertBefore(caixa, campo); caixa.append(campo);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vs-olho';
    const marcar = vis => { b.textContent = vis ? '🙈' : '👁️'; b.setAttribute('aria-label', vis ? 'Esconder senha' : 'Mostrar senha'); b.setAttribute('aria-pressed', String(vis)); b.title = b.getAttribute('aria-label'); };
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
