// The Mary City · modo infantil (Cantinho das Crianças).
// É a MESMA cidade (mapa, prédios, personagens, caminhada pelas ruas, interiores, passaporte, zoom e arrastar,
// com as classes de city.css), só que cada prédio vira uma matéria e as perguntas são educativas (/api/criancas/*).
// Não usa nada do briefing dos clientes e não altera city.js.
(() => {
  const root = document.querySelector('#city-app[data-kids]');
  if (!root) return;
  const embed = root.dataset.embed === '1';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const avatars = [{ id: 'pink', name: 'Exploradora', position: '0%' }, { id: 'mateus', name: 'Mateus', position: '50%' }, { id: 'criador', name: 'Criador', position: '100%' }];
  // mesmos carimbos da The Mary City (desenho do prédio)
  const stampPaths = {
    prefeitura: '<path d="M3 10 12 4l9 6M5 11h14M6 12v7m4-7v7m4-7v7m4-7v7M3 21h18"/>',
    boutique: '<path d="M10 4a2 2 0 1 1 4 0c0 1-1 2-2 3l-7 4 3 2 2 7h8l2-7 3-2-7-4"/><path d="M9 13h6"/>',
    cafeteria: '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Zm13 1h2a2 2 0 0 1 0 4h-2M3 21h17M9 3c-2 2 2 2 0 4m5-4c-2 2 2 2 0 4"/>',
    mercado: '<path d="M3 4h2l2 11h12l2-8H6M8 18a1 1 0 1 0 0 2 1 1 0 1 0 0-2Zm10 0a1 1 0 1 0 0 2 1 1 0 1 0 0-2Z"/>',
    banco: '<path d="M3 9 12 4l9 5M4 10h16M6 11v8m4-8v8m4-8v8m4-8v8M3 20h18M12 7h.01"/>',
    estudio: '<path d="M4 9h16v11H4zM4 9l-1-4 16-2 1 4-16 2ZM8 4l3 4m2-5 3 4m-5 5 5 3-5 3z"/>',
    lanhouse: '<path d="M3 4h18v13H3zM8 21h8m-4-4v4M6 8h12m-8 3h4"/>',
    fabrica: '<path d="M3 20V9l5 3V9l5 3V4h5v8l3 2v6H3Zm4-4h2m3 0h2m3 0h2"/>',
    investigacao: '<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 6 6M7 10h6m-3-3v6"/>',
  };
  const icon = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${stampPaths[id] || stampPaths.prefeitura}</svg>`;
  const som = n => { if (sound) try { window.MarySons?.tocar(n); } catch {} };
  let st, conta, materia = null, pergunta = null, zoom = 1, panX = 0, panY = 0, sceneWidth = 1672, walking = false, skipWalk = false, walkToken = 0, fastWalk = false;
  let avatarPos = [50, 79], ultima = null, avatarId = 'pink', sound = true, nivelPrevia = 1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  async function api(caminho, corpo) {
    const r = await fetch('/api/criancas/' + caminho, { method: corpo === undefined ? 'GET' : 'POST', cache: 'no-store', headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || 'Não foi possível falar com a cidade.');
    return d;
  }
  function toast(msg) { const box = root.querySelector('#city-toast'); if (!box) return; box.textContent = msg; box.hidden = false; clearTimeout(box._t); box._t = setTimeout(() => { box.hidden = true; }, 4800); }
  const avisarPai = () => { if (embed) parent.postMessage({ tipo: 'kid-estrelas', estrelas: st.estrelas }, location.origin); };
  const meta = m => Math.max(1, Math.min(10, m.perguntas || 10));
  const estado = m => m.distintas >= meta(m) ? 'concluido' : m.respondidas ? 'em_andamento' : 'nao_iniciado';
  const rotulo = m => ({ concluido: 'Carimbo ganho! Craque de ' + m.nome, em_andamento: m.acertos + ' acerto(s) até agora', nao_iniciado: 'Ainda não visitado' }[estado(m)]);
  const stampHtml = (m, i) => `<button type="button" class="city-stamp" data-stamp="${esc(m.id)}" data-state="${estado(m)}" title="${esc(m.predioNome)} · ${esc(rotulo(m))}"><span class="city-stamp-num">${i + 1}</span><span class="city-stamp-icon">${icon(m.predio)}</span><span>${esc(m.nome.replace(' e cultura pop', ''))}</span></button>`;
  const ganhas = () => st.conquistas.filter(c => c.ganha).length;
  const progressText = () => `⭐ ${st.estrelas} estrelas · 🔥 ${st.sequencia} seguidas · 🏅 ${ganhas()} de ${st.conquistas.length} conquistas`;

  function render() {
    root.innerHTML = `<div class="city-shell city-kids">
      <div class="city-viewport" id="city-viewport" aria-label="Mapa da The Mary City">
        <img class="city-map-backdrop" src="${esc(st.mapa)}" alt="" aria-hidden="true">
        <div class="city-scene" id="city-scene">
          <img class="city-map" src="${esc(st.mapa)}" alt="Cidade isométrica da MA RY com os prédios ao redor de uma praça">
          ${st.materias.map(m => `<button type="button" class="city-hotspot" data-building="${esc(m.id)}" data-status="${estado(m)}" aria-label="${esc(m.predioNome)}: ${esc(m.nome)}; ${esc(rotulo(m))}" title="${esc(m.predioNome)} · ${esc(m.nome)}"
            style="left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%"><span class="city-sign">${esc(m.predioNome)}<small>${esc(m.nome)}</small></span></button>`).join('')}
          <span id="city-avatar" class="city-avatar" style="left:${avatarPos[0]}%;top:${avatarPos[1]}%;background-position:${avatars.find(a => a.id === avatarId)?.position || '0%'}" aria-hidden="true"></span>
        </div>
      </div>
      <div class="city-hud top"><div class="city-brand city-brand-logo"><img src="/assets/city/mary-city-logo.webp" alt="The Mary City"></div>
        <div class="city-top-actions"><button class="city-pill" data-action="fullscreen" aria-label="Alternar tela cheia">⛶ Tela cheia</button><button class="city-pill" data-action="desktop">Voltar ao desktop</button><button class="city-pill" data-action="settings">Configurações</button></div></div>
      <div class="city-hud bottom"><div class="city-passport"><h2>Passaporte do saber</h2><div class="city-passport-list">${st.materias.map(stampHtml).join('')}</div></div>
        <div class="city-progress"><span class="city-guide-portrait ck-guia" aria-hidden="true"></span><div><strong>${esc(conta.nome)} <small class="ck-faixa">${esc(st.faixa)}${st.previa ? ' · prévia, nada é salvo' : ''}</small></strong><div class="city-meter"><span style="width:${Math.round(ganhas() / st.conquistas.length * 100)}%"></span></div><small id="ck-progresso">${esc(progressText())}</small></div></div>
        <div class="city-bottom-actions"><button class="city-pill city-passport-launch" data-action="passport">Passaporte</button><button class="city-pill" data-action="zoomout" aria-label="Diminuir zoom">−</button><button class="city-pill" data-action="zoomin" aria-label="Aumentar zoom">+</button>
          <button class="city-pill" data-action="next">Próximo local</button><button class="city-pill" data-action="conquistas">🏅 Conquistas</button></div></div>
      <div id="city-walk-controls" class="city-walk-controls" hidden><button class="city-pill strong" data-action="skipwalk">Pular caminhada</button></div>
      <section class="city-interior" id="city-interior" hidden aria-label="Dentro do prédio">
        <img id="city-interior-bg" class="city-interior-bg" alt=""><div class="city-interior-shade"></div>
        <div class="city-interior-head"><div class="city-interior-title"><strong id="city-building-name"></strong><small id="city-building-subtitle"></small></div><div class="city-top-actions"><button class="city-pill" data-action="map">Voltar à cidade</button></div></div>
        <div class="city-dialog-layout" id="city-dialog-layout"><div class="city-dialog"><div class="city-dialog-guide"><span class="city-guide-portrait ck-guia" aria-hidden="true"></span><span>Tia Mary</span></div><p id="city-guide-line"></p></div>
          <section class="city-question"><div class="cq-topo"><div class="city-step" id="city-step"></div></div><div class="cq-barra" aria-hidden="true"><span id="city-building-bar"></span></div><h2 id="city-prompt"></h2><div id="city-input"></div><p id="ck-resultado" class="ck-resultado" aria-live="polite"></p>
            <div class="city-controls"><button type="button" class="city-pill strong" data-action="proxima" id="ck-proxima" hidden>Próxima pergunta</button><button type="button" class="city-pill" data-action="map">Voltar à cidade</button></div></section></div>
      </section>
      <div class="city-panel" id="city-panel" hidden><div class="city-modal"><button type="button" class="city-pill" data-action="closepanel" style="float:right">Fechar</button><div id="city-panel-content"></div></div></div>
      <div id="city-toast" class="city-toast" role="status" hidden></div>
    </div>`;
    sizeScene(); attach();
  }
  function updateHud() {
    for (const m of st.materias) {
      const s = root.querySelector(`[data-stamp="${m.id}"]`), h = root.querySelector(`[data-building="${m.id}"]`);
      if (s) { s.dataset.state = estado(m); s.title = m.predioNome + ' · ' + rotulo(m); }
      if (h) h.dataset.status = estado(m);
    }
    const meter = root.querySelector('.city-progress .city-meter span'); if (meter) meter.style.width = Math.round(ganhas() / st.conquistas.length * 100) + '%';
    const p = root.querySelector('#ck-progresso'); if (p) p.textContent = progressText();
    if (materia) { const m = st.materias.find(x => x.id === materia.id); const bar = root.querySelector('#city-building-bar'); if (bar && m) bar.style.width = Math.round(Math.min(m.distintas, meta(m)) / meta(m) * 100) + '%'; }
    avisarPai();
  }
  // ---------- mapa: igual à The Mary City ----------
  function updateTransform() {
    const vp = root.querySelector('#city-viewport');
    const minX = Math.min(0, vp.clientWidth - sceneWidth * zoom), minY = Math.min(0, vp.clientHeight - sceneWidth * 941 / 1672 * zoom);
    panX = Math.max(Math.min(0, panX), minX); panY = Math.max(Math.min(0, panY), minY);
    root.querySelector('#city-scene').style.transform = `translate(${panX}px,${panY}px) scale(${zoom})`;
  }
  function sizeScene() {
    const vp = root.querySelector('#city-viewport'); if (!vp) return;
    sceneWidth = Math.max(vp.clientWidth, vp.clientHeight * 1672 / 941);
    root.querySelector('#city-scene').style.width = sceneWidth + 'px';
    panX = (vp.clientWidth - sceneWidth * zoom) / 2; panY = (vp.clientHeight - sceneWidth * 941 / 1672 * zoom) / 2;
    updateTransform();
  }
  function changeZoom(d) {
    const next = Math.max(1, Math.min(2.2, zoom + d)), vp = root.querySelector('#city-viewport'), cx = vp.clientWidth / 2, cy = vp.clientHeight / 2;
    panX = cx - (cx - panX) * next / zoom; panY = cy - (cy - panY) * next / zoom; zoom = next; updateTransform();
  }
  function setAvatar(pos) { avatarPos = [...pos]; const el = root.querySelector('#city-avatar'); el.style.left = pos[0] + '%'; el.style.top = pos[1] + '%'; }
  const pause = ms => new Promise(r => setTimeout(r, ms));
  async function walkTo(m) {
    const token = ++walkToken; walking = true; skipWalk = false;
    const sprite = root.querySelector('#city-avatar'), ctrl = root.querySelector('#city-walk-controls');
    ctrl.hidden = false; sprite.classList.add('walking');
    const start = ultima ? (ultima.rota || []).slice().reverse() : [], dest = m.rota || [];
    const path = dest.length ? [...start, ...dest] : [m.entrada];
    for (const pt of path) {
      if (token !== walkToken) return;
      if (skipWalk || fastWalk || reduced.matches) { sprite.style.transition = 'none'; setAvatar(pt); break; }
      sprite.style.transition = 'left .35s linear, top .35s linear'; sprite.classList.toggle('left', pt[0] < avatarPos[0]);
      setAvatar(pt); await pause(360);
    }
    if (token !== walkToken) return;
    sprite.style.transition = 'none'; setAvatar(path.at(-1)); sprite.classList.remove('walking');
    ctrl.hidden = true; walking = false; ultima = m; abrirPredio(m); som('fase');
  }
  function openBuilding(id) {
    const m = st.materias.find(x => x.id === id); if (!m) return;
    if (materia?.id === id && !root.querySelector('#city-interior').hidden) return;
    if (walking) return;
    walkTo(m).catch(e => toast(e.message));
  }
  // ---------- dentro do prédio: perguntas da matéria ----------
  const FALAS = ['Vamos lá! Leia com calma e escolha uma resposta.', 'Errar faz parte de aprender. Bora tentar?', 'Cada acerto vale estrelas! ⭐', 'Você consegue! 💗'];
  function abrirPredio(m) {
    materia = m;
    root.querySelector('#city-building-name').textContent = `${m.emoji} ${m.nome}`;
    root.querySelector('#city-building-subtitle').textContent = `${m.predioNome} · ${m.local}`;
    root.querySelector('#city-guide-line').textContent = `Bem-vindo(a) ${m.local.startsWith('Casa') || m.local.startsWith('Torre') || m.local.startsWith('Feira') ? 'à' : 'ao'} ${m.local}! ${FALAS[0]}`;
    const img = root.querySelector('#city-interior-bg'); img.hidden = false; img.onerror = () => { img.hidden = true; }; img.src = m.interiorUrl;
    root.querySelector('#city-interior').hidden = false;
    novaPergunta();
  }
  let contador = 0;
  async function novaPergunta() {
    const input = root.querySelector('#city-input'), res = root.querySelector('#ck-resultado'), prox = root.querySelector('#ck-proxima');
    res.textContent = ''; res.className = 'ck-resultado'; prox.hidden = true;
    root.querySelector('#city-prompt').textContent = 'Pensando numa pergunta… 🤔'; input.replaceChildren();
    try { pergunta = (await api(`pergunta?materia=${materia.id}` + (st.previa ? '&nivel=' + nivelPrevia : ''))).pergunta; }
    catch (e) { root.querySelector('#city-prompt').textContent = e.message; return; }
    contador++;
    root.querySelector('#city-step').textContent = `${materia.nome} · Pergunta ${contador} · ${st.faixa}`;
    root.querySelector('#city-prompt').textContent = pergunta.enunciado;
    if (contador > 1) root.querySelector('#city-guide-line').textContent = FALAS[contador % FALAS.length];
    const grade = document.createElement('div'); grade.className = 'cq-cards cq-lista ck-opcoes'; grade.setAttribute('role', 'group');
    for (const o of pergunta.opcoes) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cq-card'; b.dataset.resposta = o;
      const t = document.createElement('b'); t.textContent = o; b.append(t);
      b.addEventListener('click', () => responder(b)); grade.append(b);
    }
    input.append(grade); grade.querySelector('button')?.focus({ preventScroll: true });
    updateHud();
  }
  async function responder(botao) {
    const todos = [...root.querySelectorAll('#city-input .cq-card')]; todos.forEach(b => { b.disabled = true; });
    let r;
    try { r = await api('responder', { id: pergunta.id, resposta: botao.dataset.resposta }); }
    catch (e) { toast(e.message); todos.forEach(b => { b.disabled = false; }); return; }
    todos.forEach(b => { if (b.dataset.resposta === r.certa) b.classList.add('ck-certa'); });
    if (!r.acertou) botao.classList.add('ck-errada');
    som(r.acertou ? 'acerto' : 'erro');
    const res = root.querySelector('#ck-resultado');
    res.className = 'ck-resultado ' + (r.acertou ? 'is-ok' : 'is-quase');
    const elogios = ['Isso aí!', 'Arrasou!', 'Mandou bem!', 'Que cabeça!', 'Perfeito!'];
    res.innerHTML = `<b>${r.acertou ? '🎉 ' + elogios[Math.floor(Math.random() * elogios.length)] + (r.ganhou ? ` +${r.ganhou} ⭐` : '') : '💪 Quase! A resposta certa é: ' + esc(r.certa)}</b>${r.explicacao ? ' ' + esc(r.explicacao) : ''}${r.previa ? ' <small>(prévia: nada foi salvo)</small>' : ''}`;
    root.querySelector('#city-guide-line').textContent = r.acertou ? 'Eu sabia que você ia acertar! 💗' : 'Tudo bem! Agora você já sabe essa. Vamos para a próxima?';
    const prox = root.querySelector('#ck-proxima'); prox.hidden = false; prox.focus({ preventScroll: true });
    if (!r.previa) {
      const antes = st.materias.find(x => x.id === materia.id), carimboAntes = estado(antes);
      st = { ...(await api('cidade')), previa: false };
      updateHud();
      const depois = st.materias.find(x => x.id === materia.id);
      if (carimboAntes !== 'concluido' && estado(depois) === 'concluido') setTimeout(() => { som('vitoria'); toast(`Carimbo de ${depois.nome} no passaporte! 🎉`); }, 700);
      (r.novas || []).forEach((c, i) => setTimeout(() => { som('vitoria'); toast(`${c.emoji} Conquista nova: ${c.nome}!`); }, 1500 + i * 2200));
    }
  }
  // ---------- painéis ----------
  const showPanel = html => { root.querySelector('#city-panel-content').innerHTML = html; root.querySelector('#city-panel').hidden = false; };
  const passport = () => showPanel(`<h2>Passaporte do saber</h2><p>Cada prédio da cidade é uma matéria. Acerte ${'10'} perguntas diferentes num prédio para ganhar o carimbo.</p><div class="city-passport-list city-passport-modal">${st.materias.map(stampHtml).join('')}</div>`);
  const conquistas = () => showPanel(`<h2>🏅 Minhas conquistas</h2><p>${ganhas()} de ${st.conquistas.length} · ⭐ ${st.estrelas} estrelas</p><ul class="ck-conquistas">${st.conquistas.map(c => `<li class="${c.ganha ? 'is-ganha' : ''}"><span aria-hidden="true">${c.ganha ? c.emoji : '🔒'}</span><b>${esc(c.nome)}</b><small>${esc(c.desc)}</small></li>`).join('')}</ul>`);
  function settings() {
    showPanel(`<h2>Configurações da cidade</h2><p>Escolha seu personagem. Esta preferência fica neste dispositivo.</p><div class="city-avatar-choices">
      ${avatars.map(a => `<button type="button" data-avatar="${a.id}" aria-pressed="${a.id === avatarId}"><span class="city-avatar-preview" style="background-position:${a.position}"></span><span>${esc(a.name)}</span></button>`).join('')}</div>
      <p><button class="city-pill" data-action="sound">${sound ? 'Desligar som' : 'Ligar som'}</button>
      <button class="city-pill" data-action="motion" aria-pressed="${fastWalk}">${reduced.matches ? 'Movimento reduzido ativo' : fastWalk ? 'Ligar caminhada' : 'Desligar caminhada (modo rápido)'}</button></p>
      ${st.previa ? `<p><label>Prévia · idade das perguntas <select data-ck-nivel>${[1, 2, 3].map(n => `<option value="${n}" ${n === nivelPrevia ? 'selected' : ''}>${['', '6 a 8', '9 a 11', '12 a 14'][n]} anos</option>`).join('')}</select></label></p>` : ''}
      <p>Arraste o mapa para passear e use + e − para ver de perto. Toque num prédio para entrar.</p>`);
    root.querySelector('[data-ck-nivel]')?.addEventListener('change', async e => { nivelPrevia = Number(e.target.value); st = { ...(await api('cidade?nivel=' + nivelPrevia)) }; root.querySelector('.ck-faixa').textContent = st.faixa + ' · prévia, nada é salvo'; toast('Prévia: perguntas de ' + st.faixa + '.'); });
  }
  function attach() {
    const vp = root.querySelector('#city-viewport'); let ptr = null;
    vp.addEventListener('pointerdown', e => { if (e.target.closest('.city-hotspot')) return; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, px: panX, py: panY }; vp.setPointerCapture(e.pointerId); vp.classList.add('dragging'); });
    vp.addEventListener('pointermove', e => { if (!ptr || ptr.id !== e.pointerId) return; panX = ptr.px + e.clientX - ptr.x; panY = ptr.py + e.clientY - ptr.y; updateTransform(); });
    vp.addEventListener('pointerup', () => { ptr = null; vp.classList.remove('dragging'); });
    vp.addEventListener('pointercancel', () => { ptr = null; vp.classList.remove('dragging'); });
    vp.addEventListener('wheel', e => { e.preventDefault(); changeZoom(e.deltaY < 0 ? .12 : -.12); }, { passive: false });
    if (root._ckClick) return; root._ckClick = true;
    root.addEventListener('click', async e => {
      const hot = e.target.closest('[data-building]'), stamp = e.target.closest('[data-stamp]'), av = e.target.closest('[data-avatar]');
      if (hot) { openBuilding(hot.dataset.building); return; }
      if (stamp) { root.querySelector('#city-panel').hidden = true; openBuilding(stamp.dataset.stamp); return; }
      if (av) { avatarId = av.dataset.avatar; try { localStorage.setItem('mary-city-avatar', avatarId); } catch {} root.querySelector('#city-avatar').style.backgroundPosition = avatars.find(a => a.id === avatarId).position; settings(); return; }
      const a = e.target.closest('[data-action]')?.dataset.action; if (!a) return;
      if (a === 'desktop') { if (embed) parent.postMessage({ tipo: 'mary-city-fechar' }, location.origin); else location.href = '/criancas'; }
      if (a === 'fullscreen') { try { if (document.fullscreenElement) await document.exitFullscreen(); else await root.querySelector('.city-shell').requestFullscreen(); } catch { toast('O navegador não permitiu abrir em tela cheia.'); } }
      if (a === 'settings') settings();
      if (a === 'passport') passport();
      if (a === 'conquistas') conquistas();
      if (a === 'closepanel') root.querySelector('#city-panel').hidden = true;
      if (a === 'zoomin') changeZoom(.2);
      if (a === 'zoomout') changeZoom(-.2);
      if (a === 'skipwalk') skipWalk = true;
      if (a === 'map') { root.querySelector('#city-interior').hidden = true; materia = null; contador = 0; }
      if (a === 'proxima') novaPergunta();
      if (a === 'next') { const m = st.materias.find(x => estado(x) === 'nao_iniciado') || st.materias.find(x => estado(x) === 'em_andamento'); if (m) openBuilding(m.id); else toast('Você ganhou todos os carimbos! 🏆'); }
      if (a === 'sound') { sound = !sound; settings(); }
      if (a === 'motion') { fastWalk = !fastWalk; settings(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') root.querySelector('#city-panel').hidden = true; });
  }
  (async () => {
    try { avatarId = localStorage.getItem('mary-city-avatar') || 'pink'; } catch {}
    if (!avatars.some(a => a.id === avatarId)) avatarId = 'pink';
    try {
      conta = (await api('eu')).conta; if (!conta) throw Error('Entre no Cantinho das Crianças.');
      st = await api('cidade'); render(); avisarPai();
      toast(`Oi, ${conta.nome}! Toque num prédio para aprender e ganhar estrelas. ⭐`);
    } catch (err) { root.innerHTML = `<main class="city-loading"><h1>Não foi possível abrir a cidade</h1><p>${esc(err.message)}</p><a href="/criancas" target="_top">Voltar ao Cantinho</a></main>`; }
  })();
  addEventListener('resize', () => { if (st) sizeScene(); });
  document.addEventListener('fullscreenchange', () => { const b = root.querySelector('[data-action=fullscreen]'); if (b) b.textContent = document.fullscreenElement ? '⛶ Sair da tela cheia' : '⛶ Tela cheia'; if (st) sizeScene(); });
})();
