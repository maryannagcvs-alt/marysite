// Visual "Media Player XP" para o Mini Player. A reprodução continua no script original;
// aqui só montamos a tela, a lista de faixas (somente leitura) e a barra de progresso.
(function maryPlayerSkin() {
  const player = document.querySelector('#mini-player');
  if (!player || player.querySelector('.mp-screen')) return;
  const main = player.querySelector('.mini-player-main');
  const track = player.querySelector('#mini-track');
  const audio = player.querySelector('#mini-audio');
  const visualizer = player.querySelector('.mini-visualizer');
  const controls = player.querySelector('.mini-player-controls');
  player.classList.add('mp');
  // Playlist oficial (YouTube ou Spotify): o player mostra o tocador do próprio serviço.
  fetch('/api/music').then(r => r.json()).then(d => {
    const p = d.playlist; if (!p || !/^[A-Za-z0-9_-]+$/.test(p.id)) return;
    const src = p.servico === 'youtube' ? 'https://www.youtube-nocookie.com/embed/videoseries?list=' + encodeURIComponent(p.id)
      : 'https://open.spotify.com/embed/' + (p.tipo === 'album' ? 'album' : 'playlist') + '/' + encodeURIComponent(p.id) + '?theme=0';
    player.classList.add('mp-externa');
    const box = document.createElement('div'); box.className = 'mp-embed';
    const t = document.createElement('p'); t.className = 'mp-embed-titulo'; t.textContent = '♫ ' + (p.titulo || 'Playlist') + (p.servico === 'youtube' ? ' · YouTube' : ' · Spotify');
    const f = document.createElement('iframe');
    f.src = src; f.title = 'Playlist ' + (p.titulo || ''); f.loading = 'lazy'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allow = 'autoplay; encrypted-media; clipboard-write; fullscreen; picture-in-picture';
    box.append(t, f);
    player.querySelector('.mini-player-main').prepend(box);
    // Não apaga o nome da música do Mary Player que já está tocando (ou continuando da página anterior).
    if (audio.paused && !audio.currentTime && !audio.src) player.querySelector('#mini-track').textContent = (p.titulo || 'Playlist') + ' · aperte o play no tocador';
  }).catch(() => {});
  player.querySelector('.mini-player-bar strong').textContent = 'MA RY Media Player';

  const screen = document.createElement('div');
  screen.className = 'mp-screen';
  screen.innerHTML = '<div class="mp-now"><span class="mp-artist"></span><strong class="mp-title"></strong></div><ol class="mp-list" aria-label="Faixas da playlist"></ol>';
  screen.querySelector('.mp-now').append(visualizer);
  const bar = document.createElement('div');
  bar.className = 'mp-bar';
  bar.innerHTML = '<span class="mp-state">Pronto</span><span class="mp-time">00:00</span>';
  const seek = document.createElement('div');
  seek.className = 'mp-seek';
  seek.innerHTML = '<input type="range" min="0" max="1000" value="0" step="1" aria-label="Posição da música" disabled>';
  main.prepend(screen);
  screen.after(bar);
  bar.after(seek);
  controls.classList.add('mp-controls');
  track.classList.add('mini-sr');

  const artist = screen.querySelector('.mp-artist'), title = screen.querySelector('.mp-title'), list = screen.querySelector('.mp-list');
  const state = bar.querySelector('.mp-state'), time = bar.querySelector('.mp-time'), range = seek.querySelector('input');
  let tracks = [];

  function sync() {
    const text = track.textContent.trim();
    const [name, rest = ''] = text.split(' · ');
    const who = rest.split(' — ')[0];
    if (who) { title.textContent = name; artist.textContent = who; }
    else { title.textContent = 'MA RY'; artist.textContent = text || 'Media Player'; }
    for (const li of list.children) li.classList.toggle('is-current', li.dataset.title === name && li.dataset.artist === who);
  }
  new MutationObserver(sync).observe(track, { childList: true, characterData: true, subtree: true });

  fetch('/api/music').then(r => r.json()).then(data => {
    tracks = data.items || [];
    list.replaceChildren(...tracks.map(t => {
      const li = document.createElement('li');
      li.dataset.title = t.title; li.dataset.artist = t.artist;
      li.textContent = t.title;
      return li;
    }));
    if (!tracks.length) { const li = document.createElement('li'); li.className = 'mp-empty'; li.textContent = 'Playlist em breve'; list.append(li); }
    sync();
  }).catch(() => {});
  sync();

  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  let dragging = false;
  audio.addEventListener('timeupdate', () => {
    time.textContent = fmt(audio.currentTime) + (audio.duration ? ' / ' + fmt(audio.duration) : '');
    if (!dragging && audio.duration) range.value = String(Math.round(audio.currentTime / audio.duration * 1000));
  });
  audio.addEventListener('loadedmetadata', () => { range.disabled = !audio.duration; });
  audio.addEventListener('play', () => { state.textContent = 'Tocando'; });
  audio.addEventListener('pause', () => { state.textContent = 'Pausado'; });
  audio.addEventListener('emptied', () => { time.textContent = '00:00'; range.value = '0'; });
  range.addEventListener('input', () => { dragging = true; });
  range.addEventListener('change', () => { if (audio.duration) audio.currentTime = Number(range.value) / 1000 * audio.duration; dragging = false; });
})();
