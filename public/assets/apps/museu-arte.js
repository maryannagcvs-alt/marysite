// Ilustrações próprias dos objetos do Museu da Internet Antiga (SVG, traço ameixa, paleta MA RY).
(function () {
  const k = '#3b0a2c', P = '#fb0790', L = '#ffd1ea', R = '#ff7cc3', U = '#b03d9f', C = '#feffc7', B = '#9fd8f5', G = '#d9d4c7', E = '#8b8f9c', W = '#fff', Y = '#ffd84d', V = '#7ee2a8', O = '#ff9a62', M = '#d7b4f7';
  const s = 'stroke="' + k + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  const r = (x, y, w, h, f, rx = 4, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${s} ${extra}/>`;
  const c = (x, y, rr, f, extra = '') => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${f}" ${s} ${extra}/>`;
  const p = (d, f = 'none', extra = '') => `<path d="${d}" fill="${f}" ${s} ${extra}/>`;
  const t = (x, y, txt, f = k, size = 9, extra = '') => `<text x="${x}" y="${y}" fill="${f}" font-family="Tahoma,Verdana,sans-serif" font-weight="700" font-size="${size}" text-anchor="middle" ${extra}>${txt}</text>`;
  const brilho = (x, y, z = 1) => `<path d="M${x} ${y - 5 * z}l${1.4 * z} ${3.6 * z} ${3.6 * z} ${1.4 * z}-${3.6 * z} ${1.4 * z}-${1.4 * z} ${3.6 * z}-${1.4 * z}-${3.6 * z}-${3.6 * z}-${1.4 * z} ${3.6 * z}-${1.4 * z}z" fill="${W}" stroke="${P}" stroke-width="1"/>`;
  const svg = corpo => `<svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true"><rect width="120" height="90" rx="10" fill="#fffaf0"/><circle cx="18" cy="16" r="2" fill="${L}"/><circle cx="104" cy="74" r="2" fill="${L}"/><circle cx="100" cy="14" r="1.5" fill="${M}"/>${corpo}</svg>`;

  const A = {
    modem: r(22, 38, 76, 26, G, 6) + r(28, 46, 10, 4, V, 2) + r(42, 46, 10, 4, Y, 2) + r(56, 46, 10, 4, P, 2) + p('M30 38 L34 28 M90 38 L86 28') + p('M64 22 q8 -8 16 0 M60 16 q12 -12 24 0', 'none', 'stroke="' + P + '"') + t(78, 60, '56k', k, 8),
    'meia-noite': c(60, 46, 26, C) + p('M60 46 L60 30 M60 46 L70 52') + t(60, 28, '12', k, 7) + p('M84 18 a10 10 0 1 0 8 14 a8 8 0 0 1 -8 -14z', Y) + brilho(28, 22),
    barra: r(18, 34, 84, 22, W, 6) + r(21, 37, 52, 16, P, 4, 'stroke-width="0"') + t(60, 70, '62% · faltam 28 min', k, 8) + t(60, 26, 'baixando musica.mp3', U, 8),
    disquete: r(34, 14, 52, 62, U, 4) + r(44, 14, 30, 18, G, 2) + r(62, 17, 8, 12, E, 1) + r(40, 44, 40, 28, W, 2) + p('M44 52 h32 M44 60 h24', 'none', 'stroke="' + P + '" stroke-width="2"'),
    'cd-gravado': c(60, 45, 32, '#e9e6ff') + `<circle cx="60" cy="45" r="32" fill="url(#arco)" opacity=".5"/>` + c(60, 45, 8, W) + p('M38 58 q10 6 22 2 M44 64 q8 4 18 0', 'none', 'stroke="' + U + '" stroke-width="2"') + t(60, 32, 'músicas boas 3', P, 7) + `<defs><linearGradient id="arco" x1="0" x2="1"><stop offset="0" stop-color="${B}"/><stop offset=".5" stop-color="${L}"/><stop offset="1" stop-color="${V}"/></linearGradient></defs>`,
    pendrive: r(30, 34, 50, 22, P, 6) + r(80, 38, 16, 14, G, 2) + r(84, 42, 3, 3, k, 0) + r(90, 42, 3, 3, k, 0) + p('M30 45 q-14 0 -14 16 q0 14 18 14 h50', 'none') + t(55, 49, '128MB', W, 8),
    ficha: r(26, 24, 68, 42, Y, 6) + p('M26 38 a6 6 0 0 0 0 14 M94 38 a6 6 0 0 1 0 14', '#fffaf0') + t(60, 44, 'LAN HOUSE', k, 9) + t(60, 57, '1 HORA', P, 10),
    'fone-lan': p('M30 56 v-10 a30 30 0 0 1 60 0 v10') + r(22, 50, 16, 24, P, 6) + r(82, 50, 16, 24, P, 6) + p('M90 74 q0 10 -18 10', 'none'),
    impressora: r(26, 40, 68, 30, G, 6) + r(36, 18, 48, 24, W, 2) + r(36, 62, 48, 18, W, 2) + p('M42 68 h36 M42 74 h28', 'none', 'stroke="' + U + '" stroke-width="2"') + c(84, 50, 3, V),
    status: r(18, 22, 84, 40, W, 10) + p('M40 62 l-6 12 14 -12', W) + t(60, 40, '♪ ouvindo: tudo', U, 8) + t(60, 53, 'indireta? quem? 💭', P, 8),
    'chamar-atencao': r(30, 16, 60, 58, B, 6) + r(30, 16, 60, 12, P, 6) + p('M20 30 l-6 6 6 6 M100 30 l6 6 -6 6 M20 52 l-6 6 6 6 M100 52 l6 6 -6 6', 'none', 'stroke="' + P + '"') + t(60, 52, 'BZZZ!', k, 12),
    emoticons: c(36, 40, 14, Y) + c(31, 37, 2, k) + c(41, 37, 2, k) + p('M30 45 q6 6 12 0') + c(78, 40, 14, Y) + r(68, 33, 20, 6, k, 2) + p('M72 47 q6 4 12 0') + c(57, 66, 10, L) + p('M52 64 l3 3 3 -3 M57 70 q0 -2 0 0'),
    fotolog: r(28, 22, 64, 50, W, 4) + r(34, 28, 52, 32, B, 2) + c(52, 42, 7, Y) + p('M34 58 l14 -10 10 8 10 -12 18 14', V) + t(60, 70, 'foto do dia', P, 8),
    comunidade: r(18, 20, 84, 54, W, 6) + [0, 1, 2].map(i => r(24 + i * 26, 26, 20, 20, [P, U, B][i], 4) + r(24 + i * 26, 50, 20, 4, L, 1, 'stroke-width="0"')).join('') + t(60, 68, 'eu odeio acordar cedo', k, 7),
    depoimento: r(20, 20, 80, 52, C, 6) + p('M28 34 h50 M28 44 h60 M28 54 h40', 'none', 'stroke="' + U + '" stroke-width="2"') + c(88, 66, 9, P) + t(88, 69, '?', W, 10),
    tijolao: r(42, 10, 36, 72, E, 8) + r(48, 18, 24, 18, V, 3) + [0, 1, 2].map(i => [0, 1, 2].map(j => r(49 + j * 8, 44 + i * 9, 6, 6, G, 2)).join('')).join('') + p('M70 10 v-6', 'none') + t(60, 31, '▮▮▮', k, 6),
    toque: r(40, 14, 40, 66, P, 10) + r(46, 22, 28, 24, C, 3) + p('M54 40 v-12 l12 -3 v12', 'none') + c(52, 40, 3, k) + c(64, 37, 3, k) + p('M24 30 q-6 10 0 20 M96 30 q6 10 0 20', 'none', 'stroke="' + P + '"'),
    sms: r(40, 12, 40, 68, U, 10) + r(46, 20, 28, 30, C, 3) + t(60, 32, 'vc vem?', k, 7) + t(60, 42, 'bjs', P, 7) + t(60, 64, '160', W, 9),
    'papel-parede': r(18, 14, 84, 52, B, 4) + p('M18 52 q20 -16 42 -4 t42 -6 v24 h-84z', V) + c(84, 28, 7, Y) + r(46, 66, 28, 8, G, 1) + r(38, 74, 44, 4, G, 1),
    cursor: p('M40 18 v50 l12 -12 10 20 8 -4 -10 -20 h16z', W) + brilho(80, 24, 1.3) + brilho(92, 44) + brilho(74, 60, .8) + brilho(28, 70, .7),
    glitter: [[30, 30], [60, 22], [88, 34], [44, 56], [76, 60], [60, 44]].map(([x, y], i) => brilho(x, y, 1 + (i % 3) * .4)).join('') + t(60, 82, '✨ glitter ✨', P, 9),
    'telefone-disco': p('M22 60 q4 -28 38 -28 q34 0 38 28 z', R) + r(22, 60, 76, 16, R, 6) + c(60, 54, 16, C) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => c(60 + 11 * Math.cos(i * .78), 54 + 11 * Math.sin(i * .78), 2.4, W, 'stroke-width="1.2"')).join('') + p('M28 30 q-2 -12 12 -14 h40 q14 2 12 14 l-8 4 q-2 -6 -10 -6 h-28 q-8 0 -10 6z', R),
    orelhao: p('M30 50 q0 -38 30 -38 q30 0 30 38', O) + r(48, 34, 24, 34, G, 4) + r(52, 38, 16, 10, V, 2) + r(56, 68, 8, 16, E, 2) + p('M48 44 q-8 0 -8 10 v8', 'none'),
    'cartao-telefonico': r(22, 22, 76, 46, B, 6) + r(30, 30, 16, 12, Y, 2) + p('M60 58 q10 -24 30 -20', 'none', 'stroke="' + P + '"') + t(76, 62, '20 UNID.', k, 8),
    'sem-fio': r(28, 50, 52, 26, G, 8) + r(70, 16, 16, 56, W, 6) + r(73, 22, 10, 8, V, 2) + p('M86 16 v-8', 'none') + p('M42 40 q10 -10 20 0 M38 34 q14 -14 28 0', 'none', 'stroke="' + P + '"'),
    bina: r(26, 26, 68, 40, E, 8) + r(32, 32, 56, 18, V, 3) + t(60, 45, '011 9 XXXX', k, 8) + c(46, 58, 3, P) + c(60, 58, 3, Y) + c(74, 58, 3, W),
    pager: r(30, 30, 60, 34, k, 8) + r(36, 36, 36, 16, V, 3) + t(54, 47, 'ME LIGA', k, 7) + c(80, 44, 4, P) + p('M30 50 h-8 v18 h8', 'none'),
    'fita-cassete': r(16, 26, 72, 44, U, 6) + r(26, 34, 52, 18, W, 3) + c(38, 43, 5, L) + c(66, 43, 5, L) + p('M90 18 l-22 46', 'none', 'stroke-width="5" stroke="' + B + '"') + p('M90 18 l-22 46', 'none', 'stroke-width="1"'),
    'radio-gravando': r(16, 28, 88, 46, E, 8) + c(36, 54, 12, k) + c(84, 54, 12, k) + r(50, 36, 20, 12, W, 2) + c(60, 62, 5, '#ff4a6a') + t(60, 22, 'REC ●', P, 9) + p('M30 28 l-6 -12', 'none'),
    walkman: r(32, 24, 52, 50, B, 6) + r(40, 32, 36, 22, W, 3) + c(50, 43, 4, L) + c(66, 43, 4, L) + p('M58 24 q0 -14 -20 -12 M58 24 q0 -14 20 -12', 'none') + c(36, 12, 6, P) + c(82, 12, 6, P),
    discman: c(60, 48, 30, G) + c(60, 48, 22, '#e9e6ff') + c(60, 48, 6, W) + r(48, 72, 24, 6, E, 2) + p('M86 32 q14 -6 22 4', 'none'),
    'mp3-pilha': r(42, 16, 36, 60, P, 10) + r(48, 24, 24, 14, C, 3) + c(60, 56, 10, L) + t(60, 34, '♪ 30', k, 7) + r(70, 68, 6, 10, Y, 1),
    'caixinha-pc': r(18, 24, 30, 50, G, 4) + r(72, 24, 30, 50, G, 4) + c(33, 52, 9, E) + c(87, 52, 9, E) + c(33, 34, 3, k) + c(87, 34, 3, k) + p('M52 30 q8 -8 16 0 M52 22 q8 -16 16 0', 'none', 'stroke="' + P + '"'),
    'tv-tubo': r(18, 22, 84, 56, G, 10) + r(26, 30, 56, 40, B, 8) + c(92, 40, 4, E) + c(92, 54, 4, E) + p('M48 22 l-10 -14 M72 22 l10 -14', 'none') + p('M30 40 h48 M30 48 h48 M30 56 h48', 'none', 'stroke="' + W + '" stroke-width="1.5" opacity=".7"'),
    antena: r(30, 50, 60, 30, G, 8) + p('M50 50 l-16 -36 M70 50 l16 -36', 'none') + c(34, 14, 6, '#c9c4b5', 'stroke-dasharray="2 2"') + c(86, 14, 6, '#c9c4b5', 'stroke-dasharray="2 2"') + t(60, 70, 'CHUVISCO', U, 8),
    vhs: r(16, 26, 88, 42, k, 4) + r(30, 34, 60, 14, W, 2) + t(60, 44, 'filme da sexta', P, 7) + c(40, 58, 5, E) + c(80, 58, 5, E) + t(60, 82, 'seja gentil, rebobine', U, 7),
    locadora: r(16, 18, 88, 60, C, 4) + [0, 1, 2, 3].map(i => r(22 + i * 21, 26, 16, 44, [P, U, B, O][i], 2)).join('') + t(60, 86, 'lançamentos', P, 8),
    'desenho-manha': p('M30 52 h60 q0 22 -30 22 q-30 0 -30 -22z', W) + p('M36 52 q24 -10 48 0', L) + p('M84 30 l18 -12', 'none') + c(38, 24, 9, Y) + r(64, 12, 34, 24, B, 3) + t(81, 28, '☀ desenho', k, 6),
    ficharios: r(24, 14, 62, 66, U, 6) + [22, 36, 50, 64].map(y => c(28, y, 3, W)).join('') + c(50, 34, 8, Y) + p('M64 30 l6 -6 6 6 -6 6z', V) + c(60, 60, 6, P) + brilho(76, 56),
    'lapis-36': [P, O, Y, V, B, U, R, M].map((f, i) => p(`M${24 + i * 10} 76 v-40 l4 -10 4 10 v40z`, f)).join(''),
    'borracha-cheiro': r(30, 36, 60, 30, L, 8) + r(30, 36, 24, 30, P, 8) + t(72, 55, '🍓', k, 12) + p('M44 26 q4 -8 0 -16 M58 26 q4 -8 0 -16', 'none', 'stroke="' + P + '" stroke-dasharray="3 3"'),
    'papel-carta': r(30, 14, 60, 66, L, 3) + p('M38 30 h44 M38 40 h44 M38 50 h44 M38 60 h30', 'none', 'stroke="' + W + '" stroke-width="2"') + c(76, 66, 8, P) + t(76, 69, '♥', W, 9) + brilho(40, 22),
    'mochila-rodinha': r(34, 18, 46, 56, U, 10) + r(42, 42, 30, 20, P, 6) + p('M57 18 v-10 h14 v10', 'none') + c(42, 78, 6, k) + c(72, 78, 6, k),
    'caderno-perguntas': r(28, 14, 64, 66, R, 4) + [20, 32, 44, 56, 68].map(y => c(28, y, 3.5, W)).join('') + r(44, 30, 38, 16, W, 3) + t(63, 41, 'perguntas', P, 7) + brilho(78, 64),
    'chiclete-tatuagem': r(22, 32, 46, 26, L, 6) + t(45, 49, 'TATOO', P, 8) + p('M76 30 q20 0 20 20 q0 20 -20 20', W) + p('M84 40 l4 10 -4 10', 'none', 'stroke="' + U + '"'),
    'livro-novo': p('M20 26 q20 -8 40 0 v50 q-20 -8 -40 0z', B) + p('M60 26 q20 -8 40 0 v50 q-20 -8 -40 0z', W) + p('M70 40 h22 M70 50 h22 M70 60 h16', 'none', 'stroke-width="1.5"') + p('M48 18 q4 -8 0 -14 M58 16 q4 -8 0 -14', 'none', 'stroke="' + U + '" stroke-dasharray="2 3"'),
    'suco-saquinho': p('M34 22 h36 l6 54 h-48z', O) + r(40, 40, 30, 20, W, 3) + t(55, 54, 'LARANJA', O, 6) + p('M70 22 l14 -12', 'none') + c(88, 72, 9, '#ffb35c') + c(98, 64, 5, '#ffb35c'),
    salgadinho: p('M30 18 h60 l-4 60 h-52z', Y) + r(40, 32, 40, 22, P, 6) + t(60, 47, 'CROC!', W, 9) + c(92, 70, 9, E) + t(92, 73, '★', Y, 8),
    'protetor-praia': p('M10 70 q50 -14 100 0 v20 h-100z', C) + p('M10 70 q20 6 40 0 t40 0 t20 0', 'none', 'stroke="' + B + '"') + p('M80 64 v-44 M80 20 q-26 6 -30 18 h60 q-4 -12 -30 -18', P) + c(26, 22, 9, Y),
    'soprar-cartucho': r(30, 30, 50, 48, E, 4) + r(36, 36, 38, 22, P, 2) + p('M30 78 h50 v6 h-50z', G) + p('M86 50 q10 -4 18 2 M86 60 q12 0 18 6', 'none', 'stroke="' + B + '" stroke-dasharray="3 3"'),
    fliperama: r(36, 10, 48, 76, U, 6) + r(42, 18, 36, 26, k, 3) + t(60, 34, 'GAME', V, 8) + c(50, 56, 5, '#ff4a6a') + c(66, 56, 4, Y) + c(74, 60, 4, B) + r(52, 72, 16, 6, Y, 2),
    'bichinho-virtual': p('M60 12 q30 0 30 34 q0 34 -30 34 q-30 0 -30 -34 q0 -34 30 -34z', R) + r(44, 26, 32, 26, C, 4) + c(52, 66, 4, Y) + c(60, 70, 4, Y) + c(68, 66, 4, Y) + p('M54 38 h2 M64 38 h2 M56 44 q4 3 8 0', 'none'),
    ioio: c(56, 54, 22, P) + c(56, 54, 8, W) + p('M56 32 v-18 l16 -6', 'none') + p('M34 54 a22 22 0 0 1 44 0', 'none', 'stroke="' + W + '" stroke-width="1.5" opacity=".6"'),
    tazos: c(40, 46, 18, Y) + c(64, 40, 18, B) + c(86, 50, 18, R) + t(40, 50, '★', P, 12) + t(64, 44, '⚡', k, 10) + t(86, 54, '♥', W, 12),
    'figurinhas-album': r(22, 16, 76, 60, V, 6) + [0, 1, 2].map(i => [0, 1].map(j => r(30 + i * 22, 24 + j * 24, 16, 20, j && i === 1 ? '#fffaf0' : [Y, L, B][i], 2, j && i === 1 ? 'stroke-dasharray="3 2"' : '')).join('')).join('') + t(60, 86, 'falta 1!', P, 8),
    'presilha-borboleta': p('M60 46 q-30 -30 -34 -4 q-2 18 34 4 q-30 26 -10 28 q10 0 10 -28z', R) + p('M60 46 q30 -30 34 -4 q2 18 -34 4 q30 26 10 28 q-10 0 -10 -28z', M) + r(57, 30, 6, 32, U, 3) + brilho(32, 22) + brilho(90, 70),
    'cintura-baixa': p('M30 26 h60 l6 54 h-22 l-14 -36 -14 36 h-22z', B) + r(30, 26, 60, 8, U, 2) + c(60, 30, 3, Y) + p('M30 80 h26 M64 80 h26', 'none', 'stroke-dasharray="3 3"'),
    'anel-humor': c(60, 54, 22, 'none', 'stroke-width="7" stroke="' + Y + '"') + c(60, 54, 22, 'none', 'stroke-width="1"') + c(60, 30, 12, U) + `<circle cx="56" cy="26" r="4" fill="${M}"/>` + brilho(84, 20),
    'pulseira-silicone': [P, B, V, Y, U].map((f, i) => `<ellipse cx="60" cy="${30 + i * 8}" rx="34" ry="10" fill="none" stroke="${f}" stroke-width="5"/>`).join('') + `<ellipse cx="60" cy="46" rx="34" ry="28" fill="none" stroke="${k}" stroke-width="1" opacity=".3"/>`,
    'bone-aba-reta': p('M28 54 q0 -32 32 -32 q32 0 32 32z', P) + r(18, 54, 84, 8, U, 3) + c(78, 60, 5, Y) + brilho(78, 60, .6) + c(60, 22, 3, W),
    gloss: r(48, 32, 24, 46, L, 6) + r(50, 14, 20, 20, P, 4) + p('M48 50 h24', 'none') + brilho(80, 24) + brilho(36, 60, .8) + t(60, 66, 'gloss', U, 7),
  };
  window.MaryMuseuArte = id => A[id] ? svg(A[id]) : '';
})();
