// Wink opcional no scrap (só aparece se a MA RY ligar na Biblioteca de Winks). Vai junto para a aprovação.
(function scrapsWinks() {
  const form = document.getElementById('scrap-form'), box = form?.querySelector('.scrap-wink');
  if (!box || !window.MaryWinks) return;
  const hidden = box.querySelector('[name="winkId"]'), label = box.querySelector('[data-wk-escolhido]');
  MaryWinks.load().then(c => { box.hidden = !c.scraps || !c.items.length; });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-wk-limpar]')) { hidden.value = ''; label.textContent = ''; return; }
    const b = e.target.closest('[data-wk-btn]'); if (!b) return;
    MaryWinks.winkPicker(b, w => {
      hidden.value = w.id;
      label.innerHTML = '';
      const t = document.createElement('b'); t.textContent = w.nome;
      const x = document.createElement('button'); x.type = 'button'; x.dataset.wkLimpar = ''; x.textContent = 'tirar'; x.className = 'scrap-wink-tirar';
      label.append('Escolhido: ', t, ' ', x);
      MaryWinks.play(w, form, { force: true });
    });
  });
  form.addEventListener('reset', () => setTimeout(() => { hidden.value = ''; label.textContent = ''; }));
})();
