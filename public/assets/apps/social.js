// MA RY OS · telas sociais: Flogão, Presentes, Desafios criativos, publicar imagens e Moderação (administradora).
(function () {
  if (!document.querySelector('link[href^="/assets/apps/social.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/social.css?v=1'; document.head.append(L); }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const api = (p, b) => fetch(p, b === undefined ? { cache: 'no-store' } : b instanceof FormData ? { method: 'POST', body: b } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
    .then(async r => { const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error || 'Não deu certo. Tente de novo.'); e.status = r.status; throw e; } return d; });
  const data = s => { try { return new Date(s).toLocaleDateString('pt-BR'); } catch { return ''; } };
  let conta = null;
  const minhaConta = () => api('/api/membro/eu').then(d => (conta = d.conta)).catch(() => (conta = null));
  // Cadastro/entrada dentro da própria janela (nada de abrir outra janela por trás)
  const precisaConta = (box, depois) => {
    box.innerHTML = `<div class="sc-entrar"><div class="sc-entrar-topo"><span aria-hidden="true">📓</span><div><b>Seu Livro do Arraso em 30 segundos</b></div></div>
      <nav class="sc-abas"><button type="button" class="is-on" data-m="criar">Criar conta</button><button type="button" data-m="entrar">Já tenho conta</button></nav>
      <form class="sc-form" data-f="criar"><label>Como quer aparecer? <input name="nome" maxlength="40" required autocomplete="nickname" placeholder="ex.: Mari Glitter"></label><label>E-mail <input name="email" type="email" required autocomplete="email"></label><label>Senha (10+ caracteres) <input name="senha" type="password" minlength="10" required autocomplete="new-password"></label>
        <label class="sc-ck"><input type="checkbox" name="idade" required> Tenho 13 anos ou mais</label><label class="sc-ck"><input type="checkbox" name="aceite" required> Aceito a <a href="/privacidade" target="_blank" rel="noopener">política de privacidade</a></label>
        <button type="submit" class="os-btn">Criar meu Livro do Arraso ✨</button><p class="sc-msg" role="alert"></p></form>
      <form class="sc-form" data-f="entrar" hidden><label>E-mail <input name="email" type="email" required autocomplete="email"></label><label>Senha <input name="senha" type="password" required autocomplete="current-password"></label><button type="submit" class="os-btn">Entrar</button><p class="sc-msg" role="alert"></p></form></div>`;
    box.querySelector('.sc-abas').addEventListener('click', e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      box.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('is-on', x === b));
      box.querySelectorAll('form').forEach(f => (f.hidden = f.dataset.f !== b.dataset.m));
      box.querySelector(`form[data-f=${b.dataset.m}] input`)?.focus();
    });
    const pronto = async () => { await window.MaryConquistas?.sincronizar?.(); await minhaConta(); box.innerHTML = '<p class="sc-ok">Pronto! 🎉 Abrindo o seu Livro do Arraso…</p>'; setTimeout(() => (depois ? depois() : null), 500); };
    box.querySelector('[data-f=criar]').addEventListener('submit', async e => { e.preventDefault(); const f = e.target, m = f.querySelector('.sc-msg'); m.textContent = 'Criando…'; try { await api('/api/membro/cadastro', { nome: f.nome.value, email: f.email.value, senha: f.senha.value, idade: f.idade.checked, aceite: f.aceite.checked }); await pronto(); } catch (err) { m.textContent = err.message; } });
    box.querySelector('[data-f=entrar]').addEventListener('submit', async e => { e.preventDefault(); const f = e.target, m = f.querySelector('.sc-msg'); m.textContent = 'Entrando…'; try { await api('/api/login', { email: f.email.value, password: f.senha.value }); await pronto(); } catch (err) { m.textContent = err.message; } });
    box.querySelector('[data-f=criar] input')?.focus();
  };
  const mostrarConquistas = r => window.MaryConquistas?.mostrar?.(r?.conquistas);
  const REAC = { amei: '💗', rindo: '😂', genial: '💡' };
  const denunciar = async (tipo, id) => { const motivo = prompt('Conte rapidinho o motivo da denúncia (a MA RY vai analisar):'); if (motivo === null) return; try { await api('/api/denunciar', { tipo, id, motivo }); alert('Denúncia enviada. Obrigada por ajudar a cuidar da MA RY. 💗'); } catch (e) { alert(e.message); } };

  // ======================= publicar imagem (Paint, memes, cabine) =======================
  async function publicar(blob, origem = '') {
    await minhaConta();
    const w = MaryApps.janela('publicar', 'Publicar imagem', '📤', { largura: 420 });
    w.corpo.className = 'os-win-corpo sc';
    if (!conta || conta.papel !== 'membro') { precisaConta(w.corpo, () => publicar(blob, origem)); return; }
    const url = URL.createObjectURL(blob);
    let desafios = []; try { desafios = (await api('/api/desafios')).itens; } catch {}
    w.corpo.innerHTML = `<img class="sc-previa" src="${url}" alt="Prévia da imagem"><form class="sc-form">
      <label>Onde publicar? <select name="destino"><option value="flogao">No meu Livro do Arraso</option>${desafios.map(d => `<option value="${esc(d.id)}">Desafio: ${esc(d.titulo)}</option>`).join('')}</select></label>
      <label>Legenda <input name="legenda" maxlength="200" placeholder="Escreva algo sobre a imagem"></label>
      <button type="submit" class="os-btn">Publicar</button><p class="sc-msg" role="status"></p></form>`;
    w.corpo.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, fd = new FormData(); fd.set('legenda', f.legenda.value); fd.set('origem', origem); fd.set('arquivo', blob, 'imagem.png');
      const msg = f.querySelector('.sc-msg'); msg.textContent = 'Enviando…';
      try {
        mostrarConquistas(f.destino.value === 'flogao' ? await api('/api/flogao/foto', fd) : await api(`/api/desafios/${f.destino.value}/participar`, fd));
        w.corpo.innerHTML = '<p class="sc-ok">Enviado! 🎉 Assim que a MA RY aprovar, aparece para todo mundo.</p>'; URL.revokeObjectURL(url);
      } catch (err) { msg.textContent = err.message; }
    });
  }

  // ======================= FLOGÃO =======================
  const TEMAS = { rosa: 'Rosa', lilas: 'Lilás', noite: 'Noite', glitter: 'Glitter', praia: 'Praia', retro: 'Retrô' };
  const FUNDOS = { nenhum: 'Nenhum', estrelinhas: 'Estrelinhas', coracoes: 'Corações', xadrez: 'Xadrez', bolinhas: 'Bolinhas', nuvens: 'Nuvens' };
  async function flogao(w, { el }, alvo) {
    const c = w.corpo; c.className = 'os-win-corpo sc';
    await minhaConta();
    c.innerHTML = `<nav class="sc-abas"><button type="button" data-v="lista">📸 Livro do Arraso da galera</button><button type="button" data-v="eu">Meu Livro do Arraso</button></nav><div class="sc-palco"></div>`;
    const palco = c.querySelector('.sc-palco');
    const abas = v => c.querySelectorAll('.sc-abas button').forEach(b => b.classList.toggle('is-on', b.dataset.v === v));
    c.querySelector('.sc-abas').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; abas(b.dataset.v); b.dataset.v === 'eu' ? minha() : lista(); });
    async function lista() {
      palco.innerHTML = '<p class="sc-nota">Carregando…</p>';
      const d = await api('/api/flogao').catch(() => ({ itens: [] }));
      palco.innerHTML = d.itens.length ? `<ul class="sc-flogs">${d.itens.map(x => `<li><button type="button" data-u="${esc(x.id)}" class="fl-tema-${esc(x.tema || 'rosa')}"><b>${esc(x.nome)}</b><small>${x.fotos} foto${x.fotos > 1 ? 's' : ''} · ${data(x.ultima)}</small></button></li>`).join('')}</ul>` : '<p class="sc-nota">Ainda não há páginas no Livro do Arraso da galera. Que tal ser a primeira pessoa? 📸</p>';
      palco.querySelectorAll('[data-u]').forEach(b => b.addEventListener('click', () => ver(b.dataset.u)));
    }
    async function ver(uid) {
      palco.innerHTML = '<p class="sc-nota">Carregando…</p>';
      let p; try { p = await api('/api/flogao/' + uid); } catch (e) { palco.innerHTML = `<p class="sc-nota">${esc(e.message)}</p>`; return; }
      const cat = await api('/api/conquistas').then(d => d.catalogo).catch(() => null);
      const icQ = id => cat?.conquistas.find(q => q.id === id)?.revelada?.icone || cat?.conquistas.find(q => q.id === id)?.icone || '🏆';
      palco.innerHTML = `<article class="fl-pagina fl-tema-${esc(p.tema)} fl-fundo-${esc(p.fundo)}">
        <header><h3>${esc(p.nome)}</h3>${p.bio ? `<p>${esc(p.bio)}</p>` : ''}<div class="fl-deco">${p.figurinhas.map(f => `<span title="${esc(cat?.itens?.[f]?.nome || '')}">${esc(cat?.itens?.[f]?.icone || '⭐')}</span>`).join('')}${p.conquistas.slice(0, 10).map(q => `<span title="conquista">${icQ(q)}</span>`).join('')}</div>
        <div class="fl-acoes">${conta?.papel === 'membro' && !p.dono ? '<button type="button" data-a="presente">🎁 Mandar presente</button>' : ''}<button type="button" data-a="denunciar" class="fl-link">denunciar página</button></div></header>
        <div class="fl-fotos">${p.posts.map(x => `<figure><img loading="lazy" src="/api/flogao/img/${esc(x.id)}" alt="${esc(x.legenda || 'Foto de ' + p.nome)}"><figcaption>${esc(x.legenda)}<small>${data(x.criado_em)} · <button type="button" class="fl-link" data-den="${esc(x.id)}">denunciar</button></small></figcaption></figure>`).join('') || '<p class="sc-nota">Nenhuma foto ainda.</p>'}</div>
        <section class="fl-livro"><h4>📖 Livro de visitas</h4>${p.livro.map(r => `<blockquote><b>${esc(r.nome)}</b> <small>${data(r.criado_em)}</small><p>${esc(r.texto)}</p></blockquote>`).join('') || '<p class="sc-nota">Seja a primeira pessoa a deixar um recado!</p>'}
        <form class="sc-form">${conta ? '' : '<input name="nome" maxlength="40" placeholder="Seu nome" required>'}<textarea name="texto" maxlength="500" rows="2" required placeholder="Deixe um recado"></textarea><input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="sc-arm"><button type="submit" class="os-btn">Assinar o livro</button><p class="sc-msg" role="status"></p></form></section></article>`;
      palco.querySelector('[data-a=denunciar]').addEventListener('click', () => denunciar('membro', uid));
      palco.querySelectorAll('[data-den]').forEach(b => b.addEventListener('click', () => denunciar('flogao', b.dataset.den)));
      palco.querySelector('[data-a=presente]')?.addEventListener('click', () => MaryApps.abrir('presentes', { para: uid, nome: p.nome }));
      palco.querySelector('form').addEventListener('submit', async e => {
        e.preventDefault(); const f = e.target, msg = f.querySelector('.sc-msg');
        try { await api(`/api/flogao/${uid}/livro`, { nome: f.nome?.value, texto: f.texto.value, website: f.website.value }); f.reset(); msg.textContent = 'Recado enviado! Aparece depois da aprovação. 💌'; } catch (err) { msg.textContent = err.message; }
      });
    }
    async function minha() {
      if (!conta || conta.papel !== 'membro') return precisaConta(palco, minha);
      const p = await api('/api/flogao/eu');
      const cat = window.MaryConquistas ? await MaryConquistas.estado().catch(() => null) : null;
      const figs = (cat?.itens || []).filter(i => i.tipo === 'figurinha');
      palco.innerHTML = `<div class="sc-grid2"><form class="sc-form" data-f="foto"><h4>📸 Nova foto do dia</h4><label>Imagem <input type="file" name="arquivo" accept="image/png,image/jpeg,image/webp,image/gif" required></label>
          <label>Legenda <input name="legenda" maxlength="300"></label><button type="submit" class="os-btn">Publicar</button><p class="sc-msg" role="status"></p></form>
        <form class="sc-form" data-f="perfil"><h4>🎨 Meu Livro do Arraso</h4><label>Tema <select name="tema">${Object.entries(TEMAS).map(([k, n]) => `<option value="${k}"${p.tema === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Fundo <select name="fundo">${Object.entries(FUNDOS).map(([k, n]) => `<option value="${k}"${p.fundo === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Bio <textarea name="bio" maxlength="300" rows="2">${esc(p.bio)}</textarea></label>
          ${figs.length ? `<fieldset><legend>Figurinhas na página</legend>${figs.map(i => `<label class="sc-ck"><input type="checkbox" name="fig" value="${esc(i.id)}"${p.figurinhas.includes(i.id) ? ' checked' : ''}> ${esc(i.icone)} ${esc(i.nome.replace('Figurinha: ', ''))}</label>`).join('')}</fieldset>` : ''}
          <label class="sc-ck"><input type="checkbox" name="privado"${p.privado ? ' checked' : ''}> Página privada (só eu vejo)</label><button type="submit" class="os-btn">Salvar</button><p class="sc-msg" role="status"></p></form></div>
        <h4>Minhas fotos</h4><div class="fl-fotos fl-minhas">${p.posts.map(x => `<figure><img src="/api/flogao/img/${esc(x.id)}" alt="${esc(x.legenda || 'Minha foto')}"><figcaption>${esc(x.legenda)}<small>${x.status === 'pendente' ? '⏳ aguardando aprovação' : '✔ publicada'} · <button type="button" class="fl-link" data-apagar="${esc(x.id)}">apagar</button></small></figcaption></figure>`).join('') || '<p class="sc-nota">Nenhuma foto ainda.</p>'}</div>
        <p><button type="button" class="fl-link" data-ver>Ver meu Livro do Arraso como os outros veem →</button></p>`;
      palco.querySelector('[data-f=foto]').addEventListener('submit', async e => { e.preventDefault(); const m = e.target.querySelector('.sc-msg'); try { mostrarConquistas(await api('/api/flogao/foto', new FormData(e.target))); m.textContent = 'Foto enviada! Aguardando aprovação. 📸'; setTimeout(minha, 900); } catch (err) { m.textContent = err.message; } });
      palco.querySelector('[data-f=perfil]').addEventListener('submit', async e => { e.preventDefault(); const f = e.target, m = f.querySelector('.sc-msg'); try { await api('/api/flogao/perfil', { tema: f.tema.value, fundo: f.fundo.value, bio: f.bio.value, privado: f.privado.checked, figurinhas: [...f.querySelectorAll('[name=fig]:checked')].map(x => x.value) }); m.textContent = 'Salvo! ✔'; } catch (err) { m.textContent = err.message; } });
      palco.querySelectorAll('[data-apagar]').forEach(b => b.addEventListener('click', async () => { if (!confirm('Apagar esta foto? (vai para a Lixeira da MA RY)')) return; try { await api('/api/flogao/apagar/' + b.dataset.apagar, {}); minha(); } catch (err) { alert(err.message); } }));
      palco.querySelector('[data-ver]').addEventListener('click', () => { abas('lista'); ver(conta.id || p.id); });
    }
    if (alvo === '__eu') { abas('eu'); minha(); } else if (alvo) { abas('lista'); ver(alvo); } else { abas('lista'); lista(); }
    void el;
  }

  // ======================= PRESENTES =======================
  async function presentes(w, { el }, dados) {
    const c = w.corpo; c.className = 'os-win-corpo sc';
    await minhaConta();
    if (!conta || conta.papel !== 'membro') return precisaConta(c, () => presentes(w, {}, dados));
    const cat = (await api('/api/presentes')).catalogo;
    c.innerHTML = `<nav class="sc-abas"><button type="button" data-v="enviar" class="is-on">🎁 Enviar</button><button type="button" data-v="recebidos">📬 Recebidos</button></nav><div class="sc-palco"></div>`;
    const palco = c.querySelector('.sc-palco');
    c.querySelector('.sc-abas').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; c.querySelectorAll('.sc-abas button').forEach(x => x.classList.toggle('is-on', x === b)); b.dataset.v === 'enviar' ? enviar() : recebidos(); });
    function enviar() {
      palco.innerHTML = `<form class="sc-form"><label>Para quem? <input name="busca" placeholder="Digite o nome" autocomplete="off" value="${esc(dados?.nome || '')}"></label><div class="sc-pessoas"></div><input type="hidden" name="para" value="${esc(dados?.para || '')}">
        <fieldset><legend>Escolha o presente</legend><div class="sc-presentes">${Object.entries(cat).map(([k, p], i) => `<label><input type="radio" name="item" value="${k}"${i ? '' : ' checked'}><span>${p.icone}</span><small>${esc(p.nome)}</small></label>`).join('')}</div></fieldset>
        <label>Mensagem (opcional) <input name="mensagem" maxlength="140" placeholder="Até 140 caracteres"></label><button type="submit" class="os-btn">Enviar presente</button><p class="sc-msg" role="status"></p></form>`;
      const f = palco.querySelector('form'), lista = palco.querySelector('.sc-pessoas');
      let t; f.busca.addEventListener('input', () => { clearTimeout(t); f.para.value = ''; t = setTimeout(async () => { const q = f.busca.value.trim(); if (q.length < 2) { lista.innerHTML = ''; return; } const d = await api('/api/presentes/membros?q=' + encodeURIComponent(q)).catch(() => ({ itens: [] })); lista.innerHTML = d.itens.map(p => `<button type="button" data-id="${esc(p.id)}">${esc(p.nome)}</button>`).join('') || '<small>Ninguém encontrado.</small>'; }, 250); });
      lista.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; f.para.value = b.dataset.id; f.busca.value = b.textContent; lista.innerHTML = ''; });
      f.addEventListener('submit', async e => { e.preventDefault(); const m = f.querySelector('.sc-msg'); if (!f.para.value) { m.textContent = 'Escolha a pessoa na lista.'; return; } try { mostrarConquistas(await api('/api/presentes', { para: f.para.value, item: f.item.value, mensagem: f.mensagem.value })); m.textContent = 'Presente enviado! 🎁'; f.mensagem.value = ''; } catch (err) { m.textContent = err.message; } });
    }
    async function recebidos() {
      const d = await api('/api/presentes/recebidos');
      palco.innerHTML = d.itens.length ? `<ul class="sc-recebidos">${d.itens.map(p => `<li><span class="sc-pico">${p.icone}</span><div><b>${esc(p.nome)}</b> de <b>${esc(p.de)}</b> <small>${data(p.criado_em)}</small>${p.mensagem ? `<p>${esc(p.mensagem)}</p>` : ''}</div><button type="button" class="fl-link" data-bloq="${esc(p.de_id)}">bloquear</button></li>`).join('')}</ul>` : '<p class="sc-nota">Nenhum presente ainda. 💌</p>';
      palco.querySelectorAll('[data-bloq]').forEach(b => b.addEventListener('click', async () => { if (!confirm('Bloquear esta pessoa? Ela não poderá mais te mandar presentes nem recados.')) return; await api('/api/presentes/bloquear', { id: b.dataset.bloq }); recebidos(); }));
    }
    enviar();
    void el;
  }

  // ======================= DESAFIOS =======================
  async function desafios(w, { abrir }, filtro) {
    const c = w.corpo; c.className = 'os-win-corpo sc';
    await minhaConta();
    const d = await api('/api/desafios' + (filtro ? '?comunidade=' + encodeURIComponent(filtro) : '')).catch(() => ({ itens: [] }));
    c.innerHTML = `${d.itens.map(x => `<section class="sc-desafio"><h4>🏁 ${esc(x.titulo)} <small>· comunidade ${esc(x.comunidade)}${x.fim ? ' · até ' + data(x.fim + 'T12:00') : ''}</small></h4><p>${esc(x.descricao)}</p><p class="sc-regras"><b>Regras:</b> ${esc(x.regras)}</p>
        <div class="sc-acoes"><label class="os-btn sc-up">Participar com arquivo<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-des="${esc(x.id)}" hidden></label><button type="button" class="sc-b2" data-paint>Criar no Paint</button></div><p class="sc-msg" data-msg="${esc(x.id)}" role="status"></p>
        <div class="sc-entradas">${x.entradas.map(e => `<figure class="${e.destaque ? 'is-destaque' : ''}">${e.destaque ? '<span class="sc-selo">⭐ destaque</span>' : ''}<img loading="lazy" src="/api/desafios/img/${esc(e.id)}" alt="${esc(e.legenda || 'Participação de ' + e.autor)}"><figcaption><b>${esc(e.autor)}</b> ${esc(e.legenda)}<span class="sc-reac">${Object.entries(REAC).map(([k, ic]) => `<button type="button" data-reagir="${esc(e.id)}" data-tipo="${k}" aria-pressed="${e.minha === k}">${ic} ${e.reacoes[k] || 0}</button>`).join('')}<button type="button" class="fl-link" data-den="${esc(e.id)}">denunciar</button></span></figcaption></figure>`).join('') || '<p class="sc-nota">Nenhuma participação aprovada ainda.</p>'}</div></section>`).join('') || '<p class="sc-nota">Nenhum desafio ativo agora.</p>'}`;
      c.querySelectorAll('[data-des]').forEach(inp => inp.addEventListener('change', async () => {
        const f = inp.files[0]; inp.value = ''; if (!f) return; const m = c.querySelector(`[data-msg="${inp.dataset.des}"]`);
        if (!conta || conta.papel !== 'membro') { m.textContent = 'Entre na sua conta de membro para participar (Iniciar → Minha conta).'; return; }
        const legenda = prompt('Uma legenda para a sua participação (opcional):') || '';
        const fd = new FormData(); fd.set('arquivo', f); fd.set('legenda', legenda);
        try { mostrarConquistas(await api(`/api/desafios/${inp.dataset.des}/participar`, fd)); m.textContent = 'Participação enviada! Aparece depois da aprovação. 🏁'; } catch (err) { m.textContent = err.message; }
      }));
      c.querySelectorAll('[data-paint]').forEach(b => b.addEventListener('click', () => abrir('paint')));
      c.querySelectorAll('[data-den]').forEach(b => b.addEventListener('click', () => denunciar('desafio', b.dataset.den)));
      c.querySelectorAll('[data-reagir]').forEach(b => b.addEventListener('click', async () => {
        if (!conta || conta.papel !== 'membro') { alert('Entre na sua conta de membro para reagir. 💗'); return; }
        try { await api('/api/desafios/reagir/' + b.dataset.reagir, { tipo: b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.tipo }); desafios(w, { abrir }, filtro); } catch (err) { alert(err.message); }
      }));
  }

  // ======================= MODERAÇÃO (administradora) =======================
  async function moderacao(w) {
    const c = w.corpo; c.className = 'os-win-corpo sc';
    let d; try { d = await api('/api/moderacao'); } catch (e) { c.innerHTML = `<p class="sc-nota">${esc(e.message)}</p>`; return; }
    const acao = async (b, extra = {}) => { try { await api('/api/moderacao', { acao: b.dataset.acao, tipo: b.dataset.tipo, id: b.dataset.id, ...extra }); moderacao(w); } catch (err) { alert(err.message); } };
    const bts = (tipo, id) => `<span class="sc-acoes"><button type="button" data-acao="aprovar" data-tipo="${tipo}" data-id="${esc(id)}">✔ Aprovar</button><button type="button" data-acao="recusar" data-tipo="${tipo}" data-id="${esc(id)}">✕ Recusar</button></span>`;
    c.innerHTML = `<h3>🛡️ Moderação da MA RY</h3>
      <section><h4>Fotos do Livro do Arraso da galera aguardando (${d.flogao.length})</h4>${d.flogao.map(x => `<div class="sc-mod"><img src="/api/flogao/img/${esc(x.id)}" alt=""><div><b>${esc(x.autor)}</b> <small>${data(x.criado_em)}</small><p>${esc(x.legenda)}</p></div>${bts('flogao', x.id)}</div>`).join('') || '<p class="sc-nota">Nada pendente.</p>'}</section>
      <section><h4>Recados em livros de visitas (${d.recados.length})</h4>${d.recados.map(x => `<div class="sc-mod"><div><b>${esc(x.nome)}</b> → ${esc(x.dono)} <small>${data(x.criado_em)}</small><p>${esc(x.texto)}</p></div>${bts('recado', x.id)}</div>`).join('') || '<p class="sc-nota">Nada pendente.</p>'}</section>
      <section><h4>Participações em desafios (${d.desafios.length})</h4>${d.desafios.map(x => `<div class="sc-mod"><img src="/api/desafios/img/${esc(x.id)}" alt=""><div><b>${esc(x.autor)}</b> em <i>${esc(x.titulo)}</i><p>${esc(x.legenda)}</p></div>${bts('desafio', x.id)}</div>`).join('') || '<p class="sc-nota">Nada pendente.</p>'}
        ${d.aprovadosDesafio.length ? `<details><summary>Aprovadas (escolher destaques)</summary>${d.aprovadosDesafio.map(x => `<div class="sc-mod"><img src="/api/desafios/img/${esc(x.id)}" alt=""><div><b>${esc(x.autor)}</b> · ${esc(x.titulo)}</div><span class="sc-acoes"><button type="button" data-acao="destaque" data-id="${esc(x.id)}">${x.destaque ? '★ Tirar destaque' : '☆ Destacar'}</button><button type="button" data-acao="apagar" data-tipo="desafio" data-id="${esc(x.id)}">🗑 Lixeira</button></span></div>`).join('')}</details>` : ''}</section>
      <section><h4>Denúncias (${d.denuncias.length})</h4>${d.denuncias.map(x => `<div class="sc-mod"><div><b>${esc(x.tipo)}</b> · <code>${esc(x.alvo_id)}</code> <small>${data(x.criado_em)}</small><p>${esc(x.motivo)}</p></div><span class="sc-acoes"><button type="button" data-acao="resolver" data-id="${esc(x.id)}">Resolvida</button></span></div>`).join('') || '<p class="sc-nota">Nenhuma denúncia aberta.</p>'}</section>
      <section><h4>Membros (${d.membros.length})</h4><table class="sc-tab"><thead><tr><th>Nome</th><th>E-mail</th><th>Desde</th><th>Fotos</th><th></th></tr></thead><tbody>${d.membros.map(x => `<tr${x.bloqueado ? ' class="is-bloq"' : ''}><td>${esc(x.nome)}</td><td>${esc(x.email)}</td><td>${data(x.created_at)}</td><td>${x.fotos}</td><td><button type="button" data-acao="${x.bloqueado ? 'desbloquear' : 'bloquear'}" data-id="${esc(x.id)}">${x.bloqueado ? 'Reativar' : 'Suspender'}</button></td></tr>`).join('') || '<tr><td colspan="5">Nenhum membro ainda.</td></tr>'}</tbody></table></section>
      <section><h4>Desafios</h4><ul class="sc-lista">${d.listaDesafios.map(x => `<li>${esc(x.titulo)} <small>(${esc(x.comunidade)})</small> ${x.ativo ? '🟢 ativo' : '⚪ encerrado'} <button type="button" data-acao="encerrar-desafio" data-id="${esc(x.id)}">${x.ativo ? 'Encerrar' : 'Reabrir'}</button></li>`).join('')}</ul>
        <form class="sc-form sc-novo"><b>Novo desafio</b><label>Comunidade (endereço) <input name="comunidade" placeholder="ex.: sou-legal" required></label><label>Título <input name="titulo" maxlength="80" required></label><label>Descrição <textarea name="descricao" maxlength="400" rows="2" required></textarea></label><label>Regras e critérios <textarea name="regras" maxlength="400" rows="2"></textarea></label><label>Termina em (opcional) <input type="date" name="fim"></label><button type="submit" class="os-btn">Criar desafio</button></form></section>`;
    c.querySelectorAll('[data-acao]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.acao === 'bloquear') { const motivo = prompt('Motivo da suspensão (fica registrado):'); if (motivo === null) return; acao(b, { motivo }); return; }
      acao(b);
    }));
    c.querySelector('.sc-novo').addEventListener('submit', async e => { e.preventDefault(); const f = e.target; try { await api('/api/moderacao', { acao: 'novo-desafio', comunidade: f.comunidade.value, titulo: f.titulo.value, descricao: f.descricao.value, regras: f.regras.value, fim: f.fim.value }); moderacao(w); } catch (err) { alert(err.message); } });
  }

  const reg = window.MaryAppsRegistro;
  reg.flogao = { montar: (w, o) => flogao(w, o, o.dados?.usuario), receber: (w, d) => d?.usuario && flogao(w, { el: () => {} }, d.usuario) };
  reg.presentes = { montar: (w, o) => presentes(w, o, o.dados), receber: (w, d) => presentes(w, {}, d) };
  reg.desafios = { montar: (w, o) => desafios(w, o, o.dados?.comunidade), receber: (w, d) => desafios(w, { abrir: MaryApps.abrir }, d?.comunidade) };
  reg.moderacao = { montar: w => moderacao(w) };
  window.MarySocial = { publicar, denunciar };
})();
