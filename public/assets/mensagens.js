// Mensagens: conversa humana e privada entre a Mary e o cliente, uma por projeto (estilo messenger dos anos 2000).
// Não é a Nany: aqui só escrevem a Mary (pelo painel administrativo) e o cliente (pela Área do Cliente).
// Qualquer elemento .msg-chat[data-chat-projeto="ID"] vira a janela "Fale com a Mary" (mesma interface do chat da Nany):
// fotos de perfil dos dois lados, winks, chamar atenção, emoticons, cores, stickers do Paint, anexos, "visto" e atualização ao vivo.
// Ao vivo: consulta curta em /api/conversa/:projeto (2,5 s com a aba à vista; a resposta só traz as mensagens quando algo mudou),
// "digitando…" do outro lado, "lida" que aparece sozinho e contador de mensagens novas nos ícones "Mensagens" + aviso no canto.
(function () {
  if (window.MaryMensagens) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hora = iso => { const d = new Date(iso); const hoje = new Date().toDateString() === d.toDateString(); return d.toLocaleString('pt-BR', hoje ? { hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
  const dia = iso => new Date(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  let souMary = null;
  const quemSou = () => souMary !== null ? Promise.resolve(souMary) : fetch('/api/projects', { cache: 'no-store' }).then(r => r.json()).then(d => (souMary = Boolean(d.admin))).catch(() => (souMary = false));
  const api = (url, corpo) => fetch(url, corpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) } : { cache: 'no-store' }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Não foi possível agora.'); return j; });

  // ---------- "Fale com a Mary": a mesma janela do chat da Nany (estilo MSN), mas a conversa é humana ----------
  // Cliente vê a foto da Mary em cima e a própria embaixo; a Mary vê a foto do cliente em cima e a dela embaixo.
  // Ferramentas do chat: winks, chamar atenção, emoticons, cores, stickers do Paint e anexos.
  const PADRAO = { mary: '/assets/mary-cabeca.webp', cliente: '/assets/icones/visitante.svg' };
  let stickersCarregando = null;
  function carregarStickers() {
    if (window.MaryStickers) return Promise.resolve(window.MaryStickersPronto).catch(() => {});
    if (!stickersCarregando) stickersCarregando = new Promise(ok => { const s = document.createElement('script'); s.src = '/assets/apps/paint-stickers.js?v=1'; s.onload = ok; s.onerror = ok; document.head.append(s); }).then(() => window.MaryStickersPronto).catch(() => {});
    return stickersCarregando;
  }
  const stickerPorId = id => (window.MaryStickers || []).find(s => s.id === id && !s.carregando);

  async function montar(el) {
    if (el.dataset.chatPronto) return; el.dataset.chatPronto = '1';
    const pid = el.dataset.chatProjeto, eu = await quemSou();
    const meuLado = eu ? 'mary' : 'cliente', outro = eu ? 'cliente' : 'mary';
    const P = encodeURIComponent(pid);
    let nomeOutro = eu ? (el.dataset.chatCliente || 'Cliente') : 'Mary';
    const fotoUrl = lado => '/api/conversa/' + P + '/foto?lado=' + lado;
    el.innerHTML = `<section class="mary-chat msn-estilo mary-chat-mary fale-mary" aria-label="${eu ? 'Conversa com o cliente' : 'Fale com a Mary'}">
      <div class="msn-ferramentas mary-chat-tools" role="toolbar" aria-label="Ferramentas da conversa"><button type="button" data-fm="wink" title="Winks"><span>😉</span><small>Winks</small></button><button type="button" data-fm="nudge" title="Chamar atenção"><span>📳</span><small>Chamar atenção</small></button><button type="button" data-fm="emoji" title="Emoticons"><span>😊</span><small>Emoticons</small></button><button type="button" data-fm="sticker" title="Stickers do Paint"><span>🖼️</span><small>Stickers</small></button><button type="button" data-fm="cor" title="Cor da janela"><span>🎨</span><small>Cores</small></button></div>
      <div class="msn-corpo">
        <div class="msn-esq">
          <div class="msn-para">Para: <b data-fm-nome>${esc(nomeOutro)}</b> &lt;${eu ? 'cliente da MA RY · conversa privada deste projeto' : 'Mary · resposta humana, de seg. a sex.'}&gt;</div>
          <div class="mary-chat-log" role="log" aria-live="polite" aria-label="Mensagens" tabindex="0"><p class="msg-vazio">Carregando conversa…</p></div>
          <p class="msg-digitando" aria-live="polite" hidden></p>
          <div class="msn-entrada">
            <div class="msn-entrada-barra mary-chat-tools"><button type="button" data-fm="emoji" aria-label="Inserir emoticon" title="Emoticons">😊 <small>▾</small></button><button type="button" data-fm="wink" aria-label="Enviar um wink" title="Winks">😉 <small>Winks</small></button><button type="button" data-fm="sticker" aria-label="Enviar um sticker" title="Stickers do Paint">🖼️ <small>Stickers</small></button><button type="button" data-fm="nudge" aria-label="Chamar atenção" title="Chamar atenção">📳</button><label class="fm-anexo" title="Anexar imagem, documento ou arquivo do projeto">📎 <small>Anexo</small><input type="file" name="arquivo" hidden></label><button type="button" data-fm="cor" aria-label="Cor da janela" title="Cor da janela">🎨 <small>Fundos</small></button></div>
            <form class="mary-chat-form"><label class="mary-sr" for="fm-${esc(pid)}">Sua mensagem</label><textarea id="fm-${esc(pid)}" name="texto" rows="3" maxlength="4000" placeholder="${eu ? 'Responder ao cliente…' : 'Escreva para a Mary…'}"></textarea><button type="submit" aria-label="Enviar">Enviar</button></form>
            <span class="msg-arquivo" hidden></span>
          </div>
        </div>
        <div class="msn-dir" aria-hidden="true">
          <div class="msn-foto"><img alt="" data-fm-foto="outro"></div>
          <div class="msn-foto msn-foto-eu"><img alt="" data-fm-foto="eu"></div>
        </div>
      </div>
      <p class="msn-status" data-msn-status>Nenhuma mensagem recebida ainda.</p>
      <p class="mary-chat-note">${eu ? 'O cliente vê esta conversa em "Fale com a Mary", na Área do Cliente. A Nany não participa daqui.' : 'Esta conversa é só entre você e a Mary. Para dúvidas rápidas sobre o sistema, a Nany ajuda no Messenger.'}</p></section>`;
    const box = el.querySelector('.mary-chat'), lista = el.querySelector('.mary-chat-log'), form = el.querySelector('form'), campo = form.texto;
    const arquivoEl = el.querySelector('.fm-anexo input'), info = el.querySelector('.msg-arquivo'), statusBar = el.querySelector('[data-msn-status]');
    // fotos: a do outro lado e a minha vêm da rota do projeto; sem foto no perfil, a padrão
    const fotoOutro = el.querySelector('[data-fm-foto="outro"]'), fotoEu = el.querySelector('[data-fm-foto="eu"]');
    const pintar = (img, url, padrao) => { img.closest('.msn-foto').classList.add('tem-foto'); img.onerror = () => { img.onerror = null; img.src = padrao; img.closest('.msn-foto').classList.remove('tem-foto'); }; img.src = url; };
    pintar(fotoOutro, fotoUrl(outro), PADRAO[outro]);
    pintar(fotoEu, fotoUrl(meuLado), PADRAO[meuLado]);
    document.addEventListener('mary-avatar', e => { if (el.isConnected) pintar(fotoEu, e.detail ? e.detail + '?v=' + Date.now() : PADRAO[meuLado], PADRAO[meuLado]); });
    const avatarOutro = () => fotoOutro.currentSrc || fotoOutro.src || PADRAO[outro];

    let enviando = false, versao = '', primeira = true, ultimoDia = '';
    const nos = new Map(); // id da mensagem -> elemento (só acrescenta o que chegou; o "visto" atualiza no lugar)
    const digEl = el.querySelector('.msg-digitando');
    const visivel = () => !document.hidden && (el.checkVisibility ? el.checkVisibility() : el.offsetParent !== null);
    el._visivel = visivel;
    const noFim = () => lista.scrollTop + lista.clientHeight >= lista.scrollHeight - 40;
    const nomeDe = m => m.de === meuLado ? (eu ? 'Mary' : 'Você') : (m.de === 'mary' ? 'Mary' : (nomeOutro || m.autor || 'Cliente'));

    function balao(m, fresh) {
      const meu = m.de === meuLado;
      const p = document.createElement('div');
      // mesmas classes do chat da Nany: quem está escrevendo fica "from-cliente" (azul), o outro lado "from-mary" (rosa)
      p.className = 'mary-msg ' + (meu ? 'from-cliente is-meu' : 'from-mary is-outro');
      const quem = document.createElement('b'); quem.textContent = nomeDe(m) + ((m.texto || m.arquivo || m.sticker) ? ' diz:' : ''); p.append(quem);
      if (m.texto) { const t = document.createElement('p'); t.textContent = m.texto; p.append(t); }
      if (m.arquivo) {
        const a = document.createElement('a'); a.href = '/api/file/' + P + '/' + encodeURIComponent(m.arquivo.id); a.target = '_blank'; a.rel = 'noopener';
        if (/^image\//.test(m.arquivo.tipo || '')) { a.className = 'msg-img'; const i = document.createElement('img'); i.src = a.href; i.alt = m.arquivo.nome; i.loading = 'lazy'; a.append(i); }
        else { a.className = 'msg-doc'; a.textContent = '📎 ' + m.arquivo.nome; }
        p.append(a);
      }
      if (m.sticker) {
        const s = document.createElement('div'); s.className = 'fm-sticker'; s.textContent = '🖼️';
        carregarStickers().then(() => { const st = stickerPorId(m.sticker); if (!st) { s.textContent = '🖼️ (sticker)'; return; } const estava = noFim(); s.textContent = ''; const i = document.createElement('img'); i.src = st.src; i.alt = 'Sticker: ' + st.nome; s.append(i); if (estava) i.onload = () => { lista.scrollTop = lista.scrollHeight; }; });
        p.append(s);
      }
      if (m.nudge) {
        const t = document.createElement('p'); t.className = 'mary-nudge-linha'; t.textContent = '📳 ' + (meu ? 'Você chamou a atenção.' : nomeDe(m) + ' chamou sua atenção!'); p.append(t);
        if (fresh && !meu) window.MaryChat?.wink({ name: nomeDe(m), avatar: avatarOutro() });
      }
      const h = document.createElement('small'); h.className = 'fm-hora'; h.innerHTML = esc(hora(m.at)) + (meu ? ' <span class="msg-estado"></span>' : ''); p.append(h);
      if (m.wink && window.MaryWinks) MaryWinks.linha(m.wink, nomeDe(m), box, { tocar: fresh && !meu }).then(w => { const estava = noFim(); p.insertBefore(w, h); if (estava) lista.scrollTop = lista.scrollHeight; });
      return p;
    }
    function estado(p, m) {
      const s = p.querySelector('.msg-estado'); if (!s) return;
      s.textContent = m.lidaEm ? '✓✓ visto' : '✓ enviada'; s.title = m.lidaEm ? 'Vista em ' + hora(m.lidaEm) : 'Enviada';
    }
    function desenhar(ms) {
      if (!ms.length) { lista.innerHTML = `<p class="msg-vazio">${eu ? 'Nenhuma mensagem ainda. Que tal dar um oi?' : 'Nenhuma mensagem ainda. Escreva para a Mary quando precisar. 💌'}</p>`; nos.clear(); ultimoDia = ''; primeira = false; return; }
      lista.querySelector('.msg-vazio')?.remove();
      const estava = noFim();
      let chegou = false;
      for (const m of ms) {
        let p = nos.get(m.id);
        if (!p) {
          const d = dia(m.at); if (d !== ultimoDia) { const sep = document.createElement('p'); sep.className = 'msg-dia'; sep.textContent = d; lista.append(sep); ultimoDia = d; }
          const fresh = !primeira && m.de !== meuLado;
          p = balao(m, fresh); nos.set(m.id, p); lista.append(p);
          if (fresh) { chegou = true; if (!m.nudge && !m.wink) window.MaryWinks?.messageSound?.(); }
        }
        estado(p, m);
      }
      const ultOutro = [...ms].reverse().find(m => m.de !== meuLado);
      if (ultOutro) statusBar.textContent = 'Última mensagem recebida em ' + new Date(ultOutro.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + '.';
      if (primeira || estava || chegou) lista.scrollTop = lista.scrollHeight;
      primeira = false;
    }
    async function atualizar(rolar) {
      if (!el.isConnected) return parar();
      try {
        const r = await api('/api/conversa/' + P + '?v=' + encodeURIComponent(rolar ? '' : versao));
        digEl.hidden = !r.digitando;
        digEl.textContent = r.digitando ? (eu ? nomeOutro + ' está digitando…' : 'A Mary está digitando…') : '';
        if (r.mensagens) { versao = r.versao; desenhar(r.mensagens); if (rolar) lista.scrollTop = lista.scrollHeight; }
        if (r.naoLidas && visivel()) api('/api/project/' + P, { kind: 'mensagens_lidas' }).then(() => window.MaryMensagens?.contar()).catch(() => {});
      } catch (e) { if (!nos.size) lista.innerHTML = `<p class="msg-vazio">${esc(e.message)}</p>`; versao = ''; }
    }
    // avisa o outro lado que está escrevendo (no máximo a cada 2,5 s; para quando envia ou apaga tudo)
    let avisouEm = 0;
    async function enviar(corpo) {
      info.hidden = true;
      await api('/api/project/' + P, { kind: 'mensagem', ...corpo });
      avisouEm = 0; await atualizar(true);
    }
    const erro = msg => { info.hidden = false; info.textContent = '⚠ ' + msg; };
    campo.addEventListener('input', () => {
      campo.style.height = 'auto'; campo.style.height = Math.min(campo.scrollHeight, 110) + 'px';
      if (!campo.value.trim()) { if (avisouEm) { avisouEm = 0; api('/api/conversa/' + P + '/digitando', { parou: true }).catch(() => {}); } return; }
      if (Date.now() - avisouEm < 2500) return;
      avisouEm = Date.now(); api('/api/conversa/' + P + '/digitando', {}).catch(() => {});
    });
    arquivoEl.addEventListener('change', () => { const f = arquivoEl.files[0]; info.hidden = !f; info.textContent = f ? '📎 ' + f.name + ' (vai junto)' : ''; });
    campo.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (enviando) return;
      const texto = campo.value.trim(), f = arquivoEl.files[0];
      if (!texto && !f) return campo.focus();
      enviando = true; const bt = form.querySelector('button'); bt.disabled = true; bt.textContent = 'Enviando…';
      try {
        let arquivo = null;
        if (f) {
          const fd = new FormData(); fd.append('file', f); fd.append('category', 'support'); fd.append('mensagem', '1');
          const r = await fetch('/api/upload/' + P, { method: 'POST', body: fd }); const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || 'Não deu para anexar o arquivo.'); arquivo = j.id;
        }
        await enviar({ texto, arquivo });
        campo.value = ''; campo.style.height = 'auto'; arquivoEl.value = '';
      } catch (err) { erro(err.message); }
      finally { enviando = false; bt.disabled = false; bt.textContent = 'Enviar'; campo.focus(); }
    });
    // ---------- ferramentas: winks, chamar atenção, emoticons, stickers do Paint e cores ----------
    function stickerPicker(anchor) {
      const aberto = box.querySelector('.fm-pop-sticker'); if (aberto) return aberto.remove();
      const pop = document.createElement('div'); pop.className = 'wk-pop fm-pop-sticker'; pop.innerHTML = '<div class="wk-pop-tit">Stickers do Paint</div><div class="fm-stickers"><p>Carregando…</p></div>';
      box.append(pop);
      const r = anchor.getBoundingClientRect(), rb = box.getBoundingClientRect();
      pop.style.left = Math.max(4, Math.min(r.left - rb.left, rb.width - 296)) + 'px';
      pop.style.top = (r.top - rb.top > 260 ? r.top - rb.top - 254 : r.bottom - rb.top + 4) + 'px';
      carregarStickers().then(() => {
        const itens = (window.MaryStickers || []).filter(s => !s.carregando);
        pop.querySelector('.fm-stickers').innerHTML = itens.length ? itens.map(s => `<button type="button" data-stk="${esc(s.id)}" title="${esc(s.nome)}" aria-label="Sticker: ${esc(s.nome)}"><img src="${s.src}" alt=""></button>`).join('') : '<p>Nenhum sticker disponível agora.</p>';
      });
      const fora = ev => { if (!pop.contains(ev.target) && !ev.target.closest('[data-fm="sticker"]')) fechar(); };
      const fechar = () => { pop.remove(); document.removeEventListener('pointerdown', fora, true); };
      setTimeout(() => document.addEventListener('pointerdown', fora, true), 0);
      pop.addEventListener('click', e => { const b = e.target.closest('[data-stk]'); if (!b) return; fechar(); enviar({ sticker: b.dataset.stk }).catch(err => erro(err.message)); });
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-fm]'); if (!b) return;
      const tipo = b.dataset.fm;
      if (tipo === 'sticker') return stickerPicker(b);
      if (!window.MaryWinks) return;
      if (tipo === 'nudge') {
        box.querySelectorAll('[data-fm="nudge"]').forEach(x => { x.disabled = true; setTimeout(() => { x.disabled = false; }, 20000); });
        window.MaryChat?.attentionSound(); box.classList.add('wk-treme'); setTimeout(() => box.classList.remove('wk-treme'), 1000);
        return enviar({ nudge: true }).catch(err => erro(err.message));
      }
      if (tipo === 'cor') return MaryWinks.corPicker(b);
      if (tipo === 'emoji') return MaryWinks.emojiPicker(b, em => { const a = campo.selectionStart ?? campo.value.length, z = campo.selectionEnd ?? a; campo.value = campo.value.slice(0, a) + em + campo.value.slice(z); campo.focus(); campo.selectionStart = campo.selectionEnd = a + em.length; });
      if (tipo === 'wink') return MaryWinks.winkPicker(b, w => { if (!w) return; MaryWinks.play(w, box, { force: true }); enviar({ wink: w.id }).catch(err => erro(err.message)); });
    });
    // a Mary vê o nome do cliente (vem da caixa de entrada) no lugar de "Cliente"
    el._definirNome = n => { if (!n || n === nomeOutro) return; nomeOutro = n; el.querySelector('[data-fm-nome]').textContent = n; };
    // ao vivo: 2,5 s com a conversa à vista; 15 s com a aba escondida ou a janela minimizada
    let timer = null, ultimaVez = 0;
    const ciclo = () => { if (!el.isConnected) return parar(); const passo = visivel() ? 2500 : 15000; if (Date.now() - ultimaVez >= passo - 100) { ultimaVez = Date.now(); atualizar(false); } };
    timer = setInterval(ciclo, 2500);
    const aoVoltar = () => { if (!document.hidden && el.isConnected) { ultimaVez = Date.now(); atualizar(false); } };
    document.addEventListener('visibilitychange', aoVoltar);
    function parar() { clearInterval(timer); document.removeEventListener('visibilitychange', aoVoltar); }
    ultimaVez = Date.now(); atualizar(true);
  }
  function varrer(raiz = document) { raiz.querySelectorAll?.('.msg-chat[data-chat-projeto]:not([data-chat-pronto])').forEach(montar); }
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches?.('.msg-chat[data-chat-projeto]')) montar(n); else varrer(n); } }).observe(document.documentElement, { childList: true, subtree: true });
  varrer();
  // ---------- Contador de mensagens novas + aviso no canto (Área do Cliente e painel da Mary) ----------
  // Cliente: número no ícone "Mensagens" (área de trabalho e menu Iniciar). Mary: aviso "Nova mensagem de cliente" e número na caixa de entrada.
  const vistas = new Map(); let primeiraContagem = true, contando = false;
  async function contar() {
    if (contando) return; contando = true;
    try {
      const r = await fetch('/api/conversa', { cache: 'no-store' }); if (!r.ok) return;
      const d = await r.json(); const eu = await quemSou();
      document.querySelectorAll('[data-xp-section="solicitacoes"]').forEach(b => { const alvo = b.querySelector('b') || b.querySelector('span'); if (alvo) alvo.dataset.badge = d.naoLidas || ''; });
      document.querySelectorAll('[data-mensagens-contador]').forEach(n => { n.dataset.badge = d.naoLidas || ''; });
      for (const p of d.projetos) {
        const antes = vistas.get(p.projetoId); vistas.set(p.projetoId, p.ultima.id);
        if (primeiraContagem || antes === p.ultima.id) continue;
        const aberta = [...document.querySelectorAll('.msg-chat[data-chat-projeto]')].some(c => c.dataset.chatProjeto === p.projetoId && c._visivel?.());
        if (aberta || !window.MaryChat?.aviso) continue;
        window.MaryChat.aviso({ titulo: eu ? 'Mensagens dos clientes' : 'Mensagens · MA RY', nome: eu ? (p.ultima.autor + ' · ' + p.titulo) : 'Mary', texto: p.ultima.texto, avatar: eu ? undefined : '/assets/mary-cabeca.webp',
          abrir: () => { window.focus(); if (eu) window.MaryApps?.abrir('mensagens', { projetoId: p.projetoId }); else document.querySelector('.xp-shortcut[data-xp-section="solicitacoes"]')?.click(); } });
        window.MaryWinks?.messageSound?.();
      }
      for (const id of [...vistas.keys()]) if (!d.projetos.some(p => p.projetoId === id)) vistas.delete(id);
      primeiraContagem = false;
    } catch {} finally { contando = false; }
  }
  if (document.querySelector('#xp-desktop, .xp-desktop')) {
    setTimeout(contar, 1500);
    setInterval(() => { if (!document.hidden) contar(); }, 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) contar(); });
  }
  window.MaryMensagens = { montar, varrer, contar };
})();
