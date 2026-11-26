// Bate-papo da família (Cantinho das Crianças): a MESMA janela do MSN da Nena e da Nany, para todos que participam:
// as crianças, a Mary ("Tia Mary") e os adultos que a Mary liberou. Cada um só vê os contatos que a Mary permitiu.
// Fala com /api/criancas/conversas (o servidor confere tudo). Quem não participa não vê nada.
(function batePapo() {
  if (window.MaryBatePapo) return;
  const css = h => { if (!document.querySelector(`link[href^="${h}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.append(l); } };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const som = n => { try { window.MarySons?.tocar(n); } catch {} };
  const fotoOu = x => x?.foto ? `<img src="${esc(x.foto)}" alt="">` : esc(x?.avatar || '🙂');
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
  let dados = null, com = null, ultimoN = 0, timerConversa = null, wrap = null, win = null;
  const aberto = () => win && !win.hidden;
  const avisarTotal = total => document.dispatchEvent(new CustomEvent('bate-papo-total', { detail: total }));

  function montar() {
    css('/assets/chat.css'); css('/assets/flutuantes.css'); css('/assets/bate-papo.css');
    wrap = document.createElement('div');
    wrap.className = 'mary-float bp-float' + (document.body.classList.contains('client-os') ? ' bp-no-xp' : '');
    wrap.innerHTML = `<section class="msn-window bp-janela" hidden aria-label="Bate-papo">
        <header class="msn-bar"><img src="/assets/mary-cabeca.webp" alt="" data-bp-foto><strong data-bp-titulo>Bate-papo</strong><button type="button" class="msn-btn" data-bp-fechar aria-label="Minimizar bate-papo">_</button><button type="button" class="msn-btn msn-close" data-bp-fechar aria-label="Fechar bate-papo">×</button></header>
        <div class="msn-menu" aria-hidden="true"><span>Arquivo</span><span>Editar</span><span>Ações</span><span>Ajuda</span></div>
        <div class="msn-body bp-corpo"><div class="bp-contatos" role="list" aria-label="Contatos"></div><section class="mary-chat msn-estilo bp-conversa" aria-label="Conversa"><p class="bp-vazio">Escolha com quem conversar. 💬</p></section></div>
      </section>
      <button type="button" class="nena-open bp-abrir" aria-expanded="false"><img src="/assets/mary-cabeca.webp" alt=""><span>Bate-papo</span><b class="bp-badge" hidden></b></button>`;
    document.body.append(wrap);
    win = wrap.querySelector('.bp-janela');
    wrap.querySelector('.bp-abrir').addEventListener('click', () => (aberto() ? fechar() : abrir()));
    win.querySelectorAll('[data-bp-fechar]').forEach(b => b.addEventListener('click', fechar));
  }
  function fechar() { win.hidden = true; wrap.classList.remove('is-open'); wrap.querySelector('.bp-abrir').setAttribute('aria-expanded', 'false'); }
  async function atualizar() {
    try {
      const antes = new Map((dados?.contatos || []).map(k => [k.chave, k.naoLidas]));
      const d = await api('');
      if (!d.participa) return;
      dados = d;
      const total = d.contatos.reduce((t, k) => t + (com === k.chave && aberto() ? 0 : k.naoLidas), 0);
      const badge = wrap.querySelector('.bp-badge'); badge.hidden = !total; badge.textContent = total;
      avisarTotal(total);
      for (const k of d.contatos) if (k.naoLidas > (antes.get(k.chave) || 0) && !(com === k.chave && aberto())) { som('moeda'); aviso(`💬 ${k.nome} mandou mensagem!`); }
      if (aberto()) desenharContatos();
    } catch {}
  }
  function desenharContatos() {
    const lista = win.querySelector('.bp-contatos');
    lista.innerHTML = dados.contatos.map(k => `<button type="button" class="bp-contato ${com === k.chave ? 'is-atual' : ''}" data-bp-com="${esc(k.chave)}" title="${esc(k.nome)}${k.online ? ' · online' : ''}"><span class="bp-av" style="--cor:${esc(k.cor)}">${fotoOu(k)}</span><span class="bp-dot ${k.online ? 'is-on' : ''}"></span><span class="bp-nome">${esc(k.nome)}</span>${k.naoLidas && com !== k.chave ? `<b class="bp-badge">${k.naoLidas}</b>` : ''}</button>`).join('') || '<p class="bp-vazio">Ninguém liberado ainda.</p>';
    lista.querySelectorAll('[data-bp-com]').forEach(b => b.addEventListener('click', () => conversar(b.dataset.bpCom)));
  }
  async function abrir(chave) {
    if (!dados) await atualizar();
    if (!dados) return;
    win.hidden = false; wrap.classList.add('is-open'); wrap.querySelector('.bp-abrir').setAttribute('aria-expanded', 'true');
    desenharContatos();
    const alvo = chave || com || dados.contatos.find(k => k.naoLidas)?.chave || dados.contatos[0]?.chave;
    if (alvo) conversar(alvo);
  }
  async function conversar(chave) {
    com = chave; ultimoN = 0; desenharContatos();
    const k = dados.contatos.find(x => x.chave === chave) || { nome: '…', avatar: '🙂', cor: '#FB0790' };
    win.querySelector('[data-bp-titulo]').textContent = k.nome + ' · Conversa';
    const foto = win.querySelector('[data-bp-foto]'); if (k.foto) { foto.src = k.foto; foto.hidden = false; } else foto.hidden = true;
    const eu = dados.eu;
    const conv = win.querySelector('.bp-conversa');
    conv.innerHTML = `<div class="mary-chat-contact"><span class="bp-av bp-av-g" style="--cor:${esc(k.cor)}">${fotoOu(k)}</span><div><strong>${esc(k.nome)}</strong><small><span class="mary-chat-dot"></span><span class="mary-chat-state">${k.online ? 'Online' : 'Offline · vê quando entrar'}</span></small></div></div>
      <div class="msn-corpo"><div class="msn-esq"><div class="msn-para">Para: <b>${esc(k.nome)}</b></div><div class="mary-chat-log" role="log" aria-live="polite"></div>
        <div class="msn-entrada"><div class="msn-entrada-barra mary-chat-tools"><button type="button" data-bp-emoji aria-label="Emoticons">😊 <small>▾</small></button><button type="button" data-bp-chamar title="Chamar atenção">📳 <small>Chamar atenção</small></button></div>
          <div class="bp-emojis" hidden>${['😀', '😂', '😍', '🥰', '😎', '🤩', '😜', '😢', '😡', '👍', '👏', '🎉', '💗', '⭐', '🐶', '🐱', '🦄', '⚽', '🎮', '🍕'].map(x => `<button type="button" data-emoji="${x}">${x}</button>`).join('')}</div>
          <form class="mary-chat-form"><label class="mary-sr" for="bp-texto">Sua mensagem</label><textarea id="bp-texto" rows="2" maxlength="500" placeholder="Escreva aqui…" required></textarea><button type="submit">Enviar</button></form></div></div>
        <div class="msn-dir" aria-hidden="true"><div class="msn-foto bp-foto" style="--cor:${esc(k.cor)}">${fotoOu(k)}</div><div class="msn-foto msn-foto-eu bp-foto" style="--cor:${esc(eu.cor)}">${fotoOu(eu)}</div></div></div>
      <p class="mary-chat-note">${dados.souMary ? 'Você conversa como "Tia Mary". As crianças não conseguem mandar telefone, e-mail nem links.' : '🔒 Telefone, endereço, e-mail e links ficam escondidos. A tia Mary acompanha as conversas para cuidar de todo mundo. 💗'}</p>`;
    const form = conv.querySelector('form'), ta = form.querySelector('textarea'), emojis = conv.querySelector('.bp-emojis');
    conv.querySelector('[data-bp-emoji]').addEventListener('click', () => { emojis.hidden = !emojis.hidden; });
    emojis.addEventListener('click', e => { const b = e.target.closest('[data-emoji]'); if (b) { ta.value += b.dataset.emoji; ta.focus(); } });
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    form.addEventListener('submit', async e => { e.preventDefault(); const texto = ta.value.trim(); if (!texto) return; ta.value = ''; try { await api('/' + encodeURIComponent(chave), { texto }); await puxar(); } catch (x) { aviso(x.message); ta.value = texto; } });
    conv.querySelector('[data-bp-chamar]').addEventListener('click', async () => { try { await api('/' + encodeURIComponent(chave), { chamar: true }); await puxar(); } catch (x) { aviso(x.message); } });
    ta.focus();
    await puxar(); atualizar();
    clearInterval(timerConversa);
    timerConversa = setInterval(() => { if (com && aberto()) puxar(); }, 2500);
  }
  async function puxar() {
    const chave = com; if (!chave) return;
    let d; try { d = await api(`/${encodeURIComponent(chave)}?depois=${ultimoN}`); } catch { return; }
    if (chave !== com) return;
    const log = win.querySelector('.bp-conversa .mary-chat-log'); if (!log) return;
    const st = win.querySelector('.bp-conversa .mary-chat-state'); if (st) st.textContent = d.contato.online ? 'Online' : 'Offline · vê quando entrar';
    const primeira = ultimoN === 0;
    for (const m of d.mensagens) {
      ultimoN = Math.max(ultimoN, m.n);
      const p = document.createElement('div'); p.className = 'mary-msg ' + (m.meu ? 'from-visitante' : d.contato.tia ? 'from-mary' : 'from-nena');
      const who = document.createElement('b'); who.textContent = (m.meu ? dados.eu.nome : d.contato.nome) + (m.chamar ? '' : ' diz:'); p.append(who);
      const t = document.createElement('p'); t.textContent = m.chamar ? (m.meu ? '📳 Você chamou a atenção.' : '📳 chamou sua atenção!') : m.texto; if (m.chamar) t.className = 'mary-nudge-linha'; p.append(t);
      log.append(p);
      if (!primeira && !m.meu) { if (m.chamar) { som('explosao'); win.classList.remove('bp-tremer'); void win.offsetWidth; win.classList.add('bp-tremer'); } else som('moeda'); }
    }
    if (d.mensagens.length) log.scrollTop = log.scrollHeight;
  }

  window.MaryBatePapo = { abrir: chave => abrir(chave), atualizar };
  (async () => {
    try { const d = await api(''); if (!d.participa) return; dados = d; montar(); atualizar(); setInterval(atualizar, 15000); } catch {}
  })();
})();
