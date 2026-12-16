// Pinball da Ma Ry: fliperama próprio da MA RY, com 5 mesas cor-de-rosa, missões e títulos.
// Computador: ← ou Z (palheta esquerda), → ou M (palheta direita), segure ↓ ou Espaço para lançar, ↑ ou N empurra a mesa.
// Celular: toque na metade esquerda ou direita da mesa para as palhetas; botões "Lançar" (segure) e "Empurrar".
(function () {
  if (typeof document !== 'undefined' && document.querySelector && !document.querySelector('link[href^="/assets/apps/pinball.css"]') && document.createElement) {
    const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/pinball.css?v=1'; document.head?.append(L);
  }

  // ================= MOTOR (sem tela: também roda nos testes) =================
  const W = 400, H = 600, R = 9;                       // mesa lógica (mesma proporção das artes 1024×1536)
  const K = W / 1024;                                  // as medidas das mesas abaixo estão em pixels da arte                       // mesa lógica e raio da bola
  const TITULOS = ['Estagiária do Caos', 'Social Media', 'Estrategista', 'Diretora Criativa', 'CEO do Caos'];

  // Paredes de cada mesa (medidas na arte; k converte para a mesa lógica)
  const k = p => [p[0] * K, p[1] * K];
  function paredesDe(G) {
    const s = [];
    const linha = (pts, extra = {}) => { for (let i = 1; i < pts.length; i++) s.push({ a: k(pts[i - 1]), b: k(pts[i]), e: .45, ...extra }); };
    linha(G.borda);                                                        // borda de fora
    linha([[G.canaleta[0], G.canaleta[2]], [G.canaleta[0], G.canaleta[3]]]); // parede da canaleta de lançamento
    linha([[G.canaleta[0], G.canaleta[2]], [G.canaleta[1], G.canaleta[2]]], { e: .1 }); // fundo da canaleta
    G.rampinhas.forEach((r, i) => linha([...r.slice(0, -1), [G.palhetas[i][0][0], G.palhetas[i][0][1] - 17]])); // rampinhas terminam no eixo da palheta (sem buraquinho)
    for (const [A, B, C] of G.estilingues) { linha([A, B, C]); s.push({ a: k(A), b: k(C), e: .4, chute: 520, estilingue: true, tri: [k(A), k(B), k(C)] }); }
    for (const p of G.extras || []) linha(p);
    return s;
  }

  // As 5 mesas (artes da MA RY). Todas rosa; a dificuldade sobe da 1 para a 5 (gravidade, força dos bumpers e tempo de "bola salva").
  // canaleta: [x da parede, x da borda, y do fundo, y do topo]; palhetas: [eixo, ponta]; alvos: grupos [pontos, direção]
  const MESAS = [
    { id: 'arcade', nome: 'Mary Arcade 2000', desc: 'A mesa de aquecimento', grav: 880, salva: 9, chuteBumper: 600, cores: { fundo: ['#ffd1f0', '#e0359f'], texto: '#ffffff' },
      missoes: [['bumper', 12, 'Acerte as estrelas 12 vezes'], ['luzes', 1, 'Acenda as 5 luzes'], ['alvos', 1, 'Derrube um grupo de alvos'], ['rampa', 1, 'Suba a rampa verde']],
      geo: { borda: [[40, 1190], [40, 260], [95, 125], [210, 48], [830, 48], [955, 112], [1005, 235], [1005, 1500]], canaleta: [915, 1005, 1450, 860],
        rampinhas: [[[40, 1190], [240, 1292]], [[915, 1200], [770, 1292]]], estilingues: [[[150, 990], [165, 1150], [320, 1195]], [[865, 990], [850, 1150], [695, 1195]]],
        palhetas: [[[250, 1262], [405, 1338]], [[765, 1262], [605, 1338]]], bumpers: [[520, 180, 58], [385, 255, 55], [665, 255, 55]],
        alvos: [[[[250, 415], [322, 405]], [1, 0]], [[[735, 397], [797, 410]], [1, 0]], [[[875, 698], [875, 766], [875, 832]], [0, 1]]],
        luzes: [[440, 398], [520, 440], [520, 480], [605, 398], [520, 520]], rampa: { x: 830, y: 445, sai: [700, 760], vel: [-120, 200] }, spin: [250, 580] } },
    { id: 'arraso', nome: 'O Livro do Arraso', desc: 'Fofoca, caneta rosa e alvo certo', grav: 940, salva: 7, chuteBumper: 650, cores: { fundo: ['#ffc2dd', '#d6246f'], texto: '#ffffff' },
      missoes: [['alvos', 2, 'Derrube 2 grupos de alvos'], ['bumper', 18, 'Acerte as estrelas 18 vezes'], ['rampa', 2, 'Suba a rampa da direita 2 vezes'], ['luzes', 2, 'Acenda as 5 luzes 2 vezes']],
      geo: { borda: [[40, 1250], [40, 600], [62, 300], [150, 150], [350, 62], [800, 62], [950, 150], [1000, 300], [1000, 1450]], canaleta: [905, 1000, 1440, 700],
        rampinhas: [[[40, 1250], [175, 1302]], [[905, 1250], [770, 1302]]], estilingues: [[[150, 975], [132, 1170], [270, 1208]], [[795, 975], [810, 1172], [680, 1210]]],
        palhetas: [[[180, 1292], [372, 1400]], [[765, 1292], [572, 1400]]], bumpers: [[420, 225, 55], [600, 225, 55], [510, 320, 55]],
        alvos: [[[[225, 465], [280, 465], [335, 465]], [1, 0]], [[[655, 565], [705, 565], [760, 565]], [1, 0]]],
        luzes: [[300, 1065], [375, 1022], [465, 1003], [553, 1022], [625, 1065]], rampa: { x: 632, y: 470, sai: [700, 820], vel: [-100, 200] }, spin: [510, 500] } },
    { id: 'city', nome: 'The Mary City', desc: 'Um passeio pela cidade rosa', grav: 990, salva: 6, chuteBumper: 680, cores: { fundo: ['#e8a6f0', '#8f1a8c'], texto: '#ffffff' },
      missoes: [['rampa', 2, 'Pegue a avenida da direita 2 vezes'], ['bumper', 22, 'Acerte as estrelas 22 vezes'], ['alvos', 2, 'Derrube 2 grupos de alvos'], ['luzes', 2, 'Acenda as 5 luzes 2 vezes']],
      geo: { borda: [[40, 1210], [40, 450], [80, 250], [180, 130], [400, 72], [700, 72], [880, 150], [990, 320], [1000, 1500]], canaleta: [925, 1000, 1480, 950],
        rampinhas: [[[40, 1210], [252, 1288]], [[925, 1210], [788, 1288]]], estilingues: [[[230, 1040], [240, 1185], [330, 1180]], [[790, 1040], [780, 1185], [690, 1180]]],
        palhetas: [[[255, 1272], [412, 1352]], [[785, 1272], [612, 1352]]], bumpers: [[515, 275, 55], [400, 350, 52], [630, 350, 52]],
        alvos: [[[[310, 975], [690, 975]], [1, 0]], [[[365, 1112], [645, 1112]], [1, 0]]],
        luzes: [[515, 385], [515, 955], [515, 1015], [400, 545], [630, 545]], rampa: { x: 820, y: 980, sai: [430, 160], vel: [-170, 120] }, spin: [515, 700] } },
    { id: 'lab', nome: 'Laboratório do Caos', desc: 'Transforme caos em solução', grav: 1040, salva: 5, chuteBumper: 720, cores: { fundo: ['#d7a0c8', '#6e1d5c'], texto: '#ffffff' },
      missoes: [['bumper', 26, 'Acerte os botões 26 vezes'], ['alvos', 3, 'Derrube 3 grupos de alvos'], ['rampa', 3, 'Leve 3 soluções pela rampa rosa'], ['luzes', 3, 'Acenda as 5 luzes 3 vezes']],
      geo: { borda: [[40, 1180], [40, 600], [62, 300], [150, 142], [380, 62], [650, 62], [880, 150], [990, 350], [1000, 1450]], canaleta: [915, 1000, 1430, 820],
        rampinhas: [[[40, 1180], [212, 1282]], [[915, 1180], [803, 1282]]], estilingues: [[[160, 890], [150, 1110], [320, 1128]], [[820, 960], [810, 1150], [655, 1150]]],
        palhetas: [[[215, 1272], [397, 1342]], [[800, 1272], [612, 1342]]], bumpers: [[515, 320, 50], [400, 385, 48], [635, 385, 48], [515, 770, 95]],
        alvos: [[[[150, 675], [195, 660], [240, 646]], [.95, -.3]], [[[300, 520], [720, 520]], [0, 1]]],
        luzes: [[300, 905], [410, 975], [515, 560], [620, 975], [730, 905]], rampa: { x: 782, y: 800, sai: [420, 200], vel: [-170, 120] }, spin: [510, 1035] } },
    { id: 'popart', nome: 'Mary Pop Art', desc: 'A mesa das profissionais', grav: 1100, salva: 3, chuteBumper: 780, cores: { fundo: ['#ff8cc6', '#c8106f'], texto: '#ffffff' },
      missoes: [['bumper', 30, 'POW! Acerte as estrelas 30 vezes'], ['luzes', 3, 'Acenda as 5 luzes 3 vezes'], ['alvos', 4, 'Derrube 4 grupos de alvos'], ['rampa', 4, 'Suba a rampa azul 4 vezes']],
      geo: { borda: [[30, 1150], [30, 300], [80, 130], [250, 42], [800, 42], [960, 150], [1000, 300], [1000, 1500]], canaleta: [915, 1000, 1480, 780],
        rampinhas: [[[30, 1150], [192, 1282]], [[915, 1150], [818, 1282]]], estilingues: [[[245, 1000], [242, 1190], [355, 1205]], [[700, 1000], [705, 1190], [592, 1205]]],
        palhetas: [[[195, 1277], [372, 1362]], [[815, 1277], [632, 1362]]], bumpers: [[510, 330, 55], [360, 405, 55], [650, 405, 55], [510, 1110, 50]],
        alvos: [[[[245, 712], [270, 782]], [.33, .94]], [[[765, 752], [745, 822]], [-.33, .94]], [[[440, 570], [510, 570], [580, 570]], [1, 0]]],
        luzes: [[510, 495], [510, 880], [510, 930], [510, 975], [835, 495]], rampa: { x: 770, y: 470, sai: [660, 700], vel: [-100, 200] }, spin: [215, 860] } },
  ];
  // a parte de cada mesa que a física usa, já convertida
  function pecas(M) {
    const G = M.geo, [cx0, cx1, cy0, cy1] = G.canaleta;
    return {
      bumpers: G.bumpers.map(([x, y, r]) => ({ x: x * K, y: y * K, r: r * K * .82, brilho: 0 })),
      alvos: G.alvos.flatMap(([pts, [dx, dy]], g) => pts.map(p => { const [x, y] = k(p), n = Math.hypot(dx, dy), m = 11; return { a: [x - dx / n * m, y - dy / n * m], b: [x + dx / n * m, y + dy / n * m], e: .3, alvo: true, ativo: true, g }; })),
      luzes: G.luzes.map(p => { const [x, y] = k(p); return { x, y, acesa: false, dentro: false }; }),
      buraco: { x: G.rampa.x * K, y: G.rampa.y * K, sai: k(G.rampa.sai), vel: G.rampa.vel, preso: 0, espera: 0 },
      spin: { x: G.spin[0] * K, y: G.spin[1] * K, dentro: false, giro: 0 },
      canaleta: { parede: cx0 * K, x: (cx0 + cx1) / 2 * K, chao: cy0 * K - R, topo: cy1 * K },
      flips: G.palhetas.map(([p, t], i) => { const P0 = k(p), T0 = k(t), ang = Math.atan2(T0[1] - P0[1], T0[0] - P0[0]), lado = i ? 1 : -1;
        return { p: P0, L: Math.hypot(T0[0] - P0[0], T0[1] - P0[1]), lado, desc: ang, sobe: ang + lado * .65, ang, w: 0, apertada: false }; }),
    };
  }

  function criarMundo(mesaIdx) {
    const M = MESAS[mesaIdx];
    const paredes = paredesDe(M.geo), P = pecas(M);
    return {
      M, paredes, ...P,
      bola: { x: P.canaleta.x, y: P.canaleta.chao, vx: 0, vy: 0, naCanaleta: true },
      forca: 0, carregando: false,
      pontos: 0, mult: 1, bolas: 3, titulo: 0, tempoBola: 0, salvaUsada: false,
      contas: { bumper: 0, alvos: 0, luzes: 0, rampa: 0 }, missao: 0,
      empurroes: [], tilt: false, fim: false, eventos: [],
    };
  }

  const pontoMaisPerto = (px, py, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    let t = L2 ? ((px - a[0]) * dx + (py - a[1]) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
    return [a[0] + t * dx, a[1] + t * dy];
  };

  function marcar(m, tipo, pts) {
    m.pontos += pts * m.mult; m.eventos.push(tipo);
    const missao = m.M.missoes[m.missao];
    if (!missao) return;
    if (tipo in m.contas) m.contas[tipo]++;
    if (missao[0] === tipo && m.contas[tipo] >= missao[1]) {
      m.missao++; m.titulo = Math.min(TITULOS.length - 1, m.titulo + 1); m.pontos += 5000 * m.mult; m.eventos.push('missao');
      for (const k in m.contas) m.contas[k] = 0;
      if (m.missao >= m.M.missoes.length) { m.bolas++; m.eventos.push('todas'); }
    }
  }

  // Colisão bola × segmento (parede, estilingue ou alvo). Devolve true se bateu.
  function bateSegmento(bola, s, raio = R) {
    const [cx, cy] = pontoMaisPerto(bola.x, bola.y, s.a, s.b);
    let nx = bola.x - cx, ny = bola.y - cy; const d = Math.hypot(nx, ny);
    if (d >= raio || d === 0) return false;
    nx /= d; ny /= d;
    bola.x = cx + nx * raio; bola.y = cy + ny * raio;
    const vn = bola.vx * nx + bola.vy * ny;
    if (vn < 0) {
      bola.vx -= (1 + s.e) * vn * nx; bola.vy -= (1 + s.e) * vn * ny;
      if (s.chute && vn < -60) { bola.vx += nx * s.chute; bola.vy += ny * s.chute; return 'chute'; }
      return vn < -40 ? 'forte' : true;
    }
    return false;
  }

  function dentroTri(b, [A, B, C]) {
    const l = (P, Q) => (Q[0] - P[0]) * (b.y - P[1]) - (Q[1] - P[1]) * (b.x - P[0]);
    const d1 = l(A, B), d2 = l(B, C), d3 = l(C, A);
    return (d1 > 0 && d2 > 0 && d3 > 0) || (d1 < 0 && d2 < 0 && d3 < 0);
  }

  function bateFlipper(bola, f) {
    const tip = [f.p[0] + f.L * Math.cos(f.ang), f.p[1] + f.L * Math.sin(f.ang)];
    const [cx, cy] = pontoMaisPerto(bola.x, bola.y, f.p, tip);
    const raio = R + 6;
    let nx = bola.x - cx, ny = bola.y - cy; const d = Math.hypot(nx, ny);
    if (d >= raio || d === 0) return;
    nx /= d; ny /= d;
    bola.x = cx + nx * raio; bola.y = cy + ny * raio;
    const sx = -f.w * (cy - f.p[1]), sy = f.w * (cx - f.p[0]);   // velocidade da superfície da palheta
    const rvx = bola.vx - sx, rvy = bola.vy - sy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { bola.vx -= 1.3 * vn * nx; bola.vy -= 1.3 * vn * ny; }
  }

  // Um passinho de física (dt em segundos, bem pequeno).
  function passo(m, dt) {
    const b = m.bola, M = m.M;
    // palhetas
    for (const f of m.flips) {
      const alvo = f.apertada && !m.tilt ? f.sobe : f.desc;
      const vel = f.apertada && !m.tilt ? 22 : 12;
      const dif = alvo - f.ang, mov = Math.sign(dif) * Math.min(Math.abs(dif), vel * dt);
      f.w = mov / dt; f.ang += mov;
    }
    if (m.fim) return;
    // canaleta de lançamento
    if (m.carregando) m.forca = Math.min(1, m.forca + dt * 1.1);
    if (b.naCanaleta) { b.x = m.canaleta.x; b.y = m.canaleta.chao - m.forca * 14; b.vx = b.vy = 0; return; }
    // bola dentro do tubo da rampa: some por um instante e sai do outro lado
    if (m.buraco.preso > 0) {
      m.buraco.preso -= dt; b.vx = b.vy = 0;
      if (m.buraco.preso <= 0) { [b.x, b.y] = M_RAMPA_SAI(m); [b.vx, b.vy] = m.buraco.vel; m.buraco.espera = 1.5; }
      return;
    }
    m.tempoBola += dt;
    // bola fraca que voltou para a canaleta: fica pronta para lançar de novo
    if (b.x > m.canaleta.parede && b.y > m.canaleta.chao - 30 && Math.abs(b.vy) < 40) { Object.assign(b, { x: m.canaleta.x, y: m.canaleta.chao, vx: 0, vy: 0, naCanaleta: true }); return; }
    // bola parada num cantinho por muito tempo: a mesa dá uma chacoalhada
    // (conta como parada se ficou num raio de 6 px, mesmo tremendo; palheta segurando a bola não conta)
    if (!m.ref || Math.hypot(b.x - m.ref[0], b.y - m.ref[1]) > 6 || m.flips.some(f => f.apertada)) { m.ref = [b.x, b.y]; m.parada = 0; }
    else if ((m.parada += dt) > 2.5) { m.parada = 0; b.vy -= 320; b.vx += b.x < 200 ? 140 : -140; }
    b.vy += M.grav * dt;
    const v = Math.hypot(b.vx, b.vy); if (v > 1900) { b.vx *= 1900 / v; b.vy *= 1900 / v; }
    b.x += b.vx * dt; b.y += b.vy * dt;

    for (const s of m.paredes) { const r = bateSegmento(b, s); if (r === 'chute') marcar(m, 'estilingue', 10); }
    for (const s of m.alvos) if (s.ativo && bateSegmento(b, s)) {
      s.ativo = false; marcar(m, 'alvo', 250);
      const grupo = m.alvos.filter(a => a.g === s.g);
      if (grupo.every(a => !a.ativo)) { marcar(m, 'alvos', 1500); for (const a of grupo) a.ativo = true; }
    }
    for (const k of m.bumpers) {
      let nx = b.x - k.x, ny = b.y - k.y; const d = Math.hypot(nx, ny);
      if (d < k.r + R && d > 0) {
        nx /= d; ny /= d; b.x = k.x + nx * (k.r + R); b.y = k.y + ny * (k.r + R);
        const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= vn * nx; b.vy -= vn * ny; }
        b.vx += nx * M.chuteBumper; b.vy += ny * M.chuteBumper; k.brilho = .18; marcar(m, 'bumper', 100);
      }
    }
    for (const f of m.flips) bateFlipper(b, f);
    for (const s of m.paredes) bateSegmento(b, s);                     // a parede sempre ganha da palheta
    for (const s of m.paredes) if (s.tri && dentroTri(b, s.tri)) {    // nunca fica presa dentro de um estilingue
      const [A, , C] = s.tri, nx = C[1] - A[1], ny = A[0] - C[0], n = Math.hypot(nx, ny), cx = (A[0] + C[0]) / 2, cy = (A[1] + C[1]) / 2;
      const sgn = (s.tri[1][0] - cx) * nx + (s.tri[1][1] - cy) * ny > 0 ? -1 : 1;
      b.x = cx + sgn * nx / n * (R + 2); b.y = cy + sgn * ny / n * (R + 2); b.vx = sgn * nx / n * 300; b.vy = sgn * ny / n * 300;
    }
    // luzes do topo (só sensores)
    for (const l of m.luzes) {
      const dentro = Math.hypot(b.x - l.x, b.y - l.y) < 14;
      if (dentro && !l.dentro && !l.acesa) { l.acesa = true; marcar(m, 'luz', 50);
        if (m.luzes.every(x => x.acesa)) { for (const x of m.luzes) x.acesa = false; m.mult = Math.min(5, m.mult + 1); marcar(m, 'luzes', 1000); } }
      l.dentro = dentro;
    }
    // rampa UPLOAD: a bola entra subindo
    m.buraco.espera = Math.max(0, m.buraco.espera - dt);
    if (!m.buraco.espera && b.vy < -150 && Math.hypot(b.x - m.buraco.x, b.y - m.buraco.y) < 16) { m.buraco.preso = .55; b.x = -50; b.y = -50; marcar(m, 'rampa', 2000); }
    // SPIN: passar pelo giratório dá pontinhos
    const noSpin = Math.hypot(b.x - m.spin.x, b.y - m.spin.y) < 16;
    if (noSpin && !m.spin.dentro) { m.spin.giro = 1; marcar(m, 'spin', 150); }
    m.spin.dentro = noSpin; m.spin.giro = Math.max(0, m.spin.giro - dt);
    // saiu da mesa: em vez de travar, devolve para dentro
    if (m.buraco.preso <= 0 && (b.x < R || b.x > W - R || b.y < 0)) { b.x = Math.max(R + 4, Math.min(W - R - 4, b.x)); b.y = Math.max(R + 12, b.y); b.vx *= -.3; }
    // caiu pelo ralo
    if (b.y > H + 20) perdeuBola(m);
  }

  const M_RAMPA_SAI = m => m.buraco.sai;

  function perdeuBola(m) {
    const b = m.bola;
    if (!m.tilt && m.tempoBola < m.M.salva && !m.salvaUsada) { m.salvaUsada = true; m.eventos.push('salva'); }
    else { m.bolas--; m.mult = 1; m.salvaUsada = false; m.eventos.push('perdeu'); }
    m.tilt = false; m.empurroes = []; m.tempoBola = 0;
    Object.assign(b, { x: m.canaleta.x, y: m.canaleta.chao, vx: 0, vy: 0, naCanaleta: true });
    if (m.bolas <= 0) { m.fim = true; m.eventos.push('fim'); }
  }

  function lancar(m) {
    m.carregando = false;
    if (!m.bola.naCanaleta || m.fim) { m.forca = 0; return; }
    m.bola.naCanaleta = false; m.bola.vy = -(820 + 760 * m.forca); m.bola.vx = 0; m.forca = 0; m.tempoBola = 0;
    m.eventos.push('lancou');
  }

  function empurrar(m, agora) {
    if (m.fim || m.tilt || m.bola.naCanaleta) return;
    m.empurroes = m.empurroes.filter(t => agora - t < 4000); m.empurroes.push(agora);
    m.bola.vx += (Math.random() - .5) * 160; m.bola.vy -= 140;
    if (m.empurroes.length >= 3) { m.tilt = true; m.eventos.push('tilt'); } else m.eventos.push('empurrao');
  }

  function avancar(m, segundos) { const n = Math.max(1, Math.round(segundos * 720)); for (let i = 0; i < n; i++) passo(m, segundos / n); }

  window.MaryPinballMotor = { MESAS, TITULOS, criarMundo, passo, avancar, lancar, empurrar, W, H, R };
  if (!window.MaryAppsRegistro) return;

  // ================= TELA =================
  const RECORDES = 'mary-pinball-recordes';
  const lerRecordes = () => { try { return JSON.parse(localStorage.getItem(RECORDES)) || {}; } catch { return {}; } };
  let parar = () => {};

  window.MaryAppsRegistro.pinball = {
    aoFechar: () => { parar(); return true; },
    montar(w) {
      const c = w.corpo; c.classList.add('pb');
      const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
      let m = null, raf = 0, ultimo = 0, sobra = 0, toastAte = 0;

      function menu() {
        parar(); const rec = lerRecordes();
        c.innerHTML = `<div class="pb-menu"><h2>Pinball da Ma Ry</h2><p>Escolha a mesa:</p><ol>${MESAS.map((t, i) => `<li><button type="button" data-mesa="${i}" style="--a:${t.cores.fundo[0]};--b:${t.cores.fundo[1]};--t:${t.cores.texto}">
          <img class="pb-ico" src="${'/assets/apps/pinball/' + t.id + '.webp?v=2'}" alt="" loading="lazy"><b>${i + 1}. ${esc(t.nome)}</b><small>${esc(t.desc)} · ${'★'.repeat(i + 1)}${'☆'.repeat(4 - i)}</small><em>Recorde: ${(rec[t.id] || 0).toLocaleString('pt-BR')}</em></button></li>`).join('')}</ol>
          <p class="pb-ajuda">← / Z e → / M: palhetas · segure ↓ ou Espaço para lançar · ↑ ou N empurra a mesa (3 empurrões seguidos = TILT)<br>No celular: toque nos lados da mesa e use os botões embaixo.</p></div>`;
        c.querySelectorAll('[data-mesa]').forEach(b => b.addEventListener('click', () => jogar(Number(b.dataset.mesa))));
      }

      function jogar(idx) {
        parar(); m = criarMundo(idx); const T = m.M;
        c.innerHTML = `<div class="pb-jogo">
          <div class="pb-placar"><span><small>Pontos</small><b data-pontos>0</b></span><span><small>Bolas</small><b data-bolas>3</b></span><span><small>Multi</small><b data-mult>1×</b></span></div>
          <div class="pb-titulo"><small>Título</small> <b data-titulo>${TITULOS[0]}</b></div>
          <div class="pb-missao" data-missao></div>
          <div class="pb-mesa"><canvas width="${W}" height="${H}" aria-label="Mesa ${esc(T.nome)}"></canvas><div class="pb-aviso" data-aviso hidden></div></div>
          <div class="pb-botoes"><button type="button" data-b="esq">◀ Palheta</button><button type="button" data-b="lancar">Lançar</button><button type="button" data-b="empurrar">Empurrar</button><button type="button" data-b="dir">Palheta ▶</button></div>
          <div class="pb-rodape"><button type="button" data-b="menu">Trocar de mesa</button><button type="button" data-b="pausa">Pausar</button></div></div>`;
        const cv = c.querySelector('canvas'), g = cv.getContext('2d'), aviso = c.querySelector('[data-aviso]');
        const $ = s => c.querySelector(s);
        const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr);
        let pausado = false;
        // a mesa cabe inteira na tela (palhetas e botões à vista), também no celular
        const mesaEl = c.querySelector('.pb-mesa');
        const ajustar = () => { if (!cv.isConnected) return; mesaEl.style.width = ''; const topo = mesaEl.getBoundingClientRect().top, embaixo = c.querySelector('.pb-botoes').offsetHeight + c.querySelector('.pb-rodape').offsetHeight + 110;
          const alt = Math.max(260, innerHeight - Math.max(0, topo) - embaixo); mesaEl.style.width = Math.min(400, c.clientWidth - 20, alt * W / H) + 'px'; };
        requestAnimationFrame(ajustar); addEventListener('resize', ajustar);
        const mostrarAviso = (txt, ms = 1600) => { aviso.textContent = txt; aviso.hidden = false; toastAte = performance.now() + ms; };
        const missaoTxt = () => { const ms = T.missoes[m.missao]; $('[data-missao]').textContent = ms ? `Missão ${m.missao + 1}/${T.missoes.length}: ${ms[2]} (${Math.min(m.contas[ms[0]], ms[1])}/${ms[1]})` : '🏆 Todas as missões cumpridas! Agora é só recorde.'; };
        missaoTxt(); mostrarAviso('Segure ↓ ou "Lançar" e solte para lançar a bola', 2600);

        // ---------- desenho: a arte da mesa é o fundo; por cima, só o que se mexe ----------
        const arte = new Image(); let arteOk = false, corChao = '#f6cfe0';
        arte.onload = () => { arteOk = true; try { const o = document.createElement('canvas'); o.width = o.height = 1; const og = o.getContext('2d'); const fl = m.flips[0], cx = (fl.p[0] + fl.L * Math.cos(fl.desc) / 2) / K, cy = (fl.p[1] + fl.L * Math.sin(fl.desc) / 2) / K + 60; og.drawImage(arte, cx, cy, 1, 1, 0, 0, 1, 1); const [r, gg, bb] = og.getImageData(0, 0, 1, 1).data; corChao = `rgb(${r},${gg},${bb})`; } catch {} };
        const t = T; arte.src = '/assets/apps/pinball/' + t.id + '.webp?v=2';
        const capsula = (x0, y0, x1, y1, larg, cor) => { g.lineCap = 'round'; g.lineWidth = larg; g.strokeStyle = cor; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
        function desenhar() {
          if (arteOk) g.drawImage(arte, 0, 0, W, H); else { g.fillStyle = '#ffd1e8'; g.fillRect(0, 0, W, H); }
          // luzes acesas
          for (const l of m.luzes) if (l.acesa) { g.save(); g.shadowColor = '#d7ff4a'; g.shadowBlur = 16; g.fillStyle = '#e8ff7acc'; g.beginPath(); g.arc(l.x, l.y, 8, 0, 7); g.fill(); g.restore(); }
          // alvos derrubados ficam apagadinhos
          for (const a of m.alvos) if (!a.ativo) capsula(a.a[0], a.a[1], a.b[0], a.b[1], 14, '#5a0a36aa');
          // bumpers piscam ao bater
          for (const k of m.bumpers) if (k.brilho > 0) { g.save(); g.shadowColor = '#fff'; g.shadowBlur = 18; g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.arc(k.x, k.y, k.r + 3, 0, 7); g.stroke(); g.restore(); }
          if (m.spin.giro > 0) { g.save(); g.globalAlpha = m.spin.giro; g.strokeStyle = '#d7ff4a'; g.lineWidth = 4; g.beginPath(); g.arc(m.spin.x, m.spin.y, 20, 0, 7); g.stroke(); g.restore(); }
          // palhetas: quando sobem, cobre a palheta desenhada na arte e desenha a que se mexe
          for (const f of m.flips) {
            const tx = f.p[0] + f.L * Math.cos(f.ang), ty = f.p[1] + f.L * Math.sin(f.ang);
            if (Math.abs(f.ang - f.desc) > .02) capsula(f.p[0], f.p[1], f.p[0] + f.L * Math.cos(f.desc), f.p[1] + f.L * Math.sin(f.desc), 26, corChao);
            if (Math.abs(f.ang - f.desc) > .02 || !arteOk) { capsula(f.p[0], f.p[1], tx, ty, 22, '#c2186b'); capsula(f.p[0], f.p[1], tx, ty, 15, '#ffe9f2'); }
          }
          // mola e força do lançamento
          if (m.forca > 0) { g.fillStyle = '#d7ff4a'; g.fillRect(372, 700 - m.forca * 120, 12, m.forca * 120); }
          // bola
          const b = m.bola;
          if (m.buraco.preso <= 0) {
            const gb = g.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, R);
            gb.addColorStop(0, '#ffffff'); gb.addColorStop(.5, '#ffd1e8'); gb.addColorStop(1, '#9e2a68');
            g.beginPath(); g.arc(b.x, b.y, R, 0, 7); g.fillStyle = gb; g.fill();
          }
          if (window.MaryPinballDebug) { g.lineWidth = 1; g.strokeStyle = '#00e5ff'; for (const p of [...m.paredes, ...m.alvos]) { g.beginPath(); g.moveTo(...p.a); g.lineTo(...p.b); g.stroke(); } for (const k of [...m.bumpers, ...m.luzes.map(l => ({ ...l, r: 14 })), { ...m.buraco, r: 16 }, { ...m.spin, r: 16 }]) { g.beginPath(); g.arc(k.x, k.y, k.r, 0, 7); g.stroke(); } }
          if (m.tilt) { g.fillStyle = '#000a'; g.fillRect(0, 300, W, 80); g.fillStyle = '#ff3d9a'; g.font = '900 48px Georgia, serif'; g.fillText('TILT', 200, 342); }
        }

        // ---------- placar e eventos ----------
        const som = n => window.MarySons?.tocar?.(n);
        function processarEventos() {
          for (const e of m.eventos.splice(0)) {
            if (e === 'bumper') som('moeda');
            else if (e === 'alvo') som('acerto');
            else if (e === 'alvos' || e === 'luzes') { som('poder'); if (e === 'luzes') mostrarAviso('Luzes acesas! Multiplicador ' + m.mult + '×'); else mostrarAviso('Alvos derrubados! 💥'); }
            else if (e === 'rampa') { som('fase'); mostrarAviso('UPLOAD! +2.000 ⬆️'); }
            else if (e === 'missao') { som('vitoria'); mostrarAviso('Missão cumprida! Novo título: ' + TITULOS[m.titulo], 2400); try { navigator.vibrate?.(60); } catch {} }
            else if (e === 'todas') { som('vida'); mostrarAviso('Todas as missões! Bola extra 💗', 2600); }
            else if (e === 'salva') mostrarAviso('Bola salva! Tente de novo 😉');
            else if (e === 'perdeu' && !m.fim) { som('erro'); mostrarAviso('Bola perdida… restam ' + m.bolas); }
            else if (e === 'tilt') { som('derrota'); mostrarAviso('TILT! Palhetas travadas até a bola cair', 2400); try { navigator.vibrate?.([120, 60, 120]); } catch {} }
            else if (e === 'empurrao') { cv.classList.remove('pb-treme'); void cv.offsetWidth; cv.classList.add('pb-treme'); }
            else if (e === 'lancou') som('pulo');
            else if (e === 'fim') fimDeJogo();
          }
          $('[data-pontos]').textContent = m.pontos.toLocaleString('pt-BR');
          $('[data-bolas]').textContent = m.bolas; $('[data-mult]').textContent = m.mult + '×';
          $('[data-titulo]').textContent = TITULOS[m.titulo]; missaoTxt();
        }
        function fimDeJogo() {
          som('derrota');
          const rec = lerRecordes(), novo = m.pontos > (rec[T.id] || 0);
          if (novo) { rec[T.id] = m.pontos; try { localStorage.setItem(RECORDES, JSON.stringify(rec)); } catch {} }
          aviso.innerHTML = `<b>Fim de jogo!</b><br>${m.pontos.toLocaleString('pt-BR')} pontos<br>Título: ${esc(TITULOS[m.titulo])}${novo ? '<br>🏆 Novo recorde!' : ''}<br><button type="button" data-de-novo>Jogar de novo</button> <button type="button" data-b="menu">Outra mesa</button>`;
          aviso.hidden = false; toastAte = Infinity;
          aviso.querySelector('[data-de-novo]').addEventListener('click', () => jogar(idx));
          const pts = Math.min(60, Math.floor(m.pontos / 2500)); if (pts > 0) window.MaryApps?.pontuar?.('pinball', pts);
        }

        // ---------- laço ----------
        function quadro(t) {
          if (!cv.isConnected) return parar();
          raf = requestAnimationFrame(quadro);
          const dt = Math.min(.05, (t - (ultimo || t)) / 1000); ultimo = t;
          if (!pausado) {
            sobra += dt; const passoDt = 1 / 720;
            while (sobra >= passoDt) { passo(m, passoDt); sobra -= passoDt; }
            for (const k of m.bumpers) k.brilho = Math.max(0, k.brilho - dt);
            processarEventos();
          }
          if (toastAte !== Infinity && performance.now() > toastAte) aviso.hidden = true;
          desenhar();
        }
        ultimo = 0; sobra = 0; raf = requestAnimationFrame(quadro);

        // ---------- controles ----------
        const palheta = (lado, on) => { const f = m.flips[lado < 0 ? 0 : 1]; if (on && !f.apertada) som('clique'); f.apertada = on; };
        const carregar = on => { if (on) { if (m.bola.naCanaleta) m.carregando = true; } else if (m.carregando) lancar(m); };
        const pausar = () => { if (m.fim) return; pausado = !pausado; $('[data-b="pausa"]').textContent = pausado ? 'Continuar' : 'Pausar'; if (pausado) { aviso.textContent = 'Pausado'; aviso.hidden = false; toastAte = Infinity; } else { aviso.hidden = true; toastAte = 0; ultimo = 0; } };
        const ESQ = ['ArrowLeft', 'z', 'Z', 'Shift'], DIR = ['ArrowRight', 'm', 'M', '/'], LANCA = ['ArrowDown', ' '], EMP = ['ArrowUp', 'n', 'N'];
        function tecla(e, on) {
          if (!cv.isConnected) return parar();
          if (w.hidden || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
          const k = e.key;
          if (ESQ.includes(k)) palheta(-1, on); else if (DIR.includes(k)) palheta(1, on);
          else if (LANCA.includes(k)) { if (!e.repeat) carregar(on); }
          else if (EMP.includes(k)) { if (on && !e.repeat) empurrar(m, performance.now()); }
          else if ((k === 'p' || k === 'P') && on) pausar();
          else return;
          e.preventDefault();
        }
        const down = e => tecla(e, true), up = e => tecla(e, false);
        // toque na mesa: metade esquerda/direita mexe a palheta
        const toques = new Map();
        const ladoDe = e => { const r = cv.getBoundingClientRect(); return e.clientX - r.left < r.width / 2 ? -1 : 1; };
        const solta = e => { const l = toques.get(e.pointerId); if (l) { toques.delete(e.pointerId); if (![...toques.values()].includes(l)) palheta(l, false); } };
        cv.addEventListener('pointerdown', e => { e.preventDefault(); if (m.bola.naCanaleta && !m.carregando) { carregar(true); toques.set(e.pointerId, 'lanca'); return; } const l = ladoDe(e); toques.set(e.pointerId, l); palheta(l, true); try { navigator.vibrate?.(8); } catch {} });
        cv.addEventListener('pointerup', e => { if (toques.get(e.pointerId) === 'lanca') { toques.delete(e.pointerId); carregar(false); } else solta(e); });
        cv.addEventListener('pointercancel', solta); cv.addEventListener('pointerleave', solta);
        cv.addEventListener('contextmenu', e => e.preventDefault());
        const bot = c.querySelector('.pb-botoes');
        bot.addEventListener('pointerdown', e => { const b = e.target.closest('[data-b]'); if (!b) return; e.preventDefault(); b.classList.add('is-on');
          const a = b.dataset.b; if (a === 'esq') palheta(-1, true); else if (a === 'dir') palheta(1, true); else if (a === 'lancar') carregar(true); else if (a === 'empurrar') empurrar(m, performance.now()); });
        const soltaBotao = e => { const b = e.target.closest?.('[data-b]'); if (!b) return; b.classList.remove('is-on'); const a = b.dataset.b; if (a === 'esq') palheta(-1, false); else if (a === 'dir') palheta(1, false); else if (a === 'lancar') carregar(false); };
        bot.addEventListener('pointerup', soltaBotao); bot.addEventListener('pointerleave', soltaBotao); bot.addEventListener('pointercancel', soltaBotao);
        c.addEventListener('click', e => { const a = e.target.closest('[data-b]')?.dataset.b; if (a === 'menu') menu(); else if (a === 'pausa') pausar(); });
        const vis = () => { if (document.hidden && !pausado && !m.fim) pausar(); };
        document.addEventListener('keydown', down, true); document.addEventListener('keyup', up, true); document.addEventListener('visibilitychange', vis);
        parar = () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', down, true); document.removeEventListener('keyup', up, true); document.removeEventListener('visibilitychange', vis); removeEventListener('resize', ajustar); parar = () => {}; };
      }
      menu();
    },
  };
})();
