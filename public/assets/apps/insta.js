// Meu Insta em Movimento: painel animado de acompanhamento de social media (não é jogo).
// A Mary cabeçuda anda por uma estrada de bala com uma parada por entrega contratada no mês.
// Tudo vem de /api/quest/:projeto (contrato, entregas registradas e aprovações reais). Nada é inventado:
// a posição da Mary = entregas registradas pela MA RY; as mensagens dela só repetem o que está registrado.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/insta.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/insta.css?v=1'; document.head.append(L); }
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const nomeMes = m => { const n = MESES[Number(m.slice(5, 7)) - 1]; return n[0].toUpperCase() + n.slice(1) + ' de ' + m.slice(0, 4); };
  const dataBr = iso => iso ? new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
  const dataHora = iso => iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  const diaSemana = iso => new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' });
  const ICONE = { post: '📷', story: '⭕', reel: '🎬', carrossel: '🖼️', campanha: '📣', entrega: '📦' };
  const NOME_TIPO = { post: 'post', story: 'story', reel: 'reels', carrossel: 'carrossel', campanha: 'campanha', entrega: 'entrega' };
  const ETAPAS = [['estrategia', '🎯', 'Estratégia'], ['planejamento', '🗓️', 'Planejamento'], ['arte', '🎨', 'Arte'], ['legenda', '✍️', 'Legenda'], ['revisao', '🔎', 'Revisão'], ['aprovacao', '💗', 'Aprovação'], ['agendamento', '⏰', 'Agendamento'], ['publicacao', '🚀', 'Publicação']];
  // Ícones ilustrados das paradas (desenhados aqui, na paleta MA RY), num quadrado de -10 a 10.
  const ROSA = '#fb0790', VIOLETA = '#b03d9f', CREME = '#feffc7', ESCURO = '#6b1c54';
  const DESENHO = {
    // post: câmera instantânea rosa com arco-íris
    post: `<rect x="-9" y="-6" width="18" height="14" rx="3.5" fill="${ROSA}" stroke="${ESCURO}" stroke-width="1.2"/><rect x="-9" y="-6" width="18" height="4" rx="2" fill="${VIOLETA}"/><path d="M-7 -4.5 h3 M-3.5 -4.5 h2" stroke="#ffd84d" stroke-width="1.4" stroke-linecap="round"/><circle cy="2" r="4.6" fill="${CREME}" stroke="${ESCURO}" stroke-width="1.2"/><circle cy="2" r="2.6" fill="${VIOLETA}"/><circle cx="-1" cy="1" r=".9" fill="#fff"/><rect x="4.5" y="-9" width="4" height="3" rx="1" fill="${ESCURO}"/>`,
    // reels: claquete com botão de play
    reel: `<rect x="-9" y="-3" width="18" height="12" rx="2.5" fill="${VIOLETA}" stroke="${ESCURO}" stroke-width="1.2"/><path d="M-9 -3 l1.5 -6 l17 3.2 l-1 4z" fill="${CREME}" stroke="${ESCURO}" stroke-width="1.2" stroke-linejoin="round"/><path d="M-5 -8 l-1.5 5 M0 -7 l-1.5 4.5 M5 -6 l-1.3 4" stroke="${ROSA}" stroke-width="2"/><path d="M-2.5 0 v6 l5.5 -3z" fill="${CREME}"/>`,
    // story: anel degradê com coraçãozinho
    story: `<circle r="9" fill="none" stroke="url(#mi2Anel)" stroke-width="3"/><circle r="6.3" fill="${CREME}"/><path d="M0 4 C-6 -0.5 -4 -5.5 0 -2.6 C4 -5.5 6 -0.5 0 4z" fill="${ROSA}"/>`,
    // carrossel: três cartões empilhados com setinha
    carrossel: `<rect x="-3" y="-8" width="12" height="14" rx="2" fill="${VIOLETA}" stroke="${ESCURO}" stroke-width="1"/><rect x="-6" y="-6" width="12" height="14" rx="2" fill="#ff7cc3" stroke="${ESCURO}" stroke-width="1"/><rect x="-9" y="-4" width="12" height="14" rx="2" fill="${CREME}" stroke="${ESCURO}" stroke-width="1.2"/><path d="M-6.5 6 l3 -4 l2 2.5 l1.5 -2 l2.5 3.5z" fill="${ROSA}"/><circle cx="-5" cy="-0.5" r="1.3" fill="#ffd84d"/>`,
    // campanha: megafone com ondinhas
    campanha: `<path d="M-8 -2 h4 l9 -6 v16 l-9 -6 h-4z" fill="${ROSA}" stroke="${ESCURO}" stroke-width="1.2" stroke-linejoin="round"/><rect x="-6" y="4" width="3" height="5" rx="1" fill="${VIOLETA}"/><path d="M7 -3 q2.5 3 0 6 M9 -5.5 q4 5.5 0 11" fill="none" stroke="${VIOLETA}" stroke-width="1.6" stroke-linecap="round"/>`,
    // entrega: caixinha de presente com laço
    entrega: `<rect x="-8" y="-3" width="16" height="12" rx="1.5" fill="${ROSA}" stroke="${ESCURO}" stroke-width="1.2"/><rect x="-9" y="-6" width="18" height="4" rx="1.2" fill="${VIOLETA}" stroke="${ESCURO}" stroke-width="1.2"/><rect x="-1.6" y="-6" width="3.2" height="15" fill="${CREME}"/><path d="M0 -6 C-6 -12 -8 -6 0 -6 C8 -6 6 -12 0 -6z" fill="${CREME}" stroke="${ESCURO}" stroke-width="1"/>`,
  };
  const desenhoDe = tipo => DESENHO[tipo] || DESENHO.post;
  const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let parar = () => {};
  const PALETA = ['#FB0790', '#B03D9F', '#FEFFC7', '#ff7cc3', '#ffd84d', '#ffffff', '#ff2d8a'];
  function fogos(duracao = 7000) {
    if (reduz() || document.querySelector('.mi2-fogos')) return;
    const cv = document.createElement('canvas'); cv.className = 'mi2-fogos'; cv.setAttribute('aria-hidden', 'true');
    document.body.append(cv);
    const g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    const tam = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    tam(); addEventListener('resize', tam);
    const W = () => innerWidth, H = () => innerHeight, cor = () => PALETA[Math.floor(Math.random() * PALETA.length)];
    const foguetes = [], faiscas = [], flashes = [];
    let ini = 0, ult = 0, prox = 0, raf = 0;
    // avança a física sem desenhar (usado para alcançar o tempo real quando há poucos quadros por segundo)
    function mover(so) {
      if (!so) return;
      for (let i = foguetes.length - 1; i >= 0; i--) { const f = foguetes[i]; f.x += f.vx; f.y += f.vy; f.vy += .34; if (f.y <= f.alvo || f.vy >= -.5) { explodir(f); foguetes.splice(i, 1); } }
      for (let i = faiscas.length - 1; i >= 0; i--) { const p = faiscas[i]; p.x += p.vx; p.y += p.vy; p.vx *= .975; p.vy = p.vy * .975 + .045; p.vida -= p.perda; if (p.vida <= 0) faiscas.splice(i, 1); }
      for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].vida -= .08; if (flashes[i].vida <= 0) flashes.splice(i, 1); }
    }
    const lancar = () => { const alvo = H() * (.08 + Math.random() * .5); foguetes.push({ x: W() * (.05 + Math.random() * .9), y: H() + 10, alvo, vx: (Math.random() - .5) * 2, vy: -Math.sqrt(2 * .34 * (H() + 10 - alvo)), cor: cor() }); };
    const explodir = f => {
      const n = 110 + Math.floor(Math.random() * 70), tipo = Math.random(), base = Math.min(W(), H()) / 120;
      flashes.push({ x: f.x, y: f.y, cor: f.cor, vida: 1 });
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + Math.random() * .2, v = base * (tipo < .35 ? 1.9 : .6 + Math.random() * 1.6);
        faiscas.push({ x: f.x, y: f.y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vida: 1, perda: .006 + Math.random() * .006, cor: Math.random() < .3 ? cor() : f.cor, r: 2 + Math.random() * 2.4, coracao: tipo > .82 && i % 3 === 0 });
      }
    };
    function quadro(t) {
      if (!ini) { ini = t; ult = t; }
      const passos = Math.min(40, Math.max(1, Math.round((t - ult) / 16.7))); ult = t; const el = t - ini; const dt = 1;
      for (let k = 0; k < passos - 1; k++) mover(1);
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${Math.min(.6, .14 * passos)})`; g.fillRect(0, 0, W(), H());
      g.globalCompositeOperation = 'lighter';
      if (el < duracao - 1800 && t > prox) { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) lancar(); prox = t + 260 + Math.random() * 260; }
      for (let i = flashes.length - 1; i >= 0; i--) { const fl = flashes[i]; const gr = g.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, Math.max(W(), H()) * .45); gr.addColorStop(0, fl.cor + '55'); gr.addColorStop(1, fl.cor + '00'); g.globalAlpha = fl.vida * .5; g.fillStyle = gr; g.fillRect(0, 0, W(), H()); fl.vida -= .08 * dt; if (fl.vida <= 0) flashes.splice(i, 1); }
      g.globalAlpha = 1;
      mover(0);
      for (let i = foguetes.length - 1; i >= 0; i--) {
        const f = foguetes[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += .34 * dt;
        g.fillStyle = f.cor; g.beginPath(); g.arc(f.x, f.y, 3, 0, 7); g.fill(); g.fillStyle = '#ffffff88'; g.beginPath(); g.arc(f.x, f.y + 6, 2, 0, 7); g.fill();
        if (f.y <= f.alvo || f.vy >= -.5) { explodir(f); foguetes.splice(i, 1); }
      }
      for (let i = faiscas.length - 1; i >= 0; i--) {
        const p = faiscas[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.975, dt); p.vy = p.vy * Math.pow(.975, dt) + .045 * dt; p.vida -= p.perda * dt;
        if (p.vida <= 0) { faiscas.splice(i, 1); continue; }
        g.globalAlpha = Math.min(1, p.vida * 1.4); g.fillStyle = p.cor;
        if (p.coracao) { g.font = `${Math.round(10 + 10 * p.vida)}px sans-serif`; g.fillText('♥', p.x, p.y); }
        else { g.beginPath(); g.arc(p.x, p.y, p.r * (.5 + p.vida * .5), 0, 7); g.fill(); if (Math.random() < .05) { g.fillStyle = '#fff'; g.fillRect(p.x, p.y, 2, 2); } }
      }
      g.globalAlpha = 1;
      if (el < duracao || faiscas.length || foguetes.length) raf = requestAnimationFrame(quadro); else acabar();
    }
    const acabar = () => { cancelAnimationFrame(raf); removeEventListener('resize', tam); cv.classList.add('is-sai'); setTimeout(() => cv.remove(), 600); };
    cv.addEventListener('click', acabar);
    // a primeira rajada já sai junta, espalhada pela tela toda
    for (let i = 0; i < 5; i++) lancar();
    raf = requestAnimationFrame(quadro);
  }

  window.MaryAppsRegistro.insta = {
    aoFechar: () => { parar(); return true; },
    async montar(w) {
      const c = w.corpo; c.classList.add('mi2');
      c.innerHTML = '<p class="mi2-carregando">Carregando o seu caminho…</p>';
      let projetos = [];
      try { const d = await fetch('/api/projects', { cache: 'no-store' }).then(r => r.json()); projetos = (d.projects || []).filter(p => !p.sample); } catch {}
      // sem projeto ainda: a tela aparece inteira (M, cenário e a Mary na largada), só sem paradas — nada é inventado
      const semProjeto = !projetos.length;
      const mesAtual = new Date().toISOString().slice(0, 7);
      let pid = semProjeto ? null : projetos[0].id, mes = mesAtual, perfilSel = 0, dados = null, timer = 0;
      async function caminhoVazio() {
        let nome = '', perfis = [];
        try { nome = (await fetch('/api/membro/eu', { cache: 'no-store' }).then(r => r.json())).conta?.nome || ''; } catch {}
        try {
          const a = await fetch('/api/acessos', { cache: 'no-store' }).then(r => r.ok ? r.json() : { items: [] });
          perfis = (a.items || []).filter(x => /instagram/i.test(x.plataforma || '')).map(x => ({ id: x.id, arroba: x.identificador ? '@' + String(x.identificador).replace(/^@+/, '') : '', link: x.link, confirmado: x.estado === 'conectado' })).filter(x => x.arroba || x.link);
        } catch {}
        const [ano, m] = mes.split('-').map(Number);
        return { mes, titulo: '', nome, perfis, missoes: [], total: 0, concluidas: 0, atual: 0, completo: false, semContrato: true, semProjeto: true, aguardandoAprovacao: [], ajustesPedidos: [], aprovadosRecentes: [], ultimaAtualizacao: null, proximoMes: new Date(Date.UTC(ano, m, 1)).toISOString().slice(0, 7) };
      }

      let ultimoJson = '';
      async function carregar(animar = true) {
        let novo;
        if (semProjeto) novo = await caminhoVazio();
        else try { novo = await fetch(`/api/quest/${encodeURIComponent(pid)}?mes=${mes}`, { cache: 'no-store' }).then(async r => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; }); }
        catch (e) { c.innerHTML = `<p class="mi2-vazio">${esc(e.message)}</p>`; return; }
        const j = JSON.stringify(novo); if (j === ultimoJson && c.querySelector('.mi2-mapa')) return; // nada mudou: não redesenha (não fecha o que está aberto)
        ultimoJson = j; dados = novo;
        desenhar(animar);
      }

      // ---------- o que a Mary diz (só a partir dos registros) ----------
      function fala() {
        const d = dados, prox = d.missoes[d.atual];
        if (d.semProjeto) return { txt: 'Oi! Seu caminho começa aqui. Assim que o seu contrato de social media começar, cada post vira uma parada no M e eu vou andando conforme as entregas!', conteudo: '', status: 'Nenhum projeto ativo ainda', prox: 'Quer começar? Fale com a Mary em Mensagens ou pelo WhatsApp.', humor: 'aponta' };
        if (d.semContrato && !d.total) return { txt: `Ainda não há entregas contratadas em ${nomeMes(d.mes)}. Quando houver, cada uma vira uma parada no M!`, conteudo: '', status: 'Sem entregas neste mês', prox: '', humor: 'repouso' };
        if (d.aguardandoAprovacao.length) { const a = d.aguardandoAprovacao[0]; return { txt: 'Seu post está prontinho. Agora preciso da sua aprovação!', conteudo: `${a.nome} (versão ${a.versao})`, status: 'Aguardando a sua decisão', acao: 'aprovar', prox: 'Depois da sua aprovação, segue para a publicação.', humor: 'espera' }; }
        if (d.ajustesPedidos.length) { const a = d.ajustesPedidos[0]; return { txt: `Você pediu ajuste em "${a.nome}". Esse ajuste está na minha fila!`, conteudo: `${a.nome} (versão ${a.versao})`, status: 'Ajuste solicitado', prox: 'Uma nova versão vai chegar para você aprovar.', humor: 'trabalho' }; }
        if (d.completo) return { txt: `Missão cumprida! Todas as entregas de ${nomeMes(d.mes)} foram registradas.`, conteudo: `${d.total} entregas do mês`, status: 'Mês concluído', prox: `Próxima fase: ${nomeMes(d.proximoMes)}.`, humor: 'festa' };
        if (d.aprovadosRecentes.length && (Date.now() - new Date(d.aprovadosRecentes[0].em)) < 7 * 864e5) return { txt: 'Seu conteúdo foi aprovado. Próxima parada: publicação!', conteudo: d.aprovadosRecentes[0].nome, status: 'Aprovado em ' + dataHora(d.aprovadosRecentes[0].em), prox: prox ? `Próxima entrega: ${prox.titulo} nº ${prox.numero}, até ${dataBr(prox.prazo)}.` : '', humor: 'festa' };
        if (prox) return { txt: `A próxima parada é ${NOME_TIPO[prox.tipo] === 'post' ? 'o post' : 'a entrega'} de ${diaSemana(prox.prazo)}, ${dataBr(prox.prazo)}.`, conteudo: `${prox.titulo} nº ${prox.numero}`, status: d.concluidas ? `${d.concluidas} de ${d.total} entregas registradas` : 'Ainda nenhuma entrega registrada neste mês', prox: 'Quando a MA RY registrar a entrega, eu ando até a próxima parada.', humor: 'aponta' };
        return { txt: 'Por aqui está tudo em dia! Confira as próximas publicações planejadas.', conteudo: '', status: 'Em dia', prox: '', humor: 'repouso' };
      }

      // ---------- caminho (estrada sinuosa de baixo para cima) ----------
      // Estrada no formato do M da MA RY: sobe, desce até o vale do meio, sobe de novo e desce (cantos arredondados).
      // As paradas ficam distribuídas por igual ao longo do comprimento; a Mary anda em cima da pista.
      function geometria(n) {
        const passos = n + 2, W = 800, H = 470, r = 62;
        const V = [[128, 408], [208, 118], [400, 332], [592, 118], [672, 408]];
        const unit = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); return [dx / L, dy / L]; };
        const curva = []; const add = (x, y) => curva.push({ x, y });
        const linha = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.ceil(L / 4); for (let i = 1; i <= k; i++) add(p[0] + (q[0] - p[0]) * i / k, p[1] + (q[1] - p[1]) * i / k); };
        let d = `M${V[0][0]},${V[0][1]}`; add(V[0][0], V[0][1]);
        let atual = V[0];
        for (let i = 1; i < V.length - 1; i++) {
          const c = V[i], u1 = unit(V[i - 1], c), u2 = unit(c, V[i + 1]);
          const p1 = [c[0] - u1[0] * r, c[1] - u1[1] * r], p2 = [c[0] + u2[0] * r, c[1] + u2[1] * r];
          linha(atual, p1); d += ` L${p1[0].toFixed(1)},${p1[1].toFixed(1)} Q${c[0]},${c[1]} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
          for (let t = 1; t <= 24; t++) { const k = t / 24, m = 1 - k; add(m * m * p1[0] + 2 * m * k * c[0] + k * k * p2[0], m * m * p1[1] + 2 * m * k * c[1] + k * k * p2[1]); }
          atual = p2;
        }
        const fim = V[V.length - 1]; linha(atual, fim); d += ` L${fim[0]},${fim[1]}`;
        const acum = [0]; for (let i = 1; i < curva.length; i++) acum.push(acum[i - 1] + Math.hypot(curva[i].x - curva[i - 1].x, curva[i].y - curva[i - 1].y));
        const total = acum[acum.length - 1];
        const pts = Array.from({ length: passos }, (_, k) => { const alvo = total * k / (passos - 1); let i = acum.findIndex(v => v >= alvo); if (i < 1) i = 1; const t = (alvo - acum[i - 1]) / ((acum[i] - acum[i - 1]) || 1); return { x: curva[i - 1].x + (curva[i].x - curva[i - 1].x) * t, y: curva[i - 1].y + (curva[i].y - curva[i - 1].y) * t }; });
        const raio = Math.max(12, Math.min(24, total / passos / 2.3));
        return { W, H, pts, d, raio };
      }
      // Cenário de doces: céu lilás, montanhas, nuvens, dunas de creme, árvores de suspiro, pirulitos, canudinhos de wafer,
      // donut, cupcake, sorvete e a água azul embaixo (tudo desenhado aqui, leve, sem imagem pesada).
      function cenario(W, H) {
        const arvore = (x, y, k = 1) => `<g transform="translate(${x},${y}) scale(${k})"><path d="M-4 0 Q-2 -22 -8 -38 M4 0 Q2 -24 10 -36 M0 0 V-30" stroke="#b5733f" stroke-width="7" stroke-linecap="round" fill="none"/>${[[-16, -44, 16], [12, -46, 17], [-2, -62, 19], [-24, -58, 12], [24, -60, 12]].map(([cx, cy, rr]) => `<path d="M${cx - rr} ${cy} q${rr} ${-rr * 1.6} ${rr * 2} 0 q${-rr} ${rr * .5} ${-rr * 2} 0z" fill="url(#mi2Suspiro)" stroke="#d81b80" stroke-width="1.5"/>`).join('')}</g>`;
        const pirulito = (x, y) => `<g transform="translate(${x},${y})"><rect x="-2.5" y="0" width="5" height="44" rx="2" fill="#fff" stroke="#c9a37c"/><circle r="22" cy="-6" fill="#fff" stroke="#fb0790" stroke-width="3"/><path d="M0 -6 m-16 0 a16 16 0 1 1 16 16 a11 11 0 1 1 -11 -11 a6 6 0 1 1 6 6" fill="none" stroke="#fb0790" stroke-width="5" stroke-linecap="round"/><ellipse cx="-10" cy="44" rx="14" ry="6" fill="#7ed26b"/><ellipse cx="10" cy="44" rx="14" ry="6" fill="#68c257"/></g>`;
        const wafer = (x, y, rot) => `<g transform="translate(${x},${y}) rotate(${rot})"><rect x="-5" y="-26" width="10" height="34" rx="4" fill="#e7b46d" stroke="#9a6430" stroke-width="1.5"/><path d="M-5 -20 l10 6 M-5 -10 l10 6 M-5 0 l10 6" stroke="#9a6430" stroke-width="1.5"/></g>`;
        const granulado = (x, y) => [[0, 0, '#ff5fa8'], [14, 6, '#7ed26b'], [-12, 9, '#ff5fa8'], [26, -4, '#7ed26b']].map(([dx, dy, c]) => `<ellipse cx="${x + dx}" cy="${y + dy}" rx="4" ry="2.6" fill="${c}"/>`).join('');
        return `<defs>
            <linearGradient id="mi2Ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b997f0"/><stop offset=".45" stop-color="#e9b6ec"/><stop offset=".7" stop-color="#ffd6ea"/></linearGradient>
            <linearGradient id="mi2Duna" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3dc"/><stop offset="1" stop-color="#f4d9ad"/></linearGradient>
            <linearGradient id="mi2Agua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fd3ff"/><stop offset="1" stop-color="#2aa5e8"/></linearGradient>
            <radialGradient id="mi2Suspiro" cx=".35" cy=".3"><stop offset="0" stop-color="#ffd1ea"/><stop offset=".6" stop-color="#ff5fae"/><stop offset="1" stop-color="#e0157a"/></radialGradient>
            <linearGradient id="mi2Anel" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ffd84d"/><stop offset=".5" stop-color="#fb0790"/><stop offset="1" stop-color="#b03d9f"/></linearGradient>
            <linearGradient id="mi2Pista" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7cc3"/><stop offset="1" stop-color="#e81b86"/></linearGradient>
          </defs>
          <rect width="${W}" height="${H}" fill="url(#mi2Ceu)"/>
          <path d="M0 210 Q60 120 140 170 Q200 90 290 175 V260 H0 Z" fill="#c6a8f3" opacity=".9"/><path d="M500 190 Q560 100 640 160 Q700 110 800 170 V260 H500 Z" fill="#c6a8f3" opacity=".9"/>
          <path d="M300 230 Q400 30 520 230 Z" fill="#7cc8f0"/><path d="M320 230 Q400 70 480 230 Z" fill="#9ad8f7" opacity=".6"/>
          <g class="mi2-nuvens" fill="#fff" opacity=".95"><ellipse cx="110" cy="58" rx="42" ry="15"/><ellipse cx="138" cy="46" rx="26" ry="16"/><ellipse cx="350" cy="78" rx="34" ry="12"/><ellipse cx="640" cy="52" rx="40" ry="14"/><ellipse cx="668" cy="40" rx="24" ry="15"/><ellipse cx="760" cy="96" rx="30" ry="11"/></g>
          <path d="M0 300 Q120 250 240 290 T480 285 T800 280 V${H} H0 Z" fill="url(#mi2Duna)"/>
          <path d="M0 360 Q160 320 330 352 T620 345 T800 340 V${H} H0 Z" fill="#fbe7c6"/>
          <path d="M0 418 Q200 404 400 420 T800 414 V${H} H0 Z" fill="#b9773f"/>
          <path d="M0 440 Q40 430 80 440 T160 440 T240 440 T320 440 T400 440 T480 440 T560 440 T640 440 T720 440 T800 440 V${H} H0 Z" fill="url(#mi2Agua)"/>
          ${arvore(64, 300, 1.05)}${arvore(740, 292, 1.05)}${arvore(300, 210, .55)}${arvore(500, 205, .5)}${arvore(470, 400, .7)}
          ${pirulito(40, 372)}${pirulito(762, 380)}
          ${wafer(150, 230, -12)}${wafer(165, 232, 14)}${wafer(262, 412, -16)}${wafer(280, 412, 12)}${wafer(735, 220, -14)}${wafer(750, 222, 12)}
          <g transform="translate(400,428)"><ellipse rx="44" ry="20" fill="#e7a35c"/><ellipse rx="40" ry="15" cy="-4" fill="#ff7cc3"/><ellipse rx="12" ry="5" cy="-4" fill="#b9773f"/>${granulado(-26, -10)}</g>
          <g transform="translate(690,190)"><path d="M-30 4 Q0 -46 30 4 Z" fill="#7a4a24"/><path d="M-32 0 Q0 -40 32 0 q-8 10 -16 2 q-8 10 -16 0 q-8 10 -16 2 q-8 8 -16 -4z" fill="#fff7e6"/><circle cy="-38" r="9" fill="#e0204a"/><path d="M0 -46 q4 -12 12 -16" stroke="#3b6a1a" stroke-width="2" fill="none"/></g>
          <g transform="translate(250,378)"><path d="M-30 6 Q-34 -16 -12 -22 Q-16 -44 6 -46 Q26 -44 22 -22 Q40 -16 34 6 Z" fill="#fffaf0" stroke="#f1d9b8" stroke-width="2"/>${granulado(-14, -18)}</g>
          ${granulado(60, 420)}${granulado(560, 400)}${granulado(180, 330)}${granulado(620, 320)}`;
      }
      // A bonequinha é a ilustração oficial da Mary (public/assets/mary-bonequinha.webp, fundo transparente).
      // Os pés ficam no ponto (0,0) da estrada; as animações mexem a imagem inteira (respira, balança, pula, comemora).
      function boneca() {
        return `<g class="mi2-mary" data-mary tabindex="0" role="button" aria-label="Mary: o que está acontecendo?">
          <ellipse cx="0" cy="1" rx="22" ry="5" fill="#0002"/>
          <g class="mi2-boneca-wrap"><image class="mi2-boneca" href="/assets/mary-bonequinha.webp" x="-40" y="-102" width="80" height="99" preserveAspectRatio="xMidYMax meet"/></g>
          <g class="mi2-balaozinho"><circle cx="38" cy="-100" r="12" fill="#fff" stroke="#fb0790" stroke-width="2"/><path d="M30 -92 l-6 8 l10 -4z" fill="#fff" stroke="#fb0790" stroke-width="1.5" stroke-linejoin="round"/><circle cx="38" cy="-100" r="10.5" fill="#fff"/><text x="38" y="-95.5" text-anchor="middle" font-size="13" data-emoji>💬</text></g>
        </g>`;
      }

      function desenhar(animar) {
        const d = dados, n = d.total, g = geometria(n), perfis = d.perfis || [];
        const perfil = perfis[perfilSel] || null;
        const pct = n ? Math.round(d.concluidas / n * 100) : 0;
        c.innerHTML = `<header class="mi2-topo">
            <div class="mi2-perfil"><span class="mi2-anel"><b>${esc((d.nome || perfil?.arroba || 'M').replace('@', '').slice(0, 1).toUpperCase())}</b></span>
              <div><small>Meu Insta em Movimento</small><strong>${esc(d.nome || d.titulo)}</strong>${perfil ? (perfis.length > 1 ? `<select data-perfil aria-label="Perfil do Instagram">${perfis.map((p, i) => `<option value="${i}"${i === perfilSel ? ' selected' : ''}>${esc(p.arroba || p.link)}</option>`).join('')}</select>` : `<span class="mi2-arroba">${esc(perfil.arroba || perfil.link)}${perfil.confirmado ? '' : ' <em>(aguardando confirmação da MA RY)</em>'}</span>`) : '<button type="button" class="mi2-link" data-cadastrar>+ Cadastrar meu Instagram</button>'}</div></div>
            ${projetos.length > 1 ? `<select data-projeto aria-label="Projeto">${projetos.map(p => `<option value="${esc(p.id)}"${p.id === pid ? ' selected' : ''}>${esc(p.title)}</option>`).join('')}</select>` : ''}
          </header>
          <div class="mi2-mes"><button type="button" data-mes="-1" aria-label="Mês anterior">◀</button><b>${nomeMes(d.mes)}</b><button type="button" data-mes="1" aria-label="Próximo mês">▶</button>${d.mes !== mesAtual ? '<button type="button" class="mi2-hoje" data-hoje>Voltar para este mês</button>' : ''}</div>
          <div class="mi2-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${d.concluidas}" aria-label="Entregas do mês"><i style="width:${pct}%"></i><span>${n ? `${d.concluidas} de ${n} entregas do mês registradas · ${pct}%` :d.semProjeto ? 'Nenhum projeto ativo ainda: o caminho começa quando o contrato começar' : 'Sem entregas contratadas neste mês'}</span></div>
          ${d.aguardandoAprovacao.length ? `<button type="button" class="mi2-aprovar" data-aprovar>💗 ${d.aguardandoAprovacao.length} ${d.aguardandoAprovacao.length === 1 ? 'conteúdo espera' : 'conteúdos esperam'} a sua aprovação</button>` : ''}
          <div class="mi2-mapa-wrap"><svg class="mi2-mapa" viewBox="0 0 ${g.W} ${g.H}" role="img" aria-label="Caminho de ${nomeMes(d.mes)}: ${d.concluidas} de ${n} entregas">
            ${cenario(g.W, g.H)}
            <path d="${g.d}" fill="none" stroke="#a4086b" stroke-width="70" stroke-linecap="round" stroke-linejoin="round" opacity=".18" transform="translate(0,6)"/>
            <path d="${g.d}" fill="none" stroke="#e8c99a" stroke-width="66" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${g.d}" fill="none" stroke="#fff3dc" stroke-width="60" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${g.d}" fill="none" stroke="url(#mi2Pista)" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="${g.d}" fill="none" stroke="#ffb3da" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".7" transform="translate(-6,-6)"/>
            <path class="mi2-trilha" d="${g.d}" fill="none" stroke="#ffd84d" stroke-width="4" stroke-linecap="round" stroke-dasharray="0 1"/>
            <g transform="translate(${g.pts[0].x - 44},${g.pts[0].y + 14})"><rect x="-2" y="-52" width="4" height="52" fill="#7a1450"/><path d="M2 -52 L32 -43 L2 -34 Z" fill="#fb0790"/><text x="2" y="18" text-anchor="middle" class="mi2-rot">Início</text></g>
            ${d.missoes.map((m, i) => { const p = g.pts[i + 1], est = m.concluida ? 'feito' : i === d.atual ? 'atual' : 'futuro', R = g.raio; return `<g class="mi2-ponto is-${est}" data-m="${i}" tabindex="0" role="button" aria-label="${esc(m.titulo)} nº ${m.numero}, ${m.concluida ? 'entregue' : 'a fazer'}, prazo ${dataBr(m.prazo)}" transform="translate(${p.x},${p.y})">
                <title>${esc(m.titulo)} nº ${m.numero} · ${m.concluida ? 'entregue em ' + esc(dataBr(m.concluidaEm)) : 'prazo ' + esc(dataBr(m.prazo)) + ' (' + esc(diaSemana(m.prazo)) + ')'}</title>
                <ellipse cy="${R * .35}" rx="${R}" ry="${R * .72}" fill="${est === 'feito' ? '#c98a00' : '#d47aa6'}"/>
                <ellipse class="mi2-disco" rx="${R}" ry="${R * .72}" fill="${est === 'feito' ? '#ffd84d' : '#fff1dc'}" stroke="${est === 'atual' ? '#fff' : '#f0cfa0'}" stroke-width="${est === 'atual' ? 3 : 1.5}"/>
                <ellipse cx="${-R * .3}" cy="${-R * .3}" rx="${R * .35}" ry="${R * .16}" fill="#fff" opacity=".7"/>
                <g class="mi2-icone" transform="translate(0,${-R * .1}) scale(${(R * .1).toFixed(3)})">${desenhoDe(m.tipo)}</g>
                ${m.concluida ? `<g transform="translate(${R * .72},${-R * .55}) scale(${(R * .05).toFixed(3)})"><path d="M0 -10 L2.9 -3.6 L9.8 -3.1 L4.6 1.5 L6.2 8.3 L0 4.7 L-6.2 8.3 L-4.6 1.5 L-9.8 -3.1 L-2.9 -3.6Z" fill="#ffd84d" stroke="#a06a00" stroke-width="1.6" stroke-linejoin="round"/></g>` : ''}</g>`; }).join('')}
            ${g.pts.slice(1, -1).map((p, i, arr) => { const q = arr[i + 1]; if (!q || !d.missoes[i]?.concluida || !d.missoes[i + 1]?.concluida) return ''; const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2; return `<g class="mi2-brilho" transform="translate(${x},${y})" aria-hidden="true"><path d="M0 -6 Q1 -1 6 0 Q1 1 0 6 Q-1 1 -6 0 Q-1 -1 0 -6z" fill="${CREME}"/><circle cx="7" cy="-5" r="1.6" fill="#fff"/></g>`; }).join('')}
            <g transform="translate(${g.pts[g.pts.length - 1].x + 44},${g.pts[g.pts.length - 1].y + 4})" class="mi2-fim${d.completo ? ' is-ok' : ''}"><circle r="22" fill="${d.completo ? '#ffd84d' : '#fff'}" stroke="#fb0790" stroke-width="4"/><text y="8" text-anchor="middle" font-size="20">🏆</text><text y="38" text-anchor="middle" class="mi2-rot">Fim do mês</text></g>
            ${boneca()}
          </svg></div>
          ${n ? '<p class="mi2-legenda" aria-hidden="true"><span><i class="is-feito"></i>entregue ⭐</span><span><i class="is-atual"></i>próxima parada</span><span><i></i>a fazer</span></p>' : ''}
          <div class="mi2-painel" data-painel hidden></div>
          ${d.completo ? `<div class="mi2-festa" data-festa><b>MISSÃO CUMPRIDA!</b><span>Mais um mês de conteúdo entregue. Próxima fase desbloqueada: ${MESES[Number(d.proximoMes.slice(5, 7)) - 1]}!</span><button type="button" class="mi2-btn mi2-de-novo" data-fogos>🎆 Ver os fogos de novo</button><button type="button" class="mi2-x" data-fechar-festa aria-label="Fechar">×</button></div>` : ''}
          <p class="mi2-nota">A Mary anda quando a MA RY registra uma entrega do seu contrato. Toque nela ou numa parada para ver os detalhes.</p>`;
        posicionar(g, animar);
      }

      // ---------- Mary andando pela curva (sem teletransporte; sem voltar à toa) ----------
      function posicionar(g, animar) {
        const svg = c.querySelector('.mi2-mapa'), path = svg.querySelector('.mi2-trilha'), mary = svg.querySelector('[data-mary]');
        const total = path.getTotalLength(), d = dados;
        // comprimento do caminho até cada parada
        const lens = g.pts.map((p) => { let best = 0, bd = Infinity; for (let L = 0; L <= total; L += 4) { const q = path.getPointAtLength(L), dd = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (dd < bd) { bd = dd; best = L; } } return best; });
        const alvoIdx = d.completo ? g.pts.length - 1 : d.concluidas; // 0 = início; k = parada da k-ésima entrega feita
        const chave = `mi2-pos:${pid}:${d.mes}`;
        let antes = alvoIdx; try { const v = Number(localStorage.getItem(chave)); if (Number.isInteger(v) && v >= 0 && v <= alvoIdx) antes = v; } catch {}
        // quem volta depois de muitas etapas vê só o último trecho (no máximo 2 paradas), não a jornada toda
        if (alvoIdx - antes > 2) antes = alvoIdx - 2;
        const L0 = lens[antes], L1 = lens[alvoIdx];
        path.style.strokeDasharray = `${L1} ${total}`;
        const fala0 = fala(); mary.dataset.humor = fala0.humor;
        mary.querySelector('[data-emoji]').textContent = { espera: '⏳', festa: '🎉', trabalho: '✏️', aponta: '👉', repouso: '💬' }[fala0.humor] || '💬';
        const wrap = c.querySelector('.mi2-mapa-wrap');
        const seguir = y => { const k = svg.getBoundingClientRect().height / g.H; wrap.scrollTop = Math.max(0, y * k - wrap.clientHeight * .6); };
        const por = L => { const q = path.getPointAtLength(L), q2 = path.getPointAtLength(Math.min(total, L + 2)); mary.setAttribute('transform', `translate(${q.x},${q.y})${q2.x < q.x ? ' scale(-1,1)' : ''}`); seguir(q.y); };
        if (!animar || reduz() || L0 === L1) { por(L1); fim(); return; }
        mary.classList.add('is-andando'); por(L0);
        const dur = Math.min(3500, 900 + (L1 - L0) * 3), t0 = performance.now();
        const passo = t => { if (!mary.isConnected) return; const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; por(L0 + (L1 - L0) * e); if (k < 1) raf = requestAnimationFrame(passo); else { mary.classList.remove('is-andando'); mary.classList.add('is-chegou'); setTimeout(() => mary.classList.remove('is-chegou'), 1600); fim(); } };
        let raf = requestAnimationFrame(passo);
        function fim() {
          try { localStorage.setItem(chave, String(alvoIdx)); } catch {}
          if (!d.completo) return;
          c.querySelector('[data-festa]')?.classList.add('is-on');
          const kf = `mi2-fogos:${pid}:${d.mes}`; let ja = false; try { ja = localStorage.getItem(kf) === '1'; localStorage.setItem(kf, '1'); } catch {}
          if (!ja) fogos();
        }
      }

      // ---------- janelinhas de detalhe ----------
      function mostrarMary() {
        const f = fala(), painel = c.querySelector('[data-painel]');
        painel.innerHTML = `<div class="mi2-bolha"><img src="/assets/mary-bonequinha.webp" alt=""><div><p class="mi2-diz">${esc(f.txt)}</p>
          <dl>${f.conteudo ? `<dt>Conteúdo</dt><dd>${esc(f.conteudo)}</dd>` : ''}<dt>Status</dt><dd>${esc(f.status)}</dd>${dados.ultimaAtualizacao ? `<dt>Última atualização</dt><dd>${esc(dataHora(dados.ultimaAtualizacao))}</dd>` : ''}${f.prox ? `<dt>Próxima etapa</dt><dd>${esc(f.prox)}</dd>` : ''}</dl>
          ${f.acao === 'aprovar' ? '<button type="button" class="mi2-btn" data-aprovar>Ver e aprovar agora 💗</button>' : '<p class="mi2-sem-acao">Nenhuma ação sua é necessária agora.</p>'}</div><button type="button" class="mi2-x" data-fechar aria-label="Fechar">×</button></div>`;
        painel.hidden = false; painel.querySelector('button')?.focus();
      }
      function mostrarMissao(i) {
        const m = dados.missoes[i], painel = c.querySelector('[data-painel]');
        painel.innerHTML = `<div class="mi2-detalhe"><h4>${ICONE[m.tipo]} ${esc(m.titulo)} · nº ${m.numero}</h4>
          <p>${m.concluida ? `✅ Entrega registrada pela MA RY em <b>${esc(dataHora(m.concluidaEm))}</b>.` : `⏳ Ainda não registrada. Prazo: <b>${esc(dataBr(m.prazo))}</b> (${esc(diaSemana(m.prazo))}).`}</p>
          <ol class="mi2-etapas">${ETAPAS.map(([id, ico, nome], k) => `<li class="${m.concluida && k === ETAPAS.length - 1 ? 'is-ok' : ''}"><span>${ico}</span>${nome}</li>`).join('')}</ol>
          <p class="mi2-sem-acao">O caminho detalhado de cada conteúdo (estratégia, arte, legenda…) aparece aqui assim que o calendário editorial estiver ligado ao seu contrato. Por enquanto, só a entrega final é registrada.</p>
          ${dados.aguardandoAprovacao.length ? '<button type="button" class="mi2-btn" data-aprovar>Ir para Aprovações 💗</button>' : ''}
          <button type="button" class="mi2-x" data-fechar aria-label="Fechar">×</button></div>`;
        painel.hidden = false; painel.querySelector('button')?.focus();
      }
      const irAprovacoes = () => { (document.querySelector('#xp-start-menu [data-xp-section="aprovacoes"]') || document.querySelector('[data-xp-section="aprovacoes"]'))?.click(); };
      const irCadastro = () => { (document.querySelector('#xp-start-menu [data-xp-action="arquivo"]') || document.querySelector('[data-xp-action="arquivo"]'))?.click(); };

      c.addEventListener('click', e => {
        if (e.target.closest('[data-mary]')) return mostrarMary();
        const pt = e.target.closest('[data-m]'); if (pt) return mostrarMissao(Number(pt.dataset.m));
        if (e.target.closest('[data-fechar]')) { c.querySelector('[data-painel]').hidden = true; return; }
        if (e.target.closest('[data-fogos]')) return fogos();
        if (e.target.closest('[data-fechar-festa]')) { c.querySelector('[data-festa]')?.remove(); return; }
        if (e.target.closest('[data-aprovar]')) return irAprovacoes();
        if (e.target.closest('[data-cadastrar]')) return irCadastro();
        if (e.target.closest('[data-hoje]')) { mes = mesAtual; return carregar(false); }
        const mb = e.target.closest('[data-mes]'); if (mb) { const [a, m] = mes.split('-').map(Number); const x = new Date(Date.UTC(a, m - 1 + Number(mb.dataset.mes), 1)); mes = x.toISOString().slice(0, 7); return carregar(false); }
      });
      c.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-mary],[data-m]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
      c.addEventListener('change', e => {
        if (e.target.matches('[data-projeto]')) { pid = e.target.value; perfilSel = 0; carregar(true); }
        if (e.target.matches('[data-perfil]')) { perfilSel = Number(e.target.value) || 0; desenhar(false); }
      });
      // atualiza sozinho: quando a MA RY registra uma entrega, a Mary anda
      timer = setInterval(() => { if (!c.isConnected) return parar(); if (!document.hidden) carregar(true); }, 60000);
      parar = () => { clearInterval(timer); parar = () => {}; };
      carregar(true);
    },
  };
})();
