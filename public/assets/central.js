// Central da Mary: Atendimentos (Nena e Nany) e Base de conhecimento. Só aparece para a administração.
(function central() {
  const boxA = document.querySelector('#central-atendimentos'), boxK = document.querySelector('#central-conhecimento');
  if (!boxA || !boxK) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = iso => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const STATUS = { ia: 'Atendimento com IA', aguardando_mary: 'Aguardando Mary', humano: 'Atendimento humano', encerrado: 'Encerrado' };
  const WHO = { visitante: 'Visitante', cliente: 'Cliente', nena: 'Nena', nany: 'Nany', mary: 'Mary', sistema: 'Sistema' };
  async function api(path, body) {
    const r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const d = await r.json(); if (!r.ok) throw Error(d.error || 'Erro'); return d;
  }

  fetch('/api/theme').then(r => r.json()).then(t => {
    if (t.role !== 'admin' || new URLSearchParams(location.search).get('visao') === 'cliente') return; // em "Ver como cliente" ficam só os itens do cliente
    document.querySelectorAll('[data-admin-only]').forEach(el => { el.hidden = false; });
    document.querySelectorAll('[data-client-only]').forEach(el => { el.hidden = true; });
    loadList();
    // a cada 5 s confere mensagens novas (aviso + som); a lista só é redesenhada quando algo mudou
    const assinatura = () => JSON.stringify(items.map(i => [i.id, i.mensagens, i.status, i.naoLido]));
    setInterval(async () => { const antes = assinatura(); await badge(); if (!document.querySelector('#xp-atendimentos').hidden && assinatura() !== antes) loadList(true); }, 5000);
  }).catch(() => {});

  // ---------- Atendimentos ----------
  let filter = 'abertos', current = null, items = [];
  const vistosLista = new Map();
  async function badge() {
    try { items = (await api('atendimentos')).items; } catch { return; }
    // mensagem nova numa conversa que não está aberta na tela: aviso no canto + som
    for (const i of items) {
      const antes = vistosLista.get(i.id); vistosLista.set(i.id, i.mensagens);
      const aberta = i.id === current && !document.querySelector('#xp-atendimentos')?.hidden && document.hasFocus();
      if (antes !== undefined && i.mensagens > antes && i.naoLido && !aberta && window.MaryChat) {
        MaryChat.aviso({ titulo: 'Atendimentos · ' + i.origem, nome: i.quem.split(' · ')[0], texto: i.ultima, abrir: () => { document.querySelector('#xp-start-menu [data-xp-action="atendimentos"]')?.click(); openDetail(i.id); } });
        window.MaryWinks?.messageSound();
      }
    }
    const n = items.filter(i => i.naoLido).length;
    document.querySelectorAll('[data-xp-action="atendimentos"] span').forEach(s => { s.dataset.badge = n || ''; });
  }
  async function loadList(keep) {
    await badge();
    const shown = items.filter(i => filter === 'todos' || (filter === 'abertos' ? i.status !== 'encerrado' : i.status === filter));
    const list = shown.map(i => `<button type="button" class="at-item ${i.naoLido ? 'is-unread' : ''} ${current === i.id ? 'is-current' : ''}" data-at="${esc(i.id)}"><span class="at-origin">${esc(i.origem)}</span><strong>${esc(i.quem)}</strong><span class="at-last">${esc(i.ultima)}</span><span class="at-meta"><span class="at-status st-${esc(i.status)}">${esc(STATUS[i.status])}</span> · ${esc(i.responsavel)} · ${esc(when(i.atualizado))}</span></button>`).join('') || '<p class="at-empty">Nenhum atendimento aqui.</p>';
    const scroll = boxA.querySelector('.at-list')?.scrollTop || 0;
    boxA.innerHTML = `<div class="at-wrap"><div class="at-side"><div class="at-filters" role="group" aria-label="Filtrar">${[['abertos', 'Abertos'], ['aguardando_mary', 'Aguardando'], ['humano', 'Humano'], ['encerrado', 'Encerrados'], ['todos', 'Todos']].map(([k, l]) => `<button type="button" data-filter="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}</div><div class="at-list">${list}</div></div><div class="at-detail" id="at-detail">${current ? '' : '<p class="at-empty">Escolha um atendimento para ver a conversa.</p>'}</div></div>`;
    boxA.querySelector('.at-list').scrollTop = scroll;
    if (current) openDetail(current, keep);
  }
  let vistos = 0; // quantas mensagens da conversa aberta já foram mostradas (para o modo ao vivo)
  async function openDetail(id, keep) {
    if (current !== id) vistos = 0;
    current = id;
    const target = boxA.querySelector('#at-detail');
    let d; try { d = await api('atendimentos/' + id); } catch (e) { target.textContent = e.message; return; }
    const draft = keep ? target.querySelector('textarea')?.value : '';
    const tinhaFoco = keep && target.querySelector('textarea') === document.activeElement;
    target.innerHTML = `<header class="at-head"><div><strong>${esc(d.quem)}</strong><small>${esc(d.origem)} · iniciado em ${esc(when(d.criado))}</small></div><span class="at-status st-${esc(d.status)}">${esc(STATUS[d.status])}</span></header>
      ${d.motivo ? `<p class="at-motivo"><b>Motivo da transferência:</b> ${esc(d.motivo)}</p>` : ''}
      <div class="at-log">${d.transcript.map(e => `<div class="at-msg from-${esc(e.from)}" data-n="${e.n}"><b>${esc(WHO[e.from] || e.from)}</b> <small>${esc(when(e.at))}</small>${e.text ? `<p>${esc(e.text)}</p>` : ''}${e.nudge ? `<p class="mary-nudge-linha">📳 ${e.from === 'mary' ? 'Você chamou a atenção.' : 'chamou sua atenção!'}</p>` : ''}${e.wink ? `<div data-wk-entry="${esc(e.wink)}" data-quem="${esc(WHO[e.from] || e.from)}"></div>` : ''}</div>`).join('')}</div>
      <div class="at-actions">${d.status !== 'humano' ? '<button type="button" data-act="assumir">Assumir conversa</button>' : '<button type="button" data-act="devolver">Devolver para a IA</button>'}${d.status !== 'encerrado' ? '<button type="button" data-act="encerrar">Encerrar</button>' : ''}<button type="button" data-act="excluir" class="danger">Excluir conversa</button></div>
      <form class="at-reply"><div class="mary-chat-tools"><button type="button" data-wk-btn="emoji" aria-label="Inserir emoticon" title="Emoticons">😊</button><button type="button" data-wk-btn="wink" aria-label="Enviar um wink" title="Winks">😉 <small>Winks</small></button><button type="button" data-wk-btn="nudge" aria-label="Chamar atenção" title="Chamar atenção">📳 <small>Chamar atenção</small></button><span class="at-aovivo" title="A conversa atualiza sozinha">● ao vivo</span></div><label class="mary-sr" for="at-text">Responder</label><textarea id="at-text" maxlength="3000" placeholder="Escreva sua resposta (você assume a conversa ao enviar)"></textarea><button>Enviar como Mary</button></form>`;
    if (draft) target.querySelector('textarea').value = draft;
    if (tinhaFoco) { const t = target.querySelector('textarea'); t.focus(); t.selectionStart = t.selectionEnd = t.value.length; }
    const log = target.querySelector('.at-log'); log.scrollTop = log.scrollHeight;
    // Mensagens novas do visitante/cliente: som e wink (modo ao vivo).
    const novas = vistos ? d.transcript.filter(e => e.n > vistos && ['visitante', 'cliente'].includes(e.from)) : [];
    vistos = d.transcript.length ? d.transcript.at(-1).n : 0;
    target.dataset.status = d.status;
    if (window.MaryWinks) {
      log.querySelectorAll('[data-wk-entry]').forEach(async ph => { const n = +ph.closest('[data-n]').dataset.n; ph.replaceWith(await MaryWinks.linha(ph.dataset.wkEntry, ph.dataset.quem, target, { tocar: novas.some(e => e.n === n) })); });
      const chamou = novas.find(e => e.nudge);
      if (chamou && window.MaryChat) MaryChat.wink({ name: WHO[chamou.from] || 'Cliente', avatar: '/assets/ma-ry-logo-transparente.png' });
      else if (novas.length) MaryWinks.messageSound();
    }
    boxA.querySelectorAll('.at-item').forEach(b => b.classList.toggle('is-current', b.dataset.at === id));
  }
  boxA.addEventListener('click', async e => {
    const f = e.target.closest('[data-filter]'), item = e.target.closest('[data-at]'), act = e.target.closest('[data-act]');
    try {
      if (f) { filter = f.dataset.filter; current = null; await loadList(); }
      else if (item) { await openDetail(item.dataset.at); item.classList.remove('is-unread'); }
      else if (act) {
        if (act.dataset.act === 'excluir' && !confirm('Excluir esta conversa definitivamente? Não dá para desfazer.')) return;
        await api('atendimentos/' + current, { action: act.dataset.act });
        if (act.dataset.act === 'excluir') current = null;
        await loadList(true);
      }
    } catch (error) { alert(error.message); }
  });
  // Modo ao vivo: com a janela aberta, a conversa escolhida atualiza a cada 3 segundos.
  setInterval(async () => {
    if (!current || document.querySelector('#xp-atendimentos')?.hidden || document.hidden) return;
    try { const d = await api('atendimentos/' + current); if (d.transcript.length && d.transcript.at(-1).n !== vistos) openDetail(current, true); } catch {}
  }, 3000);
  boxA.addEventListener('click', e => {
    const b = e.target.closest('.at-reply [data-wk-btn]'); if (!b || !window.MaryWinks) return;
    const t = boxA.querySelector('.at-reply textarea');
    if (b.dataset.wkBtn === 'nudge') { window.MaryChat?.attentionSound(); const det = boxA.querySelector('#at-detail'); det?.classList.add('wk-treme'); setTimeout(() => det?.classList.remove('wk-treme'), 1000); b.disabled = true; setTimeout(() => { b.disabled = false; }, 20000); api('atendimentos/' + current, { action: 'responder', text: '', nudge: true }).then(() => openDetail(current, true)).catch(error => alert(error.message)); return; }
    if (b.dataset.wkBtn === 'emoji') MaryWinks.emojiPicker(b, em => { const a = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, a) + em + t.value.slice(t.selectionEnd ?? a); t.focus(); t.selectionStart = t.selectionEnd = a + em.length; });
    else MaryWinks.winkPicker(b, async w => {
      try { MaryWinks.play(w, boxA.querySelector('#at-detail'), { force: true }); await api('atendimentos/' + current, { action: 'responder', text: '', wink: w.id }); await openDetail(current, true); } catch (error) { alert(error.message); }
    });
  });
  boxA.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target.matches('.at-reply textarea')) { e.preventDefault(); e.target.form.requestSubmit(); } });
  boxA.addEventListener('submit', async e => {
    e.preventDefault();
    const t = e.target.querySelector('textarea'); if (!t.value.trim()) return;
    try { await api('atendimentos/' + current, { action: 'responder', text: t.value }); t.value = ''; await loadList(true); } catch (error) { alert(error.message); }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-xp-action="atendimentos"]')) loadList(true); if (e.target.closest('[data-xp-action="conhecimento"]')) loadKb(); });

  // ---------- Agenda (Google) ----------
  const boxG = document.querySelector('#central-agenda');
  async function loadAgenda() {
    if (!boxG) return;
    let s; try { s = await api('google'); } catch (e) { boxG.textContent = e.message; return; }
    const params = new URLSearchParams(location.search);
    const aviso = params.get('google') === 'conectado' ? '<p class="ag-ok">Google Agenda conectado! 💗</p>' : params.get('google') === 'cancelado' ? '<p class="ag-warn">A conexão foi cancelada.</p>' : '';
    const status = !s.configurado
      ? '<p class="ag-warn">Falta configurar o acesso ao Google no servidor (GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET). O passo a passo está no LEIA-ME do projeto.</p>'
      : s.conectado
        ? `<p>Conectado à agenda <strong>${esc(s.conta || 'Google')}</strong>. A Nena consulta seus horários livres (segunda a sexta, 10h às 18h, reuniões de ${s.duracao} min) e marca direto na sua agenda.</p><div class="kb-buttons"><button type="button" data-ag="horarios">Ver próximos horários livres</button><button type="button" data-ag="desconectar" class="danger">Desconectar</button></div><div id="ag-livres"></div>`
        : '<p>Conecte sua conta do Google para a Nena marcar reuniões na sua agenda.</p><p><a class="ag-connect" href="/api/google/conectar">Conectar Google Agenda</a></p>';
    const list = s.reunioes.length ? '<ul class="ag-list">' + s.reunioes.map(r => `<li><strong>${esc(when(r.inicio))}</strong> · ${esc(r.nome)} · ${esc(r.contato)}${r.email ? ' · ' + esc(r.email) : ''}<br><small>${esc(r.assunto)}</small>${r.link ? ` · <a href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">abrir no Google Agenda</a>` : ''}<br><small class="ag-pend">Lembrete: enviar o link da reunião ao cliente.</small></li>`).join('') + '</ul>' : '<p class="at-empty">Nenhuma reunião marcada pela Nena.</p>';
    boxG.innerHTML = `<div class="ag-wrap">${aviso}<h3>Google Agenda</h3>${status}<h3>Próximas reuniões marcadas pela Nena</h3>${list}</div>`;
  }
  boxG?.addEventListener('click', async e => {
    const b = e.target.closest('[data-ag]'); if (!b) return;
    try {
      if (b.dataset.ag === 'desconectar') { if (!confirm('Desconectar o Google Agenda? A Nena deixa de marcar reuniões.')) return; await api('google/desconectar', {}); loadAgenda(); }
      if (b.dataset.ag === 'horarios') { const d = await api('google/horarios'); boxG.querySelector('#ag-livres').innerHTML = d.items.length ? '<ul class="ag-list">' + d.items.map(i => '<li>' + esc(i.quando) + '</li>').join('') + '</ul>' : '<p>Nenhum horário livre nos próximos dias úteis.</p>'; }
    } catch (error) { alert(error.message); }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-xp-action="agenda"]')) loadAgenda(); });
  if (new URLSearchParams(location.search).has('google')) fetch('/api/theme').then(r => r.json()).then(t => { if (t.role === 'admin') { document.querySelector('#xp-start-menu [data-xp-action="agenda"]')?.click(); } });

  // ---------- Base de conhecimento ----------
  let editing = null, kb = [];
  async function loadKb() {
    try { kb = (await api('conhecimento')).items; } catch (e) { boxK.textContent = e.message; return; }
    const item = kb.find(k => k.id === editing) || { titulo: '', categoria: '', conteudo: '', publico: 1, ordem: kb.length };
    boxK.innerHTML = `<div class="kb-wrap"><div class="kb-side"><button type="button" class="kb-new" data-kb-new>+ Nova informação</button>${kb.map(k => `<button type="button" class="kb-item ${k.id === editing ? 'is-current' : ''}" data-kb="${esc(k.id)}"><strong>${esc(k.titulo)}</strong><small>${esc(k.categoria || 'Sem categoria')} · ${k.publico ? 'Nena e Nany' : 'Só Nany'}</small></button>`).join('')}</div>
      <form class="kb-form"><h3>${editing ? 'Editar informação' : 'Nova informação'}</h3><p class="kb-help">As assistentes usam só o que está aqui para falar da MA RY. Escreva de forma clara e verdadeira.</p>
      <label>Título<input name="titulo" maxlength="140" required value="${esc(item.titulo)}"></label>
      <label>Categoria<input name="categoria" maxlength="60" value="${esc(item.categoria)}" placeholder="Serviços, Comercial, Processos…"></label>
      <label>Conteúdo<textarea name="conteudo" maxlength="6000" required>${esc(item.conteudo)}</textarea></label>
      <label class="kb-check"><input type="checkbox" name="publico" ${item.publico ? 'checked' : ''}> Informação pública: a Nena pode usar no site (sem marcar, só a Nany, para clientes logados)</label>
      <div class="kb-buttons"><button class="primary">Salvar</button>${editing ? '<button type="button" data-kb-delete class="danger">Excluir</button>' : ''}</div><p class="kb-status" role="status"></p></form></div>`;
  }
  boxK.addEventListener('click', async e => {
    if (e.target.closest('[data-kb-new]')) { editing = null; loadKb(); }
    const it = e.target.closest('[data-kb]'); if (it) { editing = it.dataset.kb; loadKb(); }
    if (e.target.closest('[data-kb-delete]') && confirm('Excluir esta informação da base?')) { await api('conhecimento/' + editing, { action: 'delete' }); editing = null; loadKb(); }
  });
  boxK.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await api('conhecimento' + (editing ? '/' + editing : ''), { titulo: f.get('titulo'), categoria: f.get('categoria'), conteudo: f.get('conteudo'), publico: f.get('publico') === 'on' });
      const saved = editing; await loadKb(); if (!saved) { editing = kb.find(k => k.titulo === f.get('titulo'))?.id || null; await loadKb(); }
      boxK.querySelector('.kb-status').textContent = 'Salvo. As assistentes já usam a versão nova.';
    } catch (error) { boxK.querySelector('.kb-status').textContent = error.message; }
  });
})();
