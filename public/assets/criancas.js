// Cantinho das Crianças (perfil infantil). Só para as contas de criança que a Mary cria.
// Visual igual ao site da MA RY (perfil estilo Orkut + barra Iniciar), com:
// perfil de cada criança, amigos (só as outras crianças), jogos com capas, The Mary City no modo infantil,
// chat ao vivo entre elas (estilo MSN) e Personalizar (cursor, cor e fundo).
// Nada de projetos, contratos, financeiro, mensagens com clientes nem agentes de IA.
(function cantinho() {
  const app = document.getElementById('kid-app'); if (!app) return;
  const VER = (document.currentScript?.src.match(/[?&]v=([\w-]+)/) || [])[1] || '';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const som = n => { try { window.MarySons?.tocar(n); } catch {} };
  async function api(caminho, corpo) {
    const r = await fetch('/api/criancas/' + caminho, { method: corpo === undefined ? 'GET' : 'POST', cache: 'no-store',
      headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.error || 'Algo deu errado. Tente de novo.'); e.status = r.status; throw e; }
    return d;
  }
  const CAPA = id => `/assets/capas-jogos/${id}.webp`;
  // símbolo do bate-papo das crianças: dois amiguinhos (desenho próprio, nas cores da MA RY)
  const ICONE_MSN = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="18" cy="14" r="8" fill="#FB0790"/><path d="M4 40c0-9 6-15 14-15s14 6 14 15z" fill="#FB0790"/><circle cx="32" cy="18" r="7" fill="#B03D9F"/><path d="M20 42c1-8 6-13 12-13s12 5 12 13z" fill="#B03D9F"/><path d="M38 6c2-3 7-2 7 2 0 4-7 7-7 7s-7-3-7-7c0-4 5-5 7-2z" fill="#2e8b57"/></svg>';
  // foto enviada pela criança (ou, sem foto, o avatar escolhido)
  const fotoOu = x => x?.foto ? `<img src="${esc(x.foto)}" alt="">` : esc(x?.avatar || '🙂');
  // jogos do site (mesmos arquivos). [id, contêiner, nome, descrição, script, classes]
  const JOGOS_JANELA = [
    ['jogo', 'jogo-campo', 'Campo Minado', 'Ache as minas sem explodir', '/assets/jogo.js', 'xp-jogo'],
    ['paciencia', 'jogo-paciencia', 'Paciência', 'O clássico das cartas', '/assets/paciencia.js', 'xp-jogo xp-paciencia'],
    ['batalha', 'jogo-batalha', 'Batalha Naval', 'Afunde os navios do computador', '/assets/batalha.js', 'xp-jogo xp-batalha'],
    ['blocos', 'jogo-blocos', 'Blocos', 'Encaixe as peças', '/assets/blocos.js', 'xp-jogo xp-blocos'],
    ['bichinho', 'jogo-bichinho', 'MaryGochi', 'Cuide do seu bichinho virtual', '/assets/bichinho.js', 'xp-jogo xp-bichinho'],
  ];
  // jogos do MA RY OS (abertos pelo os-apps.js). Fora: os de nostalgia/marketing para adultos.
  const JOGOS_APPS = [['duelo', 'Duelo de Algoritmos', 'Batalha de cartas'], ['aventura', 'Caça aos Diamantes', 'Corra, pule e cumpra missões'], ['cobrinha', 'Jogo das Amigas', 'Coma os coraçõezinhos'], ['labirinto', 'Labirinto Viral', 'Pegue as curtidas'], ['stop', 'Stop', 'Adedonha com 8 categorias'], ['forca', 'Forca', 'Adivinhe a palavra'], ['navinha', 'Ma Ry Space', 'Navinha com 20 fases']];
  const JOGOS = [...JOGOS_JANELA.map(([id, , nome, desc]) => ({ id, nome, desc })), ...JOGOS_APPS.map(([id, nome, desc]) => ({ id, nome, desc }))];
  const NOMES_CURSOR = { 'pink-glitter': 'Pink Glitter ✦', 'pink-fade': 'Pink Fade ♡', 'rgb-dark': 'RGB Dark ◈', 'bow-hearts': 'Lacinho e corações 🎀', 'maple-finger': 'MapleStory ☞', iori: 'Iori ➤', 'cat-paw': 'Patinha de gato 🐾', 'stick-man': 'Bonequinho 🕺', system: 'Normal do computador ↖' };
  const NOMES_FUNDO = { site: 'Igual ao site da MA RY', 'colinas-mary': 'Colinas MA RY', colinas: 'Colinas', mary: 'MA RY rosa', cream: 'Creme', classic: 'Campo clássico' };

  let conta = null, opcoes = {}, previa = false, z = 100020, vendo = null;

  // ---------- entrar ----------
  function telaEntrar(msg) {
    document.body.className = 'kid-body kid-fora';
    app.innerHTML = `<section class="kid-login"><div class="kid-login-card">
        <img src="/assets/ma-ry-logo-transparente.png" alt="MA RY" class="kid-login-logo">
        <h1>Cantinho das Crianças</h1><p class="kid-login-sub">Jogos, amigos e a The Mary City 🏙️✨</p>
        <form id="kid-login-form">
          <label>Seu usuário<input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="20"></label>
          <label>Sua senha<input name="senha" type="password" autocomplete="current-password" required maxlength="200"></label>
          <p class="kid-erro" role="alert">${esc(msg || '')}</p>
          <button type="submit" class="kid-bt kid-bt-grande">Entrar 🚀</button>
        </form>
        <p class="kid-login-dica">Quem cria a sua conta é a tia Mary. 💗</p></div></section>`;
    const f = app.querySelector('form'); f.usuario.focus();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const b = f.querySelector('button'), err = f.querySelector('.kid-erro'); b.disabled = true; err.textContent = '';
      try { await api('entrar', { usuario: f.usuario.value, senha: f.senha.value }); iniciar(); }
      catch (x) { err.textContent = x.message; b.disabled = false; som('erro'); }
    });
  }

  // ---------- personalizar (cursor, cor e fundo) ----------
  function aplicarTema(t) {
    const html = document.documentElement;
    html.classList.remove(...[...html.classList].filter(c => c.startsWith('cursor-')));
    html.classList.add('cursor-' + (t.cursor || 'pink-glitter'));
    html.style.setProperty('--msn-cor', t.cor || '#FB0790');
    html.style.setProperty('--kid-cor', t.cor || '#FB0790');
    const fundo = app.querySelector('.kid-fundo'); if (fundo) fundo.className = 'kid-fundo' + (t.fundo && t.fundo !== 'site' ? ' wallpaper-' + t.fundo : '');
  }

  // ---------- página no jeito do site ----------
  const ABAS = [['casa', 'início'], ['inicio', 'perfil'], ['amigos', 'amigos'], ['jogos', 'jogos'], ['conquistas', 'conquistas']];
  const capaMenu = id => `<img class="xp-ico kid-menu-capa" src="${CAPA(id)}" alt="" onerror="this.outerHTML='<span class=&quot;xp-ico pub-emoji&quot;>🎮</span>'">`;
  function montar() {
    document.body.className = 'kid-body public-page tem-barra-pub';
    app.innerHTML = `<div class="kid-fundo" aria-hidden="true"></div>
      <header><div class="nav-inner"><a class="wordmark" href="/criancas" aria-label="MA RY"><img src="/assets/ma-ry-logo.png" alt="MA RY"></a>
        <nav aria-label="Menu">${ABAS.map(([v, n]) => `<a href="#" data-kv="${v}">${n[0].toUpperCase() + n.slice(1)}</a>`).join('')}<a href="#" data-kid-acao="chat">Bate-papo <span class="kid-badge" data-kid-badge hidden></span></a><a class="kid-btn-cidade" href="#" data-kid-acao="cidade" aria-label="The Mary City"><img src="/assets/city/mary-city-logo.webp" alt="The Mary City"></a></nav></div></header>
      <main class="home-shell classic-home" id="kid-perfil-pagina"><p class="kid-carregando">Abrindo o perfil… 🧸</p></main>
      <footer class="site-footer">© 2026 MA RY · Cantinho das Crianças. Só para quem a tia Mary convidou. 💗</footer>
      <div class="client-os pub-xp kid-xp">
        ${JOGOS_JANELA.map(([id, cont, nome, , , cls]) => janelaHtml(id, nome, `<div class="xp-window-content" id="${cont}"></div>`, cls)).join('')}
        ${janelaHtml('cidade', 'The Mary City', '<iframe class="kid-cidade-frame" id="kid-cidade-frame" title="The Mary City" allow="fullscreen"></iframe>', 'kid-win-cidade')}
        ${janelaHtml('personalizar', 'Personalizar', '<div class="kid-perso" id="kid-perso"></div>', 'kid-win-perso')}
        <nav class="xp-start-menu xp-start-xp pub-menu kid-menu" id="kid-menu" hidden aria-label="Menu Iniciar">
          <div class="xp-start-top"><div class="xp-start-photo kid-foto" aria-hidden="true" data-kid-avatar>${fotoOu(conta)}</div><div class="xp-start-who"><strong>${esc(conta.nome)}</strong><small>Cantinho das Crianças</small></div><img class="xp-start-brand" src="/assets/ma-ry-logo-transparente.png" alt="MA RY"></div>
          <div class="xp-start-body"><div class="xp-start-left kid-menu-lista">
            <button type="button" data-kid-acao="cidade"><img class="xp-ico kid-menu-capa" src="/assets/city/mary-city-icone.png" alt=""><span><b>The Mary City</b><small>Aprenda e ganhe estrelas</small></span></button>
            <div class="xp-start-sep"></div>${JOGOS.map(j => `<button type="button" data-kid-jogo="${j.id}">${capaMenu(j.id)}<span><b>${esc(j.nome)}</b><small>${esc(j.desc)}</small></span></button>`).join('')}
          </div><div class="xp-start-right">
            <button type="button" data-kid-acao="perfil"><span class="xp-ico pub-emoji" aria-hidden="true">🙂</span><span>Meu perfil</span></button>
            <button type="button" data-kid-acao="chat"><span class="xp-ico pub-emoji" aria-hidden="true">💬</span><span>Bate-papo</span></button>
            <button type="button" data-kid-acao="personalizar"><span class="xp-ico pub-emoji" aria-hidden="true">🎨</span><span>Personalizar</span></button>
          </div></div>
          <div class="xp-start-bottom"><a href="/sair"><span class="xp-power logoff" aria-hidden="true">🔑</span>Sair</a></div>
        </nav>
        <div class="xp-taskbar pub-barra" role="navigation" aria-label="Barra de tarefas"><button type="button" id="xp-start" class="pub-iniciar" aria-controls="kid-menu" aria-expanded="false"><span class="xp-logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span> Iniciar</button><div class="pub-tarefas"></div><button type="button" class="kid-bandeja" data-kid-acao="chat" title="Bate-papo">💬<span class="kid-badge" data-kid-badge hidden></span></button><span class="pub-relogio" aria-hidden="true"></span></div>
      </div>`;
    aplicarTema(conta.tema || {});
    ligarEventos();
    // jogos antigos: os scripts procuram os contêineres, então só carregam depois que as janelas existem
    JOGOS_JANELA.forEach(([, , , , src]) => { const s = document.createElement('script'); s.src = src + (VER ? '?v=' + VER : ''); s.async = false; document.body.append(s); });
    const os = document.createElement('script'); os.src = '/assets/os-apps.js' + (VER ? '?v=' + VER : '');
    os.onload = () => { if (window.MaryApps) window.MaryApps.pontuar = pontuarJogo; };
    document.body.append(os);
    const qs = new URLSearchParams(location.search);
    mostrarPerfil(qs.get('perfil') || conta.usuario, qs.get('aba') || 'casa');
    abertura();
  }
  // ---------- abertura e fechamento (como a área da Mary): logo, recado e som ----------
  function telaLogo(texto, classe) {
    const o = document.createElement('div'); o.className = 'kid-abertura ' + classe; o.setAttribute('role', 'status');
    o.innerHTML = '<div class="kid-abertura-in"><img src="/assets/ma-ry-logo-transparente.png" alt="MA RY"><p></p><small>Cantinho das Crianças</small></div>';
    o.querySelector('p').textContent = texto; document.body.append(o); return o;
  }
  function abertura() {
    let ja = false; try { ja = sessionStorage.getItem('mary-kid-abriu') === '1'; sessionStorage.setItem('mary-kid-abriu', '1'); } catch {}
    if (ja) return;
    const o = telaLogo('Oi, ' + conta.nome.split(' ')[0] + '! 👋', 'is-entrada');
    let tentativas = 0; const tocar = () => { if (window.MaryWinks) window.MaryWinks.startupSound(); else if (++tentativas < 15) setTimeout(tocar, 200); };
    tocar();
    const sai = () => { o.classList.add('is-saindo'); setTimeout(() => o.remove(), 400); };
    o.addEventListener('click', sai); setTimeout(sai, 2600);
  }
  function fechamento(destino) {
    try { sessionStorage.removeItem('mary-kid-abriu'); } catch {}
    telaLogo('Até logo, ' + conta.nome.split(' ')[0] + '! 💗', 'is-saida');
    try { window.MaryWinks?.shutdownSound?.(); } catch {}
    setTimeout(() => { location.href = destino; }, 1800);
  }

  // ---------- perfil (o da criança ou o de um amigo) ----------
  async function mostrarPerfil(usuario, aba = 'inicio', empurrar = false) {
    const main = app.querySelector('#kid-perfil-pagina');
    let d;
    if (previa && usuario === 'admin') d = { perfil: { ...conta, eu: true, estrelas: 0, acertos: 0, conquistas: [], materias: [], online: true }, amigos: [] };
    else {
      try { d = await api('perfil/' + encodeURIComponent(usuario)); }
      catch (e) { main.innerHTML = `<section class="card kid-aviso"><h1>Perfil não encontrado</h1><p>${esc(e.message)}</p><a href="/criancas">Voltar ao meu perfil</a></section>`; return; }
    }
    const p = d.perfil; vendo = p.usuario;
    if (empurrar) history.pushState(null, '', '/criancas' + (p.eu ? '' : '?perfil=' + encodeURIComponent(p.usuario)));
    const links = ABAS.map(([v, n]) => `<a href="#" data-kv="${v}">${n}</a>`).join('');
    main.innerHTML = `
      <aside class="card classic-sidebar">
        <div class="profile-avatar kid-avatar-grande" style="--cor:${esc(p.tema?.cor || '#FB0790')}" role="img" aria-label="Foto de ${esc(p.nome)}">${fotoOu(p)}</div>
        <h2 class="profile-name">${esc(p.nome)}</h2>
        <p>${p.online ? '🟢 online agora' : '⚪ offline'}</p><p>${esc(p.faixa || '')}</p>
        <nav class="classic-side-nav" aria-label="Seções do perfil">${links}${p.eu ? '<a href="#" data-kid-acao="editar">editar perfil</a><a href="#" data-kid-acao="personalizar">personalizar</a>' : `<a href="#" data-kid-conversar="${esc(p.chave)}">💬 conversar</a><a href="#" data-kid-ir="${esc(conta.usuario)}">voltar ao meu perfil</a>`}</nav>
      </aside>
      <div class="profile-center">
        <nav class="home-tabs" aria-label="Abas do perfil">${links}</nav>
        ${p.eu ? `<section class="kid-casa" id="casa"><h1 class="kid-casa-oi">Oi, ${esc(p.nome.split(' ')[0])}! 💗</h1><p class="kid-casa-sub">O que vamos fazer hoje?</p>
          <div class="kid-atalhos">
            <a href="#" class="kid-atalho kid-atalho-grande" data-kid-acao="cidade"><img src="/assets/city/mary-city-icone.png" alt=""><span>The Mary City</span></a>
            <a href="#" class="kid-atalho" data-kid-acao="chat"><span class="kid-atalho-ico">${ICONE_MSN}</span><span>Bate-papo</span></a>
            <a href="#" class="kid-atalho" data-kid-acao="personalizar"><span class="kid-atalho-ico">🎨</span><span>Personalizar</span></a>
            ${JOGOS.map(j => `<a href="#" class="kid-atalho" data-kid-jogo="${j.id}"><img src="${CAPA(j.id)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;kid-atalho-ico&quot;>🎮</span>'"><span>${esc(j.nome)}</span></a>`).join('')}
          </div></section>` : ''}
        <section class="card classic-profile" id="inicio">
          <h1>${esc(p.nome)}</h1>
          <div class="classic-counts"><a href="#" data-kv="conquistas">estrelas <strong>${p.estrelas}</strong></a><a href="#" data-kv="amigos">amigos <strong>${d.amigos.length}</strong></a><a href="#" data-kv="conquistas">conquistas <strong>${p.conquistas.length}</strong></a></div>
          <h2 class="classic-strip">social</h2>
          <dl class="classic-facts">
            <div><dt>de</dt><dd>Cantinho da tia Mary 💗</dd></div>
            <div><dt>quem sou eu</dt><dd>${esc(p.sobre) || (p.eu ? '<em>Conte um pouco sobre você em "editar perfil".</em>' : '<em>Ainda não escreveu.</em>')}</dd></div>
            <div><dt>gosto de</dt><dd>${esc(p.gosto) || '<em>…</em>'}</dd></div>
            <div><dt>idade</dt><dd>${esc(p.faixa || '')}</dd></div>
          </dl>
          ${p.eu ? `<form class="kid-editar" hidden><label>Quem sou eu<textarea name="sobre" maxlength="300" rows="3">${esc(p.sobre)}</textarea></label><label>Gosto de<textarea name="gosto" maxlength="200" rows="2">${esc(p.gosto)}</textarea></label><p class="kid-dica">Não escreva telefone, endereço, e-mail nem links: eles ficam escondidos. 🔒</p><p><button type="submit" class="kid-bt">Salvar</button> <button type="button" class="kid-bt kid-bt-leve" data-kid-acao="cancelar-edicao">Cancelar</button></p></form>` : ''}
          <section class="home-mural"><h2>na The Mary City</h2><div class="kid-materias">${p.materias.map(m => `<span title="${esc(m.nome)}">${m.emoji} ${esc(m.nome.replace(' e cultura pop', ''))} <b>${m.acertos}</b></span>`).join('') || '<p>Ainda não visitou a cidade.</p>'}</div>
            <p><button type="button" class="kid-bt" data-kid-acao="cidade">Ir para a The Mary City 🏙️</button></p></section>
        </section>
        <section class="card" id="amigos"><h2 class="panel-title">amigos (${d.amigos.length})</h2>
          <div class="communities">${d.amigos.map(a => `<a class="community-card" href="#" data-kid-ir="${esc(a.usuario)}"><div class="community-image kid-amigo-capa" style="--cor:${esc(a.cor)}"><span>${fotoOu(a)}</span></div><div class="community-copy"><h3>${esc(a.nome)}</h3><p>ver perfil</p></div></a>`).join('') || '<p>Seus amigos aparecem aqui quando a tia Mary liberar. 💗</p>'}</div></section>
        <section class="card" id="jogos"><h2 class="panel-title">jogos (${JOGOS.length})</h2>
          <div class="communities kid-jogos">${JOGOS.map(j => `<a class="community-card" href="#" data-kid-jogo="${j.id}"><div class="community-image kid-capa"><img src="${CAPA(j.id)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('sem-capa');this.remove()"></div><div class="community-copy"><h3>${esc(j.nome)}</h3><p>${esc(j.desc)}</p></div></a>`).join('')}</div></section>
        <section class="card" id="conquistas"><h2 class="panel-title">conquistas (${p.conquistas.length})</h2>
          <div class="kid-conq">${p.conquistas.map(c => `<span>${c.emoji} ${esc(c.nome)}</span>`).join('') || '<p>Responda perguntas na The Mary City e jogue para ganhar conquistas! ⭐</p>'}</div></section>
      </div>
      <aside class="home-sidebar">
        <section class="card"><h2 class="panel-title">amigos (${d.amigos.length})</h2><div class="mini-community-list kid-mini-amigos">${d.amigos.slice(0, 9).map(a => `<a href="#" data-kid-ir="${esc(a.usuario)}"><span class="kid-mini-av" style="--cor:${esc(a.cor)}">${fotoOu(a)}</span><span>${esc(a.nome)}</span></a>`).join('') || '<p>Nenhum amigo ainda.</p>'}</div><a href="#" data-kv="amigos">ver amigos</a></section>
        <section class="card kid-cidade-card"><h2 class="panel-title">The Mary City</h2><a href="#" data-kid-acao="cidade"><img src="/assets/city/mary-city-logo.webp" alt="The Mary City"></a><p>Entre nos prédios, responda e ganhe estrelas!</p></section>
      </aside>`;
    mostrarAba(aba);
    const f = main.querySelector('.kid-editar');
    f?.addEventListener('submit', async e => {
      e.preventDefault();
      try { const r = await api('eu', { sobre: f.sobre.value, gosto: f.gosto.value }); conta = { ...conta, ...r.conta }; som('moeda'); mostrarPerfil(conta.usuario); }
      catch (x) { aviso(x.message); }
    });
  }
  function mostrarAba(v) {
    const centro = app.querySelector('.profile-center'); if (!centro) return;
    const secoes = [...centro.querySelectorAll(':scope > section[id]')];
    if (!secoes.some(s => s.id === v)) v = 'inicio';
    secoes.forEach(s => { s.hidden = s.id !== v; s.classList.toggle('is-active', s.id === v); });
    app.querySelectorAll('[data-kv]').forEach(a => { if (a.dataset.kv === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  // ---------- janelas ----------
  const janelaHtml = (id, titulo, corpo, cls = '') => `<section class="xp-window pub-win ${cls}" data-xp-window="${id}" data-pub="${id}" hidden aria-label="${esc(titulo)}"><div class="xp-window-bar pub-win-bar"><strong>${esc(titulo)}</strong><span class="pub-win-btns"><button type="button" data-pub-min="${id}" aria-label="Minimizar">_</button><button type="button" data-pub-fechar="${id}" aria-label="Fechar">×</button></span></div>${corpo}</section>`;
  const win = id => app.querySelector(`[data-pub="${id}"]`);
  const tarefas = () => app.querySelector('.pub-tarefas');
  function frente(w) { w.style.zIndex = ++z; app.querySelectorAll('.pub-tarefa').forEach(b => b.classList.toggle('is-ativa', b.dataset.pubTarefa === w.dataset.pub)); }
  function abrirJanela(id) {
    const w = win(id); if (!w) return;
    if (w.hidden) {
      w.hidden = false;
      if (!w.dataset.posto && !w.classList.contains('kid-win-cidade')) { const r = w.getBoundingClientRect(); w.style.left = Math.max(8, (innerWidth - r.width) / 2 + (Math.random() * 60 - 30)) + 'px'; w.style.top = Math.max(8, (innerHeight - 40 - r.height) / 2) + 'px'; w.dataset.posto = '1'; }
      if (!tarefas().querySelector(`[data-pub-tarefa="${id}"]`)) tarefas().insertAdjacentHTML('beforeend', `<button type="button" class="pub-tarefa" data-pub-tarefa="${id}">${esc(w.getAttribute('aria-label'))}</button>`);
    }
    w.classList.remove('is-minimized'); frente(w);
  }
  function fechar(id) { const w = win(id); w.hidden = true; tarefas().querySelector(`[data-pub-tarefa="${id}"]`)?.remove(); }
  function minimizar(id) { const w = win(id); w.hidden = true; w.classList.add('is-minimized'); tarefas().querySelector(`[data-pub-tarefa="${id}"]`)?.classList.remove('is-ativa'); }
  function abrirJogo(id) {
    if (JOGOS_JANELA.some(j => j[0] === id)) return abrirJanela(id);
    if (!window.MaryApps) { setTimeout(() => abrirJogo(id), 300); return; }
    window.MaryApps.abrir(id);
  }
  function abrirCidade() {
    abrirJanela('cidade');
    const fr = app.querySelector('#kid-cidade-frame');
    if (!fr.dataset.aberta) { fr.dataset.aberta = '1'; fr.src = '/criancas/cidade?janela=1'; }
    setTimeout(() => fr.focus(), 100);
  }

  function ligarEventos() {
    // Sair com a tela de despedida e o som de desligar
    app.addEventListener('click', e => { const sair = e.target.closest('a[href="/sair"]'); if (!sair) return; e.preventDefault(); e.stopPropagation(); fechamento('/sair'); }, true);
    const raiz = app.querySelector('.kid-xp'), menu = raiz.querySelector('#kid-menu'), iniciarBt = raiz.querySelector('.pub-iniciar');
    const fecharMenu = () => { menu.hidden = true; iniciarBt.setAttribute('aria-expanded', 'false'); };
    app.addEventListener('click', e => {
      const t = e.target.closest('[data-kv],[data-kid-acao],[data-kid-jogo],[data-kid-ir],[data-kid-conversar],[data-pub-fechar],[data-pub-min],[data-pub-tarefa],.pub-iniciar');
      if (!t) return;
      if (t.tagName === 'A') e.preventDefault();
      if (t.dataset.kv) { mostrarAba(t.dataset.kv); return; }
      if (t.dataset.kidIr) { fecharMenu(); mostrarPerfil(t.dataset.kidIr, 'inicio', true); return; }
      if (t.dataset.kidConversar) { abrirChat(t.dataset.kidConversar); return; }
      if (t.dataset.kidJogo) { fecharMenu(); som('clique'); abrirJogo(t.dataset.kidJogo); return; }
      const acao = t.dataset.kidAcao;
      if (acao) {
        fecharMenu();
        if (acao === 'cidade') abrirCidade();
        if (acao === 'chat') abrirChat();
        if (acao === 'personalizar') abrirPersonalizar();
        if (acao === 'perfil') mostrarPerfil(conta.usuario, 'inicio', true);
        if (acao === 'editar') { const f = app.querySelector('.kid-editar'); if (f) { mostrarAba('inicio'); f.hidden = false; f.sobre.focus(); } }
        if (acao === 'cancelar-edicao') app.querySelector('.kid-editar').hidden = true;
        return;
      }
      if (t.matches('.pub-iniciar')) { menu.hidden = !menu.hidden; iniciarBt.setAttribute('aria-expanded', String(!menu.hidden)); return; }
      if (t.dataset.pubFechar) return fechar(t.dataset.pubFechar);
      if (t.dataset.pubMin) return minimizar(t.dataset.pubMin);
      if (t.dataset.pubTarefa) { const w = win(t.dataset.pubTarefa); if (w.hidden) abrirJanela(t.dataset.pubTarefa); else if (+w.style.zIndex === z) minimizar(t.dataset.pubTarefa); else frente(w); }
    });
    document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#kid-menu,.pub-iniciar')) fecharMenu(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharMenu(); });
    raiz.addEventListener('pointerdown', e => {
      const w = e.target.closest('.pub-win'); if (!w) return; frente(w);
      const bar = e.target.closest('.pub-win-bar'); if (!bar || e.target.closest('button')) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mover = ev => { w.style.left = Math.min(innerWidth - 80, Math.max(-r.width + 80, ev.clientX - dx)) + 'px'; w.style.top = Math.min(innerHeight - 80, Math.max(0, ev.clientY - dy)) + 'px'; };
      const soltar = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); };
      addEventListener('pointermove', mover); addEventListener('pointerup', soltar);
    });
    addEventListener('popstate', () => { const q = new URLSearchParams(location.search); mostrarPerfil(q.get('perfil') || conta.usuario, q.get('aba') || 'inicio'); });
    addEventListener('message', e => {
      if (e.origin !== location.origin || !e.data || typeof e.data !== 'object') return;
      if (e.data.tipo === 'mary-city-fechar') minimizar('cidade');
    });
    const relogio = raiz.querySelector('.pub-relogio');
    const hora = () => { relogio.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }; hora(); setInterval(hora, 20000);
  }

  // ---------- avisos e estrelas dos jogos (no lugar dos pontos MA RY) ----------
  function aviso(txt, tipo = '') {
    const t = document.createElement('div'); t.className = 'kid-toast ' + tipo; t.setAttribute('role', 'status'); t.textContent = txt;
    document.body.append(t); setTimeout(() => t.classList.add('is-sai'), 3800); setTimeout(() => t.remove(), 4400);
  }
  async function pontuarJogo(jogo, pontos) {
    if (previa) return null;
    try {
      const d = await api('jogo', { jogo, pontos });
      if (d.ganhou) aviso(`+${d.ganhou} ⭐ (total: ${d.estrelas})`); else if (d.limiteDoDia) aviso('Você já ganhou todas as estrelas deste jogo hoje. Volte amanhã! 💗');
      (d.novas || []).forEach((c, i) => setTimeout(() => { som('vitoria'); aviso(`${c.emoji} Conquista nova: ${c.nome}!`, 'is-conquista'); }, 600 + i * 1200));
      return d;
    } catch { return null; }
  }

  // ---------- bate-papo: a janela única do site (bate-papo.js), a mesma da Mary e dos adultos liberados ----------
  function abrirChat(chave) { if (window.MaryBatePapo) window.MaryBatePapo.abrir(chave); else setTimeout(() => abrirChat(chave), 400); }
  document.addEventListener('bate-papo-total', e => { app.querySelectorAll('[data-kid-badge]').forEach(x => { x.hidden = !e.detail; x.textContent = e.detail; }); });

  // ---------- personalizar ----------
  function abrirPersonalizar() {
    abrirJanela('personalizar');
    const box = app.querySelector('#kid-perso'), t = conta.tema || {};
    box.innerHTML = `${previa ? '<p class="kid-dica">Na prévia, as escolhas não são salvas.</p>' : ''}
      <h3>Minha foto</h3><div class="kid-foto-envio"><span class="kid-mini-av kid-foto-grande" style="--cor:${esc(t.cor || '#FB0790')}">${fotoOu(conta)}</span>${previa ? '' : `<label class="kid-bt">📷 Escolher foto<input type="file" accept="image/png,image/jpeg,image/webp" data-foto hidden></label>${conta.foto ? '<button type="button" class="kid-bt kid-bt-leve" data-foto-remover>Tirar a foto</button>' : ''}`}</div><p class="kid-dica">A foto aparece no seu perfil e no bate-papo, só para a tia Mary e os amigos que ela liberou.</p>
      <h3>Ou escolha um bichinho</h3><div class="kid-avatares">${(opcoes.avatares || []).map(a => `<button type="button" class="kid-av ${a === conta.avatar ? 'is-atual' : ''}" data-av="${esc(a)}" aria-label="Avatar ${esc(a)}">${esc(a)}</button>`).join('')}</div>
      <h3>Cor das janelas e da barra</h3><div class="kid-cores">${(opcoes.cores || []).map(c => `<button type="button" class="kid-cor ${c === t.cor ? 'is-atual' : ''}" data-cor="${c}" style="--c:${c}" aria-label="Cor ${c}"></button>`).join('')}</div>
      <h3>Fundo da tela</h3><div class="kid-fundos">${(opcoes.fundos || []).map(f => `<button type="button" class="kid-fundo-op ${f === t.fundo ? 'is-atual' : ''}" data-fundo="${f}"><span class="kid-fundo-amostra ${f === 'site' ? 'kid-amostra-site' : 'wallpaper-' + f}"></span>${esc(NOMES_FUNDO[f] || f)}</button>`).join('')}</div>
      <h3>Ponteiro do mouse</h3><div class="kid-cursores">${(opcoes.cursores || []).map(c => `<button type="button" class="${c === t.cursor ? 'is-atual' : ''}" data-cursor="${c}">${esc(NOMES_CURSOR[c] || c)}</button>`).join('')}</div>`;
    box.querySelector('[data-foto]')?.addEventListener('change', async e => {
      const arq = e.target.files[0]; if (!arq) return;
      if (arq.size > 3 * 1024 * 1024) { aviso('A foto pode ter até 3 MB.'); return; }
      const fd = new FormData(); fd.set('foto', arq);
      try {
        const r = await fetch('/api/criancas/foto', { method: 'POST', body: fd }); const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Não deu para enviar a foto.');
        conta = { ...conta, ...d.conta }; som('moeda'); atualizarFoto();
      } catch (x) { aviso(x.message); }
    });
    box.querySelector('[data-foto-remover]')?.addEventListener('click', async () => { try { const r = await api('foto', { remover: true }); conta = { ...conta, ...r.conta }; atualizarFoto(); } catch (x) { aviso(x.message); } });
    box.onclick = async e => {
      const b = e.target.closest('[data-av],[data-cor],[data-fundo],[data-cursor]'); if (!b) return;
      const novo = { ...(conta.tema || {}) }; let corpo = {};
      if (b.dataset.av) corpo = { avatar: b.dataset.av };
      if (b.dataset.cor) { novo.cor = b.dataset.cor; corpo = { tema: { cor: novo.cor } }; }
      if (b.dataset.fundo) { novo.fundo = b.dataset.fundo; corpo = { tema: { fundo: novo.fundo } }; }
      if (b.dataset.cursor) { novo.cursor = b.dataset.cursor; corpo = { tema: { cursor: novo.cursor } }; }
      if (previa) { if (corpo.avatar) conta.avatar = corpo.avatar; conta.tema = novo; aplicarTema(novo); return abrirPersonalizar(); }
      try {
        const r = await api('eu', corpo); conta = { ...conta, ...r.conta }; aplicarTema(conta.tema); som('moeda');
        atualizarFoto();
      } catch (x) { aviso(x.message); }
    };
  }

  function atualizarFoto() {
    app.querySelectorAll('[data-kid-avatar]').forEach(x => { x.innerHTML = fotoOu(conta); });
    if (vendo === conta.usuario) mostrarPerfil(conta.usuario, app.querySelector('.profile-center > section:not([hidden])')?.id || 'inicio');
    abrirPersonalizar();
  }
  async function iniciar() {
    try {
      const d = await api('eu');
      if (!d.conta) return telaEntrar();
      conta = d.conta; opcoes = d; previa = d.previa;
      montar();
      if (!previa) setTimeout(() => som('inicio'), 200);
    } catch (e) { telaEntrar(e.status === 403 ? e.message : ''); }
  }
  iniciar();
})();
