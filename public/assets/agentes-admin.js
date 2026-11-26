// Programas internos da fundadora: Nana (secretária), Mary · Estúdio (diretora criativa) e Tarefas dos agentes.
(function agentesAdmin() {
  if (!window.MaryChat || !document.querySelector('#xp-nana')) return;
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = iso => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  async function api(path, body) {
    const r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const d = await r.json(); if (!r.ok) throw Error(d.error || 'Erro'); return d;
  }
  const NOMES = { nena: 'Nena', nany: 'Nany', nana: 'Nana', mary: 'Mary', fundadora: 'Você', nana_coordenacao: 'Nana' };
  const SIT = { aberta: 'Aberta', em_andamento: 'Em andamento', aguardando_fundadora: 'Aguardando você', concluida: 'Concluída', cancelada: 'Cancelada' };

  fetch('/api/theme').then(r => r.json()).then(t => {
    if (t.role !== 'admin') return;
    const nana = MaryChat.create({
      assistant: 'nana', mount: $('#xp-nana .agent-chat'), avatar: '/assets/nana.svg', name: 'Nana', subtitle: 'Secretária executiva · IA', storageKey: 'mary-nana-conversa',
      greeting: 'Oi, chefe! Eu sou a Nana, sua secretária executiva. Quer o resumo do dia, organizar tarefas ou ver a agenda?',
      note: 'A Nana é uma IA e só usa dados reais do sistema. Ela não faz gastos nem fala com clientes.',
    });
    const mary = MaryChat.create({
      assistant: 'mary', mount: $('#xp-estudio .agent-chat'), avatar: '/galeria/f6680c95-6690-490b-acc8-d09b3d353f83', name: 'Mary (IA)', subtitle: 'Diretora criativa · IA', storageKey: 'mary-ia-conversa',
      greeting: 'Bora criar? Me manda a ideia, a peça ou a legenda que eu reviso, provoco e proponho. Nada sai daqui sem a sua aprovação. 💋',
      note: 'A Mary (IA) é uma inteligência artificial. Tudo o que ela cria é proposta: nada é publicado sem a sua aprovação.',
    });
    document.addEventListener('click', e => {
      if (e.target.closest('[data-xp-action="nana"]')) nana.start();
      if (e.target.closest('[data-xp-action="estudio"]')) { mary.start(); loadLibrary(); }
      if (e.target.closest('[data-xp-action="tarefas"]')) loadTasks();
    });
    setInterval(badge, 30000); badge();
  }).catch(() => {});

  // ---------- Estúdio: abas e biblioteca ----------
  $('#xp-estudio').addEventListener('click', e => {
    const tab = e.target.closest('[data-estudio-tab]'); if (!tab) return;
    $('#xp-estudio').querySelectorAll('[data-estudio-tab]').forEach(b => b.setAttribute('aria-selected', String(b === tab)));
    $('#xp-estudio .agent-chat').hidden = tab.dataset.estudioTab !== 'conversa';
    $('#estudio-biblioteca').hidden = tab.dataset.estudioTab !== 'biblioteca';
    if (tab.dataset.estudioTab === 'biblioteca') loadLibrary();
  });
  const TIPOS = { regra_de_marca: 'Regra de marca', quadro_autoral: 'Quadro autoral', repertorio: 'Repertório', referencia: 'Referência', correcao_autorizada: 'Correção autorizada' };
  async function loadLibrary() {
    const box = $('#estudio-biblioteca'); let items = [];
    try { items = (await api('biblioteca')).items; } catch (e) { box.textContent = e.message; return; }
    box.innerHTML = `<form class="lib-form"><strong>Adicionar à biblioteca</strong><select name="tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><input name="titulo" maxlength="160" placeholder="Título" required><textarea name="conteudo" maxlength="6000" placeholder="Descreva (ex.: os seus quatro quadros autorais, regras de voz, referências)" required></textarea><button>Guardar</button></form>
      <div class="lib-list">${items.length ? items.map(i => `<article><span class="lib-tag">${esc(TIPOS[i.tipo] || i.tipo)}</span><strong>${esc(i.titulo)}</strong><p>${esc(i.conteudo)}</p><button type="button" data-lib-del="${esc(i.id)}">Remover</button></article>`).join('') : '<p class="at-empty">A biblioteca está vazia. Comece pelos seus quatro quadros autorais.</p>'}</div>`;
  }
  $('#estudio-biblioteca').addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await api('biblioteca', { tipo: f.get('tipo'), titulo: f.get('titulo'), conteudo: f.get('conteudo') }); loadLibrary(); } catch (error) { alert(error.message); }
  });
  $('#estudio-biblioteca').addEventListener('click', async e => {
    const b = e.target.closest('[data-lib-del]'); if (!b || !confirm('Remover este item da biblioteca?')) return;
    await api('biblioteca/' + b.dataset.libDel, { action: 'delete' }); loadLibrary();
  });

  // ---------- Tarefas dos agentes ----------
  let filtroPara = 'todas', filtroSit = 'abertas', aba = 'tarefas';
  async function badge() {
    try { const n = (await api('tarefas?situacao=aguardando_fundadora')).items.length; document.querySelectorAll('[data-xp-action="tarefas"] span').forEach(s => { s.dataset.badge = n || ''; }); } catch {}
  }
  async function loadTasks() {
    const box = $('#central-tarefas');
    const head = `<div class="tk-head"><div class="at-filters">${[['tarefas', 'Tarefas'], ['registro', 'Registro de execuções']].map(([k, l]) => `<button type="button" data-tk-aba="${k}" aria-pressed="${aba === k}">${l}</button>`).join('')}</div>`;
    if (aba === 'registro') {
      let log = []; try { log = (await api('execucoes')).items; } catch (e) { box.textContent = e.message; return; }
      box.innerHTML = head + '</div><div class="tk-log">' + (log.map(l => `<div class="tk-row ${l.ok ? '' : 'is-error'}"><b>${esc(NOMES[l.agente] || l.agente)}</b> · ${esc(l.ferramenta)} · ${esc(when(l.em))} ${l.ok ? '✓' : '✕'}<small>${esc(l.resultado)}</small></div>`).join('') || '<p class="at-empty">Nenhuma ação registrada ainda.</p>') + '</div>';
      return;
    }
    let items = []; try { items = (await api(`tarefas?para=${filtroPara}&situacao=${filtroSit}`)).items; } catch (e) { box.textContent = e.message; return; }
    box.innerHTML = head + `<div class="at-filters">${[['todas', 'Todos'], ['nana', 'Nana'], ['mary', 'Mary']].map(([k, l]) => `<button type="button" data-tk-para="${k}" aria-pressed="${filtroPara === k}">${l}</button>`).join('')} ${[['abertas', 'Abertas'], ['aguardando_fundadora', 'Aguardando você'], ['concluida', 'Concluídas'], ['todas', 'Todas']].map(([k, l]) => `<button type="button" data-tk-sit="${k}" aria-pressed="${filtroSit === k}">${l}</button>`).join('')}</div></div>
      <form class="tk-new"><select name="para"><option value="nana">Para a Nana</option><option value="mary">Para a Mary</option></select><input name="titulo" maxlength="160" placeholder="Nova tarefa…" required><select name="prioridade"><option value="normal">Normal</option><option value="alta">Alta</option><option value="urgente">Urgente</option><option value="baixa">Baixa</option></select><button>Criar</button></form>
      <div class="tk-list">${items.map(t => `<article class="tk-item pr-${esc(t.prioridade)}"><header><strong>${esc(t.titulo)}</strong><span class="at-status st-${t.situacao === 'concluida' ? 'encerrado' : t.situacao === 'aguardando_fundadora' ? 'aguardando_mary' : 'ia'}">${esc(SIT[t.situacao])}</span></header>
        <small>${esc(NOMES[t.de] || t.de)} → ${esc(NOMES[t.para] || t.para)} · ${esc(t.prioridade)} · ${esc(when(t.criado))}</small>${t.descricao ? `<p>${esc(t.descricao)}</p>` : ''}
        <details><summary>Histórico (${t.historico.length})</summary><ul>${t.historico.map(h => `<li>${esc(when(h.em))} · ${esc(NOMES[h.por] || h.por)}: ${esc(h.evento)}</li>`).join('')}</ul></details>
        <div class="kb-buttons">${t.situacao !== 'concluida' ? `<button type="button" data-tk="${esc(t.id)}" data-sit="concluida">Concluir</button>` : ''}${t.situacao !== 'em_andamento' && t.situacao !== 'concluida' ? `<button type="button" data-tk="${esc(t.id)}" data-sit="em_andamento">Em andamento</button>` : ''}${t.situacao !== 'cancelada' && t.situacao !== 'concluida' ? `<button type="button" data-tk="${esc(t.id)}" data-sit="cancelada" class="danger">Cancelar</button>` : ''}${['concluida', 'cancelada'].includes(t.situacao) ? `<button type="button" data-tk="${esc(t.id)}" data-sit="aberta">Reabrir</button>` : ''}</div></article>`).join('') || '<p class="at-empty">Nenhuma tarefa aqui.</p>'}</div>`;
  }
  $('#central-tarefas').addEventListener('click', async e => {
    const a = e.target.closest('[data-tk-aba]'), p = e.target.closest('[data-tk-para]'), s = e.target.closest('[data-tk-sit]'), act = e.target.closest('[data-tk]');
    try {
      if (a) aba = a.dataset.tkAba; if (p) filtroPara = p.dataset.tkPara; if (s) filtroSit = s.dataset.tkSit;
      if (act) await api('tarefas/' + act.dataset.tk, { situacao: act.dataset.sit, nota: 'Pela fundadora' });
      if (a || p || s || act) { await loadTasks(); badge(); }
    } catch (error) { alert(error.message); }
  });
  $('#central-tarefas').addEventListener('submit', async e => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await api('tarefas', { para: f.get('para'), titulo: f.get('titulo'), prioridade: f.get('prioridade') }); loadTasks(); } catch (error) { alert(error.message); }
  });
})();
