// MA RY XP · comportamento extra da Área do Cliente (menu, personalização, boas-vindas, desligar).
(function maryXp() {
  const desktop = document.querySelector('.xp-desktop');
  if (!desktop) return;
  const $ = s => document.querySelector(s);
  const status = text => { const el = $('#personalize-status'); if (el) el.textContent = text; };
  const post = async (url, body) => {
    const r = await fetch(url, body instanceof FormData ? { method: 'POST', body } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(data.error || 'Não foi possível salvar.');
    return data;
  };
  const initials = text => (String(text || 'C').trim()[0] || 'C').toUpperCase();
  let theme = {};

  // ---------- Cabeçalho do menu Iniciar e perfil ----------
  function paintAccount() {
    const who = theme.name || (theme.email ? theme.email.split('@')[0] : 'Cliente');
    $('#xp-start-name').textContent = who;
    for (const box of document.querySelectorAll('[data-user-photo]')) {
      box.replaceChildren();
      if (theme.avatarUrl) { const img = document.createElement('img'); img.src = theme.avatarUrl + '?v=' + Date.now(); img.alt = ''; box.append(img); }
      else box.textContent = initials(who);
    }
    $('#xp-avatar-remove').hidden = !theme.avatarUrl;
  }

  // ---------- Papel de parede ----------
  const screen = $('#xp-monitor-screen');
  let pendingFile = null, pendingUrl = '';
  function paintMonitor(choice) {
    screen.className = 'xp-monitor-screen';
    screen.style.backgroundImage = '';
    if (pendingUrl) { screen.style.backgroundImage = `url("${pendingUrl}")`; return; }
    if (choice === 'custom' && theme.wallpaperUrl) screen.style.backgroundImage = `url("${theme.wallpaperUrl}?v=${theme.wpVersion || 0}")`;
    else screen.classList.add('wallpaper-' + choice);
  }
  function applyCustom() {
    if (theme.wallpaperUrl) desktop.style.setProperty('--wp-url', `url("${theme.wallpaperUrl}?v=${theme.wpVersion || 0}")`);
    desktop.dataset.fit = theme.wallpaperFit || 'fill';
    const custom = $('#wp-custom'); custom.disabled = !theme.wallpaperUrl;
    custom.closest('label').hidden = !theme.wallpaperUrl;
    $('#wp-remove').hidden = !theme.wallpaperUrl;
    for (const r of document.querySelectorAll('input[name="wallpaper-fit"]')) r.checked = r.value === desktop.dataset.fit;
  }
  // O script principal grava data-wallpaper; aqui só acompanhamos para a prévia.
  new MutationObserver(() => paintMonitor(desktop.dataset.wallpaper)).observe(desktop, { attributes: true, attributeFilter: ['data-wallpaper'] });

  $('#wp-file').addEventListener('change', event => {
    const file = event.target.files[0];
    if (pendingUrl) URL.revokeObjectURL(pendingUrl);
    pendingFile = null; pendingUrl = '';
    $('#wp-apply').disabled = true;
    if (!file) return paintMonitor(desktop.dataset.wallpaper);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { status('Use uma imagem JPG, PNG ou WebP.'); event.target.value = ''; return; }
    if (file.size > 5 * 1024 * 1024) { status('A imagem pode ter até 5 MB.'); event.target.value = ''; return; }
    pendingFile = file; pendingUrl = URL.createObjectURL(file);
    $('#wp-apply').disabled = false;
    status('Prévia no monitor acima. Clique em "Aplicar imagem" para usar.');
    paintMonitor('custom');
  });
  $('#wp-apply').addEventListener('click', async () => {
    if (!pendingFile) return;
    const button = $('#wp-apply'); button.disabled = true; status('Enviando imagem…');
    try {
      const form = new FormData(); form.set('file', pendingFile);
      await post('/api/meu-fundo', form);
      URL.revokeObjectURL(pendingUrl); pendingUrl = ''; pendingFile = null; $('#wp-file').value = '';
      theme.wallpaperUrl = '/api/meu-fundo'; theme.wpVersion = Date.now();
      applyCustom();
      const custom = $('#wp-custom'); custom.checked = true;
      desktop.dataset.wallpaper = 'custom';
      status('Sua imagem agora é o papel de parede. Ela fica salva na sua conta.');
    } catch (error) { status(error.message); button.disabled = false; }
  });
  $('#wp-remove').addEventListener('click', async () => {
    try {
      await post('/api/meu-fundo', { action: 'remove' });
      theme.wallpaperUrl = null; desktop.style.removeProperty('--wp-url');
      if (desktop.dataset.wallpaper === 'custom') { desktop.dataset.wallpaper = 'colinas'; $('input[name="wallpaper-choice"][value="colinas"]').checked = true; }
      applyCustom(); status('Imagem removida.');
    } catch (error) { status(error.message); }
  });
  $('#wp-default').addEventListener('click', async () => {
    try {
      await post('/api/theme', { wallpaper: 'colinas', wallpaperFit: 'fill' });
      theme.wallpaperFit = 'fill'; desktop.dataset.wallpaper = 'colinas';
      $('input[name="wallpaper-choice"][value="colinas"]').checked = true;
      applyCustom(); status('Fundo padrão restaurado.');
    } catch (error) { status(error.message); }
  });
  for (const radio of document.querySelectorAll('input[name="wallpaper-fit"]')) radio.addEventListener('change', async () => {
    desktop.dataset.fit = radio.value; theme.wallpaperFit = radio.value;
    try { await post('/api/theme', { wallpaperFit: radio.value }); status('Ajuste da imagem salvo.'); } catch (error) { status(error.message); }
  });

  // ---------- Abas da janela Propriedades ----------
  const tabs = [...document.querySelectorAll('#xp-personalize [role="tab"]')];
  function selectTab(tab) {
    for (const t of tabs) { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $('#' + t.getAttribute('aria-controls')).hidden = !on; }
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', e => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; selectTab(next); next.focus();
    });
  });
  document.querySelector('#xp-personalize [data-close-dialog]')?.addEventListener('click', () => document.querySelector('[data-xp-close="personalize"]').click());

  // ---------- Foto do cliente ----------
  $('#xp-avatar-file').addEventListener('change', async event => {
    const file = event.target.files[0]; const out = $('#xp-avatar-status');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { out.textContent = 'Use JPG, PNG ou WebP de até 5 MB.'; return; }
    out.textContent = 'Enviando…';
    try { const form = new FormData(); form.set('file', file); await post('/api/meu-avatar', form); theme.avatarUrl = '/api/meu-avatar'; paintAccount(); document.dispatchEvent(new CustomEvent('mary-avatar', { detail: theme.avatarUrl })); out.textContent = 'Foto atualizada.'; }
    catch (error) { out.textContent = error.message; }
    event.target.value = '';
  });
  $('#xp-avatar-remove').addEventListener('click', async () => {
    try { await post('/api/meu-avatar', { action: 'remove' }); theme.avatarUrl = null; paintAccount(); document.dispatchEvent(new CustomEvent('mary-avatar', { detail: null })); $('#xp-avatar-status').textContent = 'Foto removida.'; }
    catch (error) { $('#xp-avatar-status').textContent = error.message; }
  });

  // ---------- Boas-vindas: animação completa no primeiro login, rápida nas próximas sessões ----------
  function welcome(firstTime) {
    let seen = false;
    try {
      const acabouDeEntrar = sessionStorage.getItem('mary-xp-login') === '1';
      sessionStorage.removeItem('mary-xp-login');
      seen = !acabouDeEntrar && Boolean(sessionStorage.getItem('mary-xp-welcome'));
      sessionStorage.setItem('mary-xp-welcome', '1');
    } catch {}
    if (seen && !firstTime) return;
    let somJaTocou = false; try { somJaTocou = sessionStorage.getItem('mary-xp-bv-feita') === '1'; sessionStorage.removeItem('mary-xp-bv-feita'); } catch {}
    if (somJaTocou && !firstTime) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = document.createElement('div');
    overlay.className = 'xp-overlay xp-welcome' + (firstTime ? ' is-first' : '');
    overlay.setAttribute('role', 'status');
    const name = theme.name || '';
    overlay.innerHTML = '<div class="xp-welcome-inner"><div class="xp-logo-stage"><img src="/assets/ma-ry-logo-transparente.png" alt="MA RY">' + (firstTime ? '<i></i><i></i><i></i><i></i><i></i><i></i>' : '') + '</div><p></p>' + (firstTime ? '<small>Seu computador da MA RY está pronto.</small>' : '') + '</div>';
    overlay.querySelector('p').textContent = firstTime ? 'Seja bem-vindo(a)' + (name ? ', ' + name : '') + '!' : 'bem-vindo(a)';
    document.body.append(overlay);
    // Som de inicialização (o navegador pode bloquear se ainda não houve clique; aí a animação segue em silêncio).
    if (!somJaTocou) window.MaryWinks?.startupSound();
    const close = () => { overlay.classList.add('is-leaving'); setTimeout(() => overlay.remove(), reduce ? 0 : 350); };
    overlay.addEventListener('click', close);
    setTimeout(close, firstTime ? (reduce ? 1800 : 3600) : 1500);
    if (firstTime) post('/api/theme', { welcomed: true }).catch(() => {});
  }

  // ---------- Desligar computador ----------
  $('#xp-shutdown').addEventListener('click', () => {
    $('#xp-start-menu').hidden = true;
    const dialog = document.createElement('div');
    dialog.className = 'xp-overlay xp-shutdown';
    dialog.innerHTML = '<div class="xp-shutdown-box" role="dialog" aria-modal="true" aria-labelledby="xp-off-title"><header><strong id="xp-off-title">Desligar o computador</strong><img src="/assets/ma-ry-logo-transparente.png" alt=""></header><div class="choices"><button type="button" data-off="logoff"><span class="xp-power logoff" aria-hidden="true">⇄</span>Fazer logoff</button><button type="button" data-off="off"><span class="xp-power off" aria-hidden="true">⏻</span>Desligar</button></div><footer><button type="button" class="xp-btn" data-off="cancel">Cancelar</button></footer></div>';
    document.body.append(dialog);
    dialog.querySelector('[data-off="off"]').focus();
    const close = () => { dialog.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    dialog.addEventListener('click', e => {
      const choice = e.target.closest('[data-off]')?.dataset.off;
      if (!choice || choice === 'cancel') { if (choice || e.target === dialog) close(); return; }
      if (choice === 'logoff') { logoff('Fazendo logoff…'); return; }
      logoff('Desligando o computador…');
    });
  });

  // ---------- Fazer logoff: tela do XP e volta para o site da MA RY ----------
  function logoff(message) {
    $('#xp-start-menu').hidden = true;
    document.querySelector('.xp-shutdown')?.remove();
    const screen = document.createElement('div');
    screen.className = 'xp-overlay xp-logoff';
    screen.setAttribute('role', 'status');
    screen.innerHTML = '<div class="xp-logoff-inner"><img src="/assets/ma-ry-logo-transparente.png" alt="MA RY"><p class="xp-logoff-title"></p><p class="xp-logoff-step">Salvando suas configurações…</p></div>';
    screen.querySelector('.xp-logoff-title').textContent = message;
    document.body.append(screen);
    // Som de saída; espera um pouco mais para ele tocar antes de sair.
    const somAcabou = window.MaryWinks ? window.MaryWinks.shutdownSound() : Promise.resolve();
    try { sessionStorage.removeItem('mary-xp-welcome'); } catch {}
    setTimeout(() => { screen.querySelector('.xp-logoff-step').textContent = 'Voltando para o site da MA RY…'; }, 1500);
    // Sai quando o som de desligar terminar (e no mínimo depois de 2 s, para a tela aparecer).
    Promise.all([somAcabou, new Promise(r => setTimeout(r, 2000))]).then(() => { location.href = '/sair'; });
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href="/sair"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    logoff('Fazendo logoff…');
  });

  // ---------- Cor da barra de tarefas / menu Iniciar ----------
  const shade = (hex, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)))).map(v => v.toString(16).padStart(2, '0')).join('');
  const ink = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return r * .2126 + g * .7152 + b * .0722 > .45 ? '#1b1b1b' : '#ffffff'; };
  function applyTaskbar(color) {
    const picker = $('#taskbar-color'), out = $('#taskbar-hex');
    // a cor também vai para a raiz da página: janelas, programas, avisos e menus abertos fora da área de trabalho acompanham o tema
    const raiz = document.documentElement.style;
    if (!color) { delete desktop.dataset.taskbar; ['--xp-taskbar', '--xp-taskbar-light', '--xp-taskbar-dark', '--xp-taskbar-ink'].forEach(v => { desktop.style.removeProperty(v); raiz.removeProperty(v); }); if (picker) picker.value = '#FB0790'; if (out) out.textContent = 'Rosa MA RY (padrão)'; return; }
    desktop.dataset.taskbar = 'custom';
    desktop.style.setProperty('--xp-taskbar', color);
    desktop.style.setProperty('--xp-taskbar-light', shade(color, 1.35));
    desktop.style.setProperty('--xp-taskbar-dark', shade(color, 0.7));
    desktop.style.setProperty('--xp-taskbar-ink', ink(color));
    raiz.setProperty('--xp-taskbar', color); raiz.setProperty('--xp-taskbar-light', shade(color, 1.35)); raiz.setProperty('--xp-taskbar-dark', shade(color, 0.7)); raiz.setProperty('--xp-taskbar-ink', ink(color));
    if (picker) picker.value = color; if (out) out.textContent = color.toUpperCase();
  }
  async function saveTaskbar(color) {
    applyTaskbar(color);
    try { await post('/api/theme', { taskbarColor: color }); status(color ? 'Cor da barra salva.' : 'Barra com a cor original.'); } catch (error) { status(error.message); }
  }
  $('#taskbar-color')?.addEventListener('change', e => saveTaskbar(e.target.value));
  document.querySelectorAll('[data-taskbar-color]').forEach(b => b.addEventListener('click', () => saveTaskbar(b.dataset.taskbarColor)));
  $('#taskbar-reset')?.addEventListener('click', () => saveTaskbar(null));

  // ---------- Logo e texto da área de trabalho ----------
  const DEFAULT_TEXT = 'Seu espaço de trabalho';
  function applyBrand(t) {
    if (t.brandColor) desktop.style.setProperty('--brand-color', t.brandColor); else desktop.style.removeProperty('--brand-color');
    if (t.brandTextColor) desktop.style.setProperty('--brand-text-color', t.brandTextColor); else desktop.style.removeProperty('--brand-text-color');
    $('#xp-brand-text').textContent = t.brandText || DEFAULT_TEXT;
    if ($('#brand-color')) $('#brand-color').value = t.brandColor || '#E0006A';
    if ($('#brand-text-color')) $('#brand-text-color').value = t.brandTextColor || '#FFFFFF';
    if ($('#brand-text-input')) $('#brand-text-input').value = t.brandText || '';
  }
  async function saveBrand(changes, message) {
    Object.assign(theme, changes); applyBrand(theme);
    try { await post('/api/theme', changes); status(message); } catch (error) { status(error.message); }
  }
  $('#brand-color')?.addEventListener('change', e => saveBrand({ brandColor: e.target.value }, 'Cor da logo salva.'));
  $('#brand-text-color')?.addEventListener('change', e => saveBrand({ brandTextColor: e.target.value }, 'Cor do texto salva.'));
  document.querySelectorAll('[data-brand-color]').forEach(b => b.addEventListener('click', () => saveBrand({ brandColor: b.dataset.brandColor }, 'Cor da logo salva.')));
  document.querySelectorAll('[data-brand-text-color]').forEach(b => b.addEventListener('click', () => saveBrand({ brandTextColor: b.dataset.brandTextColor }, 'Cor do texto salva.')));
  $('#brand-save-text')?.addEventListener('click', () => saveBrand({ brandText: $('#brand-text-input').value.trim() || null }, 'Texto salvo.'));
  $('#brand-text-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#brand-save-text').click(); } });
  $('#brand-reset')?.addEventListener('click', () => saveBrand({ brandColor: null, brandTextColor: null, brandText: null }, 'Logo e texto originais.'));

  // ---------- Ícones arrastáveis (posição guardada em proporção da tela) ----------
  const iconsBox = document.querySelector('.xp-desktop-icons');
  const iconKey = el => el.dataset.xpAction || (el.getAttribute('href') === '/' ? 'site' : '');
  let positions = {};
  function placeIcons() {
    const keys = Object.keys(positions);
    if (!keys.length) { iconsBox.classList.remove('is-free'); iconsBox.querySelectorAll('.xp-shortcut').forEach(el => { el.style.left = el.style.top = ''; }); return; }
    const w = desktop.clientWidth - 96, h = desktop.clientHeight - 48 - 90;
    // Ícones ainda sem posição ficam na coluna da esquerda, em ordem.
    let slot = 0;
    iconsBox.classList.add('is-free');
    iconsBox.querySelectorAll('.xp-shortcut').forEach(el => {
      if (el.hidden) return;
      const p = positions[iconKey(el)];
      if (p) { el.style.left = Math.round(p.x * w) + 'px'; el.style.top = Math.round(p.y * h) + 'px'; }
      else { el.style.left = '10px'; el.style.top = (18 + slot * 92) + 'px'; }
      slot++;
    });
  }
  function snapshot() {
    const w = desktop.clientWidth - 96, h = desktop.clientHeight - 48 - 90;
    const out = {};
    iconsBox.querySelectorAll('.xp-shortcut').forEach(el => { const k = iconKey(el); if (k && !el.hidden) out[k] = { x: Math.max(0, Math.min(1, el.offsetLeft / w)), y: Math.max(0, Math.min(1, el.offsetTop / h)) }; });
    return out;
  }
  let drag = null, suppressClick = false;
  iconsBox.addEventListener('pointerdown', e => {
    const el = e.target.closest('.xp-shortcut'); if (!el || e.button !== 0) return;
    drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, moving: false, touch: e.pointerType === 'touch', ready: e.pointerType !== 'touch' };
    if (drag.touch) drag.timer = setTimeout(() => { if (drag) { drag.ready = true; el.classList.add('is-dragging'); navigator.vibrate?.(15); } }, 380);
  });
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moving) {
      if (!drag.ready) { if (Math.hypot(dx, dy) > 8) { clearTimeout(drag.timer); drag = null; } return; }
      if (Math.hypot(dx, dy) < 6) return;
      // Começa a arrastar: congela as posições atuais e solta o ícone na tela.
      if (!iconsBox.classList.contains('is-free')) {
        const desk = desktop.getBoundingClientRect(), rects = [...iconsBox.querySelectorAll('.xp-shortcut')].map(i => [i, i.getBoundingClientRect()]);
        iconsBox.classList.add('is-free');
        rects.forEach(([i, r]) => { i.style.left = (r.left - desk.left) + 'px'; i.style.top = (r.top - desk.top) + 'px'; });
      }
      drag.moving = true; drag.left = drag.el.offsetLeft; drag.top = drag.el.offsetTop;
      drag.el.classList.add('is-dragging'); drag.el.setPointerCapture(e.pointerId);
    }
    e.preventDefault();
    drag.el.style.left = Math.max(0, Math.min(desktop.clientWidth - drag.el.offsetWidth, drag.left + dx)) + 'px';
    drag.el.style.top = Math.max(0, Math.min(desktop.clientHeight - 48 - drag.el.offsetHeight, drag.top + dy)) + 'px';
  });
  const endDrag = async e => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    clearTimeout(drag.timer);
    const moved = drag.moving; drag.el.classList.remove('is-dragging'); drag = null;
    if (!moved) return;
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 0);
    positions = snapshot();
    try { await post('/api/theme', { iconPositions: positions }); } catch {}
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  iconsBox.addEventListener('click', e => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);
  iconsBox.addEventListener('contextmenu', e => { if (e.target.closest('.xp-shortcut')) e.preventDefault(); });
  addEventListener('resize', () => { if (Object.keys(positions).length) placeIcons(); });
  $('#icons-reset')?.addEventListener('click', async () => { positions = {}; placeIcons(); try { await post('/api/theme', { iconPositions: {} }); status('Ícones organizados de novo.'); } catch (error) { status(error.message); } });

  fetch('/api/theme').then(r => r.json()).then(data => {
    applyTaskbar(data.taskbarColor);
    applyBrand(data);
    positions = data.iconPositions || {};
    // espera os ícones só da administração aparecerem antes de posicionar
    setTimeout(placeIcons, 300);
    theme = data; theme.wpVersion = Date.now();
    paintAccount(); applyCustom(); paintMonitor(data.wallpaper);
    if (data.wallpaper === 'custom') { desktop.dataset.wallpaper = 'custom'; $('#wp-custom').checked = true; }
    welcome(!data.welcomedAt);
  }).catch(() => welcome(false));
})();
