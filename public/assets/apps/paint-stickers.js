// Stickers pré-carregados do Paint MA RY, com a cara da marca: paleta oficial, brilhos de 4 pontas e frases na voz da MA RY.
// Ordem: turma da MA RY (ilustrações da própria marca: Mary, Nena, Nany e logo, com balão), frases e objetos anos 2000 (SVG próprio).
// Nada de fotos, personagens ou marcas de terceiros. Cada sticker tem borda branca e sombrinha, como adesivo de verdade.
(function () {
  if (window.MaryStickers) return;
  // paleta oficial MA RY (#FEFFC7, #FB0790, #B03D9F) + tons derivados
  const D = '#3b0a2c', P = '#FB0790', R = '#ff5cb3', C = '#ffd3ec', L = '#B03D9F', CR = '#FEFFC7';
  const F = 'font-family="Arial Rounded MT Bold, Arial Black, Arial, sans-serif" font-weight="900"', FC = 'font-family="Comic Sans MS, Comic Neue, cursive" font-weight="700"';
  // brilho de 4 pontas da MA RY
  const brilho = (x, y, r, c = CR) => `<path d="M${x} ${y - r} Q${x + r * .18} ${y - r * .18} ${x + r} ${y} Q${x + r * .18} ${y + r * .18} ${x} ${y + r} Q${x - r * .18} ${y + r * .18} ${x - r} ${y} Q${x - r * .18} ${y - r * .18} ${x} ${y - r} Z" fill="${c}" stroke="${D}" stroke-width="2.5" stroke-linejoin="round"/>`;
  const svg = inner => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><defs>
    <filter id="s" x="-15%" y="-15%" width="130%" height="130%"><feMorphology in="SourceAlpha" operator="dilate" radius="6" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/>
    <feGaussianBlur in="d" stdDeviation="2.5"/><feOffset dy="3" result="o"/><feFlood flood-color="#3b0a2c" flood-opacity=".28"/><feComposite in2="o" operator="in" result="sh"/>
    <feMerge><feMergeNode in="sh"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#s)">${inner}</g>${brilho(178, 20, 13)}${brilho(160, 40, 6, P)}</svg>`;
  // ---------- frases na voz da MA RY ----------
  const quebra = t => t.split('|');
  const janela = (t, tit = 'MA RY.exe') => { const ls = quebra(t); return `<rect x="10" y="40" width="180" height="126" rx="8" fill="${CR}" stroke="${D}" stroke-width="4"/>
    <path d="M10 66 V48 Q10 40 18 40 H182 Q190 40 190 48 V66 Z" fill="${P}" stroke="${D}" stroke-width="4"/><text x="22" y="59" font-size="12" fill="#fff" ${F}>${tit}</text>
    <rect x="164" y="46" width="18" height="15" rx="3" fill="#ff4b6e" stroke="${D}" stroke-width="2"/><path d="M169 50 l8 7 M177 50 l-8 7" stroke="#fff" stroke-width="2.5"/>
    ${ls.map((l, i) => `<text x="100" y="${(ls.length === 1 ? 104 : 94) + i * 22}" text-anchor="middle" font-size="${Math.min(18, Math.floor(230 / l.length))}" fill="${D}" ${F}>${l}</text>`).join('')}
    <rect x="72" y="138" width="56" height="20" rx="5" fill="#fff" stroke="${L}" stroke-width="3"/><text x="100" y="153" text-anchor="middle" font-size="11" fill="${L}" ${F}>OK</text>`; };
  const balao = (t, fundo = P, cor2 = '#fff') => { const ls = quebra(t); return `<path d="M22 44 Q22 24 42 24 H158 Q178 24 178 44 V124 Q178 144 158 144 H92 L58 178 L64 144 H42 Q22 144 22 124 Z" fill="${fundo}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
    ${ls.map((l, i) => `<text x="100" y="${84 - (ls.length - 1) * 12 + i * 26}" text-anchor="middle" font-size="${Math.min(22, Math.floor(250 / l.length))}" fill="${cor2}" ${F}>${l}</text>`).join('')}`; };
  const etiqueta = (t, rot = -6) => { const ls = quebra(t); return `<g transform="rotate(${rot} 100 100)"><rect x="18" y="${100 - ls.length * 17 - 10}" width="172" height="${ls.length * 34 + 20}" rx="14" fill="${L}"/>
    <rect x="12" y="${94 - ls.length * 17 - 10}" width="172" height="${ls.length * 34 + 20}" rx="14" fill="${CR}" stroke="${D}" stroke-width="4"/>
    ${ls.map((l, i) => `<text x="98" y="${94 - ls.length * 17 + 24 + i * 34}" text-anchor="middle" font-size="${Math.min(24, Math.floor(260 / l.length))}" fill="${P}" ${F}>${l}</text>`).join('')}</g>`; };
  const estouro = t => { const ls = quebra(t); const pts = Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.283, r = i % 2 ? 72 : 90; return `${100 + Math.cos(a) * r},${100 + Math.sin(a) * r}`; }).join(' ');
    return `<polygon points="${pts}" fill="${P}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/><circle cx="100" cy="100" r="62" fill="${L}" opacity=".35"/>
    ${ls.map((l, i) => `<text x="100" y="${106 - (ls.length - 1) * 13 + i * 26}" text-anchor="middle" font-size="${Math.min(24, Math.floor(180 / l.length))}" fill="${i ? "#fff" : CR}" ${F}>${l}</text>`).join('')}`; };
  const FRASES = [
    ['f-bonito', 'Bonito não basta', etiqueta('Bonito|não basta.')],
    ['f-processo', 'Isso não é processo', janela('Isso não é|processo.', 'Aviso.exe')],
    ['f-estrategia', 'Postar não é estratégia', balao('Postar não é|estratégia.')],
    ['f-simples', 'Era pra ser simples', janela('Era pra ser|simples.', 'Erro.exe')],
    ['f-refacao', 'Aprovado sem refação', estouro('APROVADO!|sem refação')],
    ['f-caos', 'Caos com método', etiqueta('Caos com|método.', 5)],
    ['f-briefing', 'Briefing? Que briefing?', balao('Briefing?|Que briefing?', CR, P)],
    ['f-paciencia', 'Sem paciência, com prazo', janela('Sem paciência.|Com prazo.', 'MA RY.exe')],
    ['f-lugar', 'Sai do lugar primeiro', estouro('SAI DO|LUGAR|primeiro')],
    ['f-marketing', 'Marketing chama, atendimento decide', etiqueta('Marketing chama.|Atendimento|decide.', -4)],
    ['f-ccs', 'Criatividade, Caos & Soluções', `<circle cx="100" cy="100" r="84" fill="${P}" stroke="${D}" stroke-width="4"/><circle cx="100" cy="100" r="68" fill="none" stroke="${CR}" stroke-width="2" stroke-dasharray="4 6"/>
      <text x="100" y="80" text-anchor="middle" font-size="17" fill="${CR}" ${F}>Criatividade,</text><text x="100" y="110" text-anchor="middle" font-size="26" fill="#fff" ${F}>Caos &amp;</text><text x="100" y="138" text-anchor="middle" font-size="20" fill="${CR}" ${F}>Soluções</text>`],
    ['f-rodam', 'Programas que rodam', balao('Faço programas.|Dos que rodam.', L)],
  ];
  const cor = 'M100 172 C40 128 14 92 34 58 C52 30 88 34 100 62 C112 34 148 30 166 58 C186 92 160 128 100 172 Z';
  const lista = [
    ['coracao', 'Coração em camadas', [P, R, '#ff9fcf', C, R].map((c, i) => `<path d="${cor}" fill="${c}" stroke="${i ? 'none' : D}" stroke-width="4" transform="translate(100 104) scale(${1 - i * .19}) translate(-100 -104)"/>`).join('')],
    ['globo', 'Globo espelhado', `<path d="M100 8 V34" stroke="${D}" stroke-width="4"/><clipPath id="g"><circle cx="100" cy="112" r="74"/></clipPath><circle cx="100" cy="112" r="74" fill="#c9c9d6" stroke="${D}" stroke-width="4"/>
      <g clip-path="url(#g)">${Array.from({ length: 11 }, (_, l) => Array.from({ length: 11 }, (_, k) => `<rect x="${26 + k * 14}" y="${38 + l * 14}" width="13" height="13" fill="${['#f4f4fb', '#9a9aae', '#dcdcea', '#ffd1ea', '#7d7d93'][(l * 3 + k * 7) % 5]}"/>`).join('')).join('')}</g>
      <circle cx="100" cy="112" r="74" fill="none" stroke="${D}" stroke-width="4"/><path d="M62 82 l8 -14 l8 14 l-8 14 z M138 140 l5 -9 l5 9 l-5 9 z" fill="#fff"/>`],
    ['cerejas', 'Cerejinhas', `<path d="M70 132 C76 90 96 56 122 34 M136 128 C132 92 128 64 122 34" fill="none" stroke="#4f7a2a" stroke-width="6" stroke-linecap="round"/><path d="M122 34 C140 18 168 22 176 36 C156 48 134 46 122 34 Z" fill="#6fae3c" stroke="${D}" stroke-width="3"/>
      <circle cx="68" cy="142" r="34" fill="#d1123f" stroke="${D}" stroke-width="4"/><circle cx="138" cy="138" r="34" fill="#e01a4f" stroke="${D}" stroke-width="4"/><ellipse cx="56" cy="130" rx="9" ry="6" fill="#fff" opacity=".8"/><ellipse cx="126" cy="126" rx="9" ry="6" fill="#fff" opacity=".8"/>`],
    ['beijo', 'Beijo', `<path d="M24 104 C46 66 80 66 100 86 C120 66 154 66 176 104 C140 114 60 114 24 104 Z" fill="#e4148a" stroke="${D}" stroke-width="4"/><path d="M24 104 C56 156 144 156 176 104 C140 118 60 118 24 104 Z" fill="${P}" stroke="${D}" stroke-width="4"/>
      <path d="M40 106 C80 112 120 112 160 106" stroke="#8a0a4f" stroke-width="3" fill="none"/><ellipse cx="72" cy="128" rx="16" ry="6" fill="#fff" opacity=".55"/><ellipse cx="128" cy="88" rx="10" ry="4" fill="#fff" opacity=".5"/>`],
    ['bolo', 'Bolo de coração', `<path d="${cor}" fill="${C}" stroke="${D}" stroke-width="4"/>${Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 6.283; return `<circle cx="${100 + Math.cos(a) * 62}" cy="${100 + Math.sin(a) * 52}" r="5" fill="${R}"/>`; }).join('')}
      <text x="100" y="96" text-anchor="middle" font-size="22" fill="${P}" ${FC}>eu sou</text><text x="100" y="124" text-anchor="middle" font-size="26" fill="${P}" ${FC}>um amor</text>
      <path d="M46 46 l14 8 l-14 8 z M74 54 l-14 -8 l14 -8 z" fill="${R}" stroke="${D}" stroke-width="2"/><path d="M126 46 l14 8 l-14 8 z M154 54 l-14 -8 l14 -8 z" fill="${R}" stroke="${D}" stroke-width="2"/>`],
    ['spray', 'Spray anti-drama', `<path d="M76 54 h40 l26 -18 v18 l-14 10 h-52 z" fill="${R}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/><rect x="82" y="64" width="40" height="18" rx="4" fill="${P}" stroke="${D}" stroke-width="4"/>
      <path d="M62 96 Q62 82 80 82 h44 Q142 82 142 96 v74 Q142 186 126 186 h-48 Q62 186 62 170 z" fill="${P}" stroke="${D}" stroke-width="4"/><rect x="70" y="112" width="64" height="62" rx="10" fill="#c79bf0"/>
      <text x="102" y="138" text-anchor="middle" font-size="13" fill="#fff" ${F}>SPRAY</text><text x="102" y="156" text-anchor="middle" font-size="12" fill="#fff" ${F}>ANTI-</text><text x="102" y="170" text-anchor="middle" font-size="12" fill="#fff" ${F}>DRAMA</text>
      ${[[50, 120, 1], [150, 100, .8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${Math.cos(a / 57.3) * 11}" cy="${Math.sin(a / 57.3) * 11}" r="9" fill="${C}" stroke="${D}" stroke-width="2.5"/>`).join('')}<circle r="6" fill="#ffd84d"/></g>`).join('')}`],
    ['lixeira', 'Opiniões não pedidas', `<rect x="52" y="44" width="96" height="16" rx="6" fill="${R}" stroke="${D}" stroke-width="4"/><path d="M88 44 q12 -14 24 0" fill="none" stroke="${D}" stroke-width="4"/>
      <path d="M58 62 h84 l-8 118 h-68 z" fill="${C}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>${[72, 90, 108, 126].map(x => `<path d="M${x} 66 l${(x - 100) * .04} 108" stroke="${R}" stroke-width="8"/>`).join('')}
      <rect x="62" y="98" width="76" height="44" rx="6" fill="#fff" stroke="${D}" stroke-width="3"/><text x="100" y="116" text-anchor="middle" font-size="12" fill="${D}" ${F}>OPINIÕES</text><text x="100" y="133" text-anchor="middle" font-size="10" fill="${P}" ${F}>NÃO PEDIDAS</text>`],
    ['celular', 'Celular de flip', `<path d="M118 34 v-22" stroke="${D}" stroke-width="6" stroke-linecap="round"/><rect x="62" y="30" width="76" height="154" rx="20" fill="${R}" stroke="${D}" stroke-width="4"/><rect x="74" y="46" width="52" height="44" rx="6" fill="#bfe8ff" stroke="${D}" stroke-width="3"/>
      <text x="100" y="66" text-anchor="middle" font-size="10" fill="${D}" ${F}>1 nova</text><text x="100" y="80" text-anchor="middle" font-size="10" fill="${P}" ${F}>msg 💌</text>
      ${Array.from({ length: 12 }, (_, i) => `<rect x="${76 + (i % 3) * 17}" y="${104 + Math.floor(i / 3) * 18}" width="13" height="11" rx="4" fill="${C}" stroke="${D}" stroke-width="2"/>`).join('')}`],
    ['fita', 'Fita cassete', `<rect x="18" y="52" width="164" height="104" rx="10" fill="${R}" stroke="${D}" stroke-width="4"/><rect x="32" y="62" width="136" height="30" rx="4" fill="${CR}" stroke="${D}" stroke-width="3"/>
      <text x="100" y="84" text-anchor="middle" font-size="16" fill="${P}" ${FC}>mixtape 💗</text><rect x="50" y="98" width="100" height="34" rx="16" fill="#3b0a2c"/><circle cx="72" cy="115" r="12" fill="#fff"/><circle cx="128" cy="115" r="12" fill="#fff"/>
      <circle cx="72" cy="115" r="5" fill="${D}"/><circle cx="128" cy="115" r="5" fill="${D}"/><path d="M58 156 l10 -16 h64 l10 16" fill="${C}" stroke="${D}" stroke-width="3"/>`],
    ['patins', 'Patins', `<path d="M58 30 h46 l6 70 q40 4 52 24 q6 14 -10 18 h-98 q-8 0 -8 -10 z" fill="${C}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/><path d="M60 54 h46 M62 74 h46" stroke="${R}" stroke-width="6"/>
      ${[66, 86, 106].map(y => `<path d="M100 ${y - 6} l16 4" stroke="${D}" stroke-width="3"/>`).join('')}<rect x="44" y="142" width="122" height="12" rx="6" fill="${L}" stroke="${D}" stroke-width="3"/>
      ${[66, 144].map(x => `<circle cx="${x}" cy="168" r="16" fill="#ffd84d" stroke="${D}" stroke-width="4"/><circle cx="${x}" cy="168" r="5" fill="${D}"/>`).join('')}`],
    ['radio', 'Rádio de fita', `<path d="M64 52 v-16 h72 v16" fill="none" stroke="${D}" stroke-width="6"/><rect x="14" y="52" width="172" height="112" rx="18" fill="${R}" stroke="${D}" stroke-width="4"/>
      ${[56, 144].map(x => `<circle cx="${x}" cy="114" r="32" fill="${P}" stroke="${D}" stroke-width="4"/><circle cx="${x}" cy="114" r="18" fill="${C}" stroke="${D}" stroke-width="3"/><circle cx="${x}" cy="114" r="6" fill="${D}"/>`).join('')}
      <rect x="84" y="94" width="32" height="40" rx="4" fill="${C}" stroke="${D}" stroke-width="3"/>${[30, 46, 62, 130, 146, 162].map(x => `<rect x="${x}" y="62" width="10" height="10" rx="2" fill="${C}" stroke="${D}" stroke-width="2"/>`).join('')}`],
    ['cd', 'CD de mixtape', `<defs><linearGradient id="cd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4fb"/><stop offset=".35" stop-color="#ffd1ea"/><stop offset=".55" stop-color="#bfe8ff"/><stop offset=".75" stop-color="#feffc7"/><stop offset="1" stop-color="#c9c9d6"/></linearGradient></defs>
      <circle cx="100" cy="100" r="80" fill="url(#cd)" stroke="${D}" stroke-width="4"/><circle cx="100" cy="100" r="22" fill="#fff" stroke="${D}" stroke-width="3"/><circle cx="100" cy="100" r="9" fill="none" stroke="${D}" stroke-width="3"/>
      <text x="100" y="56" text-anchor="middle" font-size="16" fill="${P}" ${FC}>mix do verão</text><text x="100" y="154" text-anchor="middle" font-size="18" fill="${L}" ${FC}>2003 ♥</text>`],
    ['lua', 'Lua com soninho', `<path d="M128 22 A80 80 0 1 0 150 170 A64 64 0 1 1 128 22 Z" fill="#b9d3ff" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M78 92 q12 10 24 0" fill="none" stroke="${D}" stroke-width="4" stroke-linecap="round"/><path d="M82 100 l-4 6 M90 102 l0 7 M98 100 l4 6" stroke="${D}" stroke-width="2.5"/><circle cx="66" cy="120" r="9" fill="#ff9fcf" opacity=".7"/>
      <text x="150" y="70" font-size="22" fill="${L}" ${F}>z</text><text x="166" y="48" font-size="16" fill="${L}" ${F}>z</text>`],
    ['estrela', 'Hoje eu tô fofa', `<path d="M100 14 L124 72 L186 76 L138 116 L154 178 L100 144 L46 178 L62 116 L14 76 L76 72 Z" fill="#ffaed6" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
      <text x="100" y="104" text-anchor="middle" font-size="17" fill="#fff" ${F}>HOJE EU</text><text x="100" y="128" text-anchor="middle" font-size="19" fill="#fff" ${F}>TÔ FOFA</text>`],
    ['lava', 'Lâmpada de lava', `<path d="M76 30 h48 l-6 18 h-36 z" fill="${L}" stroke="${D}" stroke-width="4"/><path d="M82 48 h36 l26 104 h-88 z" fill="#ffe9a8" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="96" cy="80" rx="10" ry="14" fill="${P}"/><ellipse cx="110" cy="118" rx="16" ry="20" fill="${R}"/><circle cx="88" cy="136" r="9" fill="${L}"/><path d="M56 152 h88 l-12 34 h-64 z" fill="${L}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>`],
    ['carta', 'Cartinha de amor', `<rect x="20" y="48" width="160" height="112" rx="10" fill="${C}" stroke="${D}" stroke-width="4"/><path d="M22 52 L100 116 L178 52" fill="none" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M100 136 C82 124 76 112 84 104 C90 98 98 100 100 106 C102 100 110 98 116 104 C124 112 118 124 100 136 Z" fill="${P}" stroke="${D}" stroke-width="3"/>${[[42, 140], [158, 140], [40, 72], [160, 74]].map(([x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="16">✨</text>`).join('')}`],
    ['oculos', 'Óculos de coração', `<path d="M14 82 h12 M174 82 h12" stroke="${D}" stroke-width="6" stroke-linecap="round"/><path d="M86 88 q14 -10 28 0" fill="none" stroke="${D}" stroke-width="6"/>
      ${[56, 144].map(x => `<path d="M${x} 138 C${x - 36} 112 ${x - 46} 88 ${x - 34} 70 C${x - 24} 56 ${x - 6} 58 ${x} 74 C${x + 6} 58 ${x + 24} 56 ${x + 34} 70 C${x + 46} 88 ${x + 36} 112 ${x} 138 Z" fill="${P}" fill-opacity=".85" stroke="${D}" stroke-width="5"/><ellipse cx="${x - 14}" cy="84" rx="8" ry="5" fill="#fff" opacity=".7"/>`).join('')}`],
    ['tiara', 'Tiara', `<path d="M22 150 Q100 120 178 150 L166 166 Q100 140 34 166 Z" fill="#d9d9e6" stroke="${D}" stroke-width="4"/>
      <path d="M34 150 L48 92 L72 128 L100 52 L128 128 L152 92 L166 150 Q100 124 34 150 Z" fill="#f4f4fb" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M100 82 l10 14 l-10 14 l-10 -14 z" fill="${P}" stroke="${D}" stroke-width="3"/>${[[48, 92], [152, 92], [100, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${R}" stroke="${D}" stroke-width="3"/>`).join('')}`],
    ['festa', 'Pronta pra festa', `<rect x="12" y="42" width="176" height="116" rx="16" fill="#fff" stroke="${D}" stroke-width="4"/>
      <text x="100" y="88" text-anchor="middle" font-size="26" fill="${D}" ${F}>PRONTA</text><text x="100" y="118" text-anchor="middle" font-size="22" fill="${D}" ${F}>PRA</text><text x="100" y="148" text-anchor="middle" font-size="30" fill="${P}" ${F}>FESTAAA</text>`],
    ['vaidarcerto', 'Vai dar certo, bb', `<path d="${cor}" fill="#fff" stroke="#e01a4f" stroke-width="7"/>
      <text x="100" y="94" text-anchor="middle" font-size="24" fill="#e01a4f" ${F} transform="rotate(-6 100 94)">VAI DAR</text><text x="100" y="122" text-anchor="middle" font-size="26" fill="#e01a4f" ${F} transform="rotate(-6 100 122)">CERTO,</text><text x="104" y="148" text-anchor="middle" font-size="22" fill="#e01a4f" ${F} transform="rotate(-6 104 148)">BB</text>`],
    ['gatinho', 'Gatinho fazendo a unha', `<path d="M58 70 L64 28 L88 56 Q100 52 112 56 L136 28 L142 70 Q156 96 142 122 Q100 146 58 122 Q44 96 58 70 Z" fill="#2a2230" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
      <ellipse cx="82" cy="88" rx="11" ry="9" fill="#d9f26b"/><ellipse cx="118" cy="88" rx="11" ry="9" fill="#d9f26b"/><rect x="79" y="80" width="5" height="16" rx="2" fill="#111"/><rect x="115" y="80" width="5" height="16" rx="2" fill="#111"/>
      <path d="M96 104 l4 4 l4 -4" fill="#ff9fcf"/><path d="M60 128 Q100 196 140 128 L150 186 H50 Z" fill="#2a2230" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M124 150 L168 112" stroke="#f3e3c0" stroke-width="10" stroke-linecap="round"/><ellipse cx="124" cy="152" rx="12" ry="10" fill="#2a2230" stroke="${D}" stroke-width="3"/>`],
    ['batata', 'Batatinha', `${Array.from({ length: 9 }, (_, i) => `<rect x="${52 + i * 11}" y="${26 + (i % 3) * 10}" width="10" height="70" rx="3" fill="#ffd84d" stroke="#c99a12" stroke-width="2" transform="rotate(${(i - 4) * 4} ${57 + i * 11} 90)"/>`).join('')}
      <path d="M44 80 h112 l-14 104 h-84 z" fill="${R}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/><path d="M100 150 C84 140 78 130 84 122 C90 116 98 118 100 124 C102 118 110 116 116 122 C122 130 116 140 100 150 Z" fill="#fff"/>`],
    ['chiclete', 'Bolha de chiclete', `<circle cx="100" cy="98" r="78" fill="#ff9fcf" fill-opacity=".9" stroke="${D}" stroke-width="4"/><ellipse cx="70" cy="62" rx="20" ry="12" fill="#fff" opacity=".7" transform="rotate(-30 70 62)"/>
      <text x="100" y="116" text-anchor="middle" font-size="44" fill="#fff" ${F} stroke="${P}" stroke-width="2">POP!</text>`],
    ['disquete', 'Disquete', `<path d="M30 30 h120 l20 20 v120 h-140 z" fill="${P}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/><rect x="58" y="30" width="80" height="44" fill="#d9d9e6" stroke="${D}" stroke-width="3"/><rect x="112" y="38" width="16" height="28" fill="${D}"/>
      <rect x="48" y="96" width="104" height="70" rx="4" fill="#fff" stroke="${D}" stroke-width="3"/><text x="100" y="126" text-anchor="middle" font-size="16" fill="${P}" ${FC}>meus</text><text x="100" y="150" text-anchor="middle" font-size="16" fill="${P}" ${FC}>segredos</text>`],
    ['camera', 'Câmera digital', `<rect x="18" y="54" width="164" height="100" rx="16" fill="${R}" stroke="${D}" stroke-width="4"/><rect x="34" y="70" width="90" height="68" rx="8" fill="#bfe8ff" stroke="${D}" stroke-width="3"/>
      <path d="M48 124 l20 -24 l16 16 l12 -12 l22 20 z" fill="${C}"/><circle cx="104" cy="88" r="7" fill="#ffd84d"/><circle cx="154" cy="86" r="13" fill="${C}" stroke="${D}" stroke-width="3"/>
      ${[112, 132].map(y => `<rect x="142" y="${y - 6}" width="24" height="12" rx="6" fill="${C}" stroke="${D}" stroke-width="2"/>`).join('')}<rect x="130" y="44" width="34" height="12" rx="4" fill="${L}" stroke="${D}" stroke-width="3"/>`],
  ];
  const url = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  const doSvg = ([id, nome, inner]) => { const src = url(svg(inner)); const img = new Image(); img.src = src; return { id, nome, src, img }; };

  // ---------- turma da MA RY: ilustrações da própria marca + balão com frase ----------
  // (imagens do próprio site; montadas num canvas e guardadas como PNG para carimbar)
  const TURMA = [
    ['mary-bonito', 'Mary: bonito não basta', '/assets/mary-cabeca.webp', 'Bonito não basta.', 'dir'],
    ['mary-rodam', 'Mary: programas que rodam', '/assets/mary-cabeca.webp', 'Faço programas. Dos que rodam.', 'esq'],
    ['mary-caos', 'Mary: caos com método', '/assets/mary-cabeca.webp', 'Caos com método.', 'dir'],
    ['nena-deixa', 'Nena: deixa comigo', '/assets/nena.png?v=2', 'Deixa comigo.', 'dir'],
    ['nany-acho', 'Nany: já achei', '/assets/nany.png', 'Já achei seu arquivo!', 'esq'],
    ['mary-corpo', 'Mary bonequinha', '/assets/mary-bonequinha.webp', '', ''],
    ['logo', 'Logo MA RY', '/assets/ma-ry-logo-transparente.png', '', 'logo'],
  ];
  const carregar = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
  const arred = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const fonteFrase = s => `900 ${s}px "Arial Rounded MT Bold","Arial Black",Arial,sans-serif`;
  function linhas(g, t, max) { const out = []; let l = ''; for (const p of t.split(' ')) { const tl = l ? l + ' ' + p : p; if (g.measureText(tl).width > max && l) { out.push(l); l = p; } else l = tl; } if (l) out.push(l); return out; }
  function brilhoCanvas(g, x, y, r, cor) { g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x + r * .18, y - r * .18, x + r, y); g.quadraticCurveTo(x + r * .18, y + r * .18, x, y + r); g.quadraticCurveTo(x - r * .18, y + r * .18, x - r, y); g.quadraticCurveTo(x - r * .18, y - r * .18, x, y - r); g.fillStyle = cor; g.fill(); g.lineWidth = 4; g.strokeStyle = D; g.stroke(); }
  async function montarTurma([id, nome, src, frase, lado]) {
    const N = 400, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    const im = await carregar(src);
    if (lado === 'logo') {
      // logo num selo creme com borda pink, como etiqueta
      g.save(); g.translate(N / 2, N / 2); g.rotate(-.08);
      g.shadowColor = 'rgba(59,10,44,.3)'; g.shadowBlur = 8; g.shadowOffsetY = 6;
      arred(g, -180, -92, 360, 184, 40); g.fillStyle = '#fff'; g.fill(); g.shadowColor = 'transparent';
      arred(g, -168, -80, 336, 160, 32); g.fillStyle = CR; g.fill(); g.lineWidth = 8; g.strokeStyle = P; g.stroke();
      const k = Math.min(300 / im.width, 110 / im.height); g.drawImage(im, -im.width * k / 2, -im.height * k / 2 - 4, im.width * k, im.height * k);
      g.restore(); brilhoCanvas(g, 340, 96, 26, CR); brilhoCanvas(g, 62, 300, 18, P);
    } else {
      // ilustração (já tem contorno branco de adesivo)
      const area = frase ? 250 : 360, k = Math.min(area / im.width, area / im.height), w = im.width * k, h = im.height * k;
      const x = frase ? (lado === 'dir' ? 6 : N - w - 6) : (N - w) / 2, y = N - h - 6;
      g.shadowColor = 'rgba(59,10,44,.28)'; g.shadowBlur = 10; g.shadowOffsetY = 6; g.drawImage(im, x, y, w, h); g.shadowColor = 'transparent';
      if (frase) {
        g.font = fonteFrase(34); const ls = linhas(g, frase, 330), bw = Math.max(...ls.map(l => g.measureText(l).width)) + 44, bh = ls.length * 44 + 30;
        const bx = lado === 'dir' ? N - bw - 8 : 8, by = 14;
        const cauda = lado === 'dir' ? [bx + 30, by + bh - 4, bx + 6, by + bh + 46, bx + 70, by + bh - 4] : [bx + bw - 70, by + bh - 4, bx + bw - 6, by + bh + 46, bx + bw - 30, by + bh - 4];
        const forma = () => { arred(g, bx, by, bw, bh, 26); g.moveTo(cauda[0], cauda[1]); g.lineTo(cauda[2], cauda[3]); g.lineTo(cauda[4], cauda[5]); };
        g.lineJoin = 'round'; forma(); g.lineWidth = 18; g.strokeStyle = '#fff'; g.stroke();
        forma(); g.fillStyle = P; g.fill(); g.lineWidth = 5; g.strokeStyle = D; g.stroke();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; ls.forEach((l, i) => g.fillText(l, bx + bw / 2, by + 37 + i * 44));
        brilhoCanvas(g, lado === 'dir' ? bx + bw - 6 : bx + 6, by + 6, 16, CR);
      } else { brilhoCanvas(g, 330, 70, 24, CR); brilhoCanvas(g, 70, 120, 16, P); }
    }
    return { id, nome, src: cv.toDataURL('image/png') };
  }
  const objetos = lista.map(doSvg), frases = FRASES.map(doSvg);
  const turma = TURMA.map(([id, nome]) => ({ id, nome, src: '', img: new Image(), carregando: true }));
  window.MaryStickers = [...turma, ...frases, ...objetos];
  window.MaryStickersPronto = Promise.all(TURMA.map((t, i) => montarTurma(t).then(r => { turma[i].src = r.src; turma[i].img.src = r.src; turma[i].carregando = false; }).catch(() => { const k = window.MaryStickers.indexOf(turma[i]); if (k >= 0) window.MaryStickers.splice(k, 1); })));
})();
