// Álbuns de projeto: amplia as telas e pausa a música do site quando um vídeo começa.
(() => {
  document.querySelectorAll('.prj-video').forEach(v => v.addEventListener('play', () => { const a = document.querySelector('#mini-audio'); if (a && !a.paused) a.pause(); }));
  const telas = [...document.querySelectorAll('.prj-telas a')];
  if (!telas.length || !window.HTMLDialogElement) return; // sem suporte, o link abre a imagem em outra aba
  const d = document.createElement('dialog'); d.className = 'prj-zoom';
  d.innerHTML = '<div class="prj-zoom-barra"><span aria-live="polite"></span><button type="button" data-z="-1" aria-label="Tela anterior">‹</button><button type="button" data-z="1" aria-label="Próxima tela">›</button><button type="button" data-z="x" aria-label="Fechar">×</button></div><div class="prj-zoom-rola" tabindex="0"><img alt=""></div>';
  document.body.append(d);
  let i = 0;
  const mostra = n => { i = (n + telas.length) % telas.length; const m = telas[i].querySelector('img'), g = d.querySelector('img'); g.src = telas[i].href; g.classList.toggle('larga', m.getAttribute('width') > Number(m.getAttribute('height'))); g.parentElement.scrollTo(0, 0); g.alt = m.alt; d.querySelector('span').textContent = telas[i].parentElement.querySelector('figcaption').textContent + ' (' + (i + 1) + ' de ' + telas.length + ')'; };
  telas.forEach((a, n) => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); mostra(n); d.showModal(); }));
  d.addEventListener('click', e => { const z = e.target.closest('[data-z]')?.dataset.z; if (z === 'x' || e.target === d) d.close(); else if (z) mostra(i + Number(z)); });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') mostra(i - 1); if (e.key === 'ArrowRight') mostra(i + 1); });
})();
