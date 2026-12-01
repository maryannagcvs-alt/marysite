// Ma Ry Space (MA RY): navinha de rolagem lateral, com 20 fases cada vez mais difíceis e um chefão no fim de cada uma. Zera quem vencer a fase 20.
// Arte própria em pixel (desenhada aqui no canvas): fundo rosa da marca e tudo em amarelo manteiga.
// Computador: setas ou W A S D movem, Espaço atira (segure), P pausa. Celular: arraste o dedo na tela (atira sozinho).
// Sons: MarySons. Pontos MA RY: MaryApps.pontuar('navinha', ...). Recorde salvo no navegador.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/navinha.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/navinha.css?v=2'; document.head.append(L); }
  const W = 320, H = 180;
  const RECORDE = 'mary-navinha-recorde';
  const som = n => window.MarySons?.tocar(n);
  // paleta: a manteiga, b manteiga clara, c manteiga escura, d roxo MA RY, e roxo escuro, f branco, g rosa MA RY, h rosa claro
  const COR = { a: '#FEFFC7', b: '#FFF6B8', c: '#EBD47A', d: '#B03D9F', e: '#6E1A63', f: '#FFFFFF', g: '#FB0790', h: '#FF9BD0' };
  const SPR = {
    nave: ['..dd............', '.dacd...........', '.daacdd.........', 'dcaaaaabbdd.....', 'dcaaaaaaaaaddd..', 'dcaaaaaaeefaaad.', 'dcaaaaaaaaaddd..', 'dcaaaaabbdd.....', '.daacdd.........', '.dacd...........', '..dd............'],
    chiclete: ['...dddd...', '.ddaaaadd.', '.daffaaad.', 'daafaaaaad', 'daeaaaeaad', 'daeaaaeaad', 'dahaaaahad', 'daaaeeaaad', '.ddaaaadd.', '...dddd...'],
    mosquito: ['....ff..ff..', '...fhhffhhf.', '....ffddff..', '...ddaaaaad.', 'eddaeaaaaacd', '...ddaaaaad.', '....dcdcdd..', '....d.d.d...'],
    asteroide: ['....dddd....', '..ddaaaadd..', '.daacaaaaad.', '.daccaaacad.', 'daaaaaaaccad', 'daaaacaaaaad', 'daacccaaaaad', 'daaacaaaacad', '.daaaaaacad.', '.daaccaaaad.', '..ddaaaadd..', '....dddd....'],
    olho: ['....dddd....', '..ddaaaadd..', '.daaffffaad.', 'daaffeeeffad', 'daafeeefefad', 'daafeeeeefad', 'daaffeeeffad', '.daaffffaad.', '..ddaaaadd..', '....dddd....'],
    vida: ['.dd.dd.', 'dafdaad', 'daaaaad', '.daaad.', '..dad..', '...d...'],
    laco: ['dd.....dd', 'dadd.ddad', 'daaadaaad', 'daaadaaad', 'dadd.ddad', 'dd.....dd'],
    escudo: ['ddddddd', 'daaaaad', 'dacacad', 'daaaaad', '.dacad.', '.daaad.', '..dad..', '...d...'],
  };
  // cada sprite vira um canvasinho (normal e "piscando branco" quando leva tiro)
  const IMG = {};
  function preparar() {
    if (IMG.nave) return;
    for (const [nome, linhas] of Object.entries(SPR)) {
      const w = Math.max(...linhas.map(l => l.length)), h = linhas.length;
      const mk = branco => {
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
        linhas.forEach((l, y) => [...l].forEach((ch, x) => { if (COR[ch]) { g.fillStyle = branco ? '#fff' : COR[ch]; g.fillRect(x, y, 1, 1); } }));
        return cv;
      };
      IMG[nome] = { n: mk(false), b: mk(true), w, h };
    }
  }
  // 5 cenários-base (um chefão cada); as 20 fases repetem esses chefões em 4 voltas, cada volta mais forte
  const BASE = [
    { nome: 'Nebulosa Chiclete', ceu: ['#FB0790', '#FF62B4'], morro: '#E0047F', morro2: '#C9067A', chefe: 'polvo', tipos: { chiclete: 5, mosquito: 3, olho: 1 } },
    { nome: 'Cinturão de Glitter', ceu: ['#E5067F', '#FB0790'], morro: '#C2057A', morro2: '#B03D9F', chefe: 'relogio', tipos: { chiclete: 2, mosquito: 3, asteroide: 4, olho: 2 } },
    { nome: 'Galáxia Lavanda', ceu: ['#B03D9F', '#FB0790'], morro: '#9C2F8C', morro2: '#82246F', chefe: 'dragao', tipos: { chiclete: 2, mosquito: 4, asteroide: 2, olho: 3 } },
    { nome: 'Mar de Algodão-Doce', ceu: ['#FF62B4', '#FB0790'], morro: '#D0067C', morro2: '#B03D9F', chefe: 'medusa', tipos: { chiclete: 3, mosquito: 3, asteroide: 2, olho: 3 } },
    { nome: 'Coração da Galáxia', ceu: ['#82246F', '#FB0790'], morro: '#B03D9F', morro2: '#6E1A63', chefe: 'estrela', tipos: { chiclete: 2, mosquito: 4, asteroide: 3, olho: 4 } },
  ];
  const CHEFES = { polvo: 'Polvo Pop-up', relogio: 'Relógio do Prazo Final', dragao: 'Dragão do Bloqueio Criativo', medusa: 'Medusa das Notificações', estrela: 'Estrela do Caos' };
  const NOMES = ['Nebulosa Chiclete', 'Cinturão de Glitter', 'Galáxia Lavanda', 'Mar de Algodão-Doce', 'Coração da Galáxia',
    'Via Láctea de Morango', 'Anéis de Purpurina', 'Lua de Marshmallow', 'Cometa Cor-de-Rosa', 'Constelação do Laço',
    'Planeta Bombom', 'Chuva de Confete', 'Buraco Rosa', 'Aurora Manteiga', 'Tempestade de Brilho',
    'Labirinto de Estrelas', 'Órbita do Batom', 'Nebulosa do Caos', 'Portal Magenta', 'Trono da Galáxia'];
  const VERSAO = ['', ' 2.0', ' Turbo', ' Final'];
  const FASES = NOMES.map((nome, i) => {
    const b = BASE[i % 5], volta = Math.floor(i / 5), t = b.tipos;
    return { ...b, nome, volta, ceu: volta % 2 ? [b.ceu[1], b.ceu[0]] : b.ceu, nomeChefe: CHEFES[b.chefe] + VERSAO[volta],
      tipos: { chiclete: t.chiclete || 1, mosquito: (t.mosquito || 0) + volta, asteroide: (t.asteroide || 0) + volta, olho: (t.olho || 0) + volta * 2 } };
  });
  // dificuldade de cada fase (0 a 19): tudo sobe um pouquinho a cada fase
  const dificuldade = f => ({ vel: 1 + f * .04, cad: 1 + f * .045, bala: 1 + f * .025, hpExtra: Math.floor(f / 6), espera: Math.max(.6, 2.3 - f * .09), olho: Math.max(.8, 2.2 - f * .07) });
  const PONTOS = { chiclete: 10, mosquito: 15, asteroide: 25, olho: 30 };
  const DURACAO_ONDAS = 32; // segundos de inimigos antes do chefão
  const FASE_SALVA = 'mary-navinha-fase'; // fase mais longe que a pessoa chegou (para "continuar")
  let parar = () => {};

  // ---------- desenho em pixel ----------
  function oval(g, cx, cy, rx, ry, cor) {
    g.fillStyle = cor; cx = Math.round(cx); cy = Math.round(cy);
    for (let y = -ry; y <= ry; y++) { const w = Math.floor(rx * Math.sqrt(1 - (y / ry) ** 2)); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); }
  }
  function linha(g, x0, y0, x1, y1, cor, esp = 1) {
    g.fillStyle = cor; const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
    for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / (n || 1)) - (esp >> 1), Math.round(y0 + (y1 - y0) * i / (n || 1)) - (esp >> 1), esp, esp);
  }
  function spr(g, nome, x, y, branco) { const s = IMG[nome]; g.drawImage(branco ? s.b : s.n, Math.round(x - s.w / 2), Math.round(y - s.h / 2)); }

  window.MaryAppsRegistro.navinha = {
    aoFechar: () => { parar(); return true; },
    montar(w) {
      preparar();
      const c = w.corpo; c.classList.add('nv');
      const recorde = () => { try { return Number(localStorage.getItem(RECORDE)) || 0; } catch { return 0; } };
      c.innerHTML = `<div class="nv-hud"><span data-fase>Fase 1</span><span>Pontos <b data-pontos>0</b></span><span data-vidas aria-label="Vidas"></span><span>Recorde <b data-recorde>${recorde()}</b></span></div>
        <div class="nv-tela"><canvas width="${W}" height="${H}" aria-label="Ma Ry Space: navinha em pixel" tabindex="0"></canvas><div class="nv-aviso" data-aviso></div></div>
        <div class="nv-rodape"><button type="button" data-pausa>Pausar</button><small>Setas ou W A S D movem · Espaço atira (segure) · P pausa · no celular, arraste o dedo na tela: a nave atira sozinha</small></div>`;
      const cv = c.querySelector('canvas'), g = cv.getContext('2d'), aviso = c.querySelector('[data-aviso]');
      const $p = c.querySelector('[data-pontos]'), $r = c.querySelector('[data-recorde]'), $f = c.querySelector('[data-fase]'), $v = c.querySelector('[data-vidas]'), $pausa = c.querySelector('[data-pausa]');
      g.imageSmoothingEnabled = false;

      let estado = 'inicio', raf = 0, ultT = 0, S = null;
      const teclas = new Set();
      const estrelas = Array.from({ length: 46 }, () => ({ x: Math.random() * W, y: Math.random() * (H - 20), v: 8 + Math.random() * 30, s: Math.random() < .25 ? 2 : 1 }));

      const faseSalva = () => { try { return Math.min(FASES.length - 1, Number(localStorage.getItem(FASE_SALVA)) || 0); } catch { return 0; } };
      function novoJogo(fase = 0) {
        S = { fase, d: dificuldade(fase), pontos: 0, vidas: 3, t: 0, tf: 0, etapa: 'ondas', proxOnda: 1.2, nave: { x: 40, y: H / 2, invul: 2, recarga: 0, laco: 0, escudo: 0 },
          balas: [], tiros: [], inimigos: [], itens: [], part: [], chefe: null, alerta: 0, laser: null, rolagem: 0, tremor: 0 };
        cv.__navinha = S; hud();
      }
      function hud() {
        $p.textContent = S.pontos; $f.textContent = `Fase ${S.fase + 1}/${FASES.length} · ${FASES[S.fase].nome}`;
        $v.textContent = '♥'.repeat(Math.max(0, S.vidas)) || '–';
      }
      function mostrar(html) { aviso.innerHTML = html; aviso.hidden = !html; }
      function comecar(fase = 0) { novoJogo(fase); estado = 'jogando'; mostrar(''); $pausa.textContent = 'Pausar'; som('inicio'); faixa(`Fase ${fase + 1} · ${FASES[fase].nome}`); cv.focus?.({ preventScroll: true }); }
      // "continuar": volta na fase mais longe que a pessoa já chegou, com 3 vidas e pontos zerados
      const botaoContinuar = () => { const f = faseSalva(); return f > 0 ? `<button type="button" class="nv-continuar" data-continuar>▶ Continuar da fase ${f + 1} (tecla C)</button>` : ''; };
      function pausar() {
        if (estado === 'jogando') { estado = 'pausa'; mostrar('<b>Pausa</b><small>Aperte P (ou toque aqui) para continuar</small>'); $pausa.textContent = 'Continuar'; }
        else if (estado === 'pausa') { estado = 'jogando'; mostrar(''); $pausa.textContent = 'Pausar'; }
        else comecar();
      }
      let faixaTxt = '', faixaAte = 0;
      function faixa(txt, seg = 2.4) { faixaTxt = txt; faixaAte = (S?.t || 0) + seg; }
      function terminar(venceu) {
        estado = venceu ? 'vitoria' : 'fim';
        som(venceu ? 'vitoria' : 'derrota');
        const pts = S.pontos, rec = recorde(), novoRec = pts > rec;
        if (novoRec) { try { localStorage.setItem(RECORDE, String(pts)); } catch {} $r.textContent = pts; }
        if (pts > 0) window.MaryApps?.pontuar?.('navinha', Math.floor(pts / 40));
        try { if (venceu) localStorage.removeItem(FASE_SALVA); else if (S.fase > faseSalva()) localStorage.setItem(FASE_SALVA, String(S.fase)); } catch {}
        mostrar(venceu
          ? `<b>🏆 Você zerou o Ma Ry Space!</b><small>As ${FASES.length} fases vencidas, com ${pts} pontos${novoRec ? ' · novo recorde!' : ''}</small><small>Espaço, Enter ou toque para jogar de novo</small>`
          : `<b>Fim de jogo</b><small>${pts} pontos${novoRec ? ' · novo recorde! 🏆' : ''} · parou na fase ${S.fase + 1} de ${FASES.length}</small><small>Espaço, Enter ou toque para começar da fase 1</small>${botaoContinuar()}`);
        podeReiniciar = performance.now() + 900;
      }
      let podeReiniciar = 0;

      // ---------- criaturas ----------
      function sortear(pesos) { const tot = Object.values(pesos).reduce((a, b) => a + b, 0); let r = Math.random() * tot; for (const [k, p] of Object.entries(pesos)) if ((r -= p) < 0) return k; return Object.keys(pesos)[0]; }
      function inimigo(tipo, x, y, extra = {}) {
        const hp = { chiclete: 1, mosquito: 1, asteroide: 3, olho: 2 }[tipo] + S.d.hpExtra;
        S.inimigos.push({ tipo, x, y, y0: y, t: Math.random() * 6, hp, flash: 0, vy: Math.random() < .5 ? 50 : -50, carga: 1 + Math.random(), ...extra });
      }
      function onda() {
        const f = S.fase, tipo = sortear(FASES[f].tipos), y = 24 + Math.random() * (H - 60);
        const mais = Math.min(5, Math.floor(f / 3));
        if (tipo === 'chiclete') for (let i = 0; i < 4 + mais; i++) inimigo('chiclete', W + 10 + i * 16, y);
        else if (tipo === 'mosquito') for (let i = 0; i < 3 + mais; i++) inimigo('mosquito', W + 10 + i * 14, Math.min(H - 30, Math.max(16, y + (i % 2 ? 14 : -14))));
        else if (tipo === 'asteroide') for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) inimigo('asteroide', W + 10 + i * 30, 20 + Math.random() * (H - 50));
        else for (let i = 0; i < 1 + (f > 1 ? 1 : 0) + (f >= 10 ? 1 : 0); i++) inimigo('olho', W + 10 + i * 40, 24 + Math.random() * (H - 60));
      }
      function tiroInimigo(x, y, ang, vel, tipo = 'bola') { vel *= S.d.bala; S.balas.push({ x, y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, tipo }); }
      const mirar = (x, y) => Math.atan2(S.nave.y - y, S.nave.x - x);
      function explosao(x, y, n = 10, cores = ['a', 'b', 'c', 'f']) {
        for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 70; S.part.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: .4 + Math.random() * .5, cor: COR[cores[i % cores.length]], s: Math.random() < .3 ? 2 : 1 }); }
      }
      function soltarItem(x, y) {
        const r = Math.random(); if (r > .09) return;
        S.itens.push({ tipo: r < .025 ? 'vida' : r < .06 ? 'laco' : 'escudo', x, y, t: 0 });
      }

      // ---------- chefões (cada um com jeito e ataques próprios) ----------
      function novoChefe() {
        const tipo = FASES[S.fase].chefe, hp = Math.round([70, 100, 140, 170, 210][S.fase % 5] * (1 + FASES[S.fase].volta * .4));
        S.chefe = { tipo, x: W + 50, y: H / 2, hp, max: hp, t: 0, flash: 0, ataque: 1.5, fase2: false, modo: 'normal', modoT: 0, espiral: 0, tp: -(W + 50 - 264) / 60 };
        som('suspense');
      }
      const CAIXA = { polvo: [22, 20], relogio: [24, 24], dragao: [14, 11], medusa: [21, 16], estrela: [17, 17] };
      function chefeAtualiza(b, dt) {
        b.t += dt; b.flash = Math.max(0, b.flash - dt);
        if (!b.entrou && b.x < 252) b.entrou = true;
        const entrando = !b.entrou; b.fase2 = b.hp < b.max / 2 || S.fase >= 15; // na última volta já chegam bravos
        const cad = S.d.cad; // cadência dos ataques sobe a cada fase
        if (b.tipo === 'polvo') {
          b.x += (248 - b.x) * Math.min(1, dt * 1.5);
          b.y = H / 2 - 6 + Math.sin(b.t * .9) * 48;
          if (entrando) return;
          if ((b.ataque -= dt * cad) <= 0) {
            b.ataque = b.fase2 ? .95 : 1.5;
            const n = b.fase2 ? 7 : 5;
            for (let i = 0; i < n; i++) tiroInimigo(b.x - 16, b.y + 6, Math.PI + (i - (n - 1) / 2) * .17, 62, 'popup');
            if (b.fase2) tiroInimigo(b.x - 16, b.y, mirar(b.x - 16, b.y), 95);
            som('tique');
          }
        } else if (b.tipo === 'relogio') {
          if (b.modo === 'normal') {
            b.x += (250 - b.x) * Math.min(1, dt * 1.4);
            b.y += (S.nave.y - b.y) * Math.min(1, dt * .8); b.y = Math.max(32, Math.min(H - 40, b.y));
            if (entrando) return;
            if ((b.ataque -= dt * cad) <= 0) {
              b.ataque = b.fase2 ? 1.2 : 1.9; const a = mirar(b.x - 20, b.y);
              for (const d of [-.16, 0, .16]) tiroInimigo(b.x - 20, b.y, a + d, 92);
              som('tique');
            }
            if ((b.modoT += dt) > 5.5) {
              b.modoT = 0;
              if (b.fase2) { b.modo = 'aviso'; som('erro'); }
              else { inimigo('mosquito', b.x, b.y - 26); inimigo('mosquito', b.x, b.y + 26); }
            }
          } else if (b.modo === 'aviso') { // treme antes de correr
            b.modoT += dt; if (b.modoT > .7) { b.modo = 'corrida'; b.modoT = 0; }
          } else if (b.modo === 'corrida') { // avança até a esquerda e volta
            b.x -= 230 * dt; if (b.x < 50) { b.modo = 'volta'; inimigo('mosquito', b.x + 30, b.y); }
          } else if (b.modo === 'volta') { b.x += 140 * dt; if (b.x >= 248) { b.modo = 'normal'; b.modoT = 0; } }
        } else if (b.tipo === 'dragao') {
          // a cabeça faz um "oito" e o corpo segue o mesmo caminho
          b.tp += dt; const P = caminhoDragao(b.tp); b.x = P.x; b.y = P.y; b.entrou = b.tp >= 0;
          if (b.tp < 0) return;
          b.modoT += dt;
          if (b.modo === 'normal') {
            if ((b.ataque -= dt * cad) <= 0) { b.ataque = b.fase2 ? .55 : .8; const a = mirar(b.x - 10, b.y); for (const d of [-.25, 0, .25]) tiroInimigo(b.x - 10, b.y, a + d, 85); }
            if (b.modoT > 3) { b.modo = 'espiral'; b.modoT = 0; som('poder'); }
          } else if (b.modo === 'espiral') {
            if ((b.ataque -= dt * cad) <= 0) { b.ataque = b.fase2 ? .07 : .1; b.espiral += .5; tiroInimigo(b.x, b.y, b.espiral, 60, 'faisca'); if (b.fase2) tiroInimigo(b.x, b.y, b.espiral + Math.PI, 60, 'faisca'); }
            if (b.modoT > 2.4) { b.modo = 'mira'; b.modoT = 0; S.laser = { y: S.nave.y, t: 0 }; som('erro'); }
          } else if (b.modo === 'mira') {
            if (!S.laser) { b.modo = 'normal'; b.modoT = 0; b.ataque = 1; }
          }
        } else if (b.tipo === 'medusa') {
          // flutua devagar, solta anéis de faíscas e sininhos de notificação que perseguem a nave por um tempinho
          b.x += (245 + Math.sin(b.t * .6) * 18 - b.x) * Math.min(1, dt * 1.2);
          b.y = 82 + Math.sin(b.t * .8) * 44;
          if (entrando) return;
          if ((b.ataque -= dt * cad) <= 0) {
            b.ataque = b.fase2 ? 1.5 : 2.2; b.espiral += .3; const n = b.fase2 ? 14 : 10;
            for (let i = 0; i < n; i++) tiroInimigo(b.x, b.y, b.espiral + i / n * Math.PI * 2, 52, 'faisca');
            som('tique');
          }
          if ((b.modoT -= dt * cad) <= 0) {
            b.modoT = b.fase2 ? .9 : 1.4;
            S.balas.push({ x: b.x - 6, y: b.y + 18, vx: -45, vy: 20, tipo: 'sino', vida: 0 });
            som('clique');
          }
        } else if (b.tipo === 'estrela') {
          // gira, atira pelas 5 pontas e de vez em quando some e reaparece em outro lugar
          b.giro = (b.giro || 0) + dt * (b.fase2 ? 1.5 : .9);
          if (b.modo === 'normal') {
            b.x += ((b.alvoX || 242) - b.x) * Math.min(1, dt * 1.6); b.y += ((b.alvoY || 90) - b.y) * Math.min(1, dt * 1.6) + Math.sin(b.t * 2) * 8 * dt;
            if (entrando) return;
            if ((b.ataque -= dt * cad) <= 0) {
              b.ataque = b.fase2 ? .6 : .95;
              for (let k = 0; k < 5; k++) { const a = b.giro + k / 5 * Math.PI * 2 - Math.PI / 2; tiroInimigo(b.x + Math.cos(a) * 20, b.y + Math.sin(a) * 20, a, 70); }
              som('tique');
            }
            if ((b.modoT += dt) > (b.fase2 ? 4.5 : 6)) { b.modo = 'some'; b.modoT = 0; som('poder'); }
          } else if (b.modo === 'some') { // pisca e sai do lugar
            if ((b.modoT += dt) > .6) {
              b.modo = 'volta'; b.modoT = 0; b.alvoX = 190 + Math.random() * 80; b.alvoY = 35 + Math.random() * 105; b.x = b.alvoX; b.y = b.alvoY;
              if (b.fase2) { inimigo('chiclete', W + 10, 40); inimigo('chiclete', W + 10, H - 50); }
            }
          } else if (b.modo === 'volta') { if ((b.modoT += dt) > .5) { b.modo = 'normal'; b.modoT = 0; b.ataque = .4; } }
        }
      }
      // estrela de 5 pontas em pixel (testa cada pixel da caixinha: fica com cara de pixel art)
      function estrelaPixel(cx, cy, R, r, giro, cor) {
        const pts = []; for (let i = 0; i < 10; i++) { const a = giro + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r : R; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
        g.fillStyle = cor;
        for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
          let dentro = false;
          for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) dentro = !dentro; }
          if (dentro) g.fillRect(x, y, 1, 1);
        }
      }
      // caminho do dragão: entra reto pela direita e depois faz um "oito"; o corpo segue o mesmo caminho, um pouco atrás no tempo
      function caminhoDragao(tt) { return tt < 0 ? { x: 264 - tt * 60, y: 88 } : { x: 222 + Math.cos(tt * .7) * 42, y: 88 + Math.sin(tt * 1.4) * 52 }; }
      function corpoDragao(b) {
        const r = [];
        for (let k = 1; k <= 8; k++) { const P = caminhoDragao(b.tp - k * .16); r.push({ x: P.x + k * 3, y: P.y, r: Math.max(4, 9 - k * .6) }); }
        return r;
      }
      function chefeDesenha(b) {
        const pisca = b.flash > 0, A = pisca ? '#fff' : COR.a, Cc = pisca ? '#fff' : COR.c, D = COR.d;
        const tremeX = b.modo === 'aviso' ? (Math.random() * 3 - 1.5) : 0;
        const x = b.x + tremeX, y = b.y;
        if (b.tipo === 'polvo') {
          for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) {
            const tx = x - 16 + i * 8 + Math.sin(b.t * 4 + i + j * .7) * j * .9 - j * 1.4, ty = y + 12 + j * 4;
            g.fillStyle = D; g.fillRect(Math.round(tx) - 3, Math.round(ty) - 3, 6, 6); g.fillStyle = Cc; g.fillRect(Math.round(tx) - 2, Math.round(ty) - 2, 4, 4);
          }
          oval(g, x, y, 23, 19, D); oval(g, x, y, 21, 17, A); oval(g, x - 7, y - 8, 5, 3, pisca ? '#fff' : COR.f);
          // janelinha pop-up na testa
          g.fillStyle = D; g.fillRect(Math.round(x) - 8, Math.round(y) - 15, 16, 8); g.fillStyle = COR.f; g.fillRect(Math.round(x) - 7, Math.round(y) - 12, 14, 4); g.fillStyle = COR.g; g.fillRect(Math.round(x) + 4, Math.round(y) - 14, 2, 1);
          const a = mirar(x, y);
          for (const ox of [-8, 6]) { oval(g, x + ox, y + 1, 5, 5, COR.f); oval(g, x + ox + Math.cos(a) * 2, y + 1 + Math.sin(a) * 2, 2, 2, COR.e); }
          g.fillStyle = COR.e; g.fillRect(Math.round(x) - 5, Math.round(y) + 9, 10, 2);
        } else if (b.tipo === 'relogio') {
          oval(g, x - 13, y - 22, 6, 5, D); oval(g, x - 13, y - 22, 4, 3, Cc); oval(g, x + 13, y - 22, 6, 5, D); oval(g, x + 13, y - 22, 4, 3, Cc);
          g.fillStyle = D; g.fillRect(Math.round(x) - 14, Math.round(y) + 20, 5, 8); g.fillRect(Math.round(x) + 9, Math.round(y) + 20, 5, 8);
          oval(g, x, y, 25, 25, D); oval(g, x, y, 22, 22, A); oval(g, x, y, 19, 19, pisca ? '#fff' : COR.b);
          for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2; g.fillStyle = D; g.fillRect(Math.round(x + Math.cos(an) * 16), Math.round(y + Math.sin(an) * 16), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
          const v = b.modo === 'normal' ? 1 : 6;
          linha(g, x, y, x + Math.cos(b.t * 3 * v) * 14, y + Math.sin(b.t * 3 * v) * 14, COR.e);
          linha(g, x, y, x + Math.cos(b.t * .5 * v) * 9, y + Math.sin(b.t * .5 * v) * 9, COR.e, 2);
          oval(g, x, y, 2, 2, COR.g);
          // sobrancelhas bravas
          linha(g, x - 11, y - 11, x - 4, y - 8, COR.e, 2); linha(g, x + 11, y - 11, x + 4, y - 8, COR.e, 2);
        } else if (b.tipo === 'dragao') {
          const corpo = corpoDragao(b);
          for (let k = corpo.length - 1; k >= 0; k--) { const s = corpo[k]; oval(g, s.x, s.y, s.r + 1, s.r + 1, D); oval(g, s.x, s.y, s.r, s.r, k % 2 ? COR.c : COR.a); g.fillStyle = D; g.fillRect(Math.round(s.x) - 1, Math.round(s.y - s.r) - 3, 3, 3); }
          // chifres, cabeça, olho e boca
          linha(g, x + 4, y - 9, x + 12, y - 17, D, 3); linha(g, x - 2, y - 9, x + 2, y - 18, D, 3);
          oval(g, x, y, 15, 12, D); oval(g, x, y, 13, 10, A); oval(g, x - 9, y + 3, 7, 5, Cc);
          oval(g, x - 2, y - 3, 3, 3, COR.f); g.fillStyle = COR.e; g.fillRect(Math.round(x) - 3, Math.round(y) - 3, 2, 2);
          g.fillStyle = COR.e; g.fillRect(Math.round(x) - 15, Math.round(y) + 4, 8, 1);
          g.fillStyle = COR.g; g.fillRect(Math.round(x) - 16, Math.round(y) + 2, 2, 2); // narina
        } else if (b.tipo === 'medusa') {
          // tentáculos ondulando, cúpula, babadinho, carinha e o selo de notificação
          for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) {
            const tx = x - 15 + i * 6 + Math.sin(b.t * 3 + i * 1.3 + j * .6) * (1 + j * .5), ty = y + 10 + j * 3;
            g.fillStyle = j % 3 === 2 ? Cc : D; g.fillRect(Math.round(tx) - 1, Math.round(ty), 2 + (j < 3 ? 1 : 0), 3);
          }
          oval(g, x, y, 23, 17, D); oval(g, x, y, 21, 15, A); oval(g, x - 8, y - 8, 6, 3, pisca ? '#fff' : COR.f);
          for (let i = -4; i <= 4; i++) { oval(g, x + i * 5, y + 13, 3, 2, D); oval(g, x + i * 5, y + 13, 2, 1, Cc); }
          g.fillStyle = COR.e; g.fillRect(Math.round(x) - 9, Math.round(y) + 1, 5, 2); g.fillRect(Math.round(x) + 4, Math.round(y) + 1, 5, 2);
          g.fillStyle = COR.h; g.fillRect(Math.round(x) - 12, Math.round(y) + 5, 3, 2); g.fillRect(Math.round(x) + 9, Math.round(y) + 5, 3, 2);
          g.fillStyle = COR.e; g.fillRect(Math.round(x) - 2, Math.round(y) + 6, 4, 1);
          const bx = Math.round(x) + 14, by = Math.round(y) - 14; oval(g, bx, by, 6, 6, D); oval(g, bx, by, 5, 5, COR.g);
          g.fillStyle = COR.f; g.fillRect(bx, by - 3, 1, 4); g.fillRect(bx, by + 2, 1, 1);
        } else if (b.tipo === 'estrela') {
          if (b.modo === 'some' && Math.floor(b.modoT * 16) % 2) return;
          if (b.modo === 'volta' && Math.floor(b.modoT * 16) % 2) return;
          const gi = b.giro || 0;
          estrelaPixel(x, y, 29, 13, gi, D); estrelaPixel(x, y, 26, 11, gi, A); estrelaPixel(x, y, 16, 7, gi, pisca ? '#fff' : COR.b);
          oval(g, x - 5, y - 2, 2, 3, COR.e); oval(g, x + 5, y - 2, 2, 3, COR.e);
          g.fillStyle = COR.f; g.fillRect(Math.round(x) - 6, Math.round(y) - 4, 1, 1); g.fillRect(Math.round(x) + 4, Math.round(y) - 4, 1, 1);
          linha(g, x - 4, y + 5, x - 1, y + 7, COR.e); linha(g, x + 1, y + 7, x + 4, y + 5, COR.e);
          g.fillStyle = COR.g; g.fillRect(Math.round(x) - 9, Math.round(y) + 3, 2, 1); g.fillRect(Math.round(x) + 7, Math.round(y) + 3, 2, 1);
        }
      }

      // ---------- passo do jogo ----------
      function atingiu(ax, ay, aw, ah, bx, by, bw, bh) { return Math.abs(ax - bx) * 2 < aw + bw && Math.abs(ay - by) * 2 < ah + bh; }
      function danoNave() {
        const n = S.nave; if (n.invul > 0 || n.escudo > 0) return;
        S.vidas--; n.invul = 2.2; n.laco = 0; S.tremor = .35; explosao(n.x, n.y, 16, ['a', 'f', 'd']); hud();
        som(S.vidas > 0 ? 'explosao' : 'vida');
        if (S.vidas <= 0) terminar(false);
      }
      function passo(dt) {
        S.t += dt; S.tf += dt; S.rolagem += dt * (40 + S.fase * 3); S.tremor = Math.max(0, S.tremor - dt);
        const n = S.nave;
        // movimento
        let mx = 0, my = 0;
        if (teclas.has('ArrowLeft') || teclas.has('a')) mx--; if (teclas.has('ArrowRight') || teclas.has('d')) mx++;
        if (teclas.has('ArrowUp') || teclas.has('w')) my--; if (teclas.has('ArrowDown') || teclas.has('s')) my++;
        const vel = 118; if (mx && my) { mx *= .71; my *= .71; }
        n.x += mx * vel * dt; n.y += my * vel * dt;
        if (dedo) { n.x += (dedo.alvoX - n.x) * Math.min(1, dt * 14); n.y += (dedo.alvoY - n.y) * Math.min(1, dt * 14); }
        n.x = Math.max(10, Math.min(W - 60, n.x)); n.y = Math.max(8, Math.min(H - 10, n.y));
        n.invul = Math.max(0, n.invul - dt); n.laco = Math.max(0, n.laco - dt); n.escudo = Math.max(0, n.escudo - dt); n.recarga -= dt;
        if ((teclas.has(' ') || dedo) && n.recarga <= 0) {
          n.recarga = .17; S.tiros.push({ x: n.x + 8, y: n.y, vx: 260, vy: 0 });
          if (n.laco > 0) { S.tiros.push({ x: n.x + 6, y: n.y - 2, vx: 250, vy: -60 }, { x: n.x + 6, y: n.y + 2, vx: 250, vy: 60 }); }
          som('clique');
        }
        // fases: ondas → alerta → chefão → próxima fase
        if (S.etapa === 'ondas') {
          if ((S.proxOnda -= dt) <= 0) { onda(); S.proxOnda = S.d.espera + Math.random() * .6; }
          if (S.tf > DURACAO_ONDAS) { S.etapa = 'alerta'; S.alerta = 2.6; som('erro'); faixa(`⚠ Chefão: ${FASES[S.fase].nomeChefe}`, 2.6); }
        } else if (S.etapa === 'alerta') {
          if ((S.alerta -= dt) <= 0) { S.etapa = 'chefe'; novoChefe(); }
        } else if (S.etapa === 'chefe' && S.chefe) {
          chefeAtualiza(S.chefe, dt);
          // da 2ª volta em diante, o chefão chega com inimigos de escolta
          const volta = FASES[S.fase].volta;
          if (volta && S.chefe.entrou && (S.proxOnda -= dt) <= 0) { onda(); S.proxOnda = 9 - volta * 1.5; }
        } else if (S.etapa === 'transicao') {
          if ((S.alerta -= dt) <= 0) {
            if (S.fase >= FASES.length - 1) return terminar(true);
            S.fase++; S.d = dificuldade(S.fase); S.tf = 0; S.etapa = 'ondas'; S.proxOnda = 1.5;
            // a cada 5 fases vencidas, uma vida de presente (até 5)
            if (S.fase % 5 === 0 && S.vidas < 5) { S.vidas++; setTimeout(() => S && faixa('+1 vida de presente ♥', 1.6), 2500); }
            hud(); som('fase'); faixa(`Fase ${S.fase + 1} · ${FASES[S.fase].nome}`);
          }
        }
        // laser do dragão: aviso piscando e depois o raio
        if (S.laser) {
          S.laser.t += dt;
          if (S.laser.t > .85 && S.laser.t < 1.35 && Math.abs(n.y - S.laser.y) < 6) danoNave();
          if (S.laser.t > 1.35) S.laser = null;
        }
        // tiros da nave
        for (const t of S.tiros) { t.x += t.vx * dt; t.y += t.vy * dt; }
        S.tiros = S.tiros.filter(t => t.x < W + 8 && t.y > -6 && t.y < H + 6 && !t.morto);
        // inimigos
        for (const e of S.inimigos) {
          e.t += dt; e.flash = Math.max(0, e.flash - dt);
          if (e.tipo === 'chiclete') { e.x -= 42 * S.d.vel * dt; e.y = e.y0 + Math.sin(e.t * 3) * 16; }
          else if (e.tipo === 'mosquito') { e.x -= 78 * S.d.vel * dt; e.y += e.vy * dt; if (Math.abs(e.y - e.y0) > 22 || e.y < 8 || e.y > H - 24) { e.vy *= -1; e.y += e.vy * dt * 2; } }
          else if (e.tipo === 'asteroide') { e.x -= 34 * S.d.vel * dt; e.y += Math.sin(e.t) * 6 * dt; }
          else if (e.tipo === 'olho') {
            e.x -= (e.x > W - 70 ? 40 : 14) * dt; e.y = e.y0 + Math.sin(e.t * 1.2) * 10;
            if (e.x < W - 6 && (e.carga -= dt) <= 0) { e.carga = S.d.olho; tiroInimigo(e.x - 6, e.y, mirar(e.x - 6, e.y), 80); }
          }
          const s = IMG[e.tipo];
          if (atingiu(n.x, n.y, 11, 6, e.x, e.y, s.w - 2, s.h - 2)) { danoNave(); e.hp = 0; e.semPontos = true; }
          for (const t of S.tiros) if (!t.morto && e.hp > 0 && atingiu(t.x, t.y, 6, 3, e.x, e.y, s.w, s.h)) { t.morto = true; e.hp--; e.flash = .08; if (e.hp > 0) som('encaixe'); }
          if (e.hp <= 0 && !e.morto) {
            e.morto = true; explosao(e.x, e.y, 9);
            if (!e.semPontos) { S.pontos += PONTOS[e.tipo]; som('comer'); soltarItem(e.x, e.y); }
          }
        }
        S.inimigos = S.inimigos.filter(e => !e.morto && e.x > -20);
        // chefão: dano e colisão
        const b = S.chefe;
        if (b && S.etapa === 'chefe') {
          const [cw, ch] = CAIXA[b.tipo];
          if (!(b.tipo === 'estrela' && b.modo !== 'normal') && atingiu(n.x, n.y, 11, 6, b.x, b.y, cw * 2, ch * 2)) danoNave();
          if (b.tipo === 'dragao') for (const s of corpoDragao(b)) {
            if (atingiu(n.x, n.y, 11, 6, s.x, s.y, s.r * 2, s.r * 2)) danoNave();
            for (const t of S.tiros) if (!t.morto && atingiu(t.x, t.y, 6, 3, s.x, s.y, s.r * 2, s.r * 2)) { t.morto = true; S.part.push({ x: t.x, y: t.y, vx: -20, vy: 0, vida: .15, cor: COR.f, s: 2 }); }
          }
          if (b.x < W - 10 && !(b.tipo === 'estrela' && b.modo !== 'normal')) for (const t of S.tiros) if (!t.morto && atingiu(t.x, t.y, 6, 3, b.x, b.y, cw * 2, ch * 2)) {
            t.morto = true; b.hp--; b.flash = .06; S.pontos += 2;
            if (b.hp % 6 === 0) som('encaixe');
            if (b.hp <= 0) {
              for (let i = 0; i < 5; i++) setTimeout(() => S && explosao(b.x + Math.random() * 30 - 15, b.y + Math.random() * 30 - 15, 18), i * 140);
              S.pontos += 500 * (S.fase + 1) + S.vidas * 100; S.chefe = null; S.balas = []; S.laser = null; S.tremor = .6;
              S.etapa = 'transicao'; S.alerta = 3.2; som('explosao'); setTimeout(() => estado === 'jogando' && som('fase'), 700);
              faixa(S.fase >= FASES.length - 1 ? 'Fase 20 vencida! Você zerou!' : `Fase ${S.fase + 1} completa! +${500 * (S.fase + 1) + S.vidas * 100}`, 3);
              break;
            }
          }
        }
        // tiros dos inimigos
        for (const t of S.balas) if (t.tipo === 'sino' && (t.vida += dt) < 1.8) { // sininho persegue a nave só por um tempinho
          const a = mirar(t.x, t.y), v = 50; t.vx += (Math.cos(a) * v - t.vx) * Math.min(1, dt * 1.6); t.vy += (Math.sin(a) * v - t.vy) * Math.min(1, dt * 1.6);
        }
        for (const t of S.balas) { t.x += t.vx * dt; t.y += t.vy * dt; if (atingiu(n.x, n.y, 9, 5, t.x, t.y, t.tipo === 'popup' ? 6 : 4, t.tipo === 'popup' ? 5 : 4)) { t.morto = true; danoNave(); } }
        S.balas = S.balas.filter(t => !t.morto && t.x > -10 && t.x < W + 10 && t.y > -10 && t.y < H + 10);
        // itens
        for (const it of S.itens) {
          it.t += dt; it.x -= 28 * dt; it.y += Math.sin(it.t * 3) * 10 * dt;
          if (atingiu(n.x, n.y, 14, 10, it.x, it.y, 9, 8)) {
            it.pego = true; som('poder');
            if (it.tipo === 'vida') { S.vidas = Math.min(5, S.vidas + 1); faixa('+1 vida ♥', 1.2); }
            else if (it.tipo === 'laco') { n.laco = 12; faixa('Laço triplo!', 1.2); }
            else { n.escudo = 8; faixa('Escudo de manteiga!', 1.2); }
            hud();
          }
        }
        S.itens = S.itens.filter(it => !it.pego && it.x > -10);
        for (const p of S.part) { p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt; }
        S.part = S.part.filter(p => p.vida > 0);
        $p.textContent = S.pontos;
      }

      // ---------- desenho ----------
      function desenharFundo(f, t) {
        const F = FASES[f], gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, F.ceu[0]); gr.addColorStop(1, F.ceu[1]);
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        // planetinha manteiga ao fundo
        const px = W - ((t * 4) % (W + 120)) + 60; oval(g, px, 42, 16, 16, '#FFD6EC'); oval(g, px, 42, 14, 14, COR.b); oval(g, px - 4, 37, 4, 3, COR.f); g.fillStyle = COR.c; g.fillRect(Math.round(px) - 24, 43, 49, 2);
        for (const s of estrelas) {
          const x = ((s.x - t * s.v) % W + W) % W;
          g.fillStyle = s.s > 1 ? COR.a : COR.h; g.fillRect(Math.round(x), Math.round(s.y), s.s, s.s);
          if (s.s > 1 && Math.floor(t * 3 + s.y) % 5 === 0) { g.fillRect(Math.round(x) - 1, Math.round(s.y) + .5, 4, 1); }
        }
        const off = t * (40 + f * 3);
        for (const [cor, alt, k, vel] of [[F.morro2, 22, .03, .5], [F.morro, 12, .06, 1]]) {
          g.fillStyle = cor;
          for (let x = 0; x < W; x += 2) { const h = alt + Math.sin((x + off * vel) * k) * 5 + Math.sin((x + off * vel) * k * .37) * 6; g.fillRect(x, Math.round(H - h), 2, Math.ceil(h)); }
        }
      }
      function desenhar(tReal) {
        const t = S ? S.t : tReal / 1000, f = S ? S.fase : 0;
        g.save();
        if (S?.tremor) g.translate(Math.round(Math.random() * 4 - 2), Math.round(Math.random() * 4 - 2));
        desenharFundo(f, t);
        if (!S) { spr(g, 'nave', 60, H / 2 + Math.sin(t * 2) * 4); g.restore(); return; }
        const n = S.nave;
        for (const it of S.itens) { if (Math.floor(it.t * 6) % 2) oval(g, it.x, it.y, 7, 6, '#FFFFFF55'); spr(g, it.tipo, it.x, it.y); }
        for (const e of S.inimigos) spr(g, e.tipo, e.x, e.y, e.flash > 0);
        if (S.chefe) chefeDesenha(S.chefe);
        if (S.laser) {
          const L = S.laser;
          if (L.t < .85) { if (Math.floor(L.t * 12) % 2) { g.fillStyle = COR.f; g.fillRect(0, Math.round(L.y), W, 1); } }
          else { g.fillStyle = COR.d; g.fillRect(0, Math.round(L.y) - 5, W, 11); g.fillStyle = COR.a; g.fillRect(0, Math.round(L.y) - 3, W, 7); g.fillStyle = COR.f; g.fillRect(0, Math.round(L.y) - 1, W, 3); }
        }
        // nave (pisca quando acabou de levar dano) com fogo do motor
        if (estado !== 'fim' && !(n.invul > 0 && Math.floor(n.invul * 12) % 2)) {
          const fogo = 3 + (Math.floor(t * 20) % 3);
          g.fillStyle = COR.g; g.fillRect(Math.round(n.x) - 8 - fogo, Math.round(n.y) - 2, fogo, 5); g.fillStyle = COR.f; g.fillRect(Math.round(n.x) - 8 - Math.ceil(fogo / 2), Math.round(n.y) - 1, Math.ceil(fogo / 2), 3);
          spr(g, 'nave', n.x, n.y);
          if (n.escudo > 0 && (n.escudo > 2 || Math.floor(t * 8) % 2)) { g.strokeStyle = COR.a; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(n.x) + .5, Math.round(n.y) + .5, 12, 9, 0, 0, Math.PI * 2); g.stroke(); }
        }
        for (const tr of S.tiros) { g.fillStyle = COR.d; g.fillRect(Math.round(tr.x) - 3, Math.round(tr.y) - 1, 7, 3); g.fillStyle = COR.a; g.fillRect(Math.round(tr.x) - 2, Math.round(tr.y), 6, 1); }
        for (const b of S.balas) {
          const x = Math.round(b.x), y = Math.round(b.y);
          if (b.tipo === 'popup') { g.fillStyle = COR.d; g.fillRect(x - 4, y - 3, 8, 7); g.fillStyle = COR.f; g.fillRect(x - 3, y - 1, 6, 4); g.fillStyle = COR.g; g.fillRect(x + 1, y - 3, 2, 1); }
          else if (b.tipo === 'sino') { g.fillStyle = COR.d; g.fillRect(x - 3, y - 2, 6, 5); g.fillRect(x - 1, y - 3, 2, 1); g.fillStyle = COR.a; g.fillRect(x - 2, y - 1, 4, 3); g.fillStyle = COR.e; g.fillRect(x, y + 3, 1, 1); }
          else if (b.tipo === 'faisca') { g.fillStyle = COR.e; g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle = COR.a; g.fillRect(x - 1, y - 1, 2, 2); }
          else { g.fillStyle = COR.e; g.fillRect(x - 2, y - 1, 4, 3); g.fillRect(x - 1, y - 2, 2, 5); g.fillStyle = COR.a; g.fillRect(x - 1, y - 1, 2, 2); }
        }
        for (const p of S.part) { g.fillStyle = p.cor; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
        // barra de vida do chefão
        if (S.chefe && S.chefe.x < W) {
          const b = S.chefe, larg = 150, x0 = (W - larg) / 2;
          g.fillStyle = COR.e; g.fillRect(x0 - 1, 5, larg + 2, 6); g.fillStyle = COR.h; g.fillRect(x0, 6, larg, 4);
          g.fillStyle = COR.a; g.fillRect(x0, 6, Math.ceil(larg * b.hp / b.max), 4);
        }
        // faixa de mensagens (fase, chefão, itens)
        if (faixaTxt && S.t < faixaAte) {
          g.font = '8px "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
          const tw = g.measureText(faixaTxt).width + 16, y = S.chefe ? 22 : 16;
          g.fillStyle = '#6E1A63cc'; g.fillRect(Math.round((W - tw) / 2), y - 6, Math.round(tw), 12);
          g.fillStyle = COR.a; g.fillText(faixaTxt, W / 2, y + .5);
        }
        g.restore();
      }
      function loop(tReal) {
        if (!cv.isConnected) return desligar();
        const dt = Math.min(.05, (tReal - (ultT || tReal)) / 1000); ultT = tReal;
        if (estado === 'jogando' && !w.hidden) passo(dt);
        else if (S && (estado === 'fim' || estado === 'vitoria')) { for (const p of S.part) { p.x += p.vx * dt; p.y += p.vy * dt; p.vida -= dt; } S.part = S.part.filter(p => p.vida > 0); S.t += dt * .3; }
        desenhar(tReal);
        raf = requestAnimationFrame(loop);
      }

      // ---------- controles ----------
      const MAPA_TECLA = { ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', w: 'w', W: 'w', a: 'a', A: 'a', s: 's', S: 's', d: 'd', D: 'd', ' ': ' ' };
      function tecla(e) {
        if (!cv.isConnected) return desligar();
        if (w.hidden || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
        const k = MAPA_TECLA[e.key];
        if (e.key === 'p' || e.key === 'P') { e.preventDefault(); if (estado === 'jogando' || estado === 'pausa') pausar(); return; }
        if (estado !== 'jogando') {
          if ((e.key === ' ' || e.key === 'Enter') && (estado === 'inicio' || performance.now() > podeReiniciar)) { e.preventDefault(); if (estado === 'pausa') pausar(); else comecar(); }
          else if ((e.key === 'c' || e.key === 'C') && estado !== 'pausa' && faseSalva() > 0 && (estado === 'inicio' || performance.now() > podeReiniciar)) { e.preventDefault(); comecar(faseSalva()); }
          else if (k && estado === 'pausa') e.preventDefault();
          return;
        }
        if (k) { e.preventDefault(); teclas.add(k); }
      }
      function solta(e) { const k = MAPA_TECLA[e.key]; if (k) teclas.delete(k); }
      // celular (e mouse): arrastar na tela move a nave e ela atira sozinha
      let dedo = null;
      const ponto = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      cv.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (estado !== 'jogando') { if (estado === 'pausa') pausar(); else if (estado === 'inicio' || performance.now() > podeReiniciar) comecar(); return; }
        const [x, y] = ponto(e); cv.setPointerCapture?.(e.pointerId);
        dedo = { id: e.pointerId, x0: x, y0: y, nx: S.nave.x, ny: S.nave.y, alvoX: S.nave.x, alvoY: S.nave.y };
      });
      cv.addEventListener('pointermove', e => { if (!dedo || e.pointerId !== dedo.id) return; const [x, y] = ponto(e); dedo.alvoX = dedo.nx + (x - dedo.x0) * 1.15; dedo.alvoY = dedo.ny + (y - dedo.y0) * 1.15; });
      const larga = e => { if (dedo && e.pointerId === dedo.id) dedo = null; };
      cv.addEventListener('pointerup', larga); cv.addEventListener('pointercancel', larga);
      cv.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
      aviso.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (estado === 'pausa') return pausar();
        if (estado !== 'inicio' && performance.now() <= podeReiniciar) return;
        if (e.target.closest('[data-continuar]')) comecar(faseSalva()); else comecar();
      });
      $pausa.addEventListener('click', () => { if (estado === 'jogando' || estado === 'pausa') pausar(); else if (estado === 'inicio' || performance.now() > podeReiniciar) comecar(); });
      const vis = () => { if (document.hidden && estado === 'jogando') pausar(); };
      const perdeuFoco = () => teclas.clear();
      document.addEventListener('keydown', tecla, true);
      document.addEventListener('keyup', solta, true);
      document.addEventListener('visibilitychange', vis);
      addEventListener('blur', perdeuFoco);
      const desligar = () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', tecla, true); document.removeEventListener('keyup', solta, true); document.removeEventListener('visibilitychange', vis); removeEventListener('blur', perdeuFoco); S = null; if (parar === desligar) parar = () => {}; };
      parar = desligar;
      mostrar(`<b>🚀 Ma Ry Space</b><small>${FASES.length} fases, cada uma mais difícil · chefões: ${Object.values(CHEFES).join(', ')} (e eles voltam mais fortes)</small><small>Quem passar da fase ${FASES.length} zera o jogo!</small><small>Espaço, Enter ou toque para decolar</small>${botaoContinuar()}`);
      $v.textContent = '♥♥♥';
      raf = requestAnimationFrame(loop);
    },
  };
})();
