// MA RY OS · apps novos (Paint, Criador de memes, Protetores de tela), CAOS.EXE, arquivo secreto e easter eggs.
// Só acrescenta: itens novos no menu Iniciar (site público e Área do Cliente) e janelas próprias (.os-win).
// Os apps grandes só são baixados quando abertos.
(function maryOS() {
  if (window.MaryApps) return;
  // versão da página (o servidor carimba ?v= no os-apps.js); apps, sons e CSS vêm com ela para não ficarem presos no cache
  const VER = ((document.currentScript && document.currentScript.src) || document.querySelector('script[src*="/assets/os-apps.js"]')?.src || '').match(/[?&]v=([\w-]+)/)?.[1] || String(Date.now());
  const css = h => { if (!document.querySelector(`link[href^="${h}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h + '?v=' + VER; document.head.append(l); } };
  css('/assets/os-apps.css');
  const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const evento = (ev, ref) => window.MaryConquistas?.registrar(ev, ref);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ---------- janelas ----------
  let z = 150000;
  const janelas = {};
  function janela(id, titulo, icone, { largura = 420, aoFechar } = {}) {
    if (janelas[id]) { mostrar(janelas[id]); return janelas[id]; }
    const w = el('section', 'os-win'); w.dataset.osWin = id; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', titulo);
    w.style.width = `min(${largura}px, calc(100vw - 16px))`;
    const bar = el('div', 'os-win-bar');
    const t = el('strong', '', `${icone} ${titulo}`);
    const x = el('button', 'os-win-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar ' + titulo);
    bar.append(t, x);
    const corpo = el('div', 'os-win-corpo');
    w.append(bar, corpo);
    document.body.append(w);
    w.fechar = () => { if (aoFechar && aoFechar() === false) return; w.remove(); delete janelas[id]; };
    x.addEventListener('click', () => w.fechar());
    w.addEventListener('pointerdown', () => { w.style.zIndex = ++z; });
    w.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.target.closest('input,textarea,select')) w.fechar(); });
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mover = ev => { w.style.left = Math.min(innerWidth - 60, Math.max(60 - r.width, ev.clientX - dx)) + 'px'; w.style.top = Math.min(innerHeight - 40, Math.max(0, ev.clientY - dy)) + 'px'; };
      const soltar = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); };
      addEventListener('pointermove', mover); addEventListener('pointerup', soltar);
    });
    janelas[id] = w; w.corpo = corpo;
    mostrar(w, true);
    return w;
  }
  function mostrar(w, novo) {
    w.style.zIndex = ++z;
    if (novo) requestAnimationFrame(() => { const r = w.getBoundingClientRect(); w.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, (innerWidth - r.width) / 2 + (Math.random() * 40 - 20))) + 'px'; /* o desvio aleatório nunca empurra a janela para fora da tela */ w.style.top = Math.max(8, (innerHeight - 50 - r.height) / 2) + 'px'; });
    w.querySelector('.os-win-x')?.focus({ preventScroll: true });
  }

  // ---------- apps (scripts baixados sob demanda) ----------
  const APPS = {
    paint: { nome: 'Paint MA RY', icone: '🎨', desc: 'Desenhe, carimbe e salve', src: '/assets/apps/paint.js', largura: 760 },
    memes: { nome: 'Criador de memes', icone: '😂', desc: 'Modelos e legendas', src: '/assets/apps/memes.js', largura: 720 },
    protetor: { nome: 'Protetores de tela', icone: '🌌', desc: 'Canos, logo, estrelas…', src: '/assets/apps/protetor.js', largura: 420 },
    museu: { nome: 'Museu da Internet Antiga', icone: '🏛️', desc: 'Salas, objetos e curiosidades', src: '/assets/apps/museu.js', largura: 640, grupo: 'Explorar' },
    quiz: { nome: 'Quiz de personalidade de marca', icone: '🧭', desc: 'Descubra o jeito da sua marca', src: '/assets/apps/marca.js', largura: 560, grupo: 'Marca' },
    diagnostico: { nome: 'Diagnóstico de marca', icone: '🩺', desc: 'Pontos fortes e oportunidades', src: '/assets/apps/marca.js', largura: 600, grupo: 'Marca' },
    identidade: { nome: 'Identidade expressa', icone: '🎨', desc: 'Paletas, fontes e direção visual', src: '/assets/apps/marca.js', largura: 700, grupo: 'Marca' },
    briefing: { nome: 'Briefing.exe', icone: '📋', desc: 'Conte seu desafio para a MA RY', src: '/assets/apps/briefing.js', largura: 620, grupo: 'Marca' },
    cabine: { nome: 'Cabine de webcam', icone: '📷', desc: 'Filtros, molduras e tirinhas', src: '/assets/apps/cabine.js', largura: 560 },
    flogao: { nome: 'Livro do Arraso', icone: '📓', desc: 'Sua página de fotolog', src: '/assets/apps/social.js', largura: 680 },
    presentes: { nome: 'Presentes', icone: '🎁', desc: 'Mande carinho em pixel', src: '/assets/apps/social.js', largura: 520 },
    desafios: { nome: 'Desafios criativos', icone: '🏁', desc: 'Participe nas comunidades', src: '/assets/apps/social.js', largura: 680 },
    moderacao: { nome: 'Moderação', icone: '🛡️', desc: 'Aprovar, destacar e cuidar', src: '/assets/apps/social.js', largura: 720, admin: true },
    caderno: { nome: 'Caderno de perguntas', icone: '📔', desc: 'Responda para a Mary te conhecer', src: '/assets/apps/caderno.js', largura: 560 },
    'meus-resultados': { nome: 'Meus resultados', icone: '📈', desc: 'Relatórios liberados pela MA RY', src: '/assets/apps/resultados.js', largura: 720 },
    insta: { nome: 'Meu Insta em Movimento', icone: '📸', desc: 'O caminho das suas publicações do mês', src: '/assets/apps/insta.js', largura: 720 },
    seguranca: { nome: 'Segurança da conta', icone: '🔒', desc: 'Aparelhos conectados', src: '/assets/apps/seguranca.js', largura: 460 },
    painel: { nome: 'Meu Painel', icone: '📊', desc: 'Números reais da operação', src: '/assets/apps/painel-admin.js', largura: 860, admin: true },
    mensagens: { nome: 'Mensagens dos clientes', icone: '💬', desc: 'Conversas privadas com cada cliente', src: '/assets/apps/mensagens-admin.js', largura: 760, admin: true },
    cadernos: { nome: 'Cadernos recebidos', icone: '📔', desc: 'Respostas de visitantes e clientes', src: '/assets/apps/caderno.js', largura: 620, admin: true },
    milhao: { nome: 'Milhão de Lembranças', icone: '💰', desc: 'O jogo de perguntas dos anos 2000', src: '/assets/apps/milhao.js', largura: 620 },
    agencia: { nome: 'Agência MA RY', icone: '📱', desc: 'Jogo de social media', src: '/assets/apps/agencia.js', largura: 620 },
    aventura: { nome: 'Caça aos Diamantes', icone: '💎', desc: 'Corra, pule e cumpra missões', src: '/assets/apps/aventura.js', largura: 680 },
    anos00: { nome: 'Gabaritei os Anos 00', icone: '💾', desc: '30 coisas que todo mundo viveu', src: '/assets/apps/anos00.js', largura: 520 },
    stop: { nome: 'Stop MA RY', icone: '✋', desc: 'Adedonha com 8 categorias', src: '/assets/apps/stop.js', largura: 600 },
    forca: { nome: 'Forca da MA RY', icone: '🪢', desc: 'Anos 90 e 00 ou Marketing, com a Mary', src: '/assets/apps/forca.js', largura: 560 },
    cobrinha: { nome: 'Jogo das Amigas', icone: '🐍', desc: 'Clássico de pixel: coma os coraçõezinhos', src: '/assets/apps/cobrinha.js', largura: 360 },
    labirinto: { nome: 'Labirinto Viral', icone: '👾', desc: 'Pegue as curtidas e fuja dos haters', src: '/assets/apps/labirinto.js', largura: 640 },
    criancas: { nome: 'Cantinho das Crianças', icone: '🧸', desc: 'Contas dos sobrinhos e perguntas da Cidade do Saber', src: '/assets/apps/criancas-admin.js', largura: 860, admin: true },
    duelo: { nome: 'Duelo de Algoritmos', icone: '🃏', desc: 'Cartas: MA RY contra o Algoritmo', src: '/assets/apps/duelo.js', largura: 1180 },
    pinball: { nome: 'Pinball da Ma Ry', icone: '🎱', desc: 'Fliperama com 5 mesas cor-de-rosa', src: '/assets/apps/pinball.js', largura: 440 },
    navinha: { nome: 'Ma Ry Space', icone: '🚀', desc: 'Navinha em pixel: 20 fases com chefões', src: '/assets/apps/navinha.js', largura: 720 },
  };
  const NO_MENU = ['caderno', 'agencia', 'anos00', 'milhao', 'paint', 'memes', 'protetor'];
  // quiz, diagnóstico, identidade e Briefing.exe saíram do menu a pedido da fundadora (os arquivos continuam no projeto)
  const GRUPOS = { Jogos: ['agencia', 'pinball', 'aventura', 'labirinto', 'duelo', 'navinha', 'anos00', 'milhao', 'cobrinha', 'stop', 'forca'], Criatividade: ['paint', 'memes', 'cabine'], Explorar: ['museu', 'protetor'], Social: ['caderno', 'flogao', 'presentes', 'desafios'] };
  // sonzinhos próprios dos joguinhos (MarySons), para todos os jogos do site e da Área do Cliente
  if (!window.MarySons && !document.querySelector('script[src^="/assets/sons-jogos.js"]')) { const s = document.createElement('script'); s.src = '/assets/sons-jogos.js?v=' + VER; document.head.append(s); }
  const carregando = {};
  const carregar = src => carregando[src] || (carregando[src] = new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src + '?v=' + VER; s.onload = ok; s.onerror = () => { delete carregando[src]; erro(new Error('Não foi possível abrir o app.')); }; document.body.append(s); }));
  window.MaryAppsRegistro = window.MaryAppsRegistro || {};
  async function abrir(id, dados) {
    const a = APPS[id]; if (!a) return;
    fecharMenus();
    const w = janela(id, a.nome, a.icone, { largura: a.largura, aoFechar: () => window.MaryAppsRegistro[id]?.aoFechar?.(w) });
    if (w.dataset.pronto) { window.MaryAppsRegistro[id]?.receber?.(w, dados); return w; }
    w.corpo.replaceChildren(el('p', 'os-carregando', 'Abrindo…'));
    try { await carregar(a.src); window.MaryAppsRegistro[id].montar(w, { dados, evento, janela, abrir, el }); w.dataset.pronto = '1'; mostrar(w, true); }
    catch (e) { w.corpo.replaceChildren(el('p', 'os-erro', e.message)); }
    return w;
  }

  // ---------- Bloco de notas: o jeito de deixar um recado para a MA RY ----------
  // Usa o mesmo envio do formulário de recados (/api/scraps): entra como pendente e só aparece depois da aprovação.
  function blocoDeNotas() {
    fecharMenus();
    const w = janela('notas', 'Recado para a MA RY.txt — Bloco de notas', '📝', { largura: 520, aoFechar: () => {
      const t = w.querySelector('textarea');
      if (!t?.value.trim() || w.dataset.enviado || w.dataset.descartar) return true;
      // pergunta dentro da janela (alguns navegadores bloqueiam o confirm() e a janela não fechava)
      if (w.querySelector('.pt-sair')) return false;
      const caixa = el('div', 'pt-sair'); caixa.setAttribute('role', 'alertdialog');
      caixa.innerHTML = '<div class="pt-sair-box"><p><b>Fechar o Bloco de notas?</b><br>Seu recado ainda não foi enviado.</p><div class="pt-sair-bts"><button type="button" data-s="sair">Fechar sem enviar</button><button type="button" data-s="voltar" class="pt-forte">Voltar</button></div></div>';
      w.corpo.style.position = 'relative'; w.corpo.append(caixa); caixa.querySelector('[data-s="voltar"]').focus();
      caixa.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; caixa.remove(); if (b.dataset.s === 'sair') { w.dataset.descartar = '1'; w.fechar(); } });
      return false;
    } });
    if (w.dataset.pronto) return w;
    w.corpo.classList.add('os-notas');
    w.corpo.innerHTML = `<div class="os-notas-menu" role="menubar"><span>Arquivo</span><span>Editar</span><span>Formatar</span><span>Exibir</span><span>Ajuda</span></div>
      <form class="os-notas-form">
        <label class="os-notas-nome">Seu nome <input name="name" maxlength="80" required autocomplete="nickname"></label>
        <label class="os-notas-armadilha" aria-hidden="true">Site <input name="website" tabindex="-1" autocomplete="off"></label>
        <textarea name="message" maxlength="1000" required minlength="5" aria-label="Seu recado para a MA RY" placeholder="Escreva aqui o seu recado para a Mary…"></textarea>
        <div class="os-notas-rodape"><span class="os-notas-cont">0/1000</span><button type="submit" class="os-btn">Enviar recado 💌</button></div>
        <p class="os-notas-msg" role="status"></p>
      </form>`;
    const f = w.querySelector('form'), ta = f.querySelector('textarea'), cont = f.querySelector('.os-notas-cont'), msg = f.querySelector('.os-notas-msg');
    ta.addEventListener('input', () => { cont.textContent = ta.value.length + '/1000'; });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const b = f.querySelector('[type=submit]'); b.disabled = true; msg.textContent = 'Enviando…'; msg.className = 'os-notas-msg';
      try {
        const r = await fetch('/api/scraps', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: f.name.value, message: ta.value, website: f.website.value }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || 'Não deu para enviar agora. Tente de novo.');
        w.dataset.enviado = '1';
        f.replaceChildren(el('p', 'os-notas-ok', 'Recado enviado! 💌 Ele aparece no perfil da MA RY depois que ela aprovar. Obrigada por passar aqui!'));
      } catch (err) { msg.textContent = err.message; msg.className = 'os-notas-msg is-erro'; b.disabled = false; }
    });
    w.dataset.pronto = '1';
    setTimeout(() => f.name.focus(), 50);
    return w;
  }
  // o link "Deixar um recado" do perfil passa a abrir o Bloco de notas (a aba de recados continua igual)
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-view="scraps"]');
    if (a && /Deixar um recado/.test(a.textContent)) { e.preventDefault(); blocoDeNotas(); }
  });

  // ---------- menu Iniciar ----------
  function fecharMenus() {
    const pm = document.querySelector('#pub-menu'); if (pm) { pm.hidden = true; document.querySelector('.pub-iniciar')?.setAttribute('aria-expanded', 'false'); }
    const xm = document.querySelector('#xp-start-menu'); if (xm && !xm.hidden) { xm.hidden = true; document.querySelector('#xp-start')?.setAttribute('aria-expanded', 'false'); }
  }
  // Menu Iniciar no jeito do Windows XP: poucos programas fixados e "Todos os programas ▶" abrindo menus laterais em cascata.
  const FIXADOS = ['caderno', 'paint'];
  function itemMenu(ico, nome, desc, acao, id) {
    const b = el('button', 'os-menu-item'); b.type = 'button'; if (id) b.dataset.osApp = id;
    const i = el('span', 'xp-ico os-emoji', ico); i.setAttribute('aria-hidden', 'true');
    const sp = el('span'); sp.append(el('b', '', nome)); if (desc) sp.append(el('small', '', desc));
    b.append(i, sp); b.addEventListener('click', e => { e.stopPropagation(); acao(); }); return b;
  }
  function jogosNoSubmenu() {
    const sub = document.getElementById('xp-jogos-sub'); if (!sub || sub.dataset.osJogos) return;
    sub.dataset.osJogos = '1';
    for (const id of GRUPOS.Jogos) {
      if (!APPS[id]) continue;
      const b = el('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.dataset.osJogo = id;
      b.append(el('span', '', APPS[id].icone + ' ' + APPS[id].nome));
      b.addEventListener('click', e => { e.stopPropagation(); fecharMenus(); abrir(id); });
      sub.append(b);
    }
    const desc = document.querySelector('.xp-jogos-btn small'); if (desc) desc.textContent = 'Todos os jogos do site';
  }
  function noMenu() {
    jogosNoSubmenu();
    const col = document.querySelector('#pub-menu .xp-start-left') || document.querySelector('#xp-start-menu .xp-start-left');
    if (!col) return false;
    if (col.querySelector('[data-os-app]')) return true;
    col.append(el('div', 'xp-start-sep'));
    if (!document.body.classList.contains('client-os')) col.append(itemMenu('📝', 'Bloco de notas', 'Deixe um recado para a MA RY', blocoDeNotas, 'notas'));
    for (const id of FIXADOS) col.append(itemMenu(APPS[id].icone, APPS[id].nome, APPS[id].desc, () => abrir(id), id));
    col.append(el('div', 'xp-start-sep'));
    const todos = el('button', 'os-todos'); todos.type = 'button'; todos.dataset.osApp = 'todos'; todos.setAttribute('aria-haspopup', 'true'); todos.setAttribute('aria-expanded', 'false');
    todos.innerHTML = '<b>Todos os programas</b><span class="os-todos-seta" aria-hidden="true">▶</span>';
    todos.addEventListener('click', e => { e.stopPropagation(); cascata(todos); });
    todos.addEventListener('mouseenter', () => cascata(todos, false));
    todos.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); cascata(todos); } });
    col.append(todos);
    const menu = col.closest('nav');
    new MutationObserver(() => { if (menu.hidden) fecharCascata(); }).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
    return true;
  }
  // jogos que já existiam no menu também aparecem em Todos os programas › Jogos
  const JOGOS_ANTIGOS = ['jogo', 'paciencia', 'batalha', 'blocos', 'bichinho'];
  function gruposCascata() {
    const antigos = JOGOS_ANTIGOS.map(id => document.querySelector(`#pub-menu [data-pub-abrir="${id}"], #xp-start-menu [data-xp-action="${id}"]`)).filter(Boolean)
      .map(b => ({ ico: b.querySelector('img,svg') ? '🎮' : '🎮', nome: ((b.querySelector('b') || b.querySelector('span'))?.textContent || b.textContent).trim(), desc: (b.querySelector('small')?.textContent.trim() || '').replace(/^Jogos\s*·\s*/, '').replace(/^./, c => c.toUpperCase()), icoHtml: b.querySelector('svg')?.outerHTML || '', acao: () => b.click(), botao: b }));
    const grupos = {};
    for (const [g, ids] of Object.entries(GRUPOS)) grupos[g] = ids.filter(id => APPS[id]).map(id => ({ ico: APPS[id].icone, nome: APPS[id].nome, desc: APPS[id].desc || '', acao: () => abrir(id) }));
    grupos.Jogos = [...grupos.Jogos, ...antigos];
    grupos.Acessórios = [{ ico: '📝', nome: 'Bloco de notas', acao: blocoDeNotas }, { ico: '🌌', nome: 'Protetores de tela', acao: () => abrir('protetor') }];
    if (souAdmin) grupos.Administração = [{ ico: '💬', nome: 'Mensagens dos clientes', acao: () => abrir('mensagens') }, { ico: '🛡️', nome: 'Moderação', acao: () => abrir('moderacao') }, { ico: '📔', nome: 'Cadernos recebidos', acao: () => abrir('cadernos') }, { ico: '🧸', nome: 'Cantinho das Crianças', acao: () => abrir('criancas') }, { ico: '👁️', nome: 'Ver o site como visitante', acao: verComoVisitante }, { ico: '🎭', nome: 'Ensaiar conversa com a Nena', acao: ensaioNena }];
    if (souCliente && document.body.classList.contains('client-os')) {
      const alvo = sel => document.querySelector('#xp-start-menu ' + sel);
      const item = (sel, ico, nome) => alvo(sel) ? { ico, nome, acao: () => alvo(sel)?.click() } : null;
      const trabalho = [item('.xp-desktop-icons [data-xp-action="projects"][data-city]', '🏙️', 'The Mary City'), item('[data-xp-action="arquivo"]', '📁', 'Contratos e Documentos'), item('[data-xp-section="materiais"]', '🗂️', 'Arquivos'), item('[data-xp-section="briefing"]', '📝', 'Briefings'), item('[data-jur-app]', '📜', 'Documentos e Autorizações')].filter(Boolean);
      if (trabalho.length) grupos['Meu trabalho'] = trabalho;
      const player = item('[data-xp-action="music"]', '🎵', 'Mary Player');
      if (player) grupos.Acessórios = [player, ...(grupos.Acessórios || [])];
    }
    if (souAdmin && document.body.classList.contains('client-os')) {
      delete grupos.Administração;
      const alvoXp = acao => document.querySelector('#xp-start-menu [data-xp-action="' + acao + '"]') || document.querySelector('.xp-desktop [data-xp-action="' + acao + '"]');
      const xp = (acao, ico, nome) => alvoXp(acao) ? { ico, nome, acao: () => alvoXp(acao)?.click() } : null;
      const AREAS = {
        'Central de Comando': [{ ico: '📊', nome: 'Meu Painel', acao: () => abrir('painel') }, xp('agenda', '📅', 'Agenda e reuniões'), xp('tarefas', '✅', 'Tarefas e lembretes'), { ico: '🔔', nome: 'Notificações', acao: () => document.querySelector('#xp-bell')?.click() }],
        'Clientes e Comercial': [{ ico: '🤝', nome: 'CRM e negociações', acao: () => { document.querySelector('#xp-start-menu [data-xp-action="projects"]')?.click(); setTimeout(() => document.querySelector('#crm')?.scrollIntoView({ behavior: 'smooth' }), 700); } }, xp('cidade', '🏙️', 'The Mary City'), xp('clientes', '👥', 'Clientes, contratos e documentos'), { ico: '💬', nome: 'Mensagens dos clientes', acao: () => abrir('mensagens') }, xp('atendimentos', '🎧', 'Atendimentos (Nena e Nany)')],
        'Social Media e Criação': [{ ico: '📸', nome: 'Meu Insta em Movimento (visão do cliente)', acao: () => abrir('insta') }, xp('projects', '🗂️', 'Projetos, entregas e aprovações'), { ico: '📔', nome: 'Cadernos recebidos', acao: () => abrir('cadernos') }],
        'Financeiro': [xp('financeiro', '💰', 'Contas a receber e a pagar')],
        'Administração': [xp('nana', '🗓️', 'Nana · secretária'), xp('estudio', '🎨', 'Mary · Estúdio'), xp('conhecimento', '📚', 'Base de conhecimento'), xp('winks', '😉', 'Biblioteca de Winks'), { ico: '🛡️', nome: 'Moderação do site', acao: () => abrir('moderacao') }, { ico: '🧸', nome: 'Cantinho das Crianças', acao: () => abrir('criancas') }, xp('lixeira', '🗑️', 'Lixeira'), { ico: '👁️', nome: 'Ver o site como visitante', acao: verComoVisitante }],
      };
      for (const [area, itens] of Object.entries(AREAS)) { const ok = itens.filter(Boolean); if (ok.length) grupos[area] = ok; }
      document.querySelector('#xp-start-menu')?.classList.add('os-admin-areas');
    }
    // cada programa aparece uma vez só: o que já entrou numa pasta não entra em outra
    const vistos = new Set();
    for (const g of Object.keys(grupos)) grupos[g] = grupos[g].filter(it => !vistos.has(it.nome) && vistos.add(it.nome));
    const az = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' });
    return Object.fromEntries(Object.keys(grupos).sort(az).map(g => [g, [...grupos[g]].sort((a, b) => az(a.nome, b.nome))]));
  }
  const ICONE_GRUPO = { 'Meu trabalho': '💼', Jogos: '🎮', Criatividade: '🎨', Explorar: '🧭', Social: '💬', Acessórios: '🧰', Administração: '🛡️', 'Central de Comando': '📊', 'Clientes e Comercial': '🤝', 'Social Media e Criação': '🗂️', Financeiro: '💰' };
  // "Todos os programas" no jeito do XP: listas brancas que abrem como continuação, sempre DENTRO da janela do Iniciar.
  let cascataEl = null, subEl = null;
  function fecharCascata() { cascataEl?.remove(); subEl?.remove(); cascataEl = subEl = null; document.querySelectorAll('.os-todos').forEach(b => { b.setAttribute('aria-expanded', 'false'); b.classList.remove('is-aberto'); }); }
  // coloca um painel dentro do menu, a partir de um ponto, sem passar das bordas do menu
  function naTela(painel, x, yBase, alinharEmBaixo) {
    painel.style.visibility = 'hidden'; document.body.append(painel);
    painel.style.maxHeight = (innerHeight - 52) + 'px';
    const w = painel.offsetWidth, h = painel.offsetHeight;
    const left = Math.max(2, Math.min(x, innerWidth - w - 2)), top = Math.max(2, Math.min(alinharEmBaixo ? yBase - h : yBase, innerHeight - 42 - h));
    painel.style.left = left + 'px'; painel.style.top = top + 'px'; painel.style.visibility = '';
  }
  function dentroDoMenu(painel, menu, x, yBase, alinharEmBaixo) {
    const rm = menu.getBoundingClientRect(), bl = menu.clientLeft, bt = menu.clientTop;
    painel.style.visibility = 'hidden'; menu.append(painel);
    const maxL = menu.clientWidth, maxA = menu.clientHeight;
    painel.style.maxHeight = (maxA - 8) + 'px';
    if (painel.offsetWidth > maxL - 8) painel.style.width = (maxL - 8) + 'px';
    const w = painel.offsetWidth, h = painel.offsetHeight;
    let left = x - rm.left - bl, top = (alinharEmBaixo ? yBase - h : yBase) - rm.top - bt;
    left = Math.max(4, Math.min(left, maxL - w - 4)); top = Math.max(4, Math.min(top, maxA - h - 4));
    painel.style.left = (left + menu.scrollLeft) + 'px'; painel.style.top = (top + menu.scrollTop) + 'px'; painel.style.visibility = '';
  }
  function listaBranca(itens, aoEscolher) {
    const p = el('div', 'os-xp-lista'); p.setAttribute('role', 'menu');
    // clicar na lista não conta como "clicar fora do Iniciar" (senão o menu fecha antes de abrir o programa)
    ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => p.addEventListener(ev, e => e.stopPropagation()));
    for (const it of itens) {
      if (it.sep) { p.append(el('div', 'os-xp-sep')); continue; }
      const b = el('button', 'os-xp-item' + (it.pasta ? ' os-xp-pasta' : '')); b.type = 'button'; b.setAttribute('role', 'menuitem');
      b.innerHTML = '<span aria-hidden="true"></span><b></b>' + (it.pasta ? '<i aria-hidden="true">▶</i>' : '');
      b.querySelector('span').textContent = it.ico; b.querySelector('b').textContent = it.nome;
      aoEscolher(b, it); p.append(b);
    }
    p.addEventListener('keydown', e => {
      const bts = [...p.querySelectorAll('button')], i = bts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); bts[(i + 1) % bts.length]?.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); bts[(i - 1 + bts.length) % bts.length]?.focus(); }
    });
    return p;
  }
  function cascata(botao, focar = true) {
    if (cascataEl) { if (focar) cascataEl.querySelector('button')?.focus(); return; }
    if (matchMedia('(max-width:600px)').matches) return folhaCelular(botao); // 01/12: no celular, tela própria em vez das listas que saltam para o lado
    const menu = botao.closest('nav'), esq = botao.closest('.xp-start-left') || menu;
    const grupos = gruposCascata();
    const cor = getComputedStyle(botao).getPropertyValue('--xp-taskbar').trim();
    const pastasItens = Object.entries(grupos).filter(([, it]) => it.length).map(([nome, itens]) => ({ ico: ICONE_GRUPO[nome] || '📁', nome, pasta: true, itens }));
    const soltos = [
      { ico: '📝', nome: 'Bloco de notas', acao: blocoDeNotas },
      { ico: '📔', nome: 'Caderno de perguntas', acao: () => abrir('caderno') },
      { ico: '🎵', nome: 'Mary Player', acao: () => (document.querySelector('.ar-botao-a:not([hidden])') || document.querySelector('[data-xp-action="music"]'))?.click() },
      { ico: '💬', nome: 'Nena Messenger', acao: () => window.MaryNena?.open() },
      { ico: '🎨', nome: 'Paint MA RY', acao: () => abrir('paint') },
    ].filter(x => x.nome !== 'Nena Messenger' || window.MaryNena)
      .filter(x => !pastasItens.some(pt => pt.itens.some(i => i.nome === x.nome))); // o que já está numa pasta não se repete solto
    cascataEl = listaBranca([...pastasItens, { sep: true }, ...soltos], (b, it) => {
      if (!it.pasta) { b.addEventListener('mouseenter', () => { subEl?.remove(); subEl = null; cascataEl.querySelectorAll('.os-xp-pasta').forEach(x => x.classList.remove('is-aberto')); }); b.addEventListener('click', e => { e.stopPropagation(); fecharCascata(); fecharMenus(); it.acao(); }); return; }
      const abrirSub = foco => submenu(b, it.itens, foco);
      b.addEventListener('mouseenter', () => abrirSub(false));
      b.addEventListener('click', e => { e.stopPropagation(); abrirSub(true); });
      b.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirSub(true); } else if (e.key === 'ArrowLeft' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecharCascata(); botao.focus(); } });
    });
    cascataEl.setAttribute('aria-label', 'Todos os programas');
    if (cor) cascataEl.style.setProperty('--xp-taskbar', cor);
    // continua a partir do botão: encostada na coluna da esquerda, crescendo para cima
    const re = esq.getBoundingClientRect();
    const seta = botao.querySelector('.os-todos-seta')?.getBoundingClientRect();
    naTela(cascataEl, seta ? seta.right + 2 : re.left + re.width * 0.5, botao.getBoundingClientRect().bottom + 1, true);
    botao.setAttribute('aria-expanded', 'true'); botao.classList.add('is-aberto');
    if (focar) cascataEl.querySelector('button')?.focus();
  }
  // ---------- celular: "Todos os programas" numa folha de tela inteira (pastas → programas, com voltar) ----------
  function folhaCelular(botao) {
    const grupos = gruposCascata();
    const pastas = Object.entries(grupos).filter(([, it]) => it.length).map(([nome, itens]) => ({ ico: ICONE_GRUPO[nome] || '📁', nome, itens, desc: itens.length + (itens.length === 1 ? ' programa' : ' programas') }));
    const folha = el('section', 'os-folha'); folha.setAttribute('role', 'dialog'); folha.setAttribute('aria-label', 'Todos os programas');
    // 05/12: mesmo visual do menu Iniciar (topo na cor da barra, lista branca, rodapé na cor da barra)
    const cor = getComputedStyle(botao).getPropertyValue('--xp-taskbar').trim(); if (cor) folha.style.setProperty('--xp-taskbar', cor);
    ['pointerdown', 'mousedown', 'touchstart'].forEach(ev => folha.addEventListener(ev, e => e.stopPropagation()));
    const svgVoltar = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const desenhar = pasta => {
      folha.innerHTML = '';
      const volta = e => { e.stopPropagation(); if (pasta) desenhar(null); else fecharCascata(); };
      const topo = el('header', 'os-folha-topo');
      const voltar = el('button', 'os-folha-voltar'); voltar.type = 'button'; voltar.setAttribute('aria-label', pasta ? 'Voltar às pastas' : 'Voltar ao Iniciar');
      voltar.innerHTML = svgVoltar; voltar.addEventListener('click', volta);
      const foto = el('span', 'os-folha-foto', pasta ? pasta.ico : '📂'); foto.setAttribute('aria-hidden', 'true');
      const quem = el('span', 'os-folha-quem');
      quem.append(el('strong', '', pasta ? pasta.nome : 'Todos os programas'), el('small', '', pasta ? pasta.desc : 'Escolha uma pasta'));
      const logo = el('img', 'os-folha-logo'); logo.src = '/assets/ma-ry-logo-transparente.png'; logo.alt = 'MA RY';
      topo.append(voltar, foto, quem, logo);
      const lista = el('div', 'os-folha-lista');
      for (const it of (pasta ? pasta.itens : pastas)) {
        const b = el('button', 'os-folha-item'); b.type = 'button';
        b.innerHTML = '<span class="os-folha-ico" aria-hidden="true"></span><span class="os-folha-txt"><b></b><small></small></span>' + (pasta ? '' : '<i aria-hidden="true">▶</i>');
        if (it.icoHtml) b.querySelector('.os-folha-ico').innerHTML = it.icoHtml; else b.querySelector('.os-folha-ico').textContent = it.ico; b.querySelector('b').textContent = it.nome;
        const d = b.querySelector('small'); if (it.desc) d.textContent = it.desc; else d.remove();
        b.addEventListener('click', e => { e.stopPropagation(); if (pasta) { fecharCascata(); fecharMenus(); it.acao(); } else desenhar(it); });
        lista.append(b);
      }
      const rodape = el('footer', 'os-folha-rodape');
      const sair = el('button', 'os-folha-sair'); sair.type = 'button';
      sair.innerHTML = svgVoltar + '<span></span>'; sair.querySelector('span').textContent = pasta ? 'Voltar às pastas' : 'Voltar ao Iniciar';
      sair.addEventListener('click', volta);
      rodape.append(sair);
      folha.append(topo, lista, rodape);
    };
    desenhar(null);
    document.body.append(folha); cascataEl = folha;
    botao.setAttribute('aria-expanded', 'true'); botao.classList.add('is-aberto');
  }
  function submenu(pastaBt, itens, focar) {
    subEl?.remove();
    cascataEl.querySelectorAll('.os-xp-pasta').forEach(b => b.classList.toggle('is-aberto', b === pastaBt));
    subEl = listaBranca(itens.map(it => ({ ...it })), (b, it) => {
      b.addEventListener('click', e => { e.stopPropagation(); fecharCascata(); fecharMenus(); it.acao(); });
      b.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); subEl.remove(); subEl = null; pastaBt.classList.remove('is-aberto'); pastaBt.focus(); } });
    });
    subEl.classList.add('os-xp-sub');
    const cor = cascataEl.style.getPropertyValue('--xp-taskbar'); if (cor) subEl.style.setProperty('--xp-taskbar', cor);
    // continuação da pasta: começa no fim da lista de pastas (ou por cima dela, se não houver espaço), na altura da pasta
    const rl = cascataEl.getBoundingClientRect();
    naTela(subEl, rl.right - 3, pastaBt.getBoundingClientRect().top - 3, false);
    if (focar) subEl.querySelector('button')?.focus();
  }
  document.addEventListener('pointerdown', e => { if (cascataEl && !e.target.closest('.os-xp-lista, .os-todos, .os-folha')) fecharCascata(); }, true);

  // ---------- ensaio da Nena (administradora): conversa com respostas prontas, sem IA ----------
  function ensaioNena() {
    carregar('/assets/nena-ensaio.js').then(() => { if (MaryNenaEnsaio.ativo()) { MaryNena?.open(); MaryNenaEnsaio.painel(); } else MaryNenaEnsaio.ligar(); }).catch(() => {});
  }
  try { if (sessionStorage.getItem('mary-nena-ensaio') === '1' && window.MaryNena) carregar('/assets/nena-ensaio.js').catch(() => {}); } catch {}

  // ---------- "ver o site como visitante" (administradora) ----------
  async function verComoVisitante() {
    await fetch('/api/visitante/entrar', { method: 'POST' }).catch(() => {});
    location.href = '/';
  }
  if (/(^|;\s*)mary_visitante=1/.test(document.cookie)) {
    const faixa = el('div', 'os-faixa-visitante'); faixa.setAttribute('role', 'status');
    faixa.append(el('span', '', '👁️ Você está vendo o site como visitante'));
    const sair = el('button', '', 'Voltar a ser administradora'); sair.type = 'button';
    sair.addEventListener('click', async () => { await fetch('/api/visitante/sair', { method: 'POST' }).catch(() => {}); location.reload(); });
    faixa.append(sair); document.body.append(faixa);
  }
  function programas() {
    fecharMenus();
    const w = janela('programas', 'Todos os programas', '📂', { largura: 560 });
    if (w.dataset.pronto) return;
    w.corpo.classList.add('os-prog');
    const grupos = { ...GRUPOS }; if (souAdmin) grupos['Administração'] = ['mensagens', 'moderacao', 'cadernos'];
    for (const [grupo, ids] of Object.entries(grupos)) {
      const lista = ids.filter(id => APPS[id]); if (!lista.length) continue;
      const sec = el('section'); sec.append(el('h3', '', grupo));
      const grade = el('div', 'os-prog-grade');
      for (const id of lista) { const a = APPS[id], b = el('button', 'os-prog-app'); b.type = 'button'; b.append(el('span', 'os-prog-ico', a.icone), el('b', '', a.nome), el('small', '', a.desc)); b.addEventListener('click', () => abrir(id)); grade.append(b); }
      sec.append(grade); w.corpo.append(sec);
    }
    w.dataset.pronto = '1';
  }
  if (!noMenu()) { let n = 0; const t = setInterval(() => { if (noMenu() || ++n > 40) clearInterval(t); }, 150); }

  // ---------- proteção: nunca atrapalhar o que a pessoa está fazendo ----------
  function ocupado() {
    const a = document.activeElement;
    if (a && (a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]),textarea,select,[contenteditable=""],[contenteditable="true"]'))) return 'escrevendo';
    for (const c of document.querySelectorAll('input[type=text],input[type=email],input[type=tel],input[type=search]:not(.ar-q),input:not([type]),textarea')) {
      if (c.value && c.offsetParent && !c.closest('.os-win[data-os-win="memes"]')) return 'formulario';
    }
    if (Object.values(window.MaryAppsRegistro).some(r => r.temAlteracao?.())) return 'editando';
    if (document.querySelector('.msn-estilo:not([hidden]) textarea:focus')) return 'conversando';
    return '';
  }
  function avisoCurto(texto) {
    const t = el('div', 'os-toast', texto); t.setAttribute('role', 'status');
    document.body.append(t); setTimeout(() => t.remove(), 4200);
  }

  // ---------- CAOS.EXE (tela azul de mentira) ----------
  const FRASES = [
    'O sistema encontrou uma quantidade absurda de criatividade. O pensamento convencional foi encerrado.',
    'ERRO_0x0MARY: excesso de ideias por minuto. O tédio não pôde ser carregado.',
    'Uma reunião que poderia ser um e-mail foi detectada. A burocracia foi movida para a Lixeira.',
    'IRQL_NOT_LESS_OR_EQUAL_TO_CAOS: o caos agora está organizado em pastas.',
    'Falha crítica no modo "sempre fizemos assim". Reinstale a coragem e tente de novo.',
    'O driver "plano_perfeito.sys" parou de responder. Improvisando com estilo.',
  ];
  function caos() {
    const motivo = ocupado();
    if (motivo) { avisoCurto('CAOS.EXE está esperando você terminar o que está fazendo. 💙'); return false; }
    if (document.querySelector('.os-caos')) return false;
    const frase = FRASES[Math.floor(Math.random() * FRASES.length)];
    const c = el('div', 'os-caos' + (reduz() ? ' os-sem-mov' : ''));
    c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', 'CAOS.EXE, uma brincadeira: nada foi afetado'); c.tabIndex = -1;
    c.innerHTML = `<div class="os-caos-tela"><p class="os-caos-tit"><span>MA RY</span></p>
      <p></p>
      <p>Um problema criativo foi detectado e o site da MA RY foi pausado para evitar danos ao seu tédio.</p>
      <p>Se esta é a primeira vez que você vê esta tela, parabéns. Se não é, você gosta de caos tanto quanto a gente.</p>
      <p>Informações técnicas:</p>
      <p>*** STOP: 0x00C4AOS (0xMA, 0xRY, 0x2005, 0xXP)</p>
      <p>*** CAOS.EXE — Endereço F0F0CA05, criado em: muitas ideias ao mesmo tempo</p>
      <p class="os-caos-obs">É só uma brincadeira: nada foi travado, apagado ou alterado. Pressione qualquer tecla ou clique para voltar ao caos de sempre<span class="os-caos-cursor">_</span></p></div>`;
    c.querySelectorAll('p')[1].textContent = frase;
    document.body.append(c);
    c.focus();
    const abriu = Date.now();
    const sair = e => { if (Date.now() - abriu < 400) return; if (e) e.preventDefault(); c.remove(); removeEventListener('keydown', sair, true); };
    c.addEventListener('pointerdown', sair);
    addEventListener('keydown', sair, true);
    evento('easter_egg', 'caos-exe');
    return true;
  }

  // ---------- arquivo secreto ----------
  function arquivoSecreto(origem) {
    const w = janela('segredo', 'LEIA-ME_SECRETO.txt — Bloco de notas', '📄', { largura: 440 });
    if (!w.dataset.pronto) {
      const txt = el('pre', 'os-notepad');
      txt.textContent = `Se você chegou até aqui, temos algo em comum: curiosidade.

Curiosidade é o primeiro passo de toda boa ideia
(e de quase todo caos bem resolvido).

Este arquivo existe desde 2005*.
*não existe, mas a vibe existe.

Pistas para quem gosta de fuçar:
  1. Alguns programas antigos guardam segredos no Iniciar.
  2. O logo da MA RY não gosta de ser clicado muitas vezes.
  3. Digitar certas palavras faz coisas estranhas acontecerem.
  4. Em breve, um museu vai abrir as portas. Leve uma lupa.

— MA RY · Criatividade, Caos & Soluções`;
      const b = el('button', 'os-btn', 'Executar CAOS.EXE'); b.type = 'button';
      b.addEventListener('click', () => caos());
      w.corpo.append(txt, b);
      w.dataset.pronto = '1';
    }
    evento('arquivo_secreto');
    if (origem) evento('easter_egg', origem);
  }

  // ---------- easter eggs ----------
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let seq = [], letras = '';
  addEventListener('keydown', e => {
    if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    seq = [...seq, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-KONAMI.length);
    if (seq.join() === KONAMI.join()) { seq = []; evento('easter_egg', 'konami'); caos(); return; }
    if (e.key.length === 1) {
      letras = (letras + e.key.toLowerCase()).slice(-8);
      if (letras.endsWith('caos')) { letras = ''; evento('easter_egg', 'digitou-caos'); caos(); }
      else if (letras.endsWith('2005')) { letras = ''; arquivoSecreto('digitou-2005'); }
    }
  });
  // logo da MA RY clicado 5 vezes seguidas → arquivo secreto (o link continua funcionando normalmente)
  let cliques = [];
  document.addEventListener('click', e => {
    const logo = e.target.closest('.site-header .brand, .site-header img[alt*="MA RY" i], .brand-logo, .xp-start-brand');
    if (!logo) return;
    const t = Date.now(); cliques = [...cliques.filter(x => t - x < 2500), t];
    if (cliques.length >= 5) { cliques = []; e.preventDefault(); arquivoSecreto('logo-5x'); }
  }, true);
  // pasta escondida na área de trabalho do XP
  const desk = document.querySelector('.xp-desktop');
  if (desk && !desk.querySelector('.os-pasta')) {
    const p = el('button', 'os-pasta'); p.type = 'button'; p.title = 'Nova pasta (2)';
    p.setAttribute('aria-label', 'Pasta escondida');
    p.innerHTML = '<span aria-hidden="true">📁</span><small>Nova pasta (2)</small>';
    p.addEventListener('dblclick', () => arquivoSecreto('pasta-escondida'));
    p.addEventListener('keydown', e => { if (e.key === 'Enter') arquivoSecreto('pasta-escondida'); });
    desk.append(p);
  }

  // ---------- protetor de tela por ociosidade (desligado por padrão) ----------
  let ultimo = Date.now();
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, () => { ultimo = Date.now(); }, { passive: true, capture: true }));
  setInterval(() => {
    let cfg = {}; try { cfg = JSON.parse(localStorage.getItem('mary-protetor') || '{}'); } catch {}
    const min = Number(cfg.minutos) || 0;
    if (!min || reduz() || document.hidden || window.MaryProtetor?.ativo?.()) return;
    if (Date.now() - ultimo < min * 60e3) return;
    // nunca por cima de jogo, app, conversa ou formulário
    if (ocupado() || document.querySelector('.os-win, .pub-win:not([hidden]), .os-caos, .mary-wink, .wk-layer') || document.querySelector('#nena-window:not([hidden])')) return;
    carregar(APPS.protetor.src).then(() => window.MaryProtetor?.iniciar(cfg.tipo || 'estrelas')).catch(() => {});
  }, 15000);

  // ---------- acessórios do bichinho (desenhados por cima, pelo gancho do bichinho.js) ----------
  const ACESS = 'mary-bichinho-acessorio';
  let donos = new Set();
  const atualizarDonos = () => window.MaryConquistas?.estado().then(e => { donos = new Set(e.itens.filter(i => i.tipo === 'acessorio-bichinho').map(i => i.id)); }).catch(() => {});
  setTimeout(atualizarDonos, 2000); setInterval(atualizarDonos, 30000);
  const usando = () => { try { return localStorage.getItem(ACESS) || ''; } catch { return ''; } };
  function usarAcessorio(id) { try { if (id) localStorage.setItem(ACESS, id); else localStorage.removeItem(ACESS); } catch {} }
  window.MaryBichinhoExtra = ({ px, ox, oy, fase, largura: wd, olhos }) => {
    const id = usando();
    if (!id || fase === 'ovo' || !donos.has(id)) return;
    const c0 = ox + Math.round(wd * .25), c1 = ox + Math.round(wd * .75) - 1, oyOlho = oy + (olhos?.[0]?.[1] ?? 6);
    const linha = (y, a, b, cor) => { for (let x = a; x <= b; x++) px(x, y, cor); };
    if (id === 'acessorio-bone') {
      linha(oy + 1, c0 + 1, c1 - 1, '#e4148a'); linha(oy + 2, c0, c1, '#e4148a'); linha(oy + 3, c0, c1 + 3, '#a4086b');
      px(c0 + 2, oy + 2, '#ffffff');
    } else if (id === 'acessorio-fone') {
      linha(oy + 1, c0, c1, '#1a1a1a'); px(c0 - 1, oy + 2, '#1a1a1a'); px(c1 + 1, oy + 2, '#1a1a1a');
      for (let y = oyOlho - 1; y <= oyOlho + 1; y++) { px(ox - 1, y, '#e4148a'); px(ox, y, '#e4148a'); px(ox + wd - 1, y, '#e4148a'); px(ox + wd, y, '#e4148a'); }
    } else if (id === 'acessorio-asas') {
      const y0 = oyOlho + 2, bate = Math.floor(Date.now() / 400) % 2;
      [['.wv', 'wwv', 'wv.'], ['vw.', 'vww', '.vw']].forEach((m, lado) => m.forEach((row, j) => [...row].forEach((ch, i) => {
        if (ch === '.') return; const x = lado ? ox + wd + i : ox - 3 + i; px(x, y0 + j - bate, ch === 'w' ? '#ffffff' : '#b07ce8');
      })));
    }
  };

  // ---------- integrações sociais ----------
  let souAdmin = false, souCliente = false;
  fetch('/api/membro/eu', { cache: 'no-store' }).then(r => r.json()).then(d => {
    // "Ver como cliente": a administradora vê os menus do cliente (o servidor continua sabendo quem ela é)
    if (d.conta?.papel === 'admin' && new URLSearchParams(location.search).get('visao') === 'cliente') d = { ...d, conta: { ...d.conta, papel: 'client' } };
    souAdmin = d.conta?.papel === 'admin';
    souCliente = d.conta?.papel === 'client';
    // Iniciar do cliente no formato do site: poucos atalhos à esquerda e o resto em "Todos os programas"
    if (souCliente && document.body.classList.contains('client-os')) document.querySelector('#xp-start-menu')?.classList.add('os-menu-cliente');
    const xm = document.querySelector('#xp-start-menu .xp-start-left');
    // Meu Insta em Movimento (cliente): coluna de trabalho do Iniciar, logo depois de Aprovações
    if (d.conta?.papel === 'client' && document.body.classList.contains('client-os') && !document.querySelector('[data-os-app=insta]')) {
      const ap = document.querySelector('#xp-start-menu .xp-start-left [data-xp-section="aprovacoes"]');
      if (ap) { const ins = itemMenu('📸', 'Meu Insta em Movimento', 'O caminho das suas publicações', () => abrir('insta'), 'insta'); ap.after(ins); ins.after(itemMenu('📈', 'Meus resultados', 'Relatórios liberados pela MA RY', () => abrir('meus-resultados'), 'meus-resultados')); }
    }
    // Segurança da conta (cliente e administradora, na Área do Cliente): coluna da direita do Iniciar
    if (d.conta && document.body.classList.contains('client-os') && !document.querySelector('[data-os-app=seguranca]')) { const col = document.querySelector('#xp-start-menu .xp-start-right'); if (col) col.insertBefore(itemMenu('🔒', 'Segurança da conta', '', () => abrir('seguranca'), 'seguranca'), col.querySelector('.xp-start-sep') || null); }
    if (souAdmin && !document.querySelector('[data-os-app=visitante]')) { const col = document.querySelector('#pub-menu .xp-start-right') || document.querySelector('#xp-start-menu .xp-start-right'); if (col) col.append(itemMenu('👁️', 'Ver como visitante', '', verComoVisitante, 'visitante')); }
    if (souAdmin && xm && !xm.querySelector('[data-os-app=cadernos]')) { const b = el('button', 'os-menu-item'); b.type = 'button'; b.dataset.osApp = 'cadernos'; const i = el('span', 'xp-ico os-emoji', '📔'); i.setAttribute('aria-hidden', 'true'); const sp = el('span'); sp.append(el('b', '', 'Cadernos recebidos'), el('small', '', 'Visitantes e clientes')); b.append(i, sp); b.addEventListener('click', e => { e.stopPropagation(); abrir('cadernos'); }); xm.append(b); }
    if (souAdmin && xm && !xm.querySelector('[data-os-app=moderacao]')) { const b = el('button', 'os-menu-item'); b.type = 'button'; b.dataset.osApp = 'moderacao'; const i = el('span', 'xp-ico os-emoji', '🛡️'); i.setAttribute('aria-hidden', 'true'); const sp = el('span'); sp.append(el('b', '', 'Moderação MA RY'), el('small', '', 'Livro do Arraso, desafios, membros')); b.append(i, sp); b.addEventListener('click', e => { e.stopPropagation(); abrir('moderacao'); }); xm.append(b); }
  }).catch(() => {});
  async function publicar(blob, origem) { await carregar(APPS.flogao.src); return window.MarySocial.publicar(blob, origem); }
  const qs = new URLSearchParams(location.search);
  if (qs.get('flogao')) setTimeout(() => abrir('flogao', { usuario: qs.get('flogao') }), 600);
  // bloco de desafios nas páginas de comunidade (só aparece se houver desafio ativo)
  const comu = location.pathname.match(/^\/comunidade\/([a-z0-9-]{1,40})$/);
  if (comu) fetch('/api/desafios?comunidade=' + comu[1]).then(r => r.json()).then(d => {
    if (!d.itens?.length) return;
    const alvo = document.querySelector('main .stack') || document.querySelector('main'); if (!alvo) return;
    const sec = el('section', 'card sc-comunidade');
    sec.append(el('h2', 'panel-title', 'desafio criativo da comunidade'));
    for (const x of d.itens) { const box = el('div', 'sc-desafio-mini'); box.append(el('strong', '', '🏁 ' + x.titulo), el('p', '', x.descricao), el('small', '', x.entradas.length + ' participação(ões) aprovada(s)')); const b = el('button', 'os-btn', 'Ver e participar'); b.type = 'button'; b.addEventListener('click', () => abrir('desafios', { comunidade: comu[1] })); box.append(b); sec.append(box); }
    alvo.append(sec);
  }).catch(() => {});

  // Livro do Arraso: a página da Mary ganha, no fim, a seção com as páginas da galera (Livro do Arraso dos membros)
  if (location.pathname === '/burn-book') fetch('/api/flogao?recentes=1').then(r => r.json()).then(d => {
    const main = document.querySelector('main.burn-book'); if (!main) return;
    const sec = el('section', 'card bb-galera');
    sec.append(el('h2', 'panel-title', '📸 Livro do Arraso da galera'));
    const grade = el('div', 'bb-grade');
    for (const f of d.fotos || []) {
      const b = el('button', 'bb-foto'); b.type = 'button'; b.title = 'Ver o Livro do Arraso de ' + f.autor;
      const img = el('img'); img.src = '/api/flogao/img/' + f.id; img.alt = f.legenda || 'Foto de ' + f.autor; img.loading = 'lazy';
      b.append(img, el('small', '', f.autor)); b.addEventListener('click', () => abrir('flogao', { usuario: f.user_id })); grade.append(b);
    }
    if (!(d.fotos || []).length) grade.append(el('p', 'bb-vazio', 'Ainda não tem fotos da galera. A primeira página pode ser a sua!'));
    const acoes = el('div', 'bb-acoes');
    const ver = el('button', 'os-btn', 'Ver todas as páginas'); ver.type = 'button'; ver.addEventListener('click', () => abrir('flogao'));
    const meu = el('button', 'os-btn', 'Criar o meu Livro do Arraso'); meu.type = 'button'; meu.addEventListener('click', () => abrir('flogao', { usuario: '__eu' }));
    acoes.append(ver, meu); sec.append(grade, acoes); main.append(sec);
  }).catch(() => {});

  // ---------- Data e hora: o relógio da barra mostra a data e, ao clicar, abre o calendário (como no XP) ----------
  (function calendario() {
    const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const SEM = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
    const dataCurta = d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const dataLonga = d => { const s = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); return s[0].toUpperCase() + s.slice(1); };
    let pop = null, timer = null, mesVisto = null;
    function relogios() { return [...document.querySelectorAll('.pub-relogio, #xp-clock')]; }
    // a data vai num atributo: os relógios que já existem continuam trocando só o texto da hora
    function marcarData() { const d = new Date(); relogios().forEach(r => { r.dataset.osData = dataCurta(d); r.title = dataLonga(d); }); }
    function fechar() { pop?.remove(); pop = null; clearInterval(timer); relogios().forEach(r => r.setAttribute('aria-expanded', 'false')); }
    function desenharMes(grade, titulo) {
      const hoje = new Date(), a = mesVisto.getFullYear(), m = mesVisto.getMonth();
      titulo.textContent = MESES[m][0].toUpperCase() + MESES[m].slice(1) + ' de ' + a;
      grade.replaceChildren(...SEM.map(s => el('b', 'os-cal-sem', s)));
      const inicio = new Date(a, m, 1).getDay(), dias = new Date(a, m + 1, 0).getDate(), antes = new Date(a, m, 0).getDate();
      for (let i = 0; i < 42; i++) {
        const n = i - inicio + 1, fora = n < 1 || n > dias;
        const c = el('span', 'os-cal-dia' + (fora ? ' is-fora' : ''), String(fora ? (n < 1 ? antes + n : n - dias) : n));
        if (!fora && n === hoje.getDate() && m === hoje.getMonth() && a === hoje.getFullYear()) { c.classList.add('is-hoje'); c.setAttribute('aria-current', 'date'); }
        if (i % 7 === 0) c.classList.add('is-dom');
        grade.append(c);
      }
    }
    function abrirCal(rel) {
      if (pop) { fechar(); return; }
      mesVisto = new Date(); mesVisto.setDate(1);
      pop = el('div', 'os-cal'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Data e hora');
      const cor = getComputedStyle(rel).getPropertyValue('--xp-taskbar').trim() || getComputedStyle(document.querySelector('.client-os .xp-desktop') || rel).getPropertyValue('--xp-taskbar').trim();
      if (cor) pop.style.setProperty('--xp-taskbar', cor);
      const topo = el('div', 'os-cal-topo'); topo.append(el('b', '', 'Data e hora'));
      const x = el('button', 'os-cal-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fechar'); x.addEventListener('click', () => { fechar(); rel.focus(); }); topo.append(x);
      const corpo = el('div', 'os-cal-corpo');
      // calendário do mês
      const ladoCal = el('div', 'os-cal-mes');
      const nav = el('div', 'os-cal-nav');
      const ant = el('button', '', '◀'); ant.type = 'button'; ant.setAttribute('aria-label', 'Mês anterior');
      const tit = el('strong'); tit.setAttribute('aria-live', 'polite');
      const prox = el('button', '', '▶'); prox.type = 'button'; prox.setAttribute('aria-label', 'Próximo mês');
      nav.append(ant, tit, prox);
      const grade = el('div', 'os-cal-grade');
      ant.addEventListener('click', () => { mesVisto.setMonth(mesVisto.getMonth() - 1); desenharMes(grade, tit); });
      prox.addEventListener('click', () => { mesVisto.setMonth(mesVisto.getMonth() + 1); desenharMes(grade, tit); });
      const hojeBt = el('button', 'os-cal-hoje', 'Hoje'); hojeBt.type = 'button';
      hojeBt.addEventListener('click', () => { mesVisto = new Date(); mesVisto.setDate(1); desenharMes(grade, tit); });
      ladoCal.append(nav, grade, hojeBt);
      // relógio de ponteiros + hora digital
      const ladoHora = el('div', 'os-cal-hora');
      const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('class', 'os-cal-analogico'); svg.setAttribute('aria-hidden', 'true');
      let marcas = '<circle cx="50" cy="50" r="46" class="aro"/>';
      for (let i = 0; i < 12; i++) { const g = i * 30 * Math.PI / 180, r1 = i % 3 ? 39 : 35; marcas += `<line x1="${50 + Math.sin(g) * r1}" y1="${50 - Math.cos(g) * r1}" x2="${50 + Math.sin(g) * 42}" y2="${50 - Math.cos(g) * 42}" class="marca"/>`; }
      svg.innerHTML = marcas + '<line x1="50" y1="50" x2="50" y2="27" class="ph"/><line x1="50" y1="50" x2="50" y2="17" class="pm"/><line x1="50" y1="56" x2="50" y2="12" class="ps"/><circle cx="50" cy="50" r="3" class="centro"/>';
      const digital = el('div', 'os-cal-digital'), longa = el('div', 'os-cal-longa');
      ladoHora.append(svg, digital, longa);
      corpo.append(ladoCal, ladoHora);
      pop.append(topo, corpo);
      const tic = () => {
        const d = new Date(), s = d.getSeconds(), mi = d.getMinutes() + s / 60, h = (d.getHours() % 12) + mi / 60;
        svg.querySelector('.ph').setAttribute('transform', `rotate(${h * 30} 50 50)`);
        svg.querySelector('.pm').setAttribute('transform', `rotate(${mi * 6} 50 50)`);
        svg.querySelector('.ps').setAttribute('transform', `rotate(${s * 6} 50 50)`);
        digital.textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        longa.textContent = dataLonga(d);
      };
      tic(); timer = setInterval(tic, 1000);
      desenharMes(grade, tit);
      pop.addEventListener('pointerdown', e => e.stopPropagation());
      pop.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); fechar(); rel.focus(); } });
      document.body.append(pop);
      // em cima do relógio, encostado na barra
      const r = rel.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
      pop.style.left = Math.max(4, Math.min(r.right - w, innerWidth - w - 4)) + 'px';
      pop.style.top = Math.max(4, r.top - h - 6) + 'px';
      rel.setAttribute('aria-expanded', 'true');
      x.focus();
    }
    function preparar() {
      for (const r of relogios()) {
        if (r.dataset.osCal) continue;
        r.dataset.osCal = '1'; r.classList.add('os-relogio-cal');
        r.removeAttribute('aria-hidden'); r.setAttribute('role', 'button'); r.tabIndex = 0;
        r.setAttribute('aria-haspopup', 'dialog'); r.setAttribute('aria-expanded', 'false'); r.setAttribute('aria-label', 'Data e hora: abrir calendário');
        r.addEventListener('click', e => { e.stopPropagation(); abrirCal(r); });
        r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirCal(r); } });
      }
      marcarData();
    }
    preparar(); setTimeout(preparar, 800);
    setInterval(marcarData, 30000);
    document.addEventListener('pointerdown', e => { if (pop && !e.target.closest('.os-cal, .os-relogio-cal')) fechar(); }, true);
    document.addEventListener('keydown', e => { if (pop && e.key === 'Escape') fechar(); });
  })();

  // janelas nunca ficam fora da tela: ao girar o celular ou diminuir o navegador, as abertas voltam para dentro
  function trazerParaTela() {
    for (const w of document.querySelectorAll('.os-win:not([hidden]), .xp-window:not([hidden]):not(.is-maximized), .pub-win:not([hidden])')) {
      const r = w.getBoundingClientRect(); if (!r.width) continue;
      const dx = r.right > innerWidth ? innerWidth - r.right - 4 : r.left < 0 ? -r.left + 4 : 0;
      const dy = r.bottom > innerHeight - 44 ? Math.max(-r.top + 4, innerHeight - 44 - r.bottom) : r.top < 0 ? -r.top + 4 : 0;
      if (!dx && !dy) continue;
      const cs = getComputedStyle(w), l = parseFloat(cs.left) || 0, t = parseFloat(cs.top) || 0;
      w.style.setProperty('left', Math.max(0, l + dx) + 'px', 'important'); w.style.setProperty('top', Math.max(0, t + dy) + 'px', 'important');
    }
  }
  let tmTela = 0; addEventListener('resize', () => { clearTimeout(tmTela); tmTela = setTimeout(trazerParaTela, 150); });

  // Pontos MA RY: cada jogo manda os pontos da partida; o servidor guarda na conta (com limite por partida e por dia).
  // Sem conta, os pontos não são guardados e a pessoa é convidada a criar uma (uma vez por visita).
  let avisouConta = false;
  async function pontuar(jogo, n) {
    n = Math.floor(n || 0); if (n <= 0) return null;
    const aviso = txt => { const t = el('div', 'os-pontos-toast', txt); t.setAttribute('role', 'status'); document.body.append(t); setTimeout(() => t.classList.add('is-sai'), 3600); setTimeout(() => t.remove(), 4200); };
    try {
      const r = await fetch('/api/pontos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jogo, pontos: n }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { if (!avisouConta) { avisouConta = true; aviso('💗 Você fez ' + n + ' pontos! Crie sua conta em "Minha conta" para guardar pontos MA RY: eles podem virar desconto para fechar parceria com a MA RY.'); } return null; }
      if (!r.ok) return null;
      aviso(j.ganhou ? '+' + j.ganhou + ' pontos MA RY ✨ (total: ' + j.saldo + ')' : j.limiteDoDia ? 'Você já fez o máximo de pontos deste jogo hoje. Volte amanhã! 💗' : 'Pontos guardados.');
      return j;
    } catch { return null; }
  }

  window.MaryApps = { abrir, pontuar, programas, publicar, APPS, blocoDeNotas, usarAcessorio, acessorioEmUso: usando, caos, arquivoSecreto, ocupado, carregar: id => carregar(APPS[id].src), janela };
})();
