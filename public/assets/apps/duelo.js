// Duelo de Algoritmos — "Batalha pela Atenção": jogo de cartas da MA RY contra o Algoritmo (IA), no site e na Área do Cliente.
// Regras adaptadas do protótipo que a fundadora mandou (duelo_algoritmos.zip); visual da referência dela (rosa neon e roxo).
// Tudo roda no navegador: deck, campanha, estatísticas, fundo e o "aprendizado" do Algoritmo ficam só neste aparelho (localStorage).
// O Algoritmo não é IA generativa: ele só registra qual estilo de jogo (agressivo, equilibrado, defensivo) venceu mais e prefere esse.
// Imagens: só as da própria marca (mary-bonequinha, mary-cabeca). Robô, cartas e fundos são desenhados em CSS/emoji. Sons: MarySons.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/duelo.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/duelo.css?v=1'; document.head.append(L); }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const fmt = n => Math.round(n).toLocaleString('pt-BR');
  const som = n => window.MarySons?.tocar(n);
  const MAX_HP = 5000, CAMPO = 5, MAO = 9, TAM_DECK = 30;
  const BONECA = '/assets/mary-bonequinha.webp', CABECA = '/assets/mary-cabeca.webp';

  // ---------- cartas (60) ----------
  const Ct = (nome, emoji, atk, def, custo, x = {}) => ({ tipo: 'content', nome, emoji, atk, def, custo, ...x });
  const Eq = (tipo, nome, emoji, custo, a, d) => ({ tipo, nome, emoji, custo, a, d });
  const Ac = (nome, emoji, custo, x) => ({ tipo: 'action', nome, emoji, custo, ...x });
  const Ar = (nome, emoji, custo, x) => ({ tipo: 'trap', nome, emoji, custo, ...x });
  const CARTAS = [
    Ct('Reels Viral', '🎬', 2500, 1200, 3), Ct('Carrossel Estratégico', '🗂️', 1800, 2400, 2), Ct('Stories Interativo', '📱', 1400, 1600, 1, { cura: 200 }),
    Ct('Post Estático', '🖼️', 1600, 1500, 1), Ct('Live Memorável', '📡', 2200, 1800, 3), Ct('Meme de Nicho', '😂', 1400, 900, 1),
    Ct('Newsletter', '✉️', 1100, 2300, 1), Ct('Thread Profunda', '🧵', 1700, 1900, 2), Ct('UGC Autêntico', '🤳', 1950, 1400, 2),
    Ct('Tutorial Curto', '🎓', 1850, 1900, 2), Ct('Podcast Cortado', '🎧', 2050, 1250, 2), Ct('Enquete', '📊', 900, 2000, 1, { cura: 150 }),
    Ct('Antes e Depois', '🔄', 1900, 1600, 2), Ct('Bastidores', '🎥', 1700, 1700, 2), Ct('Depoimento Real', '💬', 1550, 2200, 2),
    Ct('Case de Sucesso', '🏆', 2150, 1900, 3), Ct('Guia Gratuito', '📘', 1450, 2400, 2), Ct('Oferta Relâmpago', '⚡', 2400, 900, 3),
    Ct('Comunidade Fiel', '👑', 2700, 2600, 4, { lenda: true, cura: 500 }), Ct('Campanha Icônica', '🌟', 3100, 1800, 4, { lenda: true, dupla: 300 }),
    Ct('Viral Histórico', '🌠', 3300, 1000, 4, { lenda: true }), Ct('Marca Inesquecível', '🏰', 2450, 3200, 4, { lenda: true }),
    Eq('strategy', 'Storytelling Poderoso', '📖', 1, 150, 300), Eq('strategy', 'CTA Irresistível', '📣', 1, 350, 100), Eq('strategy', 'SEO Social', '🔎', 1, 100, 250),
    Eq('strategy', 'Branding', '💎', 1, 100, 300), Eq('strategy', 'Funil Inteligente', '🪄', 2, 450, 200), Eq('strategy', 'Copy Magnética', '✍️', 1, 300, 100),
    Eq('strategy', 'Comunidade', '🤝', 2, 150, 500), Eq('strategy', 'Planejamento', '🗓️', 1, 100, 250), Eq('strategy', 'Pesquisa de Público', '🔬', 1, 200, 200),
    Eq('strategy', 'Posicionamento', '📍', 1, 150, 300), Eq('strategy', 'Calendário Editorial', '📆', 1, 100, 250),
    Eq('equip', 'Ring Light Profissional', '💡', 1, 350, 200), Eq('equip', 'Microfone', '🎙️', 1, 350, 200), Eq('equip', 'Tripé Profissional', '📷', 1, 200, 250),
    Eq('equip', 'Editor de Vídeo', '🖥️', 1, 350, 200), Eq('equip', 'Template Premium', '🧩', 1, 200, 250), Eq('equip', 'Câmera 4K', '📸', 2, 450, 250),
    Eq('equip', 'Legendas Automáticas', '📝', 1, 250, 150), Eq('equip', 'Banco de Imagens', '🌄', 1, 150, 250), Eq('equip', 'Kit de Luz', '✨', 1, 250, 200),
    Eq('equip', 'Mesa Digitalizadora', '🎨', 1, 200, 250),
    Ac('Trend do Momento', '#️⃣', 1, { forca: 500 }), Ac('Collab de Peso', '🫶', 2, { forca: 600 }), Ac('Impulsionamento', '🚀', 2, { forca: 550 }),
    Ac('Repost Estratégico', '🔁', 1, { cura: 500 }), Ac('Hora de Ouro', '🌅', 1, { forca: 300 }), Ac('Gancho Matador', '🪝', 1, { forca: 350 }),
    Ac('Sorteio', '🎁', 2, { cura: 700 }), Ac('Nem Zuckerberg Salva', '🫠', 3, { cura: 1000 }),
    Ar('Shadowban', '🌫️', 2, { atq: 600 }), Ar('Algoritmo Mudou', '⚠️', 2, { atq: 500 }), Ar('Crise de Imagem', '💥', 2, { dano: 400 }),
    Ar('Cliente Mudou Tudo', '😵', 1, { def: 400 }), Ar('Briefing Incompleto', '📋', 1, { atq: 350 }), Ar('Hate em Massa', '🗯️', 2, { dano: 450 }),
    Ar('O Sobrinho Faz Mais Barato', '🐶', 1, { atq: 400 }), Ar('Áudio de 8 Minutos', '🔊', 1, { def: 400 }), Ar('Só Uma Alteração', '🔧', 1, { atq: 450 }),
  ].map((k, id) => ({ ...k, id }));
  const TIPO = { content: 'CONTEÚDO', strategy: 'ESTRATÉGIA', equip: 'EQUIPAMENTO', action: 'AÇÃO', trap: 'ARMADILHA' };
  function efeito(k) {
    if (k.tipo === 'content') return [k.lenda && 'Lendária.', k.cura && `Ao publicar: +${fmt(k.cura)} de Atenção.`, k.dupla && `+${k.dupla} ATQ se já houver outro conteúdo seu no feed.`].filter(Boolean).join(' ') || 'Conteúdo para o feed.';
    if (k.tipo === 'strategy' || k.tipo === 'equip') return `Equipe num conteúdo: +${k.a} ATQ · +${k.d} DEF`;
    if (k.tipo === 'action') return k.cura ? `Recupera ${fmt(k.cura)} de Atenção.` : `+${k.forca} ATQ no seu conteúdo mais forte.`;
    return k.dano ? `${k.dano} de dano direto na Atenção do rival.` : k.atq ? `−${k.atq} ATQ no conteúdo rival mais forte.` : `−${k.def} DEF no conteúdo rival mais forte.`;
  }
  const estrelas = k => k.lenda ? 5 : Math.min(5, k.custo + 2);

  // ---------- armazenamento local ----------
  const RAIZ = 'mary-duelo-v1-';
  const ler = (k, padrao) => { try { const v = JSON.parse(localStorage.getItem(RAIZ + k)); return v ?? padrao; } catch { return padrao; } };
  const gravar = (k, v) => { try { localStorage.setItem(RAIZ + k, JSON.stringify(v)); return true; } catch { return false; } };
  const embaralhar = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const deckAuto = () => embaralhar([...embaralhar(CARTAS.filter(k => k.tipo === 'content')).slice(0, 16), ...embaralhar(CARTAS.filter(k => k.tipo !== 'content')).slice(0, 14)].map(k => k.id));
  const deckValido = d => Array.isArray(d) && d.length === TAM_DECK && d.every(id => Number.isInteger(id) && CARTAS[id]) && d.every(id => d.filter(x => x === id).length <= 2);
  const APR0 = () => ({ agressivo: { a: 2, b: 2 }, equilibrado: { a: 2, b: 2 }, defensivo: { a: 2, b: 2 }, partidas: 0 });
  const STATS0 = () => ({ partidas: 0, vitorias: 0, derrotas: 0, empates: 0, cartas: 0, maiorDano: 0, missoes: 0 });
  const ESTILO = { agressivo: 'agressivo', equilibrado: 'equilibrado', defensivo: 'defensivo' };
  const NIVEIS = [
    { n: 1, nome: 'Algoritmo v1.0', apelido: 'o estagiário', texto: 'Joga no máximo 2 cartas por turno e escolhe o estilo no chute.' },
    { n: 2, nome: 'Algoritmo v2.0', apelido: 'o de sempre', texto: 'Joga tudo o que puder e aprende qual estilo funciona contra você.' },
    { n: 3, nome: 'Algoritmo v3.0', apelido: 'a atualização surpresa', texto: 'Tudo do v2.0 e ainda ganha +1 de Energia por turno. Boa sorte.' },
  ];
  const FUNDOS = {
    quarto: { nome: 'Quarto neon', css: 'radial-gradient(circle at 18% 12%,#8a2377 0,transparent 42%),radial-gradient(circle at 88% 18%,#5d1f86 0,transparent 40%),linear-gradient(160deg,#3d0f40,#1c0722)' },
    por: { nome: 'Pôr do sol', css: 'radial-gradient(circle at 50% 62%,#ffd35c 0,#ff7a4a 9%,transparent 30%),linear-gradient(180deg,#2b0b3f 0,#8d1d78 42%,#fb4f7d 62%,#3a0f3d 63%,#1d0824 100%)' },
    lua: { nome: 'Noite de lua', css: 'radial-gradient(circle at 72% 22%,#feffc7 0,#feffc7 5%,#c9a9ff55 7%,transparent 20%),radial-gradient(circle at 20% 80%,#5b2a9a 0,transparent 45%),linear-gradient(180deg,#140a35,#33155f 60%,#1d0b33)' },
    praia: { nome: 'Praia', css: 'radial-gradient(circle at 50% 50%,#feffc7 0,#ffb36b 8%,transparent 22%),linear-gradient(180deg,#5a1a6e 0,#e0468f 40%,#ff9a6b 52%,#1f8fa8 53%,#13435e 100%)' },
    cidade: { nome: 'Cidade', css: 'repeating-linear-gradient(90deg,#0000 0 26px,#fb079022 26px 28px,#0000 28px 61px),linear-gradient(0deg,#0d0620 0,#0d0620 30%,#0000 31%),linear-gradient(180deg,#160a3a,#4a1667 60%,#b03d9f 100%)' },
    aconchego: { nome: 'Aconchego', css: 'radial-gradient(circle at 25% 30%,#ffb35a66 0,transparent 35%),radial-gradient(circle at 80% 70%,#fb079033 0,transparent 40%),linear-gradient(160deg,#4a1f2a,#21101c)' },
  };

  let fechado = false, timers = [];
  window.MaryAppsRegistro.duelo = {
    aoFechar() { fechado = true; timers.forEach(clearTimeout); timers = []; return true; },
    montar(w) {
      fechado = false;
      const c = w.corpo; c.className = 'os-win-corpo du-corpo';
      // a janela do Duelo ocupa a altura disponível da tela, para o jogo caber inteiro sem rolagem
      w.classList.add('du-win'); w.style.width = 'calc(100vw - 16px)';
      let deck = ler('deck', null); if (!deckValido(deck)) { deck = deckAuto(); gravar('deck', deck); }
      let apr = ler('aprendizado', null); if (!apr || !apr.agressivo) apr = APR0();
      let stats = { ...STATS0(), ...ler('stats', {}) };
      let camp = ler('campanha', { liberado: 1 }); if (![1, 2, 3].includes(camp.liberado)) camp = { liberado: 1 };
      let nivel = Math.min(camp.liberado, Number(ler('nivel', 1)) || 1);
      let fundo = ler('fundo', 'quarto'), rapido = !!ler('rapido', false);
      let vista = 'duelo', filtro = 'todos', G = null, seq = 0;
      const espera = ms => new Promise(ok => timers.push(setTimeout(ok, rapido ? ms / 3 : ms)));

      c.innerHTML = `<div class="du" data-vista="duelo">
        <nav class="du-menu" aria-label="Menu do Duelo">
          <div class="du-logo"><b>MA RY</b><i>Games</i><span aria-hidden="true">🎮</span></div>
          ${[['inicio', '🏠', 'Início'], ['deck', '🃏', 'Meu Deck'], ['colecao', '📚', 'Coleção'], ['campanha', '🏆', 'Campanha'], ['duelo', '🎮', 'Duelo'], ['stats', '📊', 'Estatísticas'], ['config', '⚙️', 'Configurações']]
            .map(([v, i, t]) => `<button type="button" data-acao="menu" data-v="${v}"><span aria-hidden="true">${i}</span>${t}</button>`).join('')}
          <button type="button" class="du-menu-fundo" data-acao="menu" data-v="fundo"><span aria-hidden="true">🖼️</span>Personalizar Fundo</button>
        </nav>
        <div class="du-main"><div class="du-vista"></div></div>
      </div>`;
      const raiz = c.querySelector('.du'), main = c.querySelector('.du-main'), V = c.querySelector('.du-vista');

      // ---------- fundo ----------
      function aplicarFundo() {
        const img = fundo === 'meu' ? ler('fundo-img', '') : '';
        if (fundo === 'meu' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(img)) main.style.background = `linear-gradient(#1c0722cc,#1c0722cc),url("${img}") center/cover`;
        else { if (!FUNDOS[fundo]) fundo = 'quarto'; main.style.background = FUNDOS[fundo].css; }
      }
      const fundoHtml = (grande) => `<div class="du-fundos${grande ? ' is-grande' : ''}"><h4>Fundo Personalizável</h4><div class="du-fundos-grade">
        ${Object.entries(FUNDOS).map(([k, f]) => `<button type="button" data-acao="fundo" data-f="${k}" class="${fundo === k ? 'is-on' : ''}" style="background:${f.css}" aria-label="Fundo ${esc(f.nome)}" title="${esc(f.nome)}">${grande ? `<span>${esc(f.nome)}</span>` : ''}</button>`).join('')}
        </div><button type="button" class="du-enviar" data-acao="upload">＋ Enviar seu fundo</button>${fundo === 'meu' ? '<p class="du-mini">Usando o seu fundo (fica só neste aparelho).</p>' : ''}</div>`;
      function enviarFundo() {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp';
        inp.addEventListener('change', () => {
          const f = inp.files?.[0]; if (!f) return;
          if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 8e6) { aviso('Use uma imagem PNG, JPG ou WEBP de até 8 MB.'); som('erro'); return; }
          const url = URL.createObjectURL(f), im = new Image();
          im.onload = () => {
            const k = Math.min(1, 1280 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
            cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
            URL.revokeObjectURL(url);
            const data = cv.toDataURL('image/jpeg', .82);
            if (!gravar('fundo-img', data)) { aviso('Não coube no armazenamento do navegador. Tente uma imagem menor.'); som('erro'); return; }
            fundo = 'meu'; gravar('fundo', fundo); aplicarFundo(); som('acerto'); desenhar();
          };
          im.onerror = () => { URL.revokeObjectURL(url); aviso('Não consegui abrir essa imagem.'); };
          im.src = url;
        });
        inp.click();
      }

      // ---------- avisos e feed ----------
      function aviso(t) {
        const a = c.querySelector('.du-aviso'); if (!a) return;
        a.textContent = t; a.classList.remove('is-on'); void a.offsetWidth; a.classList.add('is-on');
      }
      function log(t) { if (!G) return; G.log.unshift(t); G.log.length = Math.min(G.log.length, 40); }

      // ---------- cartas em HTML ----------
      function cartaHtml(k, { campo = false, i, sel = false, alvo = false, acao, giro, mini = false, grande = false, semEnergia = false } = {}) {
        const f = campo ? forca(k) : { atk: k.atk, def: k.def }, bonus = campo && (k.batk || k.bdef);
        const attrs = acao ? ` data-acao="${acao}" data-i="${i}" role="button" tabindex="0" aria-pressed="${sel || alvo}"` : '';
        const estilo = giro ? ` style="--r:${giro.r}deg;--y:${giro.y}px"` : '';
        return `<div class="du-carta t-${k.tipo}${k.lenda ? ' is-lenda' : ''}${campo ? ' is-campo' : ''}${mini ? ' is-mini' : ''}${grande ? ' is-grande' : ''}${semEnergia ? ' is-sem-energia' : ''}${sel ? ' is-sel' : ''}${alvo ? ' is-alvo' : ''}"${attrs}${estilo} title="${esc(k.nome + ' — ' + efeito(k))}">
          <div class="du-c-nome">${esc(k.nome)}</div>${campo && k.novo ? '<span class="du-c-novo" title="Recém-publicado: ataca a partir do próximo turno">💤</span>' : ''}<span class="du-c-custo" aria-label="Custo ${k.custo} de energia">⚡${k.custo}</span>
          <div class="du-c-arte" aria-hidden="true"><span>${k.emoji}</span></div>
          ${k.tipo === 'content' ? `<div class="du-c-estrelas" aria-label="${estrelas(k)} estrelas">${'★'.repeat(estrelas(k))}<i>${'★'.repeat(5 - estrelas(k))}</i></div>
            <div class="du-c-stats${bonus ? ' is-bonus' : ''}"><span>ATQ ${fmt(f.atk)}</span><span>DEF ${fmt(f.def)}</span></div>`
            : `<div class="du-c-efeito">${esc(efeito(k))}</div>`}
          ${campo ? '' : `<div class="du-c-tipo">${k.lenda ? '✦ LENDÁRIA' : TIPO[k.tipo]}</div>`}
        </div>`;
      }
      const verso = (extra = '') => `<div class="du-verso ${extra}" aria-hidden="true"><span>M</span></div>`;

      // ---------- regras ----------
      const forca = f => ({ atk: Math.max(0, f.atk + f.batk), def: Math.max(0, f.def + f.bdef) });
      const maxEnergia = (turno, ia) => Math.min(6, 3 + Math.floor((turno - 1) / 2)) + (ia && G.nivel === 3 ? 1 : 0);
      const comprar = ator => { if (ator.deck.length && ator.hand.length < MAO) ator.hand.push(ator.deck.pop()); };
      const maisForte = l => [...l].sort((x, y) => forca(y).atk - forca(x).atk)[0];
      function escolherEstilo() {
        const ks = Object.keys(ESTILO);
        if (G.nivel === 1) return ks[Math.floor(Math.random() * 3)];
        const s = ks.map(k => -Math.log(Math.random()) * apr[k].a / (apr[k].a + apr[k].b)); // amostra simples: estilo que venceu mais tende a sair
        return ks[s.indexOf(Math.max(...s))];
      }
      function novaPartida() {
        if (!deckValido(deck)) { mudarVista('deck'); aviso('Complete seu deck com 30 cartas (até 2 cópias de cada) para duelar.'); return; }
        timers.forEach(clearTimeout); timers = [];
        G = { id: ++seq, nivel, turno: 1, over: false, busy: false, sel: null, alvo: null, invocacoes: 0, usouEstrategia: false, cartas: 0, maiorDano: 0, log: [], modal: null,
          p: { hp: MAX_HP, deck: embaralhar(deck), hand: [], field: [], energia: 3 }, a: { hp: MAX_HP, deck: deckAuto(), hand: [], field: [], energia: 3 } };
        G.estilo = escolherEstilo();
        for (let i = 0; i < 5; i++) { comprar(G.p); comprar(G.a); }
        log(`Duelo contra o ${NIVEIS[nivel - 1].nome} começou! Escolha uma carta da mão.`);
        som('inicio');
        if (vista !== 'duelo') mudarVista('duelo'); else desenhar();
      }
      function aplicar(quem, k) {
        const ator = G[quem], inim = G[quem === 'p' ? 'a' : 'p'], nome = quem === 'p' ? 'MA RY' : 'Algoritmo';
        const meu = (quem === 'p' && G.alvo != null && ator.field[G.alvo]) || maisForte(ator.field), dele = maisForte(inim.field);
        if (k.tipo === 'strategy' || k.tipo === 'equip') {
          if (!meu) return false;
          meu.batk += k.a; meu.bdef += k.d; log(`${nome} equipou ${k.nome} em ${meu.nome} (+${k.a} ATQ / +${k.d} DEF).`); som('poder'); return true;
        }
        if (k.tipo === 'action') {
          if (k.cura) { ator.hp = Math.min(MAX_HP, ator.hp + k.cura); log(`${nome} usou ${k.nome} e recuperou ${fmt(k.cura)} de Atenção.`); som('moeda'); return true; }
          if (!meu) return false;
          meu.batk += k.forca; log(`${k.nome} turbinou ${meu.nome} (+${k.forca} ATQ).`); som('poder'); return true;
        }
        if (k.dano) { inim.hp = Math.max(0, inim.hp - k.dano); log(`${nome} armou ${k.nome}: ${k.dano} de dano direto!`); som('explosao'); return true; }
        if (!dele) return false;
        if (k.atq) dele.batk -= k.atq; else dele.bdef -= k.def;
        log(`${nome} armou ${k.nome} e enfraqueceu ${dele.nome}.`); som('erro'); return true;
      }
      function publicar(quem, k) {
        const ator = G[quem], f = { ...k, batk: 0, bdef: 0, novo: true };
        if (k.dupla && ator.field.length) f.batk += k.dupla;
        ator.field.push(f);
        if (k.cura) ator.hp = Math.min(MAX_HP, ator.hp + k.cura);
        log(`${quem === 'p' ? 'MA RY' : 'Algoritmo'} publicou ${k.nome}${k.cura ? ` (+${k.cura} de Atenção)` : ''}.`); som('carta');
      }
      function jogar(quem, i) {
        if (!G || G.over) return false;
        const ator = G[quem], eu = quem === 'p', id = ator.hand[i]; if (id == null) return false;
        const k = CARTAS[id];
        const nao = t => { if (eu) { aviso(t); som('erro'); } return false; };
        if (k.custo > ator.energia) return nao(`Energia insuficiente para ${k.nome} (precisa de ${k.custo}).`);
        if (k.tipo === 'content') {
          if (ator.field.length >= CAMPO) return nao('Seu feed está cheio: até 5 conteúdos no campo.');
          if (eu && G.invocacoes >= 2) return nao('Limite de 2 invocações por turno. Finalize o turno para atacar.');
          publicar(quem, k); if (eu) G.invocacoes++;
        } else if (!aplicar(quem, k)) return nao(k.tipo === 'trap' ? 'Essa armadilha precisa de um conteúdo do Algoritmo no campo.' : 'Essa carta precisa de um conteúdo seu no campo.');
        ator.energia -= k.custo; ator.hand.splice(i, 1);
        if (eu) { G.cartas++; G.sel = null; if (k.tipo === 'strategy') G.usouEstrategia = true; }
        if (G.p.hp <= 0 || G.a.hp <= 0) fim();
        return true;
      }
      async function combate(quem) {
        const ator = G[quem], def = G[quem === 'p' ? 'a' : 'p'], eu = quem === 'p', id = G.id;
        const atacantes = ator.field.filter(x => !x.novo).sort((x, y) => forca(y).atk - forca(x).atk);
        if (!atacantes.length) { log(`${eu ? 'MA RY' : 'Algoritmo'} não tinha conteúdos prontos para atacar.`); return; }
        for (const f of atacantes) {
          if (G.over || fechado || G.id !== id || !ator.field.includes(f)) continue;
          const atk = forca(f).atk;
          if (def.field.length) {
            const vit = [...def.field].sort((x, y) => forca(x).def - forca(y).def)[0], dif = atk - forca(vit).def;
            if (dif > 0) { def.hp = Math.max(0, def.hp - dif); def.field.splice(def.field.indexOf(vit), 1); log(`${f.nome} derrubou ${vit.nome} e tirou ${fmt(dif)} de Atenção.`); som('explosao'); if (eu) G.maiorDano = Math.max(G.maiorDano, dif); }
            else if (dif < 0) { const volta = Math.min(600, -dif); ator.hp = Math.max(0, ator.hp - volta); log(`${f.nome} não passou por ${vit.nome} e levou ${fmt(volta)} de contra-ataque.`); som('erro'); }
            else log(`${f.nome} empatou com ${vit.nome}.`);
          } else { def.hp = Math.max(0, def.hp - atk); log(`${f.nome} causou ${fmt(atk)} de dano direto!`); som(eu ? 'acerto' : 'erro'); if (eu) G.maiorDano = Math.max(G.maiorDano, atk); }
          if (ator.hp <= 0 || def.hp <= 0) { fim(); break; }
          atualizar(); await espera(420);
        }
      }
      async function turnoIA() {
        const A = G.a, P = G.p, id = G.id;
        A.energia = maxEnergia(G.turno, true); comprar(A); A.field.forEach(x => (x.novo = false));
        const nota = i => {
          const k = CARTAS[A.hand[i]];
          if (k.custo > A.energia) return -1e4;
          if (k.tipo === 'content' && A.field.length >= CAMPO) return -1e4;
          if ((k.tipo === 'strategy' || k.tipo === 'equip' || (k.tipo === 'action' && !k.cura)) && !A.field.length) return -1e4;
          if (k.tipo === 'action' && k.cura && A.hp > MAX_HP - k.cura / 2) return -1e4;
          if (k.tipo === 'trap' && !k.dano && !P.field.length) return -1e4;
          let s = 10 - k.custo;
          if (k.tipo === 'content') s += (G.estilo === 'agressivo' ? k.atk : k.def) / 400 + (A.field.length ? 2 : 12);
          if (k.tipo === 'trap') s += G.estilo === 'defensivo' ? 12 : 4;
          if (k.tipo === 'strategy' || k.tipo === 'equip') s += G.estilo === 'equilibrado' ? 10 : 5;
          if (k.tipo === 'action') s += G.estilo === 'agressivo' ? 10 : 5;
          return s + Math.random() * 2;
        };
        const limite = G.nivel === 1 ? 2 : 5;
        for (let n = 0; n < limite; n++) {
          if (!A.hand.length) break;
          const notas = A.hand.map((_, i) => nota(i)), melhor = Math.max(...notas);
          if (melhor < 0 || !jogar('a', notas.indexOf(melhor))) break;
          atualizar(); await espera(520);
          if (G.over || fechado || G.id !== id) return;
        }
        await combate('a');
      }
      async function finalizarTurno() {
        if (!G || G.over || G.busy) return;
        const id = G.id; G.busy = true; G.sel = null; G.alvo = null; som('clique');
        await combate('p'); if (G.over || fechado || G.id !== id) return;
        log("— Vez do Algoritmo —"); atualizar(); await espera(600); if (G.over || fechado || G.id !== id) return;
        await turnoIA(); if (G.over || fechado || G.id !== id) return;
        G.turno++;
        if (G.turno > 35) { fim(); return; }
        G.p.energia = maxEnergia(G.turno, false); G.invocacoes = 0; comprar(G.p); G.p.field.forEach(x => (x.novo = false));
        log(`Sua vez! Turno ${G.turno} · Energia ${G.p.energia}.`); G.busy = false; som("virar"); atualizar();
      }
      function missoes() { return [['Reduzir a Atenção do Algoritmo a 0', G.a.hp <= 0], ['Usar pelo menos 1 Estratégia', G.usouEstrategia], ['Vencer o duelo', G.over && G.resultado === 'p']]; }
      function fim() {
        if (G.over) return;
        G.over = true; G.busy = false;
        const r = G.p.hp > G.a.hp ? 'p' : G.a.hp > G.p.hp ? 'a' : 'empate'; G.resultado = r;
        // aprendizado do Algoritmo: "a" = vitória do estilo usado, "b" = derrota
        if (r === 'a') apr[G.estilo].a++; else if (r === 'p') apr[G.estilo].b++; else { apr[G.estilo].a += .5; apr[G.estilo].b += .5; }
        apr.partidas++; gravar('aprendizado', apr);
        const feitas = missoes().filter(m => m[1]).length;
        stats.partidas++; stats[r === 'p' ? 'vitorias' : r === 'a' ? 'derrotas' : 'empates']++; stats.cartas += G.cartas; stats.maiorDano = Math.max(stats.maiorDano, G.maiorDano); stats.missoes += feitas;
        gravar('stats', stats);
        let liberou = '';
        if (r === 'p' && G.nivel === camp.liberado && camp.liberado < 3) { camp.liberado++; gravar('campanha', camp); liberou = ` ${NIVEIS[camp.liberado - 1].nome} liberado na Campanha!`; }
        const pontos = feitas * 10 + (r === 'p' ? 30 : 0);
        if (pontos > 0) window.MaryApps?.pontuar?.('duelo', pontos);
        log(r === 'p' ? 'MA RY venceu o Algoritmo! 💗' : r === 'a' ? 'O Algoritmo venceu desta vez.' : 'Empate!');
        som(r === 'p' ? 'vitoria' : r === 'a' ? 'derrota' : 'fase');
        G.modal = {
          titulo: r === 'p' ? '👑 MA RY venceu!' : r === 'a' ? '🤖 O Algoritmo venceu' : '🤝 Empate',
          texto: `${r === 'p' ? 'A atenção é sua: o feed é da MA RY.' : r === 'a' ? 'Ele mudou as regras de novo… revanche?' : 'Ninguém viralizou mais que ninguém.'} Missões cumpridas: ${feitas}/3.${liberou} O Algoritmo jogou no estilo ${G.estilo} e guardou o resultado para as próximas partidas.`,
        };
        desenhar();
      }

      // ---------- vistas ----------
      const atualizar = () => { if (vista === 'duelo') desenhar(); };
      function mudarVista(v) { vista = v; raiz.dataset.vista = v; som('clique'); desenhar(); V.scrollTop = 0; c.scrollTop = 0; }
      function desenhar() {
        if (fechado) return;
        c.querySelectorAll('.du-menu [data-v]').forEach(b => b.classList.toggle('is-on', b.dataset.v === vista));
        if (vista === 'duelo') return desenharDuelo();
        V.dataset.v = vista;
        if (vista === 'inicio') V.innerHTML = `<section class="du-pagina du-inicio">
          <h2 class="du-titulo">DUELO DE <span>ALGORITMOS</span><small>BATALHA PELA ATENÇÃO</small></h2>
          <div class="du-fala"><img src="${CABECA}" alt="MA RY"><p>O Algoritmo acha que manda no feed. Bora mostrar pra ele que conteúdo bom, estratégia e um pouquinho de caos vencem qualquer atualização? 💅</p></div>
          <ol class="du-regras">
            <li>Você e o Algoritmo começam com <b>5.000 de Atenção</b>. Quem zerar a do outro vence.</li>
            <li>Clique numa carta da mão e use <b>Invocar Carta</b> (conteúdos), <b>Equipar</b> (estratégias e equipamentos) ou <b>Usar Efeito</b> (ações e armadilhas). Clique duas vezes para jogar direto.</li>
            <li>Cada carta gasta <b>Energia ⚡</b>. São até 5 conteúdos no feed e 2 invocações por turno.</li>
            <li>Para equipar um conteúdo específico, clique nele no seu campo antes. Sem escolha, vai no mais forte.</li>
            <li>Conteúdo recém-publicado (💤) só ataca a partir do turno seguinte: o feed precisa de um tempinho para engajar.</li>
            <li><b>Finalizar Turno</b> faz seus conteúdos atacarem: ATQ contra a DEF do conteúdo rival mais fraco. A sobra vira dano na Atenção; campo vazio leva dano direto.</li>
            <li>O Algoritmo guarda neste aparelho qual estilo venceu mais e passa a preferir esse. Não usa IA generativa nem envia nada.</li>
          </ol>
          <div class="du-linha-btn"><button type="button" class="du-btn is-forte" data-acao="novo">▶ Duelar agora</button><button type="button" class="du-btn" data-acao="menu" data-v="deck">🃏 Montar meu deck</button></div>
          <p class="du-mini">Com conta no site, cada partida rende pontos MA RY (vitória e missões do duelo).</p></section>`;
        if (vista === 'deck') {
          const cont = {}; deck.forEach(id => (cont[id] = (cont[id] || 0) + 1));
          V.innerHTML = `<section class="du-pagina"><h2 class="du-h">🃏 Meu Deck <small>${deck.length}/30 cartas · ${deck.filter(id => CARTAS[id].tipo === 'content').length} conteúdos</small></h2>
            <p class="du-mini">Exatamente 30 cartas, no máximo 2 cópias de cada. Vale a partir da próxima partida.</p>
            <div class="du-linha-btn"><button type="button" class="du-btn" data-acao="auto">🎲 Deck automático</button><button type="button" class="du-btn is-forte" data-acao="novo">▶ Duelar com este deck</button></div>
            <div class="du-deck-cols"><div><h3>No deck</h3><div class="du-deck-lista">${Object.entries(cont).sort((x, y) => CARTAS[x[0]].nome.localeCompare(CARTAS[y[0]].nome)).map(([id, n]) => `<div class="du-deck-item"><span>${CARTAS[id].emoji} ${esc(CARTAS[id].nome)} <b>×${n}</b></span><button type="button" data-acao="rem" data-id="${id}" aria-label="Tirar ${esc(CARTAS[id].nome)}">−</button></div>`).join('') || '<p class="du-mini">Deck vazio.</p>'}</div></div>
            <div><h3>Adicionar</h3><div class="du-deck-lista">${CARTAS.map(k => { const n = cont[k.id] || 0; return `<div class="du-deck-item t-${k.tipo}"><span>${k.emoji} ${esc(k.nome)} <small>⚡${k.custo} · ${TIPO[k.tipo]}${k.tipo === 'content' ? ` · ${fmt(k.atk)}/${fmt(k.def)}` : ''}</small></span><button type="button" data-acao="add" data-id="${k.id}" ${n >= 2 || deck.length >= 30 ? 'disabled' : ''} aria-label="Pôr ${esc(k.nome)}">＋</button></div>`; }).join('')}</div></div></div></section>`;
        }
        if (vista === 'colecao') {
          const lista = CARTAS.filter(k => filtro === 'todos' || k.tipo === filtro || (filtro === 'lenda' && k.lenda));
          V.innerHTML = `<section class="du-pagina"><h2 class="du-h">📚 Coleção <small>${CARTAS.length} cartas</small></h2>
            <div class="du-filtros">${[['todos', 'Todas'], ['content', 'Conteúdos'], ['strategy', 'Estratégias'], ['equip', 'Equipamentos'], ['action', 'Ações'], ['trap', 'Armadilhas'], ['lenda', 'Lendárias']].map(([f, t]) => `<button type="button" data-acao="filtro" data-f="${f}" class="${filtro === f ? 'is-on' : ''}">${t}</button>`).join('')}</div>
            <div class="du-colecao">${lista.map(k => cartaHtml(k)).join('')}</div></section>`;
        }
        if (vista === 'campanha') V.innerHTML = `<section class="du-pagina"><h2 class="du-h">🏆 Campanha <small>vença cada versão para liberar a próxima</small></h2>
          <div class="du-niveis">${NIVEIS.map(nv => { const aberto = nv.n <= camp.liberado, vencido = nv.n < camp.liberado; return `<div class="du-nivel${aberto ? '' : ' is-fechado'}"><div class="du-bot du-bot-mini" aria-hidden="true"><i></i><b></b></div><div><h3>${nv.nome} <small>${esc(nv.apelido)}</small></h3><p>${esc(nv.texto)}</p>${vencido ? '<p class="du-ok">✔ Vencido</p>' : ''}</div>
            <button type="button" class="du-btn${aberto ? ' is-forte' : ''}" data-acao="nivel" data-n="${nv.n}" ${aberto ? '' : 'disabled'}>${aberto ? (nivel === nv.n ? '▶ Duelar (atual)' : '▶ Duelar') : '🔒 Bloqueado'}</button></div>`; }).join('')}</div></section>`;
        if (vista === 'stats') {
          const taxas = Object.keys(ESTILO).map(k => [k, Math.round(100 * apr[k].a / (apr[k].a + apr[k].b))]);
          V.innerHTML = `<section class="du-pagina"><h2 class="du-h">📊 Estatísticas <small>só deste aparelho</small></h2>
            <div class="du-stats">${[['Partidas', stats.partidas], ['Vitórias da MA RY', stats.vitorias], ['Vitórias do Algoritmo', stats.derrotas], ['Empates', stats.empates], ['Cartas jogadas', stats.cartas], ['Maior golpe', fmt(stats.maiorDano)], ['Missões cumpridas', stats.missoes]].map(([t, v]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>
            <h3>🧠 O que o Algoritmo aprendeu</h3><p class="du-mini">Ele registra quantas vezes cada estilo venceu você (${apr.partidas} partida${apr.partidas === 1 ? '' : 's'} aprendida${apr.partidas === 1 ? '' : 's'}) e prefere o que funciona melhor.</p>
            <div class="du-barras">${taxas.map(([k, v]) => `<div><span>${ESTILO[k][0].toUpperCase() + ESTILO[k].slice(1)}</span><i><u style="width:${v}%"></u></i><b>${v}%</b></div>`).join('')}</div></section>`;
        }
        if (vista === 'config') V.innerHTML = `<section class="du-pagina"><h2 class="du-h">⚙️ Configurações</h2>
          <label class="du-opcao"><input type="checkbox" data-acao="rapido" ${rapido ? 'checked' : ''}> Algoritmo rápido (animações mais curtas)</label>
          <p class="du-mini">Os sons seguem o botão de som do site. Todos são próprios da MA RY.</p>
          <div class="du-linha-btn"><button type="button" class="du-btn" data-acao="reset-ia">🧠 Reiniciar aprendizado do Algoritmo</button><button type="button" class="du-btn" data-acao="reset-tudo">🗑️ Zerar estatísticas e campanha</button></div>
          <p class="du-mini">Tudo do Duelo (deck, campanha, estatísticas, fundo) fica guardado só neste navegador.</p></section>`;
        if (vista === 'fundo') V.innerHTML = `<section class="du-pagina"><h2 class="du-h">🖼️ Personalizar Fundo</h2>${fundoHtml(true)}<p class="du-mini">Sua imagem é reduzida e guardada só neste navegador. Ela não é enviada para o site.</p></section>`;
      }
      function desenharDuelo() {
        V.dataset.v = 'duelo';
        if (!G) { novaPartida(); return; }
        if (!V.querySelector('.du-mesa')) {
          V.innerHTML = `<div class="du-duelo">
            <div class="du-topo">
              <div class="du-jog is-mary" data-lado="p"><img src="${CABECA}" alt=""><div><b>MA RY</b><span>Atenção: <strong></strong></span><i class="du-hp"><u></u></i></div></div>
              <h2 class="du-titulo">DUELO DE <span>ALGORITMOS</span><small>BATALHA PELA ATENÇÃO</small></h2>
              <div class="du-jog is-ia" data-lado="a"><div><b>Algoritmo (IA)</b><span>Atenção: <strong></strong></span><i class="du-hp"><u></u></i></div><div class="du-bot du-bot-mini" aria-hidden="true"><i></i><b></b></div></div>
            </div>
            <div class="du-esq"><div class="du-missao"></div><div class="du-mary" aria-hidden="true"><span class="du-coroa">👑</span><img src="${BONECA}" alt=""></div></div>
            <div class="du-mesa">
              <div class="du-mao-ia" aria-label="Mão do Algoritmo"></div>
              <div class="du-fileira is-ia"><div class="du-slots" data-lado="a"></div><div class="du-pilha is-ia"></div></div>
              <div class="du-feed">CAMPO DE BATALHA · FEED</div>
              <div class="du-fileira is-mary"><div class="du-pilha is-mary"></div><div class="du-slots" data-lado="p"></div></div>
              <div class="du-aviso" role="status" aria-live="polite"></div>
              <div class="du-modal-lugar"></div>
            </div>
            <div class="du-lado">
              <div class="du-turno"></div>
              <div class="du-escolhida" aria-live="polite"></div>
              <div class="du-acoes">
                <button type="button" class="du-acao du-jogar" data-acao="jogar">▶ Invocar Carta</button>
                <button type="button" class="du-acao" data-acao="finalizar">✔ Finalizar Turno</button>
              </div>
              <div class="du-mini-acoes"><button type="button" data-acao="novo">🔁 Nova partida</button><button type="button" data-acao="menu" data-v="inicio">❔ Como jogar</button></div>
              <div class="du-log" aria-label="Últimas jogadas"></div>
            </div>
            <div class="du-mao" aria-label="Sua mão"></div>
          </div>`;
        }
        const D = V.querySelector('.du-duelo');
        for (const lado of ['p', 'a']) {
          const j = G[lado], box = D.querySelector(`.du-jog[data-lado="${lado}"]`);
          const antes = Number(box.dataset.hp || MAX_HP);
          box.querySelector('strong').textContent = fmt(j.hp);
          box.querySelector('.du-hp u').style.width = (100 * j.hp / MAX_HP) + '%';
          if (j.hp < antes) { box.classList.remove('is-dano'); void box.offsetWidth; box.classList.add('is-dano'); }
          box.dataset.hp = j.hp;
          D.querySelector(`.du-slots[data-lado="${lado}"]`).innerHTML = Array.from({ length: CAMPO }, (_, i) => {
            const f = j.field[i];
            return `<div class="du-slot${f ? '' : ' is-vazio'}">${f ? cartaHtml(f, { campo: true, i, alvo: lado === 'p' && G.alvo === i, acao: lado === 'p' ? 'alvo' : null }) : ''}</div>`;
          }).join('');
        }
        D.querySelector('.du-mao-ia').innerHTML = Array.from({ length: Math.min(G.a.hand.length, 7) }, () => verso()).join('');
        D.querySelector('.du-pilha.is-mary').innerHTML = `${verso('is-pilha')}<small>${G.p.deck.length}</small>`;
        D.querySelector('.du-pilha.is-ia').innerHTML = `${verso('is-pilha')}<small>${G.a.deck.length}</small>`;
        const vez = G.over ? 'Fim de jogo' : G.busy ? 'Vez do Algoritmo…' : 'Sua vez!';
        D.querySelector('.du-turno').innerHTML = `<span>Turno ${G.turno} <small>· BOT v${G.nivel}.0</small></span><b class="${G.busy || G.over ? 'is-ia' : ''}">${vez}</b><small>⚡ Energia ${G.p.energia}/${maxEnergia(G.turno, false)} · Invocações ${G.invocacoes}/2</small>`;
        const k = G.sel != null ? CARTAS[G.p.hand[G.sel]] : null, trava = G.busy || G.over;
        // carta escolhida: aparece grande na lateral, e um botão só se ajusta ao tipo dela
        D.querySelector('.du-escolhida').innerHTML = k ? cartaHtml(k, { grande: true })
          : `<div class="du-escolhida-vazia"><span aria-hidden="true">🃏</span><p>${trava ? 'Aguarde a vez do Algoritmo…' : 'Toque numa carta da sua mão para ver aqui e jogar.'}</p></div>`;
        const [bJogar, bFim] = D.querySelectorAll('.du-acao');
        bJogar.textContent = !k ? '▶ Jogar carta' : k.tipo === 'content' ? '▶ Invocar Carta' : k.tipo === 'strategy' || k.tipo === 'equip' ? '🔗 Equipar' : '⚡ Usar Efeito';
        bJogar.disabled = trava || !k || k.custo > G.p.energia; bFim.disabled = trava;
        bJogar.classList.toggle('is-forte', !bJogar.disabled); bFim.classList.toggle('is-forte', !k && !trava);
        D.querySelector('.du-log').innerHTML = G.log.slice(0, 6).map(t => `<p>${esc(t)}</p>`).join('');
        D.querySelector('.du-missao').innerHTML = `<h4>Missão do Duelo <span aria-hidden="true">💗</span></h4><ul>${missoes().map(([t, ok]) => `<li class="${ok ? 'is-ok' : ''}"><i aria-hidden="true">${ok ? '✔' : ''}</i>${esc(t)}<span class="sr">${ok ? ' (cumprida)' : ''}</span></li>`).join('')}</ul>`;
        D.querySelector('.du-mao').innerHTML = G.p.hand.length ? G.p.hand.map((id, i) => cartaHtml(CARTAS[id], { i, sel: G.sel === i, acao: 'sel', mini: true, semEnergia: CARTAS[id].custo > G.p.energia })).join('') : '<p class="du-mini">Sem cartas na mão.</p>';
        D.querySelector('.du-modal-lugar').innerHTML = G.modal ? `<div class="du-modal" role="dialog" aria-label="${esc(G.modal.titulo)}"><h3>${esc(G.modal.titulo)}</h3><p>${esc(G.modal.texto)}</p><div class="du-linha-btn"><button type="button" class="du-btn is-forte" data-acao="novo">🔁 Nova partida</button><button type="button" class="du-btn" data-acao="ver">Ver o campo</button></div></div>` : '';
      }

      // ---------- interação (um ouvinte só) ----------
      function jogarSelecionada(tipos) {
        if (!G || G.over || G.busy) return;
        if (G.sel == null) { aviso('Escolha uma carta da sua mão primeiro.'); som('erro'); return; }
        const k = CARTAS[G.p.hand[G.sel]];
        if (tipos && !tipos.includes(k.tipo)) { aviso('Esse botão não serve para essa carta.'); som('erro'); return; }
        if (jogar('p', G.sel)) { G.alvo = null; }
        desenhar();
      }
      const TIPOS_BOTAO = { invocar: ['content'], equipar: ['strategy', 'equip'], efeito: ['action', 'trap'] };
      function agir(alvo, duplo = false) {
        const b = alvo.closest('[data-acao]'); if (!b || !c.contains(b) || b.disabled) return;
        const a = b.dataset.acao;
        if (a === 'menu') return mudarVista(b.dataset.v);
        if (a === 'novo') { if (G && !G.over && G.cartas > 0 && vista === 'duelo' && !confirm('Começar outra partida? A atual será perdida.')) return; return novaPartida(); }
        if (a === 'ver') { G.modal = null; return desenhar(); }
        if (a === 'sel') { if (!G || G.over || G.busy) return; const i = +b.dataset.i; if (duplo) { G.sel = i; return jogarSelecionada(); } G.sel = G.sel === i ? null : i; som('virar'); return desenhar(); }
        if (a === 'alvo') { if (!G || G.over || G.busy) return; const i = +b.dataset.i; G.alvo = G.alvo === i ? null : i; som('clique'); if (G.alvo != null) aviso('Alvo escolhido: equipamentos e ações vão para este conteúdo.'); return desenhar(); }
        if (TIPOS_BOTAO[a]) return jogarSelecionada(TIPOS_BOTAO[a]);
        if (a === 'jogar') return jogarSelecionada();
        if (a === 'finalizar') return finalizarTurno();
        if (a === 'fundo') { fundo = b.dataset.f; gravar('fundo', fundo); aplicarFundo(); som('clique'); return desenhar(); }
        if (a === 'upload') return enviarFundo();
        if (a === 'filtro') { filtro = b.dataset.f; som('clique'); return desenhar(); }
        if (a === 'add') { const id = +b.dataset.id; if (deck.length < 30 && deck.filter(x => x === id).length < 2) { deck.push(id); gravar('deck', deck); som('carta'); } return desenhar(); }
        if (a === 'rem') { const id = +b.dataset.id, i = deck.indexOf(id); if (i >= 0) { deck.splice(i, 1); gravar('deck', deck); som('clique'); } return desenhar(); }
        if (a === 'auto') { deck = deckAuto(); gravar('deck', deck); som('poder'); return desenhar(); }
        if (a === 'nivel') { nivel = +b.dataset.n; gravar('nivel', nivel); G = null; vista = 'duelo'; raiz.dataset.vista = 'duelo'; return novaPartida(); }
        if (a === 'reset-ia') { if (!confirm('Zerar o que o Algoritmo aprendeu sobre você?')) return; apr = APR0(); gravar('aprendizado', apr); som('clique'); return desenhar(); }
        if (a === 'reset-tudo') { if (!confirm('Zerar estatísticas e campanha deste aparelho?')) return; stats = STATS0(); camp = { liberado: 1 }; nivel = 1; gravar('stats', stats); gravar('campanha', camp); gravar('nivel', 1); som('clique'); return desenhar(); }
      }
      c.addEventListener('click', e => { if (e.target.closest('input[data-acao="rapido"]')) return; agir(e.target); });
      c.addEventListener('dblclick', e => { if (e.target.closest('[data-acao="sel"]')) agir(e.target, true); });
      c.addEventListener('change', e => { if (e.target.matches('[data-acao="rapido"]')) { rapido = e.target.checked; gravar('rapido', rapido); } });
      c.addEventListener('keydown', e => {
        const b = e.target.closest('[data-acao][role="button"]'); if (!b || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault(); agir(b, b.dataset.acao === 'sel' && G?.sel === +b.dataset.i);
      });

      aplicarFundo();
      desenhar();
    },
  };
})();
