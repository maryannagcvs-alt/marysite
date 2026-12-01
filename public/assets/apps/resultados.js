// Meus resultados (área do cliente): só os relatórios que a MA RY revisou e liberou.
// Tudo vem de /api/meus-resultados. Métrica que não foi medida não aparece; nada é estimado aqui.
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = d => String(d || '').split('-').reverse().join('/');
  const num = v => (v ?? 0).toLocaleString('pt-BR');
  const reais = c => ((Number(c) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const css = `.mr-res{padding:10px;font:13px/1.45 Tahoma,Verdana,sans-serif;color:#4a0b35}.mr-res h3{margin:.6rem 0 .3rem;color:#a4086b}.mr-res ul{list-style:none;margin:0;padding:0}
    .mr-res li button{width:100%;text-align:left;border:2px solid #f3c7a5;border-radius:10px;background:#fff;margin:.25rem 0;padding:.45rem .6rem;font:inherit;color:inherit;cursor:pointer}.mr-res li button:hover,.mr-res li button:focus-visible{border-color:#fb0790}
    .mr-ks{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}.mr-k{border:2px solid #ffd1ea;border-radius:10px;padding:6px 8px;background:#fff}.mr-k small{display:block;color:#8a5a72}.mr-k b{font-size:1.1rem}
    .mr-l{border-left:5px solid #fb0790;background:#fff0f6;border-radius:6px;padding:6px 10px;margin:6px 0}.mr-acoes{display:flex;gap:6px;flex-wrap:wrap;margin:.4rem 0}.mr-acoes button,.mr-acoes a{border:2px solid #fb0790;border-radius:999px;background:#fff;padding:.25rem .8rem;font:inherit;font-weight:700;color:#a4086b;cursor:pointer;text-decoration:none}
    .mr-res table{width:100%;border-collapse:collapse}.mr-res td,.mr-res th{border-bottom:1px solid #f3c7a5;padding:4px;text-align:left}.mr-vazio{color:#8a5a72}`;
  if (!document.getElementById('mr-res-css')) { const s = document.createElement('style'); s.id = 'mr-res-css'; s.textContent = css; document.head.append(s); }

  window.MaryAppsRegistro['meus-resultados'] = {
    async montar(w) {
      const c = w.corpo; c.classList.add('mr-res');
      const lista = async () => {
        c.innerHTML = '<p class="mr-vazio">Carregando…</p>';
        const d = await fetch('/api/meus-resultados', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ relatorios: [] }));
        c.innerHTML = `<h3>Seus relatórios</h3>${d.relatorios?.length ? `<ul>${d.relatorios.map(r => `<li><button type="button" data-rel="${esc(r.id)}"><b>${esc(r.titulo)}</b><br><small>${br(r.de)} a ${br(r.ate)} · liberado em ${br(String(r.liberado_em).slice(0, 10))}</small></button></li>`).join('')}</ul>` : '<p class="mr-vazio">Ainda não há relatório liberado. Quando a MA RY fechar os números de um período, ele aparece aqui.</p>'}`;
      };
      const tabela = (t, l) => l?.length ? `<h3>${t}</h3><table><tr><th></th><th>Publicações</th><th>Alcance médio</th></tr>${l.map(g => `<tr><td>${esc(g.nome)}</td><td>${g.posts}</td><td>${g.alcance_medio === null ? '—' : num(g.alcance_medio)}</td></tr>`).join('')}</table>` : '';
      const met = (m, d) => Object.entries(m).map(([k, v]) => `<div class="mr-k"><small>${esc(d.rotulos[k] || k)}</small><b>${d.dinheiro.includes(k) ? reais(v) : num(v)}</b></div>`).join('');
      const abrir = async id => {
        const r = await fetch('/api/meus-resultados/' + encodeURIComponent(id), { cache: 'no-store' }); if (!r.ok) return lista();
        const d = await r.json();
        c.innerHTML = `<div class="mr-acoes"><button type="button" data-voltar>← Relatórios</button><a href="/api/meus-resultados/${esc(d.id)}/pdf" target="_blank" rel="noopener">Baixar PDF</a></div>
          <h3>${esc(d.titulo)}</h3><p><small>${br(d.de)} a ${br(d.ate)}</small></p>${d.comentario ? `<div class="mr-l">${esc(d.comentario)}</div>` : ''}
          ${d.organico ? `<h3>Orgânico</h3><div class="mr-ks"><div class="mr-k"><small>Publicações</small><b>${d.organico.publicacoes}</b></div>${met(d.organico.metricas, d)}${d.organico.engajamento === null ? '' : `<div class="mr-k"><small>Engajamento</small><b>${num(d.organico.engajamento)}%</b></div>`}</div>${tabela('Por formato', d.organico.porFormato)}${tabela('Por pilar', d.organico.porPilar)}` : ''}
          ${d.pago ? `<h3>Anúncios</h3><div class="mr-ks">${met(d.pago.metricas, d)}${Object.entries(d.pago.indicadores).map(([k, v]) => `<div class="mr-k"><small>${k.toUpperCase()}</small><b>${k === 'ctr' ? num(v) + '%' : k === 'roas' ? num(v) : reais(v)}</b></div>`).join('')}</div>` : ''}
          ${d.leituras?.length ? `<h3>O que os números mostram</h3>${d.leituras.map(l => `<div class="mr-l"><b>${esc(l.texto)}</b><br>→ ${esc(l.acao)}</div>`).join('')}` : ''}
          ${d.semDados ? '<p class="mr-vazio">Sem números registrados neste período.</p>' : ''}`;
      };
      c.addEventListener('click', e => { const b = e.target.closest('[data-rel]'); if (b) return abrir(b.dataset.rel); if (e.target.closest('[data-voltar]')) lista(); });
      lista();
    },
  };
})();
