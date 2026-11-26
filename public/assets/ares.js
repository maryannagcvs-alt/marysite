// Mary Player: visual do Media Player da MA RY (antes inspirado no Ares). A reprodução continua no script original
// (window.MaryMusica); aqui montamos abas, tabela de faixas, busca e a barra de controles.
(function maryAres() {
  const player = document.querySelector('#mini-player');
  if (!player || player.classList.contains('ares')) return;
  if (!document.querySelector('link[href^="/assets/ares.css"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/assets/ares.css?v=1'; document.head.append(l);
  }
  player.classList.add('ares');
  const audio = player.querySelector('#mini-audio');
  const main = player.querySelector('.mini-player-main');
  const bar = player.querySelector('.mini-player-bar');
  const play = player.querySelector('#mini-play'), prev = player.querySelector('#mini-prev'), next = player.querySelector('#mini-next');
  const volume = player.querySelector('#mini-volume'), shuffle = player.querySelector('#mini-shuffle');
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // Barra de título: logo + nome + estado + tempo online
  const titulo = bar.querySelector('strong');
  titulo.innerHTML = '<img class="ar-logo" src="/assets/icones/mary-player.svg" alt=""> <span>Mary Player</span> <span class="ar-estado">- pronto</span> <span class="ar-online">&lt;Online 0:00&gt;</span>';
  const estado = titulo.querySelector('.ar-estado'), online = titulo.querySelector('.ar-online');
  const inicio = Date.now();
  setInterval(() => { const m = Math.floor((Date.now() - inicio) / 60000); online.textContent = '<Online ' + Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + '>'; }, 20000);

  // Abas
  const abas = el('nav', 'ar-tabs');
  abas.setAttribute('role', 'tablist');
  const nomes = [['biblioteca', 'Biblioteca'], ['reprodutor', 'Reprodutor'], ['busca', 'Busca']];
  for (const [id, nome] of nomes) {
    const b = el('button', 'ar-tab', nome); b.type = 'button'; b.dataset.arTab = id; b.setAttribute('role', 'tab');
    abas.append(b);
  }
  bar.after(abas);

  // Painéis
  const corpo = el('div', 'ar-corpo');
  const pBib = el('section', 'ar-pane', ''); pBib.dataset.pane = 'biblioteca';
  const pRep = el('section', 'ar-pane ar-rep', ''); pRep.dataset.pane = 'reprodutor';
  const pBus = el('section', 'ar-pane ar-busca', ''); pBus.dataset.pane = 'busca';
  const tabela = () => el('div', 'ar-tabela', '<table><thead><tr><th class="ar-c-ico"></th><th>Título</th><th>Artista</th><th>Tipo</th><th class="ar-c-num">Duração</th><th>Disp.</th></tr></thead><tbody></tbody></table>');
  const tBib = tabela(), tBus = tabela();
  pBib.append(tBib);
  const lado = el('aside', 'ar-lado', '<label class="ar-lbl">Buscar músicas<input type="search" class="ar-q" placeholder="nome ou artista" aria-label="Buscar músicas"></label><div class="ar-botoes"><button type="button" class="ar-btn ar-buscar">Buscar agora</button><button type="button" class="ar-btn ar-limpar">Limpar</button></div><fieldset class="ar-tipos"><legend>Tipo</legend><label><input type="radio" name="ar-tipo" checked> Todos</label><label><input type="radio" name="ar-tipo" disabled> Áudio</label></fieldset><p class="ar-cont"></p>');
  pBus.append(lado, tBus);
  // Reprodutor: tela "agora tocando" do player antigo + playlist do Spotify, se houver
  const agora = el('div', 'ar-agora', '<img src="/assets/icones/mary-player.svg" alt=""><div><small class="ar-artista"></small><strong class="ar-titulo">MA RY</strong><span class="ar-tempo">0:00</span></div>');
  const viz = player.querySelector('.mini-visualizer');
  if (viz) agora.append(viz);
  pRep.append(agora);
  corpo.append(pBib, pRep, pBus);

  // Barra de status + controles
  const status = el('div', 'ar-status', '<span>Media Player</span><span class="ar-st-tempo">0:00</span>');
  const seek = el('input', 'ar-seek'); seek.type = 'range'; seek.min = 0; seek.max = 1000; seek.value = 0; seek.disabled = true; seek.setAttribute('aria-label', 'Posição da música');
  const transp = el('div', 'ar-transporte');
  const pilula = el('div', 'ar-pilula');
  const bLista = el('button', 'ar-ctl ar-lista', '<i></i><i></i><i></i>'); bLista.type = 'button'; bLista.setAttribute('aria-label', 'Ver biblioteca');
  const bStop = el('button', 'ar-ctl ar-stop', '<i></i>'); bStop.type = 'button'; bStop.setAttribute('aria-label', 'Parar');
  prev.className = 'ar-ctl ar-ant'; prev.innerHTML = '<i></i><i></i>';
  next.className = 'ar-ctl ar-prox'; next.innerHTML = '<i></i><i></i>';
  play.className = 'ar-play';
  const volLbl = el('label', 'ar-vol', '<span class="ar-falante" aria-hidden="true"></span>'); volLbl.append(volume);
  const shufLbl = el('label', 'ar-shuffle', ''); shufLbl.append(shuffle, document.createTextNode(' Aleatório'));
  pilula.append(bLista, bStop, prev, play, next, volLbl);
  transp.append(pilula, shufLbl);
  main.append(corpo, status, seek, transp);

  // O "▶/⏸" do script original troca o texto do botão; aqui o ícone vem do CSS
  new MutationObserver(() => { if (play.textContent) play.textContent = ''; }).observe(play, { childList: true, characterData: true, subtree: true });
  play.textContent = '';

  // Troca de aba
  let aba = 'biblioteca';
  const abrir = id => {
    aba = id;
    for (const b of abas.children) { const on = b.dataset.arTab === id; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); }
    for (const p of corpo.children) p.hidden = p.dataset.pane !== id;
    if (id === 'busca') lado.querySelector('.ar-q').focus({ preventScroll: true });
  };
  abas.addEventListener('click', e => { const b = e.target.closest('[data-ar-tab]'); if (b) abrir(b.dataset.arTab); });
  bLista.addEventListener('click', () => abrir(aba === 'biblioteca' ? 'reprodutor' : 'biblioteca'));
  bStop.addEventListener('click', () => { audio.pause(); audio.currentTime = 0; estado.textContent = '- parado'; });
  abrir('biblioteca');

  // Faixas
  let faixas = [], duracoes = {}, filtro = '';
  const linhas = lista => lista.map(({ t, i }) => `<tr data-i="${i}" tabindex="0"><td class="ar-c-ico"><span class="ar-nota" aria-hidden="true">♫</span></td><td>${esc(t.title)}</td><td>${esc(t.artist || '')}</td><td>Áudio</td><td class="ar-c-num" data-dur="${esc(t.id)}">${duracoes[t.id] || '—'}</td><td class="ar-estrelas" aria-label="disponível">★★</td></tr>`).join('');
  function render() {
    const todas = faixas.map((t, i) => ({ t, i }));
    const vazio = '<tr class="ar-vazio"><td colspan="6">A seleção musical da MA RY chegará em breve.</td></tr>';
    tBib.querySelector('tbody').innerHTML = todas.length ? linhas(todas) : vazio;
    const q = filtro.toLowerCase();
    const achadas = q ? todas.filter(({ t }) => (t.title + ' ' + (t.artist || '')).toLowerCase().includes(q)) : todas;
    tBus.querySelector('tbody').innerHTML = achadas.length ? linhas(achadas) : '<tr class="ar-vazio"><td colspan="6">Nenhuma música encontrada.</td></tr>';
    lado.querySelector('.ar-cont').textContent = achadas.length + ' (' + todas.length + ') resultados' + (q ? ' para ' + filtro : '');
    marcar();
  }
  function marcar() {
    const atual = window.MaryMusica ? window.MaryMusica.atual() : -1;
    for (const tr of corpo.querySelectorAll('tr[data-i]')) tr.classList.toggle('is-atual', Number(tr.dataset.i) === atual);
    const t = faixas[atual];
    agora.querySelector('.ar-titulo').textContent = t ? t.title : 'MA RY';
    agora.querySelector('.ar-artista').textContent = t ? (t.artist || '') : 'Media Player';
  }
  const tocar = tr => { if (tr && window.MaryMusica) { window.MaryMusica.tocar(Number(tr.dataset.i)); marcar(); } };
  corpo.addEventListener('click', e => tocar(e.target.closest('tr[data-i]')));
  corpo.addEventListener('keydown', e => { if (e.key === 'Enter') tocar(e.target.closest('tr[data-i]')); });
  const q = lado.querySelector('.ar-q');
  q.addEventListener('input', () => { filtro = q.value.trim(); render(); });
  lado.querySelector('.ar-buscar').addEventListener('click', () => { filtro = q.value.trim(); render(); });
  lado.querySelector('.ar-limpar').addEventListener('click', () => { q.value = ''; filtro = ''; render(); q.focus(); });

  fetch('/api/music').then(r => r.json()).then(d => {
    faixas = d.items || [];
    render();
    // duração de cada faixa (só os metadados)
    for (const t of faixas) {
      const a = new Audio(); a.preload = 'metadata';
      a.addEventListener('loadedmetadata', () => { duracoes[t.id] = fmt(a.duration); for (const c of corpo.querySelectorAll(`[data-dur="${CSS.escape(t.id)}"]`)) c.textContent = duracoes[t.id]; a.src = ''; }, { once: true });
      a.src = '/musicas/arquivo/' + t.id;
    }
  }).catch(() => render());

  // Playlist do Spotify/YouTube (criada pelo player.js) vai para a aba Reprodutor
  const moverEmbed = () => { const e = player.querySelector('.mp-embed'); if (e && e.parentNode !== pRep) pRep.append(e); };
  new MutationObserver(moverEmbed).observe(main, { childList: true });
  moverEmbed();

  // Tempo, estado e barra de posição
  let arrastando = false;
  audio.addEventListener('timeupdate', () => {
    const txt = fmt(audio.currentTime) + (audio.duration ? ' / ' + fmt(audio.duration) : '');
    status.querySelector('.ar-st-tempo').textContent = txt; agora.querySelector('.ar-tempo').textContent = txt;
    if (!arrastando && audio.duration) seek.value = String(Math.round(audio.currentTime / audio.duration * 1000));
  });
  audio.addEventListener('loadedmetadata', () => { seek.disabled = !audio.duration; marcar(); });
  audio.addEventListener('play', () => { estado.textContent = '- tocando'; marcar(); });
  audio.addEventListener('pause', () => { if (audio.currentTime) estado.textContent = '- pausado'; });
  audio.addEventListener('emptied', () => { seek.value = '0'; marcar(); });
  seek.addEventListener('input', () => { arrastando = true; });
  seek.addEventListener('change', () => { if (audio.duration) audio.currentTime = Number(seek.value) / 1000 * audio.duration; arrastando = false; });
})();

