// Meu Painel (administradora): widgets com números reais do banco (/api/painel-admin). Cada widget abre o lugar certo.
// A ordem dos grupos pode ser trocada (↑ ↓) e fica guardada neste navegador.
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CHAVE = 'mary-painel-ordem';
  const lerOrdem = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch { return []; } };
  function abrirDestino(d) {
    if (d.app) return window.MaryApps?.abrir(d.app);
    const bt = document.querySelector(`#xp-start-menu [data-xp-action="${d.janela}"]`) || document.querySelector(`[data-xp-action="${d.janela}"]`);
    if (bt) bt.click();
    if (d.janela === 'crm') { document.querySelector('#xp-start-menu [data-xp-action="projects"]')?.click(); setTimeout(() => document.querySelector('#crm')?.scrollIntoView({ behavior: 'smooth' }), 700); }
  }
  window.MaryAppsRegistro.painel = {
    async montar(w) {
      const c = w.corpo; c.classList.add('pa');
      async function carregar() {
        if (!c.isConnected) return clearInterval(t);
        let d; try { d = await fetch('/api/painel-admin', { cache: 'no-store' }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }); }
        catch (e) { c.innerHTML = `<p class="pa-erro">Não deu para carregar o painel: ${esc(e.message)}</p>`; return; }
        const grupos = [...new Set(d.widgets.map(x => x.grupo))];
        const ordem = lerOrdem(); grupos.sort((a, b) => (ordem.indexOf(a) + 1 || 99) - (ordem.indexOf(b) + 1 || 99));
        c.innerHTML = `<p class="pa-topo">Atualizado às ${new Date(d.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · números reais do sistema · clique num quadro para abrir</p>`
          + grupos.map((g, i) => `<section class="pa-grupo"><h3><span>${esc(g)}</span><span class="pa-mover"><button type="button" data-mover="${esc(g)}" data-dir="-1" aria-label="Subir ${esc(g)}"${i ? '' : ' disabled'}>↑</button><button type="button" data-mover="${esc(g)}" data-dir="1" aria-label="Descer ${esc(g)}"${i < grupos.length - 1 ? '' : ' disabled'}>↓</button></span></h3><div class="pa-grade">${d.widgets.filter(x => x.grupo === g).map(x => `<button type="button" class="pa-w${x.alerta ? ' is-alerta' : ''}" data-w="${esc(x.id)}"><b>${esc(x.valor)}</b><span>${esc(x.titulo)}</span><small>${esc(x.detalhe)}</small></button>`).join('')}</div></section>`).join('')
          + (d.entregasPorCliente.length ? `<section class="pa-grupo"><h3><span>Entregas por cliente (período atual)</span></h3><table class="pa-tabela"><thead><tr><th>Projeto</th><th>Contratadas</th><th>Registradas</th><th>Faltam</th></tr></thead><tbody>${d.entregasPorCliente.map(e => `<tr><td>${esc(e.titulo)}</td><td>${e.contratadas}</td><td>${e.feitas}</td><td><b>${e.faltam}</b></td></tr>`).join('')}</tbody></table></section>` : '');
        c._dados = d; c._grupos = grupos;
      }
      c.addEventListener('click', e => {
        const mv = e.target.closest('[data-mover]');
        if (mv) { const g = c._grupos.slice(), i = g.indexOf(mv.dataset.mover), j = i + Number(mv.dataset.dir); if (j < 0 || j >= g.length) return; [g[i], g[j]] = [g[j], g[i]]; try { localStorage.setItem(CHAVE, JSON.stringify(g)); } catch {} return carregar(); }
        const b = e.target.closest('[data-w]'); if (!b) return;
        const x = c._dados.widgets.find(y => y.id === b.dataset.w); if (x) abrirDestino(x.abrir);
      });
      const t = setInterval(carregar, 60000);
      carregar();
    },
  };
})();
