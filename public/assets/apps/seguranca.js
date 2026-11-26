// Segurança da conta: mostra em quantos aparelhos a conta está aberta e permite sair de todos os outros (mantém este).
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const data = iso => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  window.MaryAppsRegistro.seguranca = {
    montar(w) {
      const c = w.corpo; c.classList.add('sg');
      async function carregar(aviso = '') {
        let d; try { d = await fetch('/api/sessoes', { cache: 'no-store' }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }); }
        catch (e) { c.innerHTML = `<p>${esc(e.message)}</p>`; return; }
        const outras = d.items.filter(s => !s.atual).length;
        c.innerHTML = `<h3>🔒 Segurança da conta</h3>
          <p>Sua conta está aberta em <b>${d.items.length}</b> ${d.items.length === 1 ? 'aparelho' : 'aparelhos ou navegadores'}.</p>
          <ul class="sg-lista">${d.items.map(s => `<li>${s.atual ? '💻 <b>Este aparelho</b>' : '📱 Outro aparelho'} · entrou em ${esc(data(s.criada))} · vale até ${esc(data(s.expira))}</li>`).join('')}</ul>
          <button type="button" class="primary" data-encerrar${outras ? '' : ' disabled'}>Sair de todos os outros aparelhos${outras ? ` (${outras})` : ''}</button>
          <p class="sg-aviso" role="status">${esc(aviso)}</p>
          <p class="sg-dica">Use isto se você entrou num computador que não é seu ou se perdeu o celular. Sua senha é guardada protegida (nunca em texto puro), e a MA RY nunca pede senhas de redes sociais por aqui.</p>`;
      }
      c.addEventListener('click', async e => {
        if (!e.target.closest('[data-encerrar]')) return;
        if (!confirm('Sair da conta em todos os outros aparelhos? Este aqui continua conectado.')) return;
        const r = await fetch('/api/sessoes/encerrar-outras', { method: 'POST' }).then(r => r.json()).catch(() => ({}));
        carregar(r.encerradas != null ? `Pronto! ${r.encerradas} ${r.encerradas === 1 ? 'sessão encerrada' : 'sessões encerradas'}.` : 'Não deu para encerrar agora.');
      });
      carregar();
    },
  };
})();