// ===== Cor personalizada + botão "A" no canto direito =====
(function aresCorEBotao() {
  const player = document.querySelector('#mini-player.ares');
  if (!player) return;
  const cliente = document.body.classList.contains('client-os');
  const CHAVE = 'mary-ares-cor';
  const CORES = [['#fb0790', 'Rosa MA RY'], ['#b03d9f', 'Magenta MA RY'], ['#2e63c9', 'Azul'], ['#8a4fd1', 'Lilás'], ['#14a37f', 'Verde'], ['#e2512f', 'Laranja'], ['#c0182f', 'Vermelho'], ['#d4a106', 'Dourado'], ['#4a4f57', 'Grafite']];
  const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
  const valida = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : null;

  // botão "A" (só no site público; na Área do Cliente o player é uma janela do XP)
  const a = document.createElement('button');
  a.type = 'button'; a.className = 'ar-botao-a'; a.hidden = true;
  a.setAttribute('aria-label', 'Abrir o Mary Player');
  a.title = 'Mary Player';
  a.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="ar-m-disco" cx="32" cy="32" r="29"/><path class="ar-m-brilho" d="M14 22a16 12 0 0 1 22-9"/><g transform="translate(13.6 14.2) scale(.575)"><path class="ar-m-letra" d="M9 53V29a11.5 11.5 0 0 1 23 0v24M32 29a11.5 11.5 0 0 1 23 0v24"/></g></svg>';
  document.body.append(a);
  // na Área do Cliente o player é uma janela do XP: o "M" aparece quando ela está fechada ou minimizada e a reabre
  if (cliente) a.classList.add('ar-botao-xp');

  function aplicar(cor) {
    cor = valida(cor) || '#fb0790';
    player.style.setProperty('--ar-cor', cor);
    a.style.setProperty('--ar-cor', cor);
    painel.style.setProperty('--ar-cor', cor);
    for (const b of painel.querySelectorAll('[data-cor]')) b.setAttribute('aria-pressed', b.dataset.cor === cor);
    painel.querySelector('input[type=color]').value = cor;
  }

  // paleta de cores (abre pelo botão 🎨 da barra de título)
  const painel = document.createElement('div');
  painel.className = 'ar-cores'; painel.hidden = true;
  painel.innerHTML = '<strong>Cor do Mary Player</strong><div class="ar-cores-lista">' +
    CORES.map(([c, n]) => `<button type="button" data-cor="${c}" style="background:${c}" aria-label="${n}" title="${n}"></button>`).join('') +
    '</div><label>Outra cor <input type="color" value="#2e63c9"></label>';
  const abas = player.querySelector('.ar-tabs');
  abas.after(painel);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'ar-cor-btn'; btn.textContent = '🎨';
  btn.setAttribute('aria-label', 'Mudar a cor do Mary Player'); btn.title = 'Mudar a cor';
  player.querySelector('#mini-minimize').before(btn);
  btn.addEventListener('click', () => { painel.hidden = !painel.hidden; });
  const salvar = c => { try { localStorage.setItem(CHAVE, c); } catch {} aplicar(c); };
  painel.addEventListener('click', e => { const b = e.target.closest('[data-cor]'); if (b) salvar(b.dataset.cor); });
  painel.querySelector('input[type=color]').addEventListener('input', e => salvar(e.target.value));
  aplicar(ler());

  // o "A" aparece quando o player está minimizado ou fechado
  const reabrir = document.querySelector('#mini-reopen');
  const sync = () => {
    if (cliente) { a.hidden = !player.hidden; return; }
    const escondido = player.hidden || player.dataset.minimized === 'true';
    player.classList.toggle('ar-recolhido', escondido);
    a.hidden = !escondido;
    if (reabrir) reabrir.classList.add('ar-oculto');
  };
  new MutationObserver(sync).observe(player, { attributes: true, attributeFilter: ['hidden', 'data-minimized'] });
  if (reabrir) new MutationObserver(sync).observe(reabrir, { attributes: true, attributeFilter: ['hidden'] });
  sync();
  a.addEventListener('click', () => {
    if (cliente) { (document.querySelector('.xp-desktop [data-xp-action="music"]') || document.querySelector('[data-xp-action="music"]'))?.click(); return; }
    player.hidden = false; if (reabrir) reabrir.hidden = true;
    player.dataset.minimized = 'false';
    const m = player.querySelector('#mini-minimize'); m.textContent = '_'; m.setAttribute('aria-label', 'Minimizar Mini Player');
  });
  const audio = player.querySelector('#mini-audio');
  audio.addEventListener('play', () => a.classList.add('is-tocando'));
  audio.addEventListener('pause', () => a.classList.remove('is-tocando'));
})();
