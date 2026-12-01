// MA RY Messenger · bate-papo da família (Cantinho das Crianças).
// Lista de contatos no jeito do Messenger (você no topo com status e recadinho, grupos Online e Offline) e
// janela de conversa igual à da Nena e da Nany, com a identidade da MA RY. Participam: as crianças, a Mary
// ("Tia Mary") e os adultos que ela liberar. Cada um só vê os contatos que a Mary permitiu.
// Fala com /api/criancas/conversas (o servidor confere tudo). Quem não participa não vê nada.
(function batePapo() {
  if (window.MaryBatePapo) return;
  const css = h => { if (!document.querySelector(`link[href^="${h}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.append(l); } };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const som = n => { try { window.MarySons?.tocar(n); } catch {} };
  const fotoOu = x => x?.foto ? `<img src="${esc(x.foto)}" alt="">` : `<span>${esc(x?.avatar || '🙂')}</span>`;
  // símbolo do bate-papo das crianças: dois amiguinhos (desenho próprio, nas cores da MA RY)
  const SIMBOLO = '<span class="bp-simbolo" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="18" cy="14" r="8" fill="#FB0790"/><path d="M4 40c0-9 6-15 14-15s14 6 14 15z" fill="#FB0790"/><circle cx="32" cy="18" r="7" fill="#B03D9F"/><path d="M20 42c1-8 6-13 12-13s12 5 12 13z" fill="#B03D9F"/><path d="M38 6c2-3 7-2 7 2 0 4-7 7-7 7s-7-3-7-7c0-4 5-5 7-2z" fill="#2e8b57"/></svg></span>';
  const NOME_STATUS = { disponivel: 'Disponível', ocupado: 'Ocupado', ausente: 'Ausente', invisivel: 'Invisível', offline: 'Offline' };
  async function api(caminho, corpo) {
    const r = await fetch('/api/criancas/conversas' + caminho, { method: corpo === undefined ? 'GET' : 'POST', cache: 'no-store', headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Não deu para falar com o bate-papo.');
    return d;
  }
  function aviso(txt) {
    const t = document.createElement('div'); t.className = 'bp-toast'; t.setAttribute('role', 'status'); t.textContent = txt;
    document.body.append(t); setTimeout(() => t.classList.add('is-sai'), 3800); setTimeout(() => t.remove(), 4400);
  }
  let dados = null, com = null, ultimoN = 0, timerConversa = null, raiz = null, lista = null, conversa = null, busca = '', ocultos = new Set();
  const listaAberta = () => lista && !lista.hidden;
  const conversaAberta = () => conversa && !conversa.hidden;
  const moldura = (x, grande) => `<span class="bp-moldura ${grande ? 'bp-moldura-g' : ''}" data-status="${esc(x.status || 'offline')}" style="--cor:${esc(x.cor || '#FB0790')}">${fotoOu(x)}</span>`;

  function montar() {
    css('/assets/chat.css'); css('/assets/flutuantes.css'); css('/assets/bate-papo.css');
    raiz = document.createElement('div');
    raiz.className = 'bp-raiz' + (document.body.classList.contains('client-os') ? ' bp-no-xp' : '') + (dados?.souMary && !document.body.classList.contains('kid-body') ? ' bp-so-cabeca' : '');
    raiz.innerHTML = `
      <section class="bp-lista" hidden aria-label="MA RY Messenger">
        <header class="bp-titulo"><span class="bp-logo" aria-hidden="true">m</span><strong>MA RY Messenger</strong><button type="button" class="bp-x" data-bp-fechar-lista aria-label="Minimizar">_</button><button type="button" class="bp-x bp-x-fechar" data-bp-fechar-lista aria-label="Fechar">×</button></header>
        <nav class="bp-menu" aria-hidden="true"><span>Arquivo</span><span>Contatos</span><span>Ações</span><span>Ferramentas</span><span>Ajuda</span></nav>
        <div class="bp-eu"></div>
        <div class="bp-busca"><input type="search" placeholder="procurar contatos…" aria-label="Procurar contatos"><span aria-hidden="true">🔍</span></div>
        <div class="bp-grupos" role="list"></div>
        <footer class="bp-rodape"><img src="/assets/ma-ry-logo-transparente.png" alt="MA RY"><span>Cantinho das Crianças<br><small>Só quem a tia Mary convidou 💗</small></span></footer>
      </section>
      <section class="msn-window bp-conversa-win" hidden aria-label="Conversa">
        <header class="msn-bar"><img src="/assets/mary-cabeca.webp" alt="" data-bp-foto><strong data-bp-titulo>Conversa</strong><button type="button" class="msn-btn" data-bp-fechar-conversa aria-label="Minimizar conversa">_</button><button type="button" class="msn-btn msn-close" data-bp-fechar-conversa aria-label="Fechar conversa">×</button></header>
        <div class="msn-menu" aria-hidden="true"><span>Arquivo</span><span>Editar</span><span>Ações</span><span>Ajuda</span></div>
        <div class="msn-body"><section class="mary-chat msn-estilo bp-conversa" aria-label="Conversa"></section></div>
      </section>
      <button type="button" class="nena-open bp-abrir" aria-expanded="false" aria-label="Bate-papo"><img src="/assets/mary-cabeca.webp" alt="">${document.body.classList.contains('kid-body') ? SIMBOLO : ''}<span>Bate-papo</span><b class="bp-badge" hidden></b></button>`;
    document.body.append(raiz);
    lista = raiz.querySelector('.bp-lista'); conversa = raiz.querySelector('.bp-conversa-win');
    raiz.querySelector('.bp-abrir').addEventListener('click', () => (listaAberta() ? fecharLista() : abrir()));
    lista.querySelectorAll('[data-bp-fechar-lista]').forEach(b => b.addEventListener('click', fecharLista));
    conversa.querySelectorAll('[data-bp-fechar-conversa]').forEach(b => b.addEventListener('click', () => { conversa.hidden = true; com = null; desenharLista(); }));
    lista.querySelector('.bp-busca input').addEventListener('input', e => { busca = e.target.value.trim().toLowerCase(); desenharLista(); });
    arrastar(lista, lista.querySelector('.bp-titulo')); arrastar(conversa, conversa.querySelector('.msn-bar'));
  }
  // as duas janelas se arrastam pela barra de título
  function arrastar(w, barra) {
    barra.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || e.button !== 0) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      Object.assign(w.style, { left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto' });
      const mover = ev => { w.style.left = Math.min(innerWidth - 60, Math.max(60 - r.width, ev.clientX - dx)) + 'px'; w.style.top = Math.min(innerHeight - 60, Math.max(0, ev.clientY - dy)) + 'px'; };
      const soltar = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); };
      addEventListener('pointermove', mover); addEventListener('pointerup', soltar);
    });
  }
  function trazerParaFrente() { try { window.focus(); } catch {} if (conversa) conversa.style.zIndex = String(100040); if (lista) lista.style.zIndex = String(100039); }
  function fecharLista() { lista.hidden = true; raiz.querySelector('.bp-abrir').setAttribute('aria-expanded', 'false'); }

  // ---------- lista de contatos ----------
  function desenharEu() {
    const eu = dados.eu, box = lista.querySelector('.bp-eu');
    box.innerHTML = `${moldura(eu, true)}<div class="bp-eu-info"><label class="bp-eu-nome"><b>${esc(eu.nome)}</b> <select aria-label="Meu status">${['disponivel', 'ocupado', 'ausente', 'invisivel'].map(s => `<option value="${s}" ${eu.status === s ? 'selected' : ''}>(${NOME_STATUS[s]})</option>`).join('')}</select></label>
      <input class="bp-recado" maxlength="80" value="${esc(eu.recado)}" placeholder="&lt;Compartilhe um recadinho&gt;" aria-label="Meu recadinho"></div>`;
    box.querySelector('select').addEventListener('change', async e => { try { await api('/_eu', { status: e.target.value }); dados.eu.status = e.target.value; desenharEu(); } catch (x) { aviso(x.message); } });
    const rec = box.querySelector('.bp-recado');
    const salvar = async () => { if (rec.value === (dados.eu.recado || '')) return; try { const r = await api('/_eu', { recado: rec.value }); dados.eu.recado = r.recado; rec.value = r.recado; } catch (x) { aviso(x.message); } };
    rec.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); rec.blur(); } });
    rec.addEventListener('blur', salvar);
  }
  function desenharLista() {
    if (!lista || !dados) return;
    const grupos = lista.querySelector('.bp-grupos');
    const filtro = k => !busca || k.nome.toLowerCase().includes(busca) || String(k.sub || '').toLowerCase().includes(busca);
    const on = dados.contatos.filter(k => k.online && filtro(k)), off = dados.contatos.filter(k => !k.online && filtro(k));
    const linha = k => `<button type="button" class="bp-linha ${com === k.chave ? 'is-atual' : ''} ${k.online ? '' : 'is-off'}" data-bp-com="${esc(k.chave)}" role="listitem">${moldura(k)}<span class="bp-linha-texto"><b>${esc(k.nome)}</b> <i>(${NOME_STATUS[k.status] || 'Offline'})</i><small>${esc(k.recado || k.sub || '')}</small></span>${k.naoLidas && com !== k.chave ? `<b class="bp-badge">${k.naoLidas}</b>` : ''}</button>`;
    const grupo = (id, titulo, itens) => `<div class="bp-grupo"><h3><span class="bp-grupo-ico" aria-hidden="true">${id === 'on' ? '💗' : '🤍'}</span>${titulo} (${itens.length}) <button type="button" data-bp-ocultar="${id}">[${ocultos.has(id) ? 'mostrar' : 'ocultar'}]</button></h3>${ocultos.has(id) ? '' : itens.map(linha).join('')}</div>`;
    grupos.innerHTML = grupo('on', 'Online', on) + grupo('off', 'Offline', off) + (dados.contatos.length ? '' : '<p class="bp-vazio">Ninguém liberado ainda.</p>');
    grupos.querySelectorAll('[data-bp-com]').forEach(b => b.addEventListener('click', () => conversar(b.dataset.bpCom)));
    grupos.querySelectorAll('[data-bp-ocultar]').forEach(b => b.addEventListener('click', () => { const g = b.dataset.bpOcultar; if (ocultos.has(g)) ocultos.delete(g); else ocultos.add(g); desenharLista(); }));
  }
  async function atualizar() {
    try {
      const antes = new Map((dados?.contatos || []).map(k => [k.chave, k.naoLidas]));
      const d = await api('');
      if (!d.participa) return;
      dados = d;
      const total = d.contatos.reduce((t, k) => t + (com === k.chave && conversaAberta() ? 0 : k.naoLidas), 0);
      const badge = raiz.querySelector('.bp-abrir .bp-badge'); badge.hidden = !total; badge.textContent = total;
      document.dispatchEvent(new CustomEvent('bate-papo-total', { detail: total }));
      for (const k of d.contatos) if (k.naoLidas > (antes.get(k.chave) || 0) && !(com === k.chave && conversaAberta())) {
        // chamou a atenção: a conversa abre sozinha e vem para a frente da página
        if (k.chamou) { trazerParaFrente(); abrir(k.chave); } else avisarNova(k);
      }
      if (listaAberta()) desenharLista();
    } catch {}
  }
  async function abrir(chave) {
    if (!dados) await atualizar();
    if (!dados) return;
    lista.hidden = false; raiz.querySelector('.bp-abrir').setAttribute('aria-expanded', 'true');
    desenharEu(); desenharLista();
    if (chave) conversar(chave);
  }

  // ---------- janela de conversa (igual à da Nena e da Nany) ----------
  // ---------- tudo o que o bate-papo da Nena e da Nany faz (MaryChat + MaryWinks, os mesmos arquivos) ----------
  const carregar = src => new Promise(ok => { if (document.querySelector(`script[src^="${src}"]`)) { const t = setInterval(() => { if ((src.includes('winks') ? window.MaryWinks : window.MaryChat)) { clearInterval(t); ok(); } }, 100); setTimeout(() => { clearInterval(t); ok(); }, 4000); return; } const x = document.createElement('script'); x.src = src; x.onload = ok; x.onerror = ok; document.head.append(x); });
  const pronto = (async () => { if (!window.MaryWinks) await carregar('/assets/winks.js'); if (!window.MaryChat) await carregar('/assets/chat.js'); })();
  function avisarNova(k, texto) {
    if (window.MaryWinks) MaryWinks.messageSound(); else som('moeda');
    const abrirConversa = () => { window.focus(); abrir(k.chave); };
    if (window.MaryChat?.aviso) MaryChat.aviso({ titulo: 'MA RY Messenger', nome: k.nome, texto: texto || 'Mandou uma mensagem.', avatar: k.foto || '/assets/icones/visitante.svg', abrir: abrirConversa });
    else aviso(`💬 ${k.nome} mandou mensagem!`);
  }
  async function conversar(chave) {
    await pronto;
    com = chave; ultimoN = 0; desenharLista();
    const k = dados.contatos.find(x => x.chave === chave) || { nome: '…', avatar: '🙂', cor: '#FB0790', status: 'offline' };
    conversa.hidden = false;
    conversa.querySelector('[data-bp-titulo]').textContent = k.nome + ' · Conversa';
    const foto = conversa.querySelector('[data-bp-foto]'); if (k.foto) { foto.src = k.foto; foto.hidden = false; } else foto.hidden = true;
    const eu = dados.eu, conv = conversa.querySelector('.bp-conversa');
    conv.innerHTML = `<div class="mary-chat-contact">${moldura(k)}<div><strong>${esc(k.nome)}</strong><small><span class="mary-chat-dot"></span><span class="mary-chat-state">${NOME_STATUS[k.status] || 'Offline'}${k.recado ? ' · ' + esc(k.recado) : ''}</span></small></div></div>
      <div class="msn-ferramentas mary-chat-tools" role="toolbar" aria-label="Ferramentas da conversa"><button type="button" data-wk-btn="wink" title="Winks"><span>😉</span><small>Winks</small></button><button type="button" data-wk-btn="nudge" title="Chamar atenção"><span>📳</span><small>Chamar atenção</small></button><button type="button" data-wk-btn="emoji" title="Emoticons"><span>😊</span><small>Emoticons</small></button><button type="button" data-wk-btn="cor" title="Cor da janela"><span>🎨</span><small>Cores</small></button><button type="button" data-ch-chamar="video" title="Chamada de vídeo"><span>📹</span><small>Vídeo</small></button><button type="button" data-ch-chamar="voz" title="Chamada de voz"><span>📞</span><small>Voz</small></button></div>
      <div class="msn-corpo"><div class="msn-esq"><div class="msn-para">Para: <b>${esc(k.nome)}</b> &lt;${esc(k.sub || 'MA RY Messenger')}&gt;</div><div class="mary-chat-log" role="log" aria-live="polite"></div>
        <div class="msn-entrada"><div class="msn-entrada-barra mary-chat-tools"><button type="button" data-wk-btn="emoji" aria-label="Inserir emoticon" title="Emoticons">😊 <small>▾</small></button><button type="button" data-wk-btn="wink" aria-label="Enviar um wink" title="Winks">😉 <small>Winks</small></button><button type="button" data-wk-btn="nudge" aria-label="Chamar atenção" title="Chamar atenção">📳</button><button type="button" data-wk-btn="cor" aria-label="Cor da janela" title="Cor da janela">🎨 <small>Fundos</small></button></div>
          <form class="mary-chat-form"><label class="mary-sr" for="bp-texto">Sua mensagem</label><textarea id="bp-texto" rows="3" maxlength="500" placeholder="Escreva aqui…" required></textarea><button type="submit" aria-label="Enviar">Enviar</button></form></div></div>
        <div class="msn-dir" aria-hidden="true"><div class="msn-foto bp-foto">${moldura(k, true)}</div><div class="msn-foto msn-foto-eu bp-foto">${moldura(eu, true)}</div></div></div>
      <p class="msn-status" data-msn-status>${k.online ? 'Online agora.' : 'Offline: vê quando entrar.'}</p>
      <p class="mary-chat-note">${dados.souMary ? 'Você conversa como "Tia Mary". As crianças não conseguem mandar telefone, e-mail nem links.' : '🔒 Telefone, endereço, e-mail e links ficam escondidos. A tia Mary acompanha as conversas para cuidar de todo mundo. 💗'}</p>`;
    conv.classList.add('mary-chat');
    const form = conv.querySelector('form'), ta = form.querySelector('textarea');
    const enviar = corpo => api('/' + encodeURIComponent(chave), corpo).then(puxar);
    // mesmas ferramentas da Nena e da Nany
    conv.addEventListener('click', e => {
      const ch = e.target.closest('[data-ch-chamar]');
      if (ch) { const alvo = dados.contatos.find(x => x.chave === chave) || k; if (!alvo.online) return aviso(alvo.nome + ' não está online agora. Chame quando a bolinha ficar verde. 💗'); if (!window.MaryChamada) return aviso('A chamada ainda está carregando.'); return MaryChamada.iniciar(alvo, ch.dataset.chChamar === 'video'); }
      const bt = e.target.closest('.mary-chat-tools [data-wk-btn]'); if (!bt) return;
      if (bt.dataset.wkBtn === 'nudge') {
        bt.disabled = true; setTimeout(() => { bt.disabled = false; }, 20000);
        window.MaryChat?.attentionSound();
        conv.classList.add('wk-treme'); setTimeout(() => conv.classList.remove('wk-treme'), 1000);
        enviar({ chamar: true }).catch(x => aviso(x.message)); return;
      }
      if (!window.MaryWinks) return aviso('Os winks ainda estão carregando.');
      if (bt.dataset.wkBtn === 'cor') return MaryWinks.corPicker(bt);
      if (bt.dataset.wkBtn === 'emoji') return MaryWinks.emojiPicker(bt, em => { const i = ta.selectionStart ?? ta.value.length, j = ta.selectionEnd ?? i; ta.value = ta.value.slice(0, i) + em + ta.value.slice(j); ta.focus(); ta.selectionStart = ta.selectionEnd = i + em.length; });
      MaryWinks.winkPicker(bt, w => { if (!w) return; MaryWinks.play(w, conv, { force: true }); enviar({ wink: w.id }).catch(x => aviso(x.message)); });
    });
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 110) + 'px'; });
    form.addEventListener('submit', async e => { e.preventDefault(); const texto = ta.value.trim(); if (!texto) return; ta.value = ''; try { await enviar({ texto }); } catch (x) { aviso(x.message); ta.value = texto; } });
    ta.focus();
    await puxar(); atualizar();
    clearInterval(timerConversa);
    timerConversa = setInterval(() => { if (com && conversaAberta()) puxar(); }, 2500);
  }
  async function puxar() {
    const chave = com; if (!chave) return;
    let d; try { d = await api(`/${encodeURIComponent(chave)}?depois=${ultimoN}`); } catch { return; }
    if (chave !== com) return;
    const conv = conversa.querySelector('.bp-conversa'), log = conv.querySelector('.mary-chat-log'); if (!log) return;
    const st = conv.querySelector('.mary-chat-state'); if (st) st.textContent = (NOME_STATUS[d.contato.status] || 'Offline') + (d.contato.recado ? ' · ' + d.contato.recado : '');
    const primeira = ultimoN === 0, barra = conv.querySelector('[data-msn-status]');
    for (const m of d.mensagens) {
      ultimoN = Math.max(ultimoN, m.n);
      const fresca = !primeira && !m.meu, quem = m.meu ? dados.eu.nome : d.contato.nome;
      const p = document.createElement('div'); p.className = 'mary-msg ' + (m.meu ? 'from-visitante' : d.contato.tia ? 'from-mary' : 'from-nena');
      const who = document.createElement('b'); who.textContent = quem + (m.texto ? ' diz:' : ''); p.append(who);
      if (m.texto) { const t = document.createElement('p'); t.textContent = m.texto; p.append(t); }
      if (m.chamar) {
        const t = document.createElement('p'); t.className = 'mary-nudge-linha'; t.textContent = '📳 ' + (m.meu ? 'Você chamou a atenção.' : quem + ' chamou sua atenção!'); p.append(t);
        if (fresca && window.MaryChat) { MaryChat.wink({ name: quem, avatar: d.contato.foto || '/assets/icones/visitante.svg' }); MaryChat.attentionSound(); }
        if (fresca) { conversa.hidden = false; trazerParaFrente(); }
      }
      if (m.wink && window.MaryWinks) MaryWinks.linha(m.wink, quem, conv, { tocar: fresca }).then(el => { p.append(el); log.scrollTop = log.scrollHeight; });
      if (fresca && !m.chamar && window.MaryWinks) MaryWinks.messageSound();
      if (fresca && (!conversaAberta() || !document.hasFocus())) avisarNova({ ...d.contato, chave }, m.texto || (m.wink ? '😉 enviou um wink' : '📳 chamou sua atenção'));
      if (!m.meu && barra) barra.textContent = 'Última mensagem recebida em ' + new Date(m.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + '.';
      log.append(p);
    }
    if (d.mensagens.length) log.scrollTop = log.scrollHeight;
  }

  window.MaryBatePapo = { abrir: chave => abrir(chave), atualizar };
  (async () => {
    try {
      const d = await api(''); if (!d.participa) return; dados = d; montar(); atualizar(); setInterval(atualizar, document.body.classList.contains('kid-body') ? 5000 : 15000);
      // chamadas de vídeo e voz: carrega e fica ouvindo quem chamar
      css('/assets/chamada.css');
      await carregar('/assets/chamada.js');
      window.MaryChamada?.vigiar(ch => (dados?.contatos || []).find(k => k.chave === ch));
    } catch {}
  })();
})();
