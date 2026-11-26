// Bichinho virtual da MA RY em pixel art: nasce do ovo, cresce em fases (bebê, criança, adulto),
// come (25 comidas compradas com corações na lojinha), brinca (Glitter Dance e Pega corações), dorme com a luz apagada, faz cocô, fica doente e toma remédio.
// A casinha tem janela com dia e noite de verdade. O estado fica só neste navegador e o tempo
// continua passando com a janela fechada.
(function bichinho() {
  const box = document.getElementById('jogo-bichinho');
  if (!box) return;
  const CHAVE = 'mary-bichinho-v2', HORA = 3600e3;
  const QUEDA = { fome: 8, alegria: 6, energia: 6 };          // pontos por hora acordado (0–100)
  // Comidas compradas com corações (♥). ids antigos (refeicao, fruta, suco, pizza, cupcake, brigadeiro) continuam iguais.
  // tipo 'lanche' conta como doce/besteira (muitos seguidos dão dor de barriga); 'refeição' é comida de verdade.
  const COMIDAS = [
    { id: 'brigadeiro', nome: 'Brigadeiro', cat: 'doces', preco: 4, tipo: 'lanche', fome: 6, alegria: 22, peso: 2 },
    { id: 'cupcake', nome: 'Cupcake', cat: 'doces', preco: 5, tipo: 'lanche', fome: 10, alegria: 15, peso: 2 },
    { id: 'donut', nome: 'Rosquinha', cat: 'doces', preco: 6, tipo: 'lanche', fome: 12, alegria: 18, peso: 3 },
    { id: 'pirulito', nome: 'Pirulito', cat: 'doces', preco: 3, tipo: 'lanche', fome: 3, alegria: 14, peso: 1 },
    { id: 'algodao', nome: 'Algodão-doce', cat: 'doces', preco: 5, tipo: 'lanche', fome: 4, alegria: 20, peso: 1, reacao: 'nuvem' },
    { id: 'sorvete', nome: 'Sorvete', cat: 'doces', preco: 6, tipo: 'lanche', fome: 8, alegria: 20, peso: 2, reacao: 'frio' },
    { id: 'chiclete', nome: 'Chiclete', cat: 'doces', preco: 2, tipo: 'lanche', fome: 0, alegria: 12, peso: 0, reacao: 'bola' },
    { id: 'fruta', nome: 'Morango', cat: 'frutas', preco: 3, tipo: 'refeição', fome: 15, alegria: 4, peso: 0, saude: true },
    { id: 'maca', nome: 'Maçã', cat: 'frutas', preco: 3, tipo: 'refeição', fome: 16, alegria: 3, peso: 0, saude: true },
    { id: 'banana', nome: 'Banana', cat: 'frutas', preco: 3, tipo: 'refeição', fome: 18, alegria: 3, energia: 4, peso: 0, saude: true },
    { id: 'uva', nome: 'Uvinhas', cat: 'frutas', preco: 4, tipo: 'refeição', fome: 14, alegria: 6, peso: 0, saude: true },
    { id: 'melancia', nome: 'Melancia', cat: 'frutas', preco: 5, tipo: 'refeição', fome: 18, alegria: 8, energia: 3, peso: 0, saude: true },
    { id: 'cereja', nome: 'Cerejas', cat: 'frutas', preco: 4, tipo: 'refeição', fome: 12, alegria: 7, peso: 0, saude: true },
    { id: 'refeicao', nome: 'Arroz e feijão', cat: 'refeicoes', preco: 6, tipo: 'refeição', fome: 30, alegria: 0, peso: 1 },
    { id: 'macarrao', nome: 'Macarrão', cat: 'refeicoes', preco: 7, tipo: 'refeição', fome: 32, alegria: 6, peso: 2 },
    { id: 'sopa', nome: 'Sopinha', cat: 'refeicoes', preco: 5, tipo: 'refeição', fome: 24, alegria: 2, peso: 1, saude: true },
    { id: 'sanduiche', nome: 'Sanduíche', cat: 'refeicoes', preco: 6, tipo: 'refeição', fome: 26, alegria: 6, peso: 2 },
    { id: 'pizza', nome: 'Pizza', cat: 'refeicoes', preco: 8, tipo: 'lanche', fome: 22, alegria: 12, peso: 3 },
    { id: 'coxinha', nome: 'Coxinha', cat: 'refeicoes', preco: 5, tipo: 'lanche', fome: 18, alegria: 10, peso: 3 },
    { id: 'suco', nome: 'Suco', cat: 'bebidas', preco: 4, tipo: 'refeição', fome: 8, alegria: 3, energia: 6, peso: 0, saude: true },
    { id: 'leite', nome: 'Leitinho', cat: 'bebidas', preco: 3, tipo: 'refeição', fome: 10, alegria: 2, energia: 4, peso: 0, saude: true },
    { id: 'agua', nome: 'Água', cat: 'bebidas', preco: 1, tipo: 'refeição', fome: 2, alegria: 1, energia: 2, peso: 0, saude: true },
    { id: 'cafe', nome: 'Cafezinho', cat: 'bebidas', preco: 5, tipo: 'lanche', fome: 2, alegria: 6, energia: 25, peso: 0, reacao: 'agitada' },
    { id: 'milkshake', nome: 'Milk-shake', cat: 'bebidas', preco: 7, tipo: 'lanche', fome: 12, alegria: 18, peso: 3 },
    { id: 'bolo', nome: 'Bolo de festa', cat: 'especiais', preco: 20, tipo: 'lanche', fome: 20, alegria: 45, peso: 3, reacao: 'festa' },
    { id: 'estrela', nome: 'Estrelinha doce', cat: 'especiais', preco: 25, tipo: 'refeição', fome: 15, alegria: 35, energia: 30, peso: 0, saude: true, cura: true, reacao: 'brilho' },
    { id: 'pimenta', nome: 'Pimentinha', cat: 'especiais', preco: 4, tipo: 'lanche', fome: 4, alegria: 10, peso: 0, reacao: 'fogo' },
    { id: 'pocao', nome: 'Poção arco-íris', cat: 'especiais', preco: 30, tipo: 'refeição', fome: 25, alegria: 40, energia: 40, peso: 0, saude: true, cura: true, reacao: 'arcoiris' },
  ];
  const CATS = [['doces', 'Doces'], ['frutas', 'Frutas'], ['refeicoes', 'Refeições'], ['bebidas', 'Bebidas'], ['especiais', 'Especiais'], ['perfumaria', 'Perfumaria']];
  // mais itens nas lojinhas (pedido da fundadora)
  COMIDAS.push(
    { id: 'pudim', nome: 'Pudim', cat: 'doces', preco: 6, tipo: 'lanche', fome: 10, alegria: 20, peso: 2 },
    { id: 'picole', nome: 'Picolé', cat: 'doces', preco: 4, tipo: 'lanche', fome: 4, alegria: 16, peso: 1, reacao: 'frio' },
    { id: 'bombom', nome: 'Bombom', cat: 'doces', preco: 3, tipo: 'lanche', fome: 4, alegria: 15, peso: 1 },
    { id: 'cookie', nome: 'Cookie', cat: 'doces', preco: 4, tipo: 'lanche', fome: 8, alegria: 14, peso: 2 },
    { id: 'macaron', nome: 'Macaron', cat: 'doces', preco: 7, tipo: 'lanche', fome: 5, alegria: 24, peso: 1 },
    { id: 'abacaxi', nome: 'Abacaxi', cat: 'frutas', preco: 5, tipo: 'refeição', fome: 17, alegria: 6, energia: 3, peso: 0, saude: true },
    { id: 'kiwi', nome: 'Kiwi', cat: 'frutas', preco: 4, tipo: 'refeição', fome: 14, alegria: 5, energia: 4, peso: 0, saude: true },
    { id: 'laranja', nome: 'Laranja', cat: 'frutas', preco: 3, tipo: 'refeição', fome: 15, alegria: 4, energia: 3, peso: 0, saude: true },
    { id: 'paodequeijo', nome: 'Pão de queijo', cat: 'refeicoes', preco: 4, tipo: 'lanche', fome: 16, alegria: 10, peso: 2 },
    { id: 'hamburguer', nome: 'Hambúrguer', cat: 'refeicoes', preco: 9, tipo: 'lanche', fome: 34, alegria: 14, peso: 4 },
    { id: 'batata', nome: 'Batata frita', cat: 'refeicoes', preco: 6, tipo: 'lanche', fome: 18, alegria: 14, peso: 3 },
    { id: 'sushi', nome: 'Sushi', cat: 'refeicoes', preco: 8, tipo: 'refeição', fome: 26, alegria: 10, peso: 1, saude: true },
    { id: 'achocolatado', nome: 'Achocolatado', cat: 'bebidas', preco: 4, tipo: 'lanche', fome: 10, alegria: 10, energia: 6, peso: 2 },
    { id: 'aguacoco', nome: 'Água de coco', cat: 'bebidas', preco: 4, tipo: 'refeição', fome: 6, alegria: 5, energia: 8, peso: 0, saude: true },
    { id: 'cha', nome: 'Chazinho', cat: 'bebidas', preco: 3, tipo: 'refeição', fome: 3, alegria: 6, energia: 2, peso: 0, saude: true },
    { id: 'coracao', nome: 'Bombom de coração', cat: 'especiais', preco: 15, tipo: 'lanche', fome: 8, alegria: 40, peso: 1, reacao: 'festa' },
    { id: 'gelatina', nome: 'Gelatina arco-íris', cat: 'especiais', preco: 12, tipo: 'lanche', fome: 10, alegria: 30, energia: 10, peso: 1, reacao: 'arcoiris' },
  );
  // perfumaria (pedido da fundadora): não mata a fome; deixa cheirosa (banho) e feliz
  COMIDAS.push(
    { id: 'ops', nome: 'Ops!', cat: 'perfumaria', preco: 8, tipo: 'perfume', banho: 25, alegria: 12, cor: ['#fff3a6', '#ff9a3c'], fala: 'Ops! Cheirinho de fruta! 🍊' },
    { id: 'macherie', nome: 'Ma Chérie', cat: 'perfumaria', preco: 12, tipo: 'perfume', banho: 30, alegria: 16, cor: ['#ffe3f1', '#e0157a'], fala: 'Ma Chérie! Chiquérrima, ma chère! 💋' },
    { id: 'mamaebebe', nome: 'Mamãe e Bebê', cat: 'perfumaria', preco: 9, tipo: 'perfume', banho: 35, alegria: 8, energia: 6, cor: ['#ffffff', '#9ed8ff'], fala: 'Cheirinho de neném! Calminha e fofa 🍼' },
    { id: 'petit', nome: 'Petit', cat: 'perfumaria', preco: 7, tipo: 'perfume', banho: 22, alegria: 14, cor: ['#f3e6ff', '#b07ce8'], fala: 'Petit! Pequenininha e perfumada 🎀' },
    { id: 'capricho', nome: 'Capricho', cat: 'perfumaria', preco: 10, tipo: 'perfume', banho: 28, alegria: 20, cor: ['#e9fff4', '#3fbf8a'], fala: 'Capricho! Ficou a rainha do recreio 💅' },
  );
  const COMIDA = Object.fromEntries(COMIDAS.map(c => [c.id, c]));
  const REACOES = { nuvem: 'Que fofinho! Parece uma nuvem! ☁️', frio: 'Brrr! Que geladinho! 🥶', bola: 'Fez uma bola de chiclete enorme! 🫧', agitada: 'Cafezinho! Tá elétrica! ⚡', festa: 'É festa! Parabéns pra quem? Pra ela! 🎉', brilho: 'Brilhou inteira! Ficou nova em folha! ✨', fogo: 'Ardeu! Saiu fumaça pela orelha! 🔥', arcoiris: 'Virou um arco-íris! 🌈' };
  const ICONES = [['comer', 'Comer'], ['luz', 'Luz'], ['brincar', 'Brincar'], ['limpar', 'Limpar'], ['remedio', 'Remédio'], ['status', 'Status'], ['banho', 'Banho']];
  // barra de botões grandes fora do aparelho (mais fácil que ficar apertando A/B/C)
  const RAPIDOS = [['comer', '🍽️', 'Comer'], ['banho', '🛁', 'Banho'], ['limpar', '🧹', 'Faxina'], ['brincar', '🎮', 'Brincar'], ['luz', '💡', 'Luz'], ['remedio', '💊', 'Remédio'], ['status', '📋', 'Status']];
  const CORES = [['rosa', 'Rosa'], ['lilas', 'Lilás'], ['azul', 'Azul'], ['menta', 'Menta'], ['glitter', 'Glitter']];
  const FASES = { ovo: 'ovo', bebe: 'bebê', crianca: 'criança', adulto: 'adulto' };
  // ---------- personalizar: 4 modelos de bichinha (pedido da fundadora) ----------
  const MODELOS = [
    { id: 'glitter', nome: 'Glitter clássica', c0: '#ffe3f1', c1: '#ffaad6', c2: '#ee6aab', pe: '#e8609f' },
    { id: 'gatinha', nome: 'Gatinha', c0: '#f3e8ff', c1: '#cdaaf5', c2: '#9b6ad8', pe: '#8a55c8', orelha: 'gato' },
    { id: 'coelhinha', nome: 'Coelhinha', c0: '#ffffff', c1: '#fff1e0', c2: '#f0c9a6', pe: '#e9b48a', orelha: 'coelho' },
    { id: 'unicornio', nome: 'Unicórnio', c0: '#eafff6', c1: '#a8ecd2', c2: '#4fc49a', pe: '#3aa880', chifre: true },
  ];
  const MODELO = Object.fromEntries(MODELOS.map(m => [m.id, m]));
  const modeloAtual = () => MODELO[p.modelo] || MODELOS[0];
  // ---------- Shopping: roupinhas (uma por lugar: cabeça, rosto, pescoço e corpo) ----------
  const ROUPAS = [
    { id: 'bone', nome: 'Boné rosa', slot: 'cabeca', preco: 15 }, { id: 'bruxa', nome: 'Chapéu de bruxinha', slot: 'cabeca', preco: 25 },
    { id: 'tiara', nome: 'Tiara de princesa', slot: 'cabeca', preco: 30 }, { id: 'gorro', nome: 'Gorrinho de inverno', slot: 'cabeca', preco: 18 },
    { id: 'flor', nome: 'Florzinha', slot: 'cabeca', preco: 8 }, { id: 'fone', nome: 'Fone de ouvido', slot: 'cabeca', preco: 20 },
    { id: 'oc-coracao', nome: 'Óculos de coração', slot: 'rosto', preco: 15 }, { id: 'oc-sol', nome: 'Óculos escuros', slot: 'rosto', preco: 12 },
    { id: 'cachecol', nome: 'Cachecol', slot: 'pescoco', preco: 12 }, { id: 'colar', nome: 'Colar de pérolas', slot: 'pescoco', preco: 20 },
    { id: 'gravata', nome: 'Gravatinha borboleta', slot: 'pescoco', preco: 10 }, { id: 'tutu', nome: 'Saia tutu', slot: 'corpo', preco: 22 },
    { id: 'capa', nome: 'Capa de heroína', slot: 'corpo', preco: 28 },
  ];
  const ROUPA = Object.fromEntries(ROUPAS.map(r => [r.id, r]));
  const LUGAR = { cabeca: 'cabeça', rosto: 'rosto', pescoco: 'pescoço', corpo: 'corpo' };
  const hojeStr = () => new Date().toLocaleDateString('sv-SE');
  const novo = (nome, cor) => ({ nome: nome || 'Glitter', cor: cor || 'rosa', nasceu: Date.now(), chocou: false, toquesOvo: 0, visto: Date.now(), fome: 70, alegria: 70, energia: 80, higiene: 100, peso: 5, cocos: 0, doente: false, docesSeguidos: 0, dormindo: false, desdeCoco: 0, cuidado: 0, estilo: '', fase: 'ovo', mudo: false, dia: hojeStr(), hoje: { refeicoes: 0, lanches: 0, brincou: 0, sonoMin: 0 }, ontemSonoMin: 0, totalLanches: 0, totalRefeicoes: 0 });
  const EXTRAS = () => ({ moedas: 30, inventario: {}, danceRecorde: 0, mesadaDia: '', carinhoDia: '', carinhoN: 0, lojaCat: 'doces', modelo: 'glitter', guarda: {}, veste: {}, shopDep: 'comidas', banho: 100, perfeitoDia: '', perfeitoN: 0, perfeitoUlt: 0 });
  // banho: a bichinha se suja com o tempo, brincando e comendo; o banho deixa ela cheirosa de novo
  const SUJA = { hora: 5, jogo: 10, comer: 2 };
  // cuidado perfeito: todos os medidores cheios (90 ou mais) dão corações (até 3 vezes por dia, com 2 h entre uma e outra)
  const PERFEITO = { minimo: 90, premio: 15, porDia: 3, intervalo: 2 * 3600e3 };
  const ler = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE));
      // Bichinhos antigos já nascidos continuam como estão (sem voltar a ser ovo).
      if (v) return { ...novo(v.nome), ...EXTRAS(), chocou: true, ...v, fase: v.fase || 'bebe', totalLanches: v.totalLanches ?? v.hoje?.lanches ?? 0, totalRefeicoes: v.totalRefeicoes ?? v.hoje?.refeicoes ?? 0 };
      const v1 = JSON.parse(localStorage.getItem('mary-bichinho-v1'));
      return v1 ? { ...novo(v1.nome), ...EXTRAS(), chocou: true, fase: 'bebe', nasceu: v1.nasceu || Date.now() } : null;
    } catch { return null; }
  };
  const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch {} };
  let p = ler() || { ...novo(), ...EXTRAS() };
  let tela = 'pet', sel = -1, menuSel = 0, statusPag = 0, anim = null, tick = 0, x = 16, dir = 1, jogo = null, msg = '', avisoAntes = false;

  // ---------- som 8 bits ----------
  let ac = null;
  function bip(notas) {
    if (p.mudo) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = ac || new C(); if (ac.state === 'suspended') ac.resume();
      let t = ac.currentTime + .01;
      for (const [f, d] of notas) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.setValueAtTime(0, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .01); t += d + .02;
      }
    } catch {}
  }
  const BIP = { clique: [[1760, .03]], ok: [[1320, .05], [1760, .07]], erro: [[220, .12]], alerta: [[1568, .07], [0, .05], [1568, .07], [0, .05], [1568, .07]], feliz: [[1047, .06], [1319, .06], [1568, .06], [2093, .1]], nasceu: [[523, .08], [659, .08], [784, .08], [1047, .2]], evolui: [[523, .07], [784, .07], [1047, .07], [784, .07], [1047, .07], [1568, .2]],
    moeda: [[1976, .05], [2637, .12]], perdeu: [[330, .05]], dormir: [[784, .08], [523, .16]], acordar: [[523, .08], [784, .16]], remedio: [[659, .06], [880, .06], [1175, .12]] };

  // ---------- tempo e fases ----------
  const idadeH = () => (Date.now() - p.nasceu) / HORA;
  function faseAtual() {
    if (!p.chocou) return 'ovo';
    const h = idadeH();
    return h < 6 ? 'bebe' : h < 48 ? 'crianca' : 'adulto';
  }
  function passarTempo() {
    const agora = Date.now(), h = Math.min((agora - p.visto) / HORA, 72);
    if (p.dia !== hojeStr()) { p.ontemSonoMin = p.hoje.sonoMin; p.hoje = { refeicoes: 0, lanches: 0, brincou: 0, sonoMin: 0 }; p.dia = hojeStr(); }
    if (!p.chocou) { if (agora - p.nasceu > 60e3) chocar(); p.visto = agora; return; }
    if (p.dormindo) {
      p.energia = Math.min(100, p.energia + 22 * h); p.fome = Math.max(0, p.fome - 2 * h); p.alegria = Math.max(0, p.alegria - 1 * h);
      p.hoje.sonoMin += h * 60;
      if (p.energia >= 100) { p.dormindo = false; msg = 'Bom dia! ☀'; }
    } else {
      for (const k in QUEDA) p[k] = Math.max(0, p[k] - QUEDA[k] * h);
      p.banho = Math.max(0, (p.banho ?? 100) - SUJA.hora * h);
      p.desdeCoco += h; while (p.desdeCoco >= 3) { p.desdeCoco -= 3; p.cocos = Math.min(4, p.cocos + 1); }
      if (p.energia <= 0) { p.dormindo = true; msg = 'Apagou de sono…'; }
    }
    // descuido: horas com alguma necessidade zerada pesam no estilo de adulto
    if ((p.fome <= 0 || p.alegria <= 0) && h > .2) p.cuidado = Math.max(-50, p.cuidado - h);
    p.higiene = Math.max(0, 100 - p.cocos * 25);
    if (!p.doente && (p.cocos >= 3 || p.fome <= 0) && h > 0 && Math.random() < Math.min(1, h)) p.doente = true;
    const f = faseAtual();
    if (f !== p.fase) {
      if (f === 'adulto' && !p.estilo) p.estilo = p.cuidado >= 15 && p.totalLanches <= p.totalRefeicoes ? 'coroa' : p.totalLanches > p.totalRefeicoes ? 'oculos' : 'laco';
      p.fase = f; msg = `${p.nome} cresceu! Agora é ${FASES[f]}. ✨`; anim = { tipo: 'evolui', ate: Date.now() + 2600 }; bip(BIP.evolui);
    }
    p.visto = agora;
  }
  function chocar() { p.chocou = true; p.nasceu = Date.now(); p.fase = 'bebe'; msg = `Nasceu! Diga oi para ${p.nome}. 🐣`; anim = { tipo: 'nasceu', ate: Date.now() + 2200 }; bip(BIP.nasceu); }
  const horasAte = (valor, limite, porHora) => valor <= limite ? 0 : (valor - limite) / porHora;
  const fmtH = h => { if (h <= 0) return 'agora'; const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`; };
  const coracoes = v => { const n = Math.round(v / 25); return '<span class="bv-cor">' + '♥'.repeat(n) + '</span><span class="bv-cor-vazio">' + '♥'.repeat(4 - n) + '</span>'; };
  const idade = () => { if (!p.chocou) return 'ovo'; const d = Math.floor(idadeH() / 24); return d ? `${d} dia${d > 1 ? 's' : ''}` : `${Math.max(0, Math.floor(idadeH()))}h de vida`; };
  const media = () => (p.fome + p.alegria + p.energia + p.higiene + (p.banho ?? 100)) / 5;
  const precisa = () => p.chocou && !p.dormindo && (p.fome <= 25 || p.alegria <= 25 || p.cocos > 0 || p.doente || p.energia <= 15 || (p.banho ?? 100) <= 25);
  const sujar = n => { p.banho = Math.max(0, (p.banho ?? 100) - n); };
  // todos os quadros cheios → prêmio em corações (com limite, para não virar fábrica de moedas)
  function cuidadoPerfeito() {
    if (!p.chocou || p.dormindo || p.doente || p.cocos) return;
    const m = PERFEITO.minimo; if (p.fome < m || p.alegria < m || p.energia < m || p.higiene < m || (p.banho ?? 100) < m) return;
    if (p.perfeitoDia !== hojeStr()) { p.perfeitoDia = hojeStr(); p.perfeitoN = 0; }
    if (p.perfeitoN >= PERFEITO.porDia || Date.now() - (p.perfeitoUlt || 0) < PERFEITO.intervalo) return;
    p.perfeitoN++; p.perfeitoUlt = Date.now(); p.cuidado += 2;
    ganhar(PERFEITO.premio, 'cuidado perfeito!'); msg = `Todos os quadros cheios! ${p.nome} está radiante: +${PERFEITO.premio} ♥ 🌟`;
    anim = { tipo: 'feliz', ate: Date.now() + 2200 }; setTimeout(() => bip(BIP.evolui), 400);
  }

  // ---------- pixel art ----------
  const W = 48, H = 32, S = 4;
  const PAL = { k: '#3b0a2c', p: '#ff9ccf', P: '#e8609f', w: '#ffffff', m: '#e41486', c: '#ff5fa8', y: '#ffd84d', Y: '#d99a00', b: '#7a4a12', B: '#4e2e08', g: '#3fae3a', r: '#e0204a', l: '#fff1f8', o: '#ff9a62', v: '#b07ce8', x: '#8a7a86', d: '#1a1a1a', s: '#9ed8ff' };
  const SPR = {
    ovo: { px: ['....kkkk....', '...kllllk...', '..kllmlllk..', '.klllllllPk.', '.kllllmllPk.', 'kllmlllllPPk', 'klllllllmlPk', 'kllllmllllPk', 'klmlllllllPk', '.kllllllmPk.', '.kllmlllPPk.', '..klllllPk..', '...kkkkkk...'] },
    bebe: { px: ['...kkkk...', '..kppppk..', '.kpwppppk.', 'kpwpppppPk', 'kpppppppPk', 'kpppppPPPk', '.kppPPPPk.', '..kkkkkk..'], olhos: [[3, 3], [6, 3]], alto: 1, boca: [4, 5, 2], bochechas: [[2, 5], [7, 5]] },
    crianca: { px: ['....m....m....', '....mm..mm....', '.....mmmm.....', '...kkkkkkkk...', '..kppppppppk..', '.kpwwpppppppk.', '.kpwpppppppPk.', 'kppppppppppPPk', 'kppppppppppPPk', 'kpppppppppPPPk', '.kppppppPPPPk.', '..kkPPPPPPkk..', '...kk....kk...'], olhos: [[4, 6], [9, 6]], alto: 2, boca: [6, 9, 2], bochechas: [[3, 8], [10, 8]], laco: 3 },
    adulto: { px: ['.....m....m.....', '.....mm..mm.....', '......mmmm......', '....kkkkkkkk....', '...kppppppppk...', '..kpwwpppppppk..', '..kpwppppppppk..', '.kppppppppppppk.', 'kkppppppppppppkk', 'kpkppppppppPPkpk', '.kkppppppppPPkk.', '..kpppppppPPPk..', '..kppppppPPPPk..', '...kPPPPPPPPk...', '....kkkkkkkk....', '....kk....kk....'], olhos: [[5, 7], [10, 7]], alto: 2, boca: [7, 10, 2], bochechas: [[4, 9], [11, 9]], laco: 3 },
  };
  const COMIDA_PX = {
    refeicao: ['........', '..wwww..', '.wwbwbw.', 'wbwwbwwb', 'kkkkkkkk', '.kmmmmk.', '..kkkk..', '........'],
    fruta: ['...gg...', '..gggg..', '.rrrrrr.', 'rrwrrwrr', 'rrrrrrrr', '.rrwrrr.', '..rrrr..', '...rr...'],
    suco: ['....g...', '...g....', '.kkgkkk.', '.kooook.', '.koowok.', '.kooook.', '.kooook.', '..kkkk..'],
    pizza: ['oooooooo', '.yryyry.', '.yyyyyy.', '..yryy..', '..yyyy..', '...yr...', '...yy...', '........'],
    cupcake: ['...rr...', '..llll..', '.llplll.', 'lllllpll', 'kkkkkkkk', '.kykyky.', '.kykyky.', '..kkkk..'],
    brigadeiro: ['..y..y..', '.bbbbbb.', 'bbybbybb', 'bbbbybbb', 'bybbbbyb', '.bbbbbb.', '.mmmmmm.', '..mmmm..'],
  };
  const MINI = {
    coco: ['...b..', '..bb..', '.bbbb.', 'bbBbbb', 'bbbbBb'],
    coracao: ['.r.r.', 'rrrrr', '.rrr.', '..r..'],
    brilho: ['.w.', 'www', '.w.'],
    remedio: ['kkkkkk', 'krrwwk', 'kkkkkk'],
    z: ['lll', '.l.', 'lll'],
    seta_e: ['..k', '.kk', 'kkk', '.kk', '..k'],
    seta_d: ['k..', 'kk.', 'kkk', 'kk.', 'k..'],
    coroa: ['y.y.y', 'yyyyy', 'yryry', 'yyyyy'],
    sol: ['.yy.', 'yyyy', 'yyyy', '.yy.'],
    lua: ['yy..', '.yy.', '.yy.', 'yy..'],
  };
  let cvs, ctx;
  const px = (cx, cy, c) => { cx = Math.round(cx); cy = Math.round(cy); if (cx < 0 || cy < 0 || cx >= W || cy >= H) return; ctx.fillStyle = PAL[c] || c; ctx.fillRect(cx * S, cy * S, S, S); };
  const desenha = (rows, ox, oy, cols) => rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.' && (cols === undefined || i < cols)) px(ox + i, oy + j, c); }));

  function casinha() {
    const hora = new Date().getHours(), dia = hora >= 6 && hora < 18;
    for (let y = 0; y < 26; y++) for (let x2 = 0; x2 < W; x2++) px(x2, y, x2 % 6 < 3 ? '#ffeaf5' : '#ffdcee');
    for (let x2 = 0; x2 < W; x2++) { px(x2, 26, '#e88cbc'); for (let y = 27; y < H; y++) px(x2, y, (x2 + y) % 4 < 2 ? '#f7b7d6' : '#f3a9cd'); }
    // janela com o céu de verdade (dia ou noite pelo relógio)
    for (let y = 3; y < 13; y++) for (let x2 = 34; x2 < 45; x2++) px(x2, y, y === 3 || y === 12 || x2 === 34 || x2 === 44 || x2 === 39 || y === 8 ? '#ffffff' : dia ? PAL.s : '#2b2b55');
    if (dia) desenha(MINI.sol, 35, 4); else { desenha(MINI.lua, 41, 4); px(36, 10, 'w'); px(42, 10, 'w'); px(37, 5, 'w'); }
    // plantinha
    desenha(['.g.g.', 'ggggg', '.ggg.', '.kkk.', '.kmk.', '.kkk.'], 2, 20);
  }
  // A bichinha é desenhada em traço liso (não em pixel), para enxergar melhor. Ocupa o mesmo espaço do desenho antigo,
  // então posições, jogos e colisões continuam iguais.
  function contorno(g, larg = 2.6) { g.lineWidth = larg; g.strokeStyle = '#3b0a2c'; g.stroke(); }
  function olho(g, ex, ey, r, exp, lado) {
    g.save(); g.fillStyle = '#3b0a2c'; g.strokeStyle = '#3b0a2c'; g.lineWidth = 2.4;
    const piscando = exp === 'normal' && tick % 24 === 0;
    if (exp === 'dorme' || piscando) { g.beginPath(); g.arc(ex, ey - r * .2, r, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
    else if (exp === 'feliz') { g.beginPath(); g.arc(ex, ey + r * .5, r, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
    else if (exp === 'doente') { g.beginPath(); g.moveTo(ex - r * .8, ey - r * .8); g.lineTo(ex + r * .8, ey + r * .8); g.moveTo(ex + r * .8, ey - r * .8); g.lineTo(ex - r * .8, ey + r * .8); g.stroke(); }
    else {
      const dx = exp === 'olha_e' ? -r * .45 : exp === 'olha_d' ? r * .45 : 0;
      g.beginPath(); g.ellipse(ex + dx, ey, r * .85, r * 1.1, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + dx - r * .3, ey - r * .4, r * .36, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(ex + dx + r * .3, ey + r * .35, r * .16, 0, Math.PI * 2); g.fill();
      if (exp === 'triste' && lado === 2) { g.fillStyle = '#7cc8ff'; g.beginPath(); g.moveTo(ex + r * .9, ey + r * .9); g.quadraticCurveTo(ex + r * 1.5, ey + r * 1.9, ex + r * .9, ey + r * 2.1); g.quadraticCurveTo(ex + r * .3, ey + r * 1.9, ex + r * .9, ey + r * .9); g.fill(); }
    }
    g.restore();
  }
  function boca(g, cx, cy, w, exp) {
    g.save(); g.strokeStyle = '#3b0a2c'; g.lineWidth = 2.4; g.fillStyle = '#a4086b';
    if (exp === 'feliz') { g.beginPath(); g.moveTo(cx - w / 2, cy - 2); g.quadraticCurveTo(cx, cy + w * .9, cx + w / 2, cy - 2); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff8fbf'; g.beginPath(); g.ellipse(cx, cy + w * .3, w * .22, w * .13, 0, 0, Math.PI * 2); g.fill(); }
    else if (exp === 'come') { g.beginPath(); g.ellipse(cx, cy + 1, w * .3, tick % 2 ? w * .32 : w * .12, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else if (exp === 'triste' || exp === 'doente') { g.beginPath(); g.arc(cx, cy + w * .55, w * .45, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); }
    else if (exp === 'dorme') { g.beginPath(); g.arc(cx, cy, w * .14, 0, Math.PI * 2); g.stroke(); }
    else { g.beginPath(); g.arc(cx, cy - w * .2, w * .4, .2 * Math.PI, .8 * Math.PI); g.stroke(); }
    g.restore();
  }
  function laco(g, cx, cy, s) {
    g.save(); g.fillStyle = '#e41486'; g.strokeStyle = '#3b0a2c'; g.lineWidth = 2;
    for (const lado of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy); g.bezierCurveTo(cx + lado * s * 1.4, cy - s * 1.1, cx + lado * s * 1.6, cy + s * .9, cx, cy); g.fill(); g.stroke(); }
    g.beginPath(); g.arc(cx, cy, s * .32, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#ffffff99'; g.beginPath(); g.ellipse(cx - s * .75, cy - s * .2, s * .22, s * .12, -.5, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function coroa(g, cx, cy, s) {
    g.save(); g.fillStyle = '#ffd84d'; g.strokeStyle = '#7a4a12'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - s, cy + s * .5); g.lineTo(cx - s, cy - s * .4); g.lineTo(cx - s * .5, cy + s * .1); g.lineTo(cx, cy - s * .7); g.lineTo(cx + s * .5, cy + s * .1); g.lineTo(cx + s, cy - s * .4); g.lineTo(cx + s, cy + s * .5); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#e0204a'; g.beginPath(); g.arc(cx, cy + s * .15, s * .16, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function bicho(ox, oy, exp) {
    const f = p.fase === 'ovo' ? 'ovo' : p.fase, spr = SPR[f], g = ctx;
    const sw = spr.px[0].length, sh = spr.px.length, X = ox * S, Y = oy * S, Wp = sw * S, Hp = sh * S;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    if (f === 'ovo') {
      const bal = p.toquesOvo > 0 || tick % 8 < 2 ? (tick % 2 ? 1 : -1) : 0;
      const cx = X + Wp / 2, base = Y + Hp - 1;
      g.translate(cx, base); g.rotate(bal * .09);
      const rx = Wp / 2 - 2, ry = Hp / 2 - 1;
      const gr = g.createRadialGradient(-rx * .35, -ry * 1.4, 2, 0, -ry, ry * 1.2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.6, '#fff1f8'); gr.addColorStop(1, '#f7b7d6');
      g.beginPath(); g.moveTo(0, -ry * 2); g.bezierCurveTo(rx * 1.05, -ry * 2, rx * 1.15, -ry * .35, rx * .95, -ry * .3); g.bezierCurveTo(rx * .8, 0, -rx * .8, 0, -rx * .95, -ry * .3); g.bezierCurveTo(-rx * 1.15, -ry * .35, -rx * 1.05, -ry * 2, 0, -ry * 2); g.closePath();
      g.fillStyle = gr; g.fill(); contorno(g);
      g.fillStyle = '#ff9ccf'; for (const [a, b, r] of [[-.45, -1.3, .17], [.35, -.85, .22], [-.2, -.55, .13], [.5, -1.45, .11]]) { g.beginPath(); g.arc(rx * a, ry * b, rx * r, 0, Math.PI * 2); g.fill(); }
      if (p.toquesOvo >= 2) { g.beginPath(); g.moveTo(-rx * .5, -ry * 1.05); g.lineTo(-rx * .2, -ry * .9); g.lineTo(0, -ry * 1.1); g.lineTo(rx * .2, -ry * .92); if (p.toquesOvo >= 4) { g.lineTo(rx * .45, -ry * 1.12); g.lineTo(rx * .7, -ry * .95); } contorno(g, 2); }
      g.restore(); return;
    }
    const topo = f === 'bebe' ? 0 : 3; // linhas de cima eram o laço
    const cx = X + Wp / 2, corpoTopo = Y + topo * S, corpoAlt = Hp - topo * S, cy = corpoTopo + corpoAlt / 2 + 1;
    const rx = Wp / 2 - 1.5, ry = corpoAlt / 2 - 1.5;
    const M = modeloAtual(), G = { cx, cy, rx, ry };
    if (p.veste?.corpo === 'capa') roupa(g, 'capa', G);
    orelhas(g, M, G);
    // pezinhos e bracinhos
    if (f !== 'bebe') {
      g.fillStyle = M.pe;
      for (const l of [-1, 1]) { g.beginPath(); g.ellipse(cx + l * rx * .45, cy + ry * .92, rx * .24, ry * .18, 0, 0, Math.PI * 2); g.fill(); contorno(g, 2); }
      if (f === 'adulto') for (const l of [-1, 1]) { g.beginPath(); g.ellipse(cx + l * rx * .98, cy + ry * .2, rx * .14, ry * .24, l * .5, 0, Math.PI * 2); g.fill(); contorno(g, 2); }
    }
    // corpinho
    const gr = g.createRadialGradient(cx - rx * .4, cy - ry * .5, 2, cx, cy, Math.max(rx, ry) * 1.15);
    gr.addColorStop(0, M.c0); gr.addColorStop(.45, M.c1); gr.addColorStop(1, M.c2);
    g.beginPath(); g.moveTo(cx, cy - ry);
    g.bezierCurveTo(cx + rx * 1.02, cy - ry, cx + rx * 1.05, cy + ry * .3, cx + rx * .92, cy + ry * .6);
    g.bezierCurveTo(cx + rx * .75, cy + ry * 1.02, cx - rx * .75, cy + ry * 1.02, cx - rx * .92, cy + ry * .6);
    g.bezierCurveTo(cx - rx * 1.05, cy + ry * .3, cx - rx * 1.02, cy - ry, cx, cy - ry);
    g.closePath(); g.fillStyle = gr; g.fill(); contorno(g, 2.8);
    g.fillStyle = '#ffffffaa'; g.beginPath(); g.ellipse(cx - rx * .5, cy - ry * .55, rx * .18, ry * .11, -.6, 0, Math.PI * 2); g.fill();
    // rostinho (posições do desenho antigo, para combinar com os acessórios)
    const pt = ([a, b]) => [X + (a + .5) * S, Y + (b + .5) * S];
    const r = f === 'bebe' ? S * 1.05 : S * 1.2;
    if (exp !== 'dorme') for (const bc of spr.bochechas) { const [bx, by] = pt(bc); g.fillStyle = exp === 'doente' ? '#9bd18faa' : '#ff5fa88c'; g.beginPath(); g.ellipse(bx, by + 2, S * 1.1, S * .65, 0, 0, Math.PI * 2); g.fill(); }
    spr.olhos.forEach((o, i) => { const [ex, ey] = pt(o); olho(g, ex, ey + (spr.alto > 1 ? S * .4 : 0), r, exp, i + 1); });
    const [mx, my, mw] = spr.boca; boca(g, X + (mx + mw / 2) * S, Y + (my + .5) * S, Math.max(mw, 2) * S, exp);
    // laço, coroa ou óculos
    const semLaco = f === 'adulto' && p.estilo === 'coroa';
    if (f !== 'bebe' && !semLaco && !p.veste?.cabeca && !M.chifre) laco(g, cx, corpoTopo + 1, S * 2.2);
    if (semLaco && !p.veste?.cabeca && !M.chifre) coroa(g, cx, corpoTopo - 1, S * 2.6);
    if (f === 'adulto' && p.estilo === 'oculos' && exp !== 'dorme' && !p.veste?.rosto) {
      const [e1x, e1y] = pt(spr.olhos[0]), [e2x] = pt(spr.olhos[1]);
      g.fillStyle = '#1a1a1a'; g.strokeStyle = '#1a1a1a'; g.lineWidth = 2.2;
      for (const ex of [e1x, e2x]) { g.beginPath(); g.roundRect(ex - r * 1.4, e1y - r * 1, r * 2.8, r * 2, r * .8); g.fill(); }
      g.beginPath(); g.moveTo(e1x + r * 1.4, e1y - r * .3); g.lineTo(e2x - r * 1.4, e1y - r * .3); g.stroke();
      g.fillStyle = '#ffffff66'; g.beginPath(); g.ellipse(e1x - r * .6, e1y - r * .4, r * .35, r * .18, -.4, 0, Math.PI * 2); g.fill();
    }
    if (M.chifre) chifre(g, G);
    { const [ex1, ey1] = pt(spr.olhos[0]), [ex2] = pt(spr.olhos[1]);
      Object.assign(G, { ex1, ex2, ey: ey1 + (spr.alto > 1 ? S * .4 : 0), r, my: Y + (spr.boca[1] + .5) * S });
      for (const lugar of ['corpo', 'pescoco', 'rosto', 'cabeca']) { const id = p.veste?.[lugar]; if (id && id !== 'capa' && ROUPA[id] && !(lugar === 'rosto' && exp === 'dorme')) roupa(g, id, G); } }
    if (p.doente && exp !== 'dorme') { const hx = X + Wp - S, hy = Y + 3 * S; g.fillStyle = '#e0204a'; g.fillRect(hx - S * 1.5, hy - S * .5, S * 3, S); g.fillRect(hx - S * .5, hy - S * 1.5, S, S * 3); }
    g.restore();
    try { window.MaryBichinhoExtra?.({ px, desenha, ox, oy, fase: f, largura: sw, olhos: spr.olhos, exp }); } catch {} // acessórios (MA RY OS)
  }
  // ---------- orelhas, chifre e roupinhas (traço liso, contorno vinho) ----------
  const tinta = (g, cor, lw = 2) => { g.fillStyle = cor; g.fill(); g.lineWidth = lw; g.strokeStyle = '#3b0a2c'; g.stroke(); };
  function orelhas(g, M, { cx, cy, rx, ry }) {
    const top = cy - ry;
    if (M.orelha === 'gato') for (const l of [-1, 1]) {
      g.beginPath(); g.moveTo(cx + l * rx * .82, top + ry * .4); g.lineTo(cx + l * rx * .62, top - ry * .5); g.lineTo(cx + l * rx * .18, top + ry * .12); g.closePath(); tinta(g, M.c1, 2.4);
      g.beginPath(); g.moveTo(cx + l * rx * .7, top + ry * .25); g.lineTo(cx + l * rx * .6, top - ry * .25); g.lineTo(cx + l * rx * .35, top + ry * .12); g.closePath(); g.fillStyle = '#ff9ccf'; g.fill();
    }
    if (M.orelha === 'coelho') for (const l of [-1, 1]) {
      g.beginPath(); g.ellipse(cx + l * rx * .36, top - ry * .42, rx * .2, ry * .62, l * .18, 0, Math.PI * 2); tinta(g, M.c0, 2.4);
      g.beginPath(); g.ellipse(cx + l * rx * .36, top - ry * .38, rx * .09, ry * .45, l * .18, 0, Math.PI * 2); g.fillStyle = '#ffc4dd'; g.fill();
    }
  }
  function chifre(g, { cx, cy, rx, ry }) {
    const top = cy - ry;
    for (const [a, c] of [[-.42, '#ff9ccf'], [-.2, '#c79bf0'], [.25, '#ff9ccf']]) { g.beginPath(); g.arc(cx + a * rx, top + ry * .12, rx * .17, 0, Math.PI * 2); tinta(g, c, 1.8); }
    g.beginPath(); g.moveTo(cx - rx * .13, top + ry * .12); g.lineTo(cx, top - ry * .75); g.lineTo(cx + rx * .13, top + ry * .12); g.closePath(); tinta(g, '#ffd84d', 2.2);
    g.strokeStyle = '#c99a12'; g.lineWidth = 1.6; for (const k of [.25, .5]) { g.beginPath(); g.moveTo(cx - rx * .13 * (1 - k), top + ry * .12 - ry * .87 * k); g.lineTo(cx + rx * .13 * (1 - k) , top + ry * .12 - ry * .87 * k + ry * .12); g.stroke(); }
  }
  function roupa(g, id, G) {
    const { cx, cy, rx, ry } = G, top = cy - ry, r = G.r || rx * .12;
    const pesc = Math.min(cy + ry * .55, (G.my || cy + ry * .2) + r * 1.9);
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    switch (id) {
      case 'bone': g.beginPath(); g.ellipse(cx, top + ry * .34, rx * .8, ry * .45, 0, Math.PI, Math.PI * 2); g.closePath(); tinta(g, '#fb0790', 2.4);
        g.beginPath(); g.ellipse(cx + rx * .62, top + ry * .33, rx * .48, ry * .1, 0, 0, Math.PI * 2); tinta(g, '#b03d9f', 2.2);
        g.beginPath(); g.arc(cx, top - ry * .1, rx * .07, 0, Math.PI * 2); tinta(g, '#feffc7', 1.6); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - rx * .25, top + ry * .12, rx * .08, 0, Math.PI * 2); g.fill(); break;
      case 'bruxa': g.beginPath(); g.ellipse(cx, top + ry * .14, rx * .98, ry * .14, 0, 0, Math.PI * 2); tinta(g, '#5a2590', 2.2);
        g.beginPath(); g.moveTo(cx - rx * .52, top + ry * .12); g.quadraticCurveTo(cx - rx * .1, top - ry * .6, cx + rx * .42, top - ry * 1.05); g.quadraticCurveTo(cx + rx * .25, top - ry * .4, cx + rx * .52, top + ry * .12); g.closePath(); tinta(g, '#7a3cc0', 2.2);
        g.beginPath(); g.rect(cx - rx * .5, top - ry * .02, rx * 1.0, ry * .12); tinta(g, '#fb0790', 1.8); g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(cx + rx * .42, top - ry * 1.05, rx * .08, 0, Math.PI * 2); g.fill(); break;
      case 'tiara': g.beginPath(); g.moveTo(cx - rx * .52, top + ry * .18);
        [[-.4, -.15], [-.26, .05], [-.13, -.3], [0, .02], [.13, -.3], [.26, .05], [.4, -.15], [.52, .18]].forEach(([a, b]) => g.lineTo(cx + a * rx, top + b * ry));
        g.closePath(); tinta(g, '#eef0fb', 2); g.beginPath(); g.arc(cx, top - ry * .02, rx * .09, 0, Math.PI * 2); tinta(g, '#fb0790', 1.6);
        for (const a of [-.4, .4]) { g.beginPath(); g.arc(cx + a * rx, top - ry * .15, rx * .05, 0, Math.PI * 2); tinta(g, '#b03d9f', 1.2); } break;
      case 'gorro': g.beginPath(); g.ellipse(cx, top + ry * .36, rx * .84, ry * .58, 0, Math.PI, Math.PI * 2); g.closePath(); tinta(g, '#ff7cc3', 2.4);
        g.strokeStyle = '#ffffffcc'; g.lineWidth = 3; for (const k of [.12, .3]) { g.beginPath(); g.ellipse(cx, top + ry * .36, rx * .84 * (1 - k * 1.2), ry * .58 * (1 - k * 1.2), 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
        g.beginPath(); g.roundRect(cx - rx * .88, top + ry * .24, rx * 1.76, ry * .2, ry * .1); tinta(g, '#feffc7', 2.2); g.beginPath(); g.arc(cx, top - ry * .26, rx * .18, 0, Math.PI * 2); tinta(g, '#fff', 2.2); break;
      case 'flor': { const fx = cx + rx * .55, fy = top + ry * .12; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.beginPath(); g.arc(fx + Math.cos(a) * rx * .13, fy + Math.sin(a) * rx * .13, rx * .11, 0, Math.PI * 2); tinta(g, '#ffd1ea', 1.6); } g.beginPath(); g.arc(fx, fy, rx * .08, 0, Math.PI * 2); tinta(g, '#ffd84d', 1.6); break; }
      case 'fone': { const ey = G.ey ?? cy - ry * .1; g.beginPath(); g.arc(cx, ey, rx * 1.0, Math.PI * 1.08, Math.PI * 1.92); g.lineWidth = rx * .16; g.strokeStyle = '#3b0a2c'; g.stroke(); g.lineWidth = rx * .08; g.strokeStyle = '#b03d9f'; g.stroke();
        for (const l of [-1, 1]) { g.beginPath(); g.ellipse(cx + l * rx * .98, ey, rx * .17, ry * .26, 0, 0, Math.PI * 2); tinta(g, '#fb0790', 2.2); } break; }
      case 'oc-coracao': { const ey = G.ey ?? cy - ry * .1, k = r * 1.15;
        for (const ex of [G.ex1 ?? cx - rx * .38, G.ex2 ?? cx + rx * .38]) { g.beginPath(); g.moveTo(ex, ey + k * 1.1); g.bezierCurveTo(ex - k * 1.9, ey - k * .2, ex - k * 1.1, ey - k * 1.8, ex, ey - k * .7); g.bezierCurveTo(ex + k * 1.1, ey - k * 1.8, ex + k * 1.9, ey - k * .2, ex, ey + k * 1.1); g.closePath(); g.globalAlpha = .85; tinta(g, '#fb0790', 2); g.globalAlpha = 1; }
        g.beginPath(); g.moveTo((G.ex1 ?? cx - rx * .38) + k * 1.2, ey - k * .5); g.lineTo((G.ex2 ?? cx + rx * .38) - k * 1.2, ey - k * .5); g.lineWidth = 2; g.strokeStyle = '#3b0a2c'; g.stroke(); break; }
      case 'oc-sol': { const ey = G.ey ?? cy - ry * .1;
        for (const ex of [G.ex1 ?? cx - rx * .38, G.ex2 ?? cx + rx * .38]) { g.beginPath(); g.roundRect(ex - r * 1.5, ey - r * 1.05, r * 3, r * 2.1, r * .9); tinta(g, '#1a1a1a', 2.2); g.strokeStyle = '#fb0790'; g.lineWidth = 1.4; g.stroke(); }
        g.beginPath(); g.moveTo((G.ex1 ?? cx - rx * .38) + r * 1.5, ey - r * .3); g.lineTo((G.ex2 ?? cx + rx * .38) - r * 1.5, ey - r * .3); g.lineWidth = 2.2; g.strokeStyle = '#1a1a1a'; g.stroke();
        g.fillStyle = '#ffffff66'; g.beginPath(); g.ellipse((G.ex1 ?? cx - rx * .38) - r * .6, ey - r * .4, r * .4, r * .2, -.4, 0, Math.PI * 2); g.fill(); break; }
      case 'cachecol': g.beginPath(); g.roundRect(cx - rx * .82, pesc - ry * .1, rx * 1.64, ry * .2, ry * .1); tinta(g, '#fb0790', 2.2);
        g.fillStyle = '#feffc7'; for (let i = -3; i <= 3; i++) g.fillRect(cx + i * rx * .22 - rx * .04, pesc - ry * .08, rx * .08, ry * .16);
        g.beginPath(); g.roundRect(cx + rx * .3, pesc, rx * .24, ry * .5, rx * .06); tinta(g, '#fb0790', 2.2); break;
      case 'colar': for (let i = 0; i < 9; i++) { const a = Math.PI * (.18 + i * .08); g.beginPath(); g.arc(cx + Math.cos(a) * rx * .6, pesc - ry * .42 + Math.sin(a) * ry * .45, rx * .07, 0, Math.PI * 2); tinta(g, '#fffdf5', 1.4); } break;
      case 'gravata': for (const l of [-1, 1]) { g.beginPath(); g.moveTo(cx, pesc); g.lineTo(cx + l * rx * .32, pesc - ry * .14); g.lineTo(cx + l * rx * .32, pesc + ry * .14); g.closePath(); tinta(g, '#b03d9f', 2); }
        g.beginPath(); g.arc(cx, pesc, rx * .08, 0, Math.PI * 2); tinta(g, '#fb0790', 1.8); break;
      case 'tutu': { const y = cy + ry * .45;
        for (const [k, cor] of [[1, '#ffd1ea'], [.85, '#ff9ccf']]) { g.beginPath(); g.moveTo(cx - rx * 1.0 * k, y); g.lineTo(cx + rx * 1.0 * k, y);
          for (let i = 6; i >= 0; i--) { const xa = cx - rx * k + (i + 1) * rx * 2 * k / 7, xb = cx - rx * k + i * rx * 2 * k / 7; g.quadraticCurveTo((xa + xb) / 2, y + ry * .42 * k, xb, y + ry * .2 * k); }
          g.closePath(); g.globalAlpha = .92; tinta(g, cor, 2); g.globalAlpha = 1; }
        g.beginPath(); g.roundRect(cx - rx * .92, y - ry * .08, rx * 1.84, ry * .14, ry * .07); tinta(g, '#fb0790', 2); break; }
      case 'capa': g.beginPath(); g.moveTo(cx - rx * .55, cy - ry * .3); g.lineTo(cx + rx * .55, cy - ry * .3); g.lineTo(cx + rx * 1.2, cy + ry * 1.0); g.quadraticCurveTo(cx, cy + ry * 1.2, cx - rx * 1.2, cy + ry * 1.0); g.closePath(); tinta(g, '#e0204a', 2.4);
        g.beginPath(); g.moveTo(cx - rx * .7, cy + ry * .95); g.quadraticCurveTo(cx, cy + ry * 1.12, cx + rx * .7, cy + ry * .95); g.strokeStyle = '#ffd84d'; g.lineWidth = 2.4; g.stroke(); break;
    }
    g.restore();
  }
  // bichinha simplificada para as vitrines (modelos e roupinhas)
  function miniBicho(cv, modeloId, roupaId) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, M = MODELO[modeloId] || MODELOS[0]; g.clearRect(0, 0, w, h);
    const G = { cx: w / 2, cy: h * .64, rx: w * .36, ry: h * .27 }; G.ex1 = G.cx - G.rx * .4; G.ex2 = G.cx + G.rx * .4; G.ey = G.cy - G.ry * .12; G.r = w * .045; G.my = G.cy + G.ry * .28;
    const { cx, cy, rx, ry } = G; g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    if (roupaId === 'capa') roupa(g, 'capa', G);
    orelhas(g, M, G);
    g.fillStyle = M.pe; for (const l of [-1, 1]) { g.beginPath(); g.ellipse(cx + l * rx * .45, cy + ry * .92, rx * .24, ry * .18, 0, 0, Math.PI * 2); g.fill(); contorno(g, 1.6); }
    const gr = g.createRadialGradient(cx - rx * .4, cy - ry * .5, 1, cx, cy, Math.max(rx, ry) * 1.15); gr.addColorStop(0, M.c0); gr.addColorStop(.45, M.c1); gr.addColorStop(1, M.c2);
    g.beginPath(); g.moveTo(cx, cy - ry); g.bezierCurveTo(cx + rx * 1.02, cy - ry, cx + rx * 1.05, cy + ry * .3, cx + rx * .92, cy + ry * .6); g.bezierCurveTo(cx + rx * .75, cy + ry * 1.02, cx - rx * .75, cy + ry * 1.02, cx - rx * .92, cy + ry * .6); g.bezierCurveTo(cx - rx * 1.05, cy + ry * .3, cx - rx * 1.02, cy - ry, cx, cy - ry); g.closePath(); g.fillStyle = gr; g.fill(); contorno(g, 1.8);
    g.fillStyle = '#3b0a2c'; for (const ex of [G.ex1, G.ex2]) { g.beginPath(); g.ellipse(ex, G.ey, G.r * .8, G.r, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#ff5fa88c'; for (const ex of [G.ex1 - G.r, G.ex2 + G.r]) { g.beginPath(); g.ellipse(ex, G.ey + G.r * 1.6, G.r * .9, G.r * .5, 0, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#3b0a2c'; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, G.my - G.r * .6, G.r * .9, .2 * Math.PI, .8 * Math.PI); g.stroke();
    if (M.chifre) chifre(g, G);
    if (roupaId && roupaId !== 'capa') roupa(g, roupaId, G);
    g.restore();
  }
  // ---------- comidas da Glitter: mesmo traço liso da bichinha (contorno vinho, brilho, cores de bala) ----------
  // Cada desenho cabe num círculo de raio r em volta de (cx, cy). "mordida" (0 a 2) tira pedaços enquanto ela come.
  function comidaArte(g, id, cx, cy, r, mordida = 0) {
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const L = Math.max(1.4, r * .09);
    const contorna = () => { g.lineWidth = L; g.strokeStyle = '#3b0a2c'; g.stroke(); };
    const grad = (c1, c2, x = cx, y = cy) => { const gr = g.createRadialGradient(x - r * .35, y - r * .4, 1, x, y, r * 1.1); gr.addColorStop(0, c1); gr.addColorStop(1, c2); return gr; };
    const bola = (x, y, rr, c1, c2) => { g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fillStyle = grad(c1, c2, x, y); g.fill(); contorna(); };
    const brilho = (x, y, s = 1) => { g.fillStyle = '#ffffffcc'; g.beginPath(); g.ellipse(x, y, r * .16 * s, r * .09 * s, -.6, 0, Math.PI * 2); g.fill(); };
    const caminho = (pts, c1, c2) => { g.beginPath(); pts(g); g.closePath(); g.fillStyle = grad(c1, c2); g.fill(); contorna(); };
    switch (id) {
      case 'brigadeiro': bola(cx, cy + r * .1, r * .62, '#8a4b2a', '#3e1d0c'); g.fillStyle = '#ffd84d'; for (const [a, b] of [[-.3, -.2], [.2, -.35], [.3, .15], [-.15, .25], [0, -.05]]) g.fillRect(cx + a * r, cy + b * r, r * .1, r * .05); g.fillStyle = '#ff5fa8'; g.beginPath(); g.ellipse(cx, cy + r * .78, r * .62, r * .16, 0, 0, Math.PI * 2); g.fill(); contorna(); brilho(cx - r * .25, cy - r * .2); break;
      case 'cupcake': caminho(k => { k.moveTo(cx - r * .55, cy); k.lineTo(cx + r * .55, cy); k.lineTo(cx + r * .4, cy + r * .8); k.lineTo(cx - r * .4, cy + r * .8); }, '#ffe9a6', '#e0a640'); bola(cx, cy - r * .15, r * .55, '#ffe3f1', '#ff7cc3'); bola(cx, cy - r * .75, r * .16, '#ff6a8a', '#c0182f'); brilho(cx - r * .25, cy - r * .3); break;
      case 'donut': g.beginPath(); g.arc(cx, cy, r * .75, 0, Math.PI * 2); g.arc(cx, cy, r * .25, 0, Math.PI * 2, true); g.fillStyle = grad('#ffd9a8', '#d8893c'); g.fill('evenodd'); contorna(); g.beginPath(); g.arc(cx, cy, r * .62, 0, Math.PI * 2); g.arc(cx, cy, r * .3, 0, Math.PI * 2, true); g.fillStyle = '#ff7cc3'; g.fill('evenodd'); for (const [a, b, c] of [[-.4, -.2, '#fff'], [.3, -.4, '#7cc8ff'], [.4, .2, '#ffd84d'], [-.2, .45, '#7ee08a']]) { g.fillStyle = c; g.fillRect(cx + a * r, cy + b * r, r * .12, r * .05); } brilho(cx - r * .35, cy - r * .35); break;
      case 'pirulito': g.strokeStyle = '#3b0a2c'; g.lineWidth = L * 2.2; g.beginPath(); g.moveTo(cx, cy + r * .1); g.lineTo(cx, cy + r * .95); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = L; g.stroke(); bola(cx, cy - r * .3, r * .55, '#fff', '#ff5fa8'); g.strokeStyle = '#e4148a'; g.lineWidth = L * 1.4; g.beginPath(); for (let t = 0; t < 12; t += .2) { const rr = t / 12 * r * .48; g.lineTo(cx + Math.cos(t) * rr, cy - r * .3 + Math.sin(t) * rr); } g.stroke(); brilho(cx - r * .25, cy - r * .55); break;
      case 'algodao': g.strokeStyle = '#3b0a2c'; g.lineWidth = L * 2; g.beginPath(); g.moveTo(cx, cy + r * .2); g.lineTo(cx, cy + r * .95); g.stroke(); for (const [a, b, s] of [[-.3, -.1, .38], [.3, -.15, .4], [0, -.45, .42], [0, .05, .4]]) bola(cx + a * r, cy + b * r, r * s, '#fff2fa', '#ffaad6'); brilho(cx - r * .2, cy - r * .55); break;
      case 'sorvete': caminho(k => { k.moveTo(cx - r * .45, cy); k.lineTo(cx + r * .45, cy); k.lineTo(cx, cy + r * .95); }, '#ffe2a0', '#d39a3e'); bola(cx, cy - r * .2, r * .45, '#e9fff4', '#7ee0b0'); bola(cx, cy - r * .62, r * .32, '#ffe3f1', '#ff7cc3'); brilho(cx - r * .2, cy - r * .7); break;
      case 'chiclete': caminho(k => { k.roundRect(cx - r * .7, cy - r * .35, r * 1.4, r * .7, r * .3); }, '#ffd1ea', '#ff5fa8'); g.fillStyle = '#ffffffaa'; g.fillRect(cx - r * .5, cy - r * .2, r * .5, r * .08); g.font = `bold ${r * .4}px Tahoma`; g.textAlign = 'center'; g.fillStyle = '#a4086b'; g.fillText('POP', cx, cy + r * .15); break;
      case 'fruta': caminho(k => { k.moveTo(cx, cy + r * .85); k.bezierCurveTo(cx - r * .9, cy + r * .1, cx - r * .6, cy - r * .55, cx, cy - r * .35); k.bezierCurveTo(cx + r * .6, cy - r * .55, cx + r * .9, cy + r * .1, cx, cy + r * .85); }, '#ff8a9a', '#c0182f'); g.fillStyle = '#ffe9a6'; for (const [a, b] of [[-.3, 0], [.25, -.05], [0, .3], [-.1, -.15], [.3, .3]]) { g.beginPath(); g.ellipse(cx + a * r, cy + b * r, r * .04, r * .07, 0, 0, Math.PI * 2); g.fill(); } caminho(k => { k.moveTo(cx - r * .4, cy - r * .45); k.quadraticCurveTo(cx, cy - r * .2, cx + r * .4, cy - r * .45); k.quadraticCurveTo(cx, cy - r * .85, cx - r * .4, cy - r * .45); }, '#a6f0a0', '#2f9a3a'); brilho(cx - r * .3, cy - r * .05); break;
      case 'maca': bola(cx, cy + r * .1, r * .7, '#ff8a9a', '#c0182f'); g.strokeStyle = '#3b0a2c'; g.lineWidth = L * 1.4; g.beginPath(); g.moveTo(cx, cy - r * .55); g.lineTo(cx + r * .08, cy - r * .9); g.stroke(); caminho(k => { k.ellipse(cx + r * .3, cy - r * .75, r * .25, r * .12, -.5, 0, Math.PI * 2); }, '#a6f0a0', '#2f9a3a'); brilho(cx - r * .3, cy - r * .2); break;
      case 'banana': caminho(k => { k.moveTo(cx - r * .8, cy - r * .3); k.quadraticCurveTo(cx - r * .3, cy + r * .9, cx + r * .8, cy - r * .1); k.quadraticCurveTo(cx - r * .1, cy + r * .45, cx - r * .65, cy - r * .5); }, '#fff3a6', '#e0b400'); g.fillStyle = '#5a3a10'; g.fillRect(cx - r * .78, cy - r * .48, r * .1, r * .14); brilho(cx - r * .1, cy + r * .2, .8); break;
      case 'uva': for (const [a, b] of [[-.3, -.3], [0, -.3], [.3, -.3], [-.15, 0], [.15, 0], [0, .3]]) bola(cx + a * r, cy + b * r, r * .2, '#e6c8ff', '#7a3fc0'); caminho(k => { k.ellipse(cx + r * .2, cy - r * .62, r * .2, r * .1, -.4, 0, Math.PI * 2); }, '#a6f0a0', '#2f9a3a'); break;
      case 'melancia': caminho(k => { k.moveTo(cx - r * .85, cy - r * .1); k.arc(cx, cy - r * .1, r * .85, Math.PI, 0, true); }, '#ff8a9a', '#e0204a'); g.strokeStyle = '#2f9a3a'; g.lineWidth = L * 2.4; g.beginPath(); g.arc(cx, cy - r * .1, r * .8, Math.PI * .05, Math.PI * .95); g.stroke(); g.fillStyle = '#3b0a2c'; for (const a of [-.45, -.15, .15, .45]) { g.beginPath(); g.ellipse(cx + a * r, cy + r * .2, r * .04, r * .07, 0, 0, Math.PI * 2); g.fill(); } break;
      case 'cereja': g.strokeStyle = '#2f6a1a'; g.lineWidth = L * 1.2; g.beginPath(); g.moveTo(cx - r * .3, cy + r * .2); g.quadraticCurveTo(cx, cy - r * .7, cx + r * .1, cy - r * .8); g.moveTo(cx + r * .35, cy + r * .2); g.quadraticCurveTo(cx + r * .2, cy - r * .5, cx + r * .1, cy - r * .8); g.stroke(); bola(cx - r * .3, cy + r * .35, r * .3, '#ff8a9a', '#a4082a'); bola(cx + r * .35, cy + r * .35, r * .3, '#ff8a9a', '#a4082a'); brilho(cx - r * .4, cy + r * .25, .7); break;
      case 'refeicao': caminho(k => { k.ellipse(cx, cy + r * .2, r * .85, r * .5, 0, 0, Math.PI * 2); }, '#ffffff', '#cfd8f0'); bola(cx - r * .25, cy + r * .05, r * .32, '#ffffff', '#e8e2d0'); bola(cx + r * .28, cy + r * .1, r * .3, '#8a4b2a', '#3e1d0c'); g.fillStyle = '#7ee08a'; g.beginPath(); g.arc(cx + r * .05, cy + r * .4, r * .13, 0, Math.PI * 2); g.fill(); break;
      case 'macarrao': caminho(k => { k.ellipse(cx, cy + r * .25, r * .85, r * .45, 0, 0, Math.PI * 2); }, '#ffffff', '#cfd8f0'); g.strokeStyle = '#e0b400'; g.lineWidth = L * 1.6; for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(cx + i * r * .1, cy + r * .1, r * .3, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } bola(cx + r * .15, cy - r * .05, r * .14, '#ff8a9a', '#c0182f'); bola(cx - r * .2, cy + r * .05, r * .12, '#ff8a9a', '#c0182f'); break;
      case 'sopa': caminho(k => { k.moveTo(cx - r * .8, cy - r * .05); k.quadraticCurveTo(cx, cy + r * 1.1, cx + r * .8, cy - r * .05); }, '#ffd1ea', '#ff7cc3'); g.fillStyle = '#ffb35c'; g.beginPath(); g.ellipse(cx, cy - r * .05, r * .78, r * .16, 0, 0, Math.PI * 2); g.fill(); contorna(); g.strokeStyle = '#ffffffaa'; g.lineWidth = L; for (const a of [-.3, 0, .3]) { g.beginPath(); g.moveTo(cx + a * r, cy - r * .3); g.quadraticCurveTo(cx + a * r + r * .1, cy - r * .5, cx + a * r, cy - r * .7); g.stroke(); } break;
      case 'sanduiche': caminho(k => { k.roundRect(cx - r * .8, cy - r * .5, r * 1.6, r * .35, r * .15); }, '#ffe2a0', '#d39a3e'); g.fillStyle = '#7ee08a'; g.fillRect(cx - r * .8, cy - r * .15, r * 1.6, r * .14); g.fillStyle = '#ff7cc3'; g.fillRect(cx - r * .75, cy - r * .01, r * 1.5, r * .14); caminho(k => { k.roundRect(cx - r * .8, cy + r * .13, r * 1.6, r * .3, r * .12); }, '#ffe2a0', '#d39a3e'); brilho(cx - r * .4, cy - r * .4); break;
      case 'pizza': caminho(k => { k.moveTo(cx - r * .8, cy - r * .55); k.lineTo(cx + r * .8, cy - r * .55); k.lineTo(cx, cy + r * .85); }, '#ffe45c', '#e0a640'); g.fillStyle = '#d8893c'; g.beginPath(); g.roundRect(cx - r * .85, cy - r * .72, r * 1.7, r * .22, r * .1); g.fill(); contorna(); for (const [a, b] of [[-.3, -.25], [.25, -.2], [0, .2]]) bola(cx + a * r, cy + b * r, r * .13, '#ff6a8a', '#c0182f'); break;
      case 'coxinha': caminho(k => { k.moveTo(cx, cy - r * .85); k.bezierCurveTo(cx + r * .9, cy + r * .1, cx + r * .7, cy + r * .75, cx, cy + r * .75); k.bezierCurveTo(cx - r * .7, cy + r * .75, cx - r * .9, cy + r * .1, cx, cy - r * .85); }, '#ffc46b', '#c8741e'); g.fillStyle = '#a65a12'; for (const [a, b] of [[-.2, .1], [.2, .3], [0, -.2], [.25, -.05], [-.25, .45]]) g.fillRect(cx + a * r, cy + b * r, r * .06, r * .06); brilho(cx - r * .25, cy - r * .1); break;
      case 'suco': caminho(k => { k.moveTo(cx - r * .45, cy - r * .5); k.lineTo(cx + r * .45, cy - r * .5); k.lineTo(cx + r * .35, cy + r * .85); k.lineTo(cx - r * .35, cy + r * .85); }, '#ffd9a8', '#ff9a3c'); g.strokeStyle = '#ff5fa8'; g.lineWidth = L * 1.6; g.beginPath(); g.moveTo(cx + r * .1, cy - r * .5); g.lineTo(cx + r * .35, cy - r * .95); g.stroke(); bola(cx - r * .35, cy - r * .5, r * .18, '#fff3a6', '#ffb35c'); brilho(cx - r * .2, cy); break;
      case 'leite': caminho(k => { k.moveTo(cx - r * .45, cy - r * .3); k.lineTo(cx, cy - r * .7); k.lineTo(cx + r * .45, cy - r * .3); k.lineTo(cx + r * .45, cy + r * .85); k.lineTo(cx - r * .45, cy + r * .85); }, '#ffffff', '#cfe6ff'); g.fillStyle = '#ff7cc3'; g.fillRect(cx - r * .45, cy + r * .1, r * .9, r * .3); g.fillStyle = '#fff'; g.font = `bold ${r * .25}px Tahoma`; g.textAlign = 'center'; g.fillText('♥', cx, cy + r * .33); break;
      case 'agua': caminho(k => { k.moveTo(cx, cy - r * .85); k.bezierCurveTo(cx + r * .7, cy, cx + r * .6, cy + r * .8, cx, cy + r * .8); k.bezierCurveTo(cx - r * .6, cy + r * .8, cx - r * .7, cy, cx, cy - r * .85); }, '#e6f6ff', '#6cc6ff'); brilho(cx - r * .2, cy + r * .1); break;
      case 'cafe': caminho(k => { k.roundRect(cx - r * .55, cy - r * .35, r * 1.0, r * 1.0, r * .2); }, '#ffffff', '#ffd1ea'); g.strokeStyle = '#3b0a2c'; g.lineWidth = L * 1.6; g.beginPath(); g.arc(cx + r * .5, cy + r * .1, r * .2, -Math.PI / 2, Math.PI / 2); g.stroke(); g.fillStyle = '#6a3a1a'; g.beginPath(); g.ellipse(cx - r * .05, cy - r * .3, r * .45, r * .1, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#ffffffaa'; g.lineWidth = L; for (const a of [-.2, .1]) { g.beginPath(); g.moveTo(cx + a * r, cy - r * .5); g.quadraticCurveTo(cx + a * r + r * .12, cy - r * .7, cx + a * r, cy - r * .9); g.stroke(); } break;
      case 'milkshake': caminho(k => { k.moveTo(cx - r * .45, cy - r * .3); k.lineTo(cx + r * .45, cy - r * .3); k.lineTo(cx + r * .3, cy + r * .85); k.lineTo(cx - r * .3, cy + r * .85); }, '#ffe3f1', '#ff7cc3'); bola(cx, cy - r * .45, r * .4, '#ffffff', '#ffd1ea'); bola(cx + r * .05, cy - r * .85, r * .12, '#ff6a8a', '#c0182f'); g.strokeStyle = '#7cc8ff'; g.lineWidth = L * 1.6; g.beginPath(); g.moveTo(cx + r * .2, cy - r * .5); g.lineTo(cx + r * .45, cy - r * .95); g.stroke(); break;
      case 'bolo': caminho(k => { k.roundRect(cx - r * .75, cy - r * .1, r * 1.5, r * .85, r * .15); }, '#ffe3f1', '#ff9ccf'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(cx - r * .75, cy); for (let i = 0; i <= 6; i++) g.quadraticCurveTo(cx - r * .75 + (i - .5) * r * .25, cy + r * .25, cx - r * .75 + i * r * .25, cy); g.lineTo(cx + r * .75, cy - r * .1); g.lineTo(cx - r * .75, cy - r * .1); g.fill(); for (const a of [-.35, 0, .35]) { g.fillStyle = '#7cc8ff'; g.fillRect(cx + a * r - r * .04, cy - r * .55, r * .08, r * .45); g.fillStyle = '#ffd84d'; g.beginPath(); g.ellipse(cx + a * r, cy - r * .63, r * .06, r * .1, 0, 0, Math.PI * 2); g.fill(); } break;
      case 'estrela': { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .38 : r * .85; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); g.fillStyle = grad('#fffbe0', '#ffc400'); g.fill(); contorna(); g.fillStyle = '#3b0a2c'; g.beginPath(); g.arc(cx - r * .15, cy, r * .06, 0, 7); g.arc(cx + r * .15, cy, r * .06, 0, 7); g.fill(); g.fillStyle = '#ff5fa88c'; g.beginPath(); g.arc(cx - r * .28, cy + r * .12, r * .08, 0, 7); g.arc(cx + r * .28, cy + r * .12, r * .08, 0, 7); g.fill(); brilho(cx - r * .2, cy - r * .3); break; }
      case 'pimenta': caminho(k => { k.moveTo(cx - r * .6, cy - r * .4); k.bezierCurveTo(cx - r * .2, cy - r * .6, cx + r * .9, cy - r * .2, cx + r * .6, cy + r * .8); k.bezierCurveTo(cx + r * .3, cy + r * .2, cx - r * .3, cy - r * .1, cx - r * .6, cy - r * .4); }, '#ff8a6a', '#c0180f'); caminho(k => { k.ellipse(cx - r * .65, cy - r * .45, r * .2, r * .12, -.6, 0, Math.PI * 2); }, '#a6f0a0', '#2f9a3a'); brilho(cx - r * .05, cy - r * .3, .8); break;
      case 'pocao': caminho(k => { k.moveTo(cx - r * .15, cy - r * .55); k.lineTo(cx + r * .15, cy - r * .55); k.lineTo(cx + r * .15, cy - r * .25); k.bezierCurveTo(cx + r * .85, cy - r * .05, cx + r * .7, cy + r * .9, cx, cy + r * .9); k.bezierCurveTo(cx - r * .7, cy + r * .9, cx - r * .85, cy - r * .05, cx - r * .15, cy - r * .25); }, '#ffffff', '#e6f6ff'); { const gr = g.createLinearGradient(cx - r * .6, 0, cx + r * .6, 0); ['#ff5fa8', '#ffd84d', '#7ee08a', '#6cc6ff', '#b07ce8'].forEach((c, i) => gr.addColorStop(i / 4, c)); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy + r * .45, r * .55, r * .38, 0, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#d6a36a'; g.fillRect(cx - r * .18, cy - r * .75, r * .36, r * .2); brilho(cx - r * .3, cy + r * .2); break;
      case 'pudim': caminho(k => { k.moveTo(cx - r * .45, cy - r * .45); k.lineTo(cx + r * .45, cy - r * .45); k.lineTo(cx + r * .7, cy + r * .6); k.lineTo(cx - r * .7, cy + r * .6); }, '#fff0b0', '#e8b450'); g.fillStyle = '#9a4f12'; g.beginPath(); g.moveTo(cx - r * .45, cy - r * .45); g.lineTo(cx + r * .45, cy - r * .45); g.lineTo(cx + r * .5, cy - r * .15); for (let i = 4; i >= -4; i--) g.lineTo(cx + i * r * .12, cy - r * (.15 - (i % 2 ? .12 : 0))); g.closePath(); g.fill(); g.fillStyle = '#ffd1ea'; g.beginPath(); g.ellipse(cx, cy + r * .68, r * .85, r * .14, 0, 0, 7); g.fill(); contorna(); brilho(cx - r * .3, cy + r * .1); break;
      case 'picole': g.fillStyle = '#e7b46d'; g.beginPath(); g.roundRect(cx - r * .1, cy + r * .4, r * .2, r * .55, r * .08); g.fill(); contorna(); caminho(k => { k.roundRect(cx - r * .42, cy - r * .85, r * .84, r * 1.3, [r * .42, r * .42, r * .12, r * .12]); }, '#ffe3f1', '#ff5fa8'); g.fillStyle = '#ffffffaa'; g.fillRect(cx - r * .42, cy - r * .1, r * .84, r * .12); brilho(cx - r * .2, cy - r * .55); break;
      case 'bombom': caminho(k => { k.moveTo(cx - r * .45, cy); k.lineTo(cx - r * .9, cy - r * .35); k.lineTo(cx - r * .9, cy + r * .35); }, '#ffd1ea', '#ff5fa8'); caminho(k => { k.moveTo(cx + r * .45, cy); k.lineTo(cx + r * .9, cy - r * .35); k.lineTo(cx + r * .9, cy + r * .35); }, '#ffd1ea', '#ff5fa8'); bola(cx, cy, r * .5, '#a0602a', '#3e1d0c'); g.strokeStyle = '#ffd84d'; g.lineWidth = L; g.beginPath(); g.moveTo(cx - r * .3, cy - r * .1); g.quadraticCurveTo(cx, cy + r * .1, cx + r * .3, cy - r * .1); g.stroke(); brilho(cx - r * .2, cy - r * .25); break;
      case 'cookie': bola(cx, cy, r * .72, '#f0c27a', '#b8792e'); g.fillStyle = '#4a2410'; for (const [a, b] of [[-.3, -.25], [.25, -.3], [.1, .1], [-.25, .3], [.35, .25], [-.05, -.45]]) { g.beginPath(); g.ellipse(cx + a * r, cy + b * r, r * .09, r * .07, a, 0, 7); g.fill(); } brilho(cx - r * .35, cy - r * .35); break;
      case 'macaron': caminho(k => { k.ellipse(cx, cy - r * .3, r * .7, r * .3, 0, 0, 7); }, '#ffe3f1', '#ff7cc3'); g.fillStyle = '#fff7e6'; g.fillRect(cx - r * .62, cy - r * .12, r * 1.24, r * .2); g.strokeStyle = '#3b0a2c'; g.lineWidth = L; g.strokeRect(cx - r * .62, cy - r * .12, r * 1.24, r * .2); caminho(k => { k.ellipse(cx, cy + r * .3, r * .7, r * .3, 0, 0, 7); }, '#ffe3f1', '#ff7cc3'); brilho(cx - r * .3, cy - r * .4); break;
      case 'abacaxi': for (const a of [-.25, 0, .25]) caminho(k => { k.moveTo(cx + a * r - r * .1, cy - r * .35); k.lineTo(cx + a * r * 1.6, cy - r * .95); k.lineTo(cx + a * r + r * .1, cy - r * .35); }, '#a6f0a0', '#2f9a3a'); caminho(k => { k.ellipse(cx, cy + r * .2, r * .5, r * .62, 0, 0, 7); }, '#fff3a6', '#e0a400'); g.strokeStyle = '#a06a00'; g.lineWidth = L * .8; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cx + i * r * .2 - r * .3, cy - r * .3); g.lineTo(cx + i * r * .2 + r * .3, cy + r * .75); g.stroke(); g.beginPath(); g.moveTo(cx + i * r * .2 + r * .3, cy - r * .3); g.lineTo(cx + i * r * .2 - r * .3, cy + r * .75); g.stroke(); } break;
      case 'kiwi': bola(cx, cy, r * .72, '#b07a3a', '#6a4418'); bola(cx, cy, r * .58, '#c8f08a', '#5aa82a'); bola(cx, cy, r * .18, '#fffbe0', '#f0f0c0'); g.fillStyle = '#1a1a1a'; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * .32, cy + Math.sin(a) * r * .32, r * .04, r * .07, a, 0, 7); g.fill(); } break;
      case 'laranja': bola(cx, cy + r * .08, r * .7, '#ffd9a8', '#ff8a1e'); g.fillStyle = '#e07010'; for (const [a, b] of [[-.3, .1], [.2, .3], [.3, -.1], [-.1, .4]]) { g.beginPath(); g.arc(cx + a * r, cy + b * r, r * .04, 0, 7); g.fill(); } caminho(k => { k.ellipse(cx + r * .22, cy - r * .62, r * .24, r * .11, -.5, 0, 7); }, '#a6f0a0', '#2f9a3a'); brilho(cx - r * .3, cy - r * .2); break;
      case 'paodequeijo': for (const [a, b] of [[-.32, .1], [.32, .1], [0, -.25]]) bola(cx + a * r, cy + b * r, r * .38, '#fff3c0', '#e8b450'); g.fillStyle = '#d89a3a'; for (const [a, b] of [[-.4, 0], [.25, .2], [0, -.35]]) g.fillRect(cx + a * r, cy + b * r, r * .07, r * .07); break;
      case 'hamburguer': caminho(k => { k.moveTo(cx - r * .8, cy - r * .1); k.quadraticCurveTo(cx, cy - r * 1.05, cx + r * .8, cy - r * .1); }, '#ffd9a8', '#d8893c'); g.fillStyle = '#fff'; for (const a of [-.35, 0, .3]) g.fillRect(cx + a * r, cy - r * .5, r * .08, r * .05); g.fillStyle = '#7ee08a'; g.fillRect(cx - r * .85, cy - r * .1, r * 1.7, r * .14); g.fillStyle = '#ffd84d'; g.fillRect(cx - r * .8, cy + r * .03, r * 1.6, r * .12); caminho(k => { k.roundRect(cx - r * .82, cy + r * .14, r * 1.64, r * .26, r * .1); }, '#8a4b2a', '#3e1d0c'); caminho(k => { k.roundRect(cx - r * .78, cy + r * .42, r * 1.56, r * .3, [0, 0, r * .25, r * .25]); }, '#ffd9a8', '#d8893c'); break;
      case 'batata': for (const a of [-.4, -.2, 0, .2, .4]) { g.fillStyle = '#ffd84d'; g.beginPath(); g.roundRect(cx + a * r - r * .06, cy - r * (.85 - Math.abs(a) * .5), r * .12, r * .8, r * .04); g.fill(); g.strokeStyle = '#a06a00'; g.lineWidth = L * .7; g.stroke(); } caminho(k => { k.moveTo(cx - r * .6, cy - r * .1); k.lineTo(cx + r * .6, cy - r * .1); k.lineTo(cx + r * .45, cy + r * .9); k.lineTo(cx - r * .45, cy + r * .9); }, '#ff7cc3', '#e0157a'); g.fillStyle = '#fff'; g.font = `bold ${r * .4}px Tahoma`; g.textAlign = 'center'; g.fillText('♥', cx, cy + r * .55); break;
      case 'sushi': caminho(k => { k.ellipse(cx, cy + r * .1, r * .72, r * .5, 0, 0, 7); }, '#ffffff', '#e8e2d0'); g.fillStyle = '#26402a'; g.fillRect(cx - r * .72, cy + r * .05, r * 1.44, r * .25); caminho(k => { k.ellipse(cx, cy - r * .2, r * .62, r * .26, 0, 0, 7); }, '#ffc0a0', '#ff7a4a'); g.strokeStyle = '#ffffffcc'; g.lineWidth = L; for (const a of [-.3, 0, .3]) { g.beginPath(); g.moveTo(cx + a * r - r * .08, cy - r * .35); g.lineTo(cx + a * r + r * .08, cy - r * .05); g.stroke(); } break;
      case 'achocolatado': caminho(k => { k.moveTo(cx - r * .45, cy - r * .4); k.lineTo(cx + r * .45, cy - r * .4); k.lineTo(cx + r * .38, cy + r * .85); k.lineTo(cx - r * .38, cy + r * .85); }, '#c8885a', '#6a3a1a'); g.fillStyle = '#ffd1ea'; g.fillRect(cx - r * .42, cy + r * .05, r * .84, r * .3); g.strokeStyle = '#ff5fa8'; g.lineWidth = L * 1.6; g.beginPath(); g.moveTo(cx - r * .1, cy - r * .4); g.lineTo(cx - r * .35, cy - r * .95); g.stroke(); brilho(cx - r * .2, cy - r * .15); break;
      case 'aguacoco': bola(cx, cy + r * .1, r * .72, '#a6e08a', '#3f8a2a'); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy - r * .35, r * .35, r * .14, 0, 0, 7); g.fill(); contorna(); g.strokeStyle = '#ff5fa8'; g.lineWidth = L * 1.6; g.beginPath(); g.moveTo(cx + r * .05, cy - r * .35); g.lineTo(cx + r * .4, cy - r * .95); g.stroke(); brilho(cx - r * .35, cy); break;
      case 'cha': caminho(k => { k.roundRect(cx - r * .6, cy - r * .2, r * 1.05, r * .85, [0, 0, r * .35, r * .35]); }, '#ffffff', '#e6c8ff'); g.strokeStyle = '#3b0a2c'; g.lineWidth = L * 1.6; g.beginPath(); g.arc(cx + r * .5, cy + r * .2, r * .2, -Math.PI / 2, Math.PI / 2); g.stroke(); g.fillStyle = '#d8a050'; g.beginPath(); g.ellipse(cx - r * .07, cy - r * .2, r * .5, r * .09, 0, 0, 7); g.fill(); g.strokeStyle = '#7a4a12'; g.lineWidth = L * .7; g.beginPath(); g.moveTo(cx - r * .3, cy - r * .2); g.lineTo(cx - r * .55, cy - r * .7); g.stroke(); g.fillStyle = '#ff7cc3'; g.fillRect(cx - r * .65, cy - r * .78, r * .18, r * .14); break;
      case 'coracao': caminho(k => { k.moveTo(cx, cy + r * .8); k.bezierCurveTo(cx - r * 1.1, cy, cx - r * .6, cy - r * .9, cx, cy - r * .35); k.bezierCurveTo(cx + r * .6, cy - r * .9, cx + r * 1.1, cy, cx, cy + r * .8); }, '#ff9ccf', '#c8105e'); g.strokeStyle = '#ffd1ea'; g.lineWidth = L; g.beginPath(); g.moveTo(cx - r * .35, cy + r * .05); g.quadraticCurveTo(cx, cy + r * .3, cx + r * .35, cy + r * .05); g.stroke(); brilho(cx - r * .35, cy - r * .25); break;
      case 'gelatina': { caminho(k => { k.moveTo(cx - r * .6, cy + r * .65); k.lineTo(cx - r * .5, cy - r * .5); k.quadraticCurveTo(cx, cy - r * .8, cx + r * .5, cy - r * .5); k.lineTo(cx + r * .6, cy + r * .65); }, '#ffffff', '#ffffff'); const gr = g.createLinearGradient(0, cy - r * .6, 0, cy + r * .6); ['#ff5fa8', '#ffd84d', '#7ee08a', '#6cc6ff', '#b07ce8'].forEach((c, i) => gr.addColorStop(i / 4, c)); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - r * .55, cy + r * .6); g.lineTo(cx - r * .46, cy - r * .45); g.quadraticCurveTo(cx, cy - r * .72, cx + r * .46, cy - r * .45); g.lineTo(cx + r * .55, cy + r * .6); g.closePath(); g.fill(); contorna(); g.fillStyle = '#ffd1ea'; g.beginPath(); g.ellipse(cx, cy + r * .72, r * .8, r * .14, 0, 0, 7); g.fill(); contorna(); brilho(cx - r * .25, cy - r * .3); break; }
      case 'ops': case 'macherie': case 'mamaebebe': case 'petit': case 'capricho': {
        // vidrinhos de perfume desenhados aqui (sem logotipo de marca), cada um com formato próprio
        const [c1, c2] = COMIDA[id].cor;
        if (id === 'ops') caminho(k => { k.ellipse(cx, cy + r * .25, r * .62, r * .55, 0, 0, 7); }, c1, c2);
        if (id === 'macherie') caminho(k => { k.moveTo(cx, cy - r * .25); k.lineTo(cx + r * .62, cy + r * .3); k.lineTo(cx, cy + r * .9); k.lineTo(cx - r * .62, cy + r * .3); }, c1, c2);
        if (id === 'mamaebebe') caminho(k => { k.roundRect(cx - r * .5, cy - r * .25, r, r * 1.1, r * .3); }, c1, c2);
        if (id === 'petit') caminho(k => { k.moveTo(cx, cy + r * .85); k.bezierCurveTo(cx - r * .9, cy + r * .2, cx - r * .45, cy - r * .45, cx, cy - r * .05); k.bezierCurveTo(cx + r * .45, cy - r * .45, cx + r * .9, cy + r * .2, cx, cy + r * .85); }, c1, c2);
        if (id === 'capricho') caminho(k => { k.roundRect(cx - r * .42, cy - r * .3, r * .84, r * 1.15, [r * .1, r * .1, r * .1, r * .1]); }, c1, c2);
        // tampinha e borrifador
        g.fillStyle = id === 'macherie' ? '#ffd84d' : id === 'mamaebebe' ? '#ffd1ea' : '#ff5fa8'; g.beginPath(); g.roundRect(cx - r * .17, cy - r * .62, r * .34, r * .3, r * .06); g.fill(); contorna();
        if (id === 'petit') { g.fillStyle = '#e41486'; for (const l of [-1, 1]) { g.beginPath(); g.ellipse(cx + l * r * .25, cy - r * .7, r * .2, r * .1, l * .4, 0, 7); g.fill(); } }
        if (id === 'capricho') { g.fillStyle = '#fff'; g.font = `bold ${r * .5}px sans-serif`; g.textAlign = 'center'; g.fillText('★', cx, cy + r * .5); }
        if (id === 'ops') { g.fillStyle = '#fff'; g.font = `bold ${r * .36}px Tahoma`; g.textAlign = 'center'; g.fillText('!', cx, cy + r * .4); }
        g.strokeStyle = '#ffffffaa'; g.lineWidth = L; for (const a of [-.25, 0, .25]) { g.beginPath(); g.arc(cx + r * .4 + a * r * .3, cy - r * .8, r * .06, 0, 7); g.stroke(); }
        brilho(cx - r * .2, cy + r * .1, .8); break;
      }
      default: bola(cx, cy, r * .6, '#ffe3f1', '#ff7cc3');
    }
    if (mordida > 0) { // mordidinhas: "apaga" pedaços do lado direito com a cor de fundo da casinha
      g.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < mordida; i++) { g.beginPath(); g.arc(cx + r * .7, cy - r * .35 + i * r * .55, r * .38, 0, Math.PI * 2); g.fill(); }
    }
    g.restore();
  }

  // corações: a moeda do MaryGochi
  function ganhar(n, motivo) { if (n <= 0) return; p.moedas = (p.moedas || 0) + n; mostrarGanho(n, motivo); setTimeout(() => bip(BIP.moeda), 250); }
  function mostrarGanho(n, motivo) { const el = box.querySelector('[data-ganho]'); if (!el) return; el.textContent = `+${n} ♥ ${motivo || ''}`; el.classList.remove('is-on'); void el.offsetWidth; el.classList.add('is-on'); }
  function mesada() { if (p.chocou && p.mesadaDia !== hojeStr()) { p.mesadaDia = hojeStr(); ganhar(10, 'mesada do dia'); msg = 'Mesada do dia: +10 ♥ 💗'; } }
  const tam = () => { const s = SPR[p.fase === 'ovo' ? 'ovo' : p.fase].px; return [s[0].length, s.length]; };

  function desenharCanvas() {
    if (!ctx) return;
    casinha();
    const [sw, sh] = tam(), chao = 27 - sh;
    for (let i = 0; i < p.cocos; i++) { const cx = [41, 34, 4, 10][i]; desenha(MINI.coco, cx, 22); if (tick % 4 < 2) { px(cx + 2, 19, 'x'); px(cx + 3, 18, 'x'); } else { px(cx + 3, 19, 'x'); px(cx + 2, 18, 'x'); } }
    if (jogo?.tipo === 'pega') return desenharPega(chao, sw);
    if (p.dormindo && p.chocou) {
      bicho(Math.round((W - sw) / 2), chao, 'dorme');
      ctx.fillStyle = 'rgba(30,10,50,.55)'; ctx.fillRect(0, 0, W * S, H * S);
      const zz = tick % 12; desenha(MINI.z, 30 + (zz >> 2), 8 - (zz >> 2)); if (zz > 4) desenha(MINI.z, 34, 4);
      return;
    }
    if (anim && Date.now() > anim.ate) anim = null;
    if (anim?.tipo === 'comer') {
      const bite = Math.min(2, Math.floor((Date.now() - anim.inicio) / 650)); bicho(12, chao, 'come');
      const t = document.createElement('canvas'); t.width = t.height = 44; comidaArte(t.getContext('2d'), anim.comida, 22, 22, 19, bite); ctx.drawImage(t, 30 * S - 6, 17 * S - 4);
      return;
    }
    if (anim?.tipo === 'reacao') return reacao(chao, sw);
    if (anim?.tipo === 'limpar') { bicho(Math.round((W - sw) / 2), chao, 'feliz'); const lx = Math.round((1 - (anim.ate - Date.now()) / 1400) * W); for (let y = 0; y < H; y++) { px(lx, y, 'w'); px(lx - 1, y, '#dff3ff'); } return; }
    if (anim?.tipo === 'banho') {
      const cx = Math.round((W - sw) / 2); bicho(cx, chao - (tick % 4 < 2 ? 1 : 0), 'feliz');
      // banheira de espuma, bolhas subindo e chuveirinho
      ctx.fillStyle = '#ffffffee'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc((cx + 1 + i * (sw - 2) / 8) * S, (chao + tam()[1] - 1) * S, 9 + (i % 3) * 3, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#9ed8ff'; ctx.lineWidth = 2; for (let i = 0; i < 10; i++) { const bx = ((i * 41 + tick * 4) % (W * S)), by = H * S - ((i * 29 + tick * 9) % (H * S)); ctx.fillStyle = '#ffffff88'; ctx.beginPath(); ctx.arc(bx, by, 3 + (i % 3) * 2, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#7cc8ff'; for (let i = 0; i < 7; i++) ctx.fillRect((cx * S) + 10 + i * 10, ((tick * 6 + i * 11) % 40), 2, 7);
      return;
    }
    if (anim?.tipo === 'remedio') { bicho(12, chao, 'normal'); desenha(MINI.remedio, 30, 20 - (tick % 2)); return; }
    if (anim?.tipo === 'feliz' || anim?.tipo === 'nasceu' || anim?.tipo === 'evolui') {
      const pulo = tick % 4 < 2 ? 3 : 0;
      bicho(Math.round((W - sw) / 2), chao - pulo, 'feliz');
      for (let i = 0; i < 4; i++) desenha(MINI.brilho, (i * 13 + tick * 3) % (W - 3), 2 + ((i * 7 + tick) % 12));
      if (anim.tipo === 'evolui' && tick % 2) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, 0, W * S, H * S); }
      return;
    }
    if (jogo?.tipo === 'dance') return desenharDance(chao, sw);
    if (!p.chocou) { bicho(Math.round((W - sw) / 2), chao, ''); return; }
    const exp = p.doente ? 'doente' : p.fome < 20 || p.alegria < 20 ? 'triste' : media() > 70 ? 'feliz' : 'normal';
    const pulinho = !p.doente && tick % 4 < 2 && exp !== 'triste' ? 1 : 0;
    x = Math.max(1, Math.min(W - sw - 1, x));
    bicho(x, chao - pulinho, exp);
    // sujinha: manchinhas no corpo e mosquinhas voando quando precisa de banho
    const b = p.banho ?? 100;
    if (b < 50) {
      const [, sh] = tam(), ox = (x + sw / 2) * S, oy = (chao - pulinho + sh * .62) * S;
      ctx.fillStyle = '#8a5a2a99'; for (const [a, c, r] of [[-12, 4, 4], [10, 8, 3], [2, -6, 2.5], [-4, 12, 3]].slice(0, b < 25 ? 4 : 2)) { ctx.beginPath(); ctx.ellipse(ox + a, oy + c, r * 1.3, r, .4, 0, 7); ctx.fill(); }
      if (b < 30) { ctx.fillStyle = '#3b0a2c'; for (let i = 0; i < 2; i++) { const fx = ox + Math.cos(tick * .7 + i * 3) * 30, fy = (chao - 4) * S + Math.sin(tick * 1.1 + i) * 10; ctx.fillRect(fx, fy, 3, 3); ctx.fillStyle = '#ffffffaa'; ctx.fillRect(fx - 2, fy - 2, 2, 2); ctx.fillRect(fx + 3, fy - 2, 2, 2); ctx.fillStyle = '#3b0a2c'; } }
    }
  }

  // ---------- reações exclusivas de algumas comidas ----------
  function reacao(chao, sw) {
    const k = anim.kind, cx = Math.round((W - sw) / 2), t = tick;
    ctx.save();
    if (k === 'frio') { ctx.translate((t % 2 ? 1 : -1) * 2, 0); }
    if (k === 'agitada') { ctx.translate(0, (t % 2) * -6); }
    if (k === 'arcoiris') ctx.filter = `hue-rotate(${(t * 40) % 360}deg)`;
    bicho(cx, chao - (k === 'festa' && t % 4 < 2 ? 3 : 0), k === 'fogo' ? 'triste' : 'feliz');
    ctx.restore();
    const midX = (cx + sw / 2) * S, topoY = chao * S;
    if (k === 'frio') { ctx.fillStyle = '#7cc8ff55'; ctx.fillRect(0, 0, W * S, H * S); ctx.fillStyle = '#fff'; for (let i = 0; i < 12; i++) ctx.fillRect(((i * 37 + t * 5) % (W * S)), ((i * 23 + t * 7) % (H * S)), 3, 3); }
    if (k === 'fogo') { ctx.fillStyle = '#ff3b3b33'; ctx.fillRect(0, 0, W * S, H * S); for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(150,150,150,${.6 - i * .15})`; ctx.beginPath(); ctx.arc(midX + (i % 2 ? 22 : -22), topoY - 6 - ((t * 3 + i * 10) % 30), 6 + i * 2, 0, 7); ctx.fill(); } }
    if (k === 'festa' || k === 'brilho') for (let i = 0; i < 16; i++) { ctx.fillStyle = ['#ff5fa8', '#ffd84d', '#7cc8ff', '#7ee08a', '#b07ce8'][i % 5]; ctx.fillRect((i * 29 + t * 3) % (W * S), (i * 17 + t * 6) % (H * S), k === 'brilho' ? 3 : 5, k === 'brilho' ? 3 : 8); }
    if (k === 'brilho') { ctx.fillStyle = '#fff7c955'; ctx.beginPath(); ctx.arc(midX, topoY + 30, 60, 0, 7); ctx.fill(); }
    if (k === 'bola') { const r = 6 + (t % 16) * 1.6; ctx.fillStyle = '#ff9ccfcc'; ctx.strokeStyle = '#3b0a2c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(midX + 4, topoY + 44, r, 0, 7); ctx.fill(); ctx.stroke(); }
    if (k === 'perfume') { const [c1, c2] = anim.cor || ['#ffe3f1', '#ff5fa8']; ctx.fillStyle = c1 + '66'; ctx.fillRect(0, 0, W * S, H * S); ctx.font = 'bold 16px sans-serif'; for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? c2 : '#ff5fa8'; ctx.globalAlpha = .5 + (i % 3) * .2; ctx.fillText(i % 3 ? '♥' : '✦', (i * 23 + t * 3) % (W * S), H * S - ((i * 19 + t * 5) % (H * S))); } ctx.globalAlpha = 1; }
    if (k === 'nuvem') { ctx.fillStyle = '#fff'; for (const [a, b] of [[-30, 0], [0, -8], [30, 0]]) { ctx.beginPath(); ctx.arc(midX + a, topoY - 4 + b, 12, 0, 7); ctx.fill(); } }
  }

  // ---------- Glitter Dance: ela dança uma sequência e você repete ----------
  const PASSOS = { esq: ['⬅', 'Esquerda'], dir: ['➡', 'Direita'], pulo: ['⬆', 'Pulinho'], giro: ['🌀', 'Giro'] };
  const ORDEM = ['esq', 'dir', 'pulo', 'giro'];
  function iniciarDance() {
    if (p.energia < 10) { msg = 'Cansada demais para dançar… deixa ela dormir um pouco. 😴'; bip(BIP.erro); tela = 'pet'; return desenhar(); }
    tela = 'jogo'; jogo = { tipo: 'dance', seq: [], vez: 0, rodada: 0, pose: null, fase: 'mostra', ganhos: 0, falas: '' };
    bip(BIP.ok); proximaRodada();
  }
  function proximaRodada() {
    jogo.rodada++; jogo.vez = 0; jogo.fase = 'mostra';
    while (jogo.seq.length < jogo.rodada + 2) jogo.seq.push(ORDEM[Math.floor(Math.random() * 4)]);
    msg = `Rodada ${jogo.rodada}: olha os passos da ${p.nome}! 👀`; desenhar();
    const vel = Math.max(320, 650 - jogo.rodada * 40);
    jogo.seq.forEach((ps, i) => setTimeout(() => { if (!jogo || jogo.tipo !== 'dance') return; jogo.pose = ps; bip([[[523, 659, 784, 988][ORDEM.indexOf(ps)], .12]]); setTimeout(() => { if (jogo) jogo.pose = null; }, vel * .7); }, 500 + i * vel));
    setTimeout(() => { if (!jogo || jogo.tipo !== 'dance') return; jogo.fase = 'vez'; msg = 'Sua vez! Repita os passos (setas ou botões).'; desenhar(); }, 600 + jogo.seq.length * vel);
  }
  function dancar(ps) {
    if (!jogo || jogo.tipo !== 'dance' || jogo.fase !== 'vez') return;
    jogo.pose = ps; setTimeout(() => { if (jogo) jogo.pose = null; }, 260);
    if (ps !== jogo.seq[jogo.vez]) {
      bip(BIP.erro); jogo.fase = 'errou'; jogo.pose = 'triste';
      const r = jogo.rodada - 1, ganho = jogo.ganhos;
      p.alegria = Math.min(100, p.alegria + 8 + r * 4); p.energia = Math.max(0, p.energia - 6 - r); p.fome = Math.max(0, p.fome - 4); p.hoje.brincou++; p.cuidado += 1; sujar(SUJA.jogo);
      const rec = r > (p.danceRecorde || 0); if (rec) p.danceRecorde = r;
      if (ganho) ganhar(ganho, 'no Glitter Dance');
      if (r) window.MaryApps?.pontuar?.('dance', r * 3); // pontos MA RY (diferentes dos corações da Glitter)
      msg = r ? `Errou o passo! ${r} rodada(s) perfeitas · +${ganho} ♥${rec ? ' · novo recorde! 🏆' : ''}` : 'Ops, pisou no pé! Tenta de novo? 💃';
      setTimeout(() => { jogo = null; tela = 'pet'; if (r >= 3) { anim = { tipo: 'feliz', ate: Date.now() + 1600 }; bip(BIP.feliz); } desenhar(); }, 1300);
      return desenhar();
    }
    bip([[[523, 659, 784, 988][ORDEM.indexOf(ps)], .08]]);
    jogo.vez++;
    if (jogo.vez >= jogo.seq.length) {
      const bonus = jogo.rodada % 3 === 0 ? 3 : 0; jogo.ganhos += 2 + bonus; jogo.fase = 'acertou';
      msg = bonus ? `PERFEITO! Rodada ${jogo.rodada} + bônus! 🌟` : `Isso! Rodada ${jogo.rodada} certinha! 💗`; bip(BIP.feliz); desenhar();
      setTimeout(() => { if (jogo?.tipo === 'dance') proximaRodada(); }, 1100);
    }
  }
  function desenharDance(chao, sw) {
    const cx = Math.round((W - sw) / 2), pose = jogo.pose, mx = (cx + sw / 2) * S, my = (chao + 4) * S;
    ctx.save();
    if (pose === 'esq') { ctx.translate(-8 * S, 0); ctx.translate(mx, my); ctx.rotate(-.25); ctx.translate(-mx, -my); }
    if (pose === 'dir') { ctx.translate(8 * S, 0); ctx.translate(mx, my); ctx.rotate(.25); ctx.translate(-mx, -my); }
    if (pose === 'pulo') ctx.translate(0, -7 * S);
    if (pose === 'giro') { ctx.translate(mx, my); ctx.scale(-1, 1); ctx.translate(-mx, -my); }
    bicho(cx, chao, pose === 'triste' ? 'triste' : jogo.fase === 'acertou' || pose ? 'feliz' : 'normal');
    ctx.restore();
    if (pose && PASSOS[pose]) { ctx.font = 'bold 30px "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(PASSOS[pose][0], W * S / 2, 34); ctx.textAlign = 'left'; }
    if (jogo.fase === 'acertou') for (let i = 0; i < 10; i++) { ctx.fillStyle = ['#ff5fa8', '#ffd84d', '#7cc8ff'][i % 3]; ctx.fillRect((i * 31 + tick * 5) % (W * S), (i * 13 + tick * 9) % (H * S * .6), 4, 6); }
    ctx.fillStyle = '#3b0a2c'; ctx.font = 'bold 14px monospace'; ctx.fillText(`R${jogo.rodada} · ${jogo.fase === 'vez' ? (jogo.vez + '/' + jogo.seq.length) : jogo.fase === 'mostra' ? 'olha!' : ''}`, 6, H * S - 8);
  }

  // ---------- lojinha e lancheira ----------
  function comprar(id) {
    const c = COMIDA[id]; if (!c) return;
    if ((p.moedas || 0) < c.preco) {
      const falta = c.preco - (p.moedas || 0);
      bip(BIP.erro); lojaMsg(['Faltam ' + falta + ' ♥… a Glitter fez cara de pidona, mas o caixa não aceita fofura. 🥺', 'Sem coraçõezinhos suficientes! Que tal um Glitter Dance pra juntar mais? 💃', 'O cofrinho tá magrinho: faltam ' + falta + ' ♥. Brinque com ela pra ganhar mais!'][Math.floor(Math.random() * 3)], true);
      bip(BIP.erro); return;
    }
    p.moedas -= c.preco; p.inventario[id] = (p.inventario[id] || 0) + 1; bip(BIP.ok);
    gravar(); renderLoja(); atualizarSaldo(); lojaMsg(`${c.nome} foi pra ${c.tipo === 'perfume' ? 'nécessaire' : 'lancheira'}! (-${c.preco} ♥)`);
  }
  function lojaMsg(t, erro) { const el = box.querySelector('[data-loja-msg]'); if (el) { el.textContent = t; el.classList.toggle('is-erro', !!erro); } }
  function renderLoja() {
    const loja = box.querySelector('[data-loja]'); if (!loja) return;
    const cat = p.lojaCat || 'doces', inv = Object.entries(p.inventario || {}).filter(([, n]) => n > 0);
    const dep = p.shopDep === 'roupas' ? 'roupas' : 'comidas';
    const topoShop = `<div class="bv-loja-topo"><b>🛍️ Shopping da ${esc(p.nome)}</b><span class="bv-saldo" data-saldo>♥ ${p.moedas || 0}</span></div>
      <div class="bv-abas bv-deps" role="tablist" aria-label="Departamentos">${[['comidas', '🍓 Comidinhas'], ['roupas', '👗 Roupinhas']].map(([id, n]) => `<button type="button" role="tab" data-dep="${id}" aria-selected="${id === dep}">${n}</button>`).join('')}</div>`;
    if (dep === 'roupas') return renderRoupas(loja, topoShop);
    loja.innerHTML = topoShop + `
      <div class="bv-abas" role="tablist">${CATS.map(([id, n]) => `<button type="button" role="tab" data-cat="${id}" aria-selected="${id === cat}">${n}</button>`).join('')}</div>
      <div class="bv-prateleira">${COMIDAS.filter(c => c.cat === cat).map(c => `<div class="bv-item${(p.moedas || 0) < c.preco ? ' is-caro' : ''}"><canvas width="56" height="56" data-arte="${c.id}" aria-hidden="true"></canvas><b>${c.nome}</b><small>${c.tipo === 'perfume' ? 'perfume · cheirosa' : c.tipo === 'lanche' ? 'guloseima' : 'nutritivo'}${c.reacao ? ' · surpresa!' : ''}</small><button type="button" data-comprar="${c.id}" aria-label="Comprar ${c.nome} por ${c.preco} corações">♥ ${c.preco}</button></div>`).join('')}</div>
      <p class="bv-loja-msg" data-loja-msg role="status"></p>
      <div class="bv-lancheira"><b>🧺 Lancheira</b>${inv.length ? `<div class="bv-inv">${inv.map(([id, n]) => `<button type="button" data-dar="${id}" title="Dar ${COMIDA[id]?.nome}" aria-label="Dar ${COMIDA[id]?.nome} (${n})"><canvas width="40" height="40" data-arte="${id}" aria-hidden="true"></canvas><span>${n}</span></button>`).join('')}</div><small>Toque numa comida para dar à ${esc(p.nome)}.</small>` : '<small>Vazia! Compre algo gostoso na lojinha. 🍓</small>'}</div>
      <p class="bv-como-ganhar">Como ganhar ♥: todos os quadros cheios (+${PERFEITO.premio}, até ${PERFEITO.porDia}x por dia), mesada do dia (+10), Glitter Dance, Pega corações, faxina na casinha (+2), banho quando está sujinha (+2) e carinho (+1, até 5 por dia).</p>`;
    loja.querySelectorAll('[data-arte]').forEach(cv => comidaArte(cv.getContext('2d'), cv.dataset.arte, cv.width / 2, cv.height / 2, cv.width * .42));
  }
  function renderRoupas(loja, topoShop) {
    const vestindo = Object.values(p.veste || {}).filter(id => ROUPA[id]).map(id => ROUPA[id].nome);
    loja.innerHTML = topoShop + `<div class="bv-prateleira bv-roupas">${ROUPAS.map(r => { const tem = p.guarda?.[r.id], usa = p.veste?.[r.slot] === r.id;
      return `<div class="bv-item${!tem && (p.moedas || 0) < r.preco ? ' is-caro' : ''}${usa ? ' is-vestindo' : ''}"><canvas width="112" height="112" data-roupa-arte="${r.id}" aria-hidden="true"></canvas><b>${r.nome}</b><small>${LUGAR[r.slot]}${tem ? ' · já é sua' : ''}</small>${tem ? `<button type="button" data-vestir="${r.id}">${usa ? 'Tirar' : 'Vestir'}</button>` : `<button type="button" data-roupa-comprar="${r.id}" aria-label="Comprar ${r.nome} por ${r.preco} corações">♥ ${r.preco}</button>`}</div>`; }).join('')}</div>
      <p class="bv-loja-msg" data-loja-msg role="status"></p>
      <p class="bv-como-ganhar">${vestindo.length ? 'Vestindo agora: <b>' + vestindo.map(esc).join(', ') + '</b>. ' : ''}Uma roupinha por lugar (cabeça, rosto, pescoço e corpo). Comprou, é dela para sempre: vista e tire quando quiser.</p>`;
    loja.querySelectorAll('[data-roupa-arte]').forEach(cv => miniBicho(cv, p.modelo, cv.dataset.roupaArte));
  }
  function comprarRoupa(id) {
    const r = ROUPA[id]; if (!r) return;
    if (p.guarda?.[id]) return vestir(id);
    if ((p.moedas || 0) < r.preco) { bip(BIP.erro); lojaMsg(`Faltam ${r.preco - (p.moedas || 0)} ♥ para ${r.nome}. Brinque com a ${p.nome} para juntar mais! 💃`, true); return; }
    p.moedas -= r.preco; p.guarda = { ...(p.guarda || {}), [id]: true }; p.veste = { ...(p.veste || {}), [r.slot]: id };
    bip(BIP.ok); if (p.chocou && !p.dormindo) anim = { tipo: 'feliz', ate: Date.now() + 1400 };
    msg = `${p.nome} amou: ${r.nome}! 💗`; gravar(); renderLoja(); atualizarSaldo(); lojaMsg(`${r.nome} comprado e já está vestindo! (-${r.preco} ♥)`); desenhar();
  }
  function vestir(id) {
    const r = ROUPA[id]; if (!r || !p.guarda?.[id]) return;
    const veste = { ...(p.veste || {}) }; if (veste[r.slot] === id) delete veste[r.slot]; else veste[r.slot] = id;
    p.veste = veste; bip(BIP.clique); gravar(); renderLoja(); desenhar();
  }
  function renderModelos() {
    const el = box.querySelector('[data-modelos]'); if (!el) return;
    const atual = modeloAtual().id;
    el.innerHTML = `<div class="bv-loja-topo"><b>✨ Personalizar a ${esc(p.nome)}</b></div><div class="bv-prateleira bv-modelos-lista">${MODELOS.map(m => `<div class="bv-item${m.id === atual ? ' is-vestindo' : ''}"><canvas width="112" height="112" data-modelo-arte="${m.id}" aria-hidden="true"></canvas><b>${m.nome}</b><button type="button" data-modelo="${m.id}" aria-pressed="${m.id === atual}">${m.id === atual ? 'Escolhida ✓' : 'Escolher'}</button></div>`).join('')}</div><p class="bv-como-ganhar">Grátis: troque o modelo quando quiser. As roupinhas servem em todos.</p>`;
    el.querySelectorAll('[data-modelo-arte]').forEach(cv => miniBicho(cv, cv.dataset.modeloArte, null));
  }
  function atualizarSaldo() { box.querySelectorAll('[data-saldo]').forEach(el => { el.textContent = '♥ ' + (p.moedas || 0); }); }
  function medidores() {
    const m = box.querySelector('[data-medidores]'); if (!m) return;
    const item = (ico, nome, v) => `<div class="bv-med${v <= 25 ? ' is-baixo' : ''}"><span>${ico} ${nome}</span><i style="--v:${Math.round(v)}%"></i></div>`;
    const b = p.banho ?? 100, cheios = [p.fome, p.alegria, p.energia, p.higiene, b].filter(v => v >= PERFEITO.minimo).length;
    m.innerHTML = item('🍽️', 'Fome', p.fome) + item('💗', 'Alegria', p.alegria) + item('⚡', 'Energia', p.energia) + item('🧹', 'Casinha', p.higiene) + item('🛁', 'Banho', b)
      + `<p class="bv-perfeito${cheios === 5 ? ' is-cheio' : ''}">🌟 Quadros cheios: <b>${cheios}/5</b> · encha todos para ganhar +${PERFEITO.premio} ♥</p>`;
  }

  // ---------- minijogo "Pega corações" ----------
  function iniciarPega() {
    const [sw] = tam();
    jogo = { tipo: 'pega', fim: Date.now() + 20000, px: Math.round((W - sw) / 2), hearts: [], pegou: 0, perdeu: 0 };
    tela = 'jogo'; msg = 'Pegue os corações! A ◀ · C ▶ (ou setas)'; bip(BIP.ok);
  }
  function passoPega() {
    const [sw, sh] = tam(), topo = 27 - sh;
    if (Math.random() < .28) jogo.hearts.push({ x: 1 + Math.floor(Math.random() * (W - 6)), y: -4 });
    for (const h of jogo.hearts) h.y += 1;
    jogo.hearts = jogo.hearts.filter(h => {
      if (h.y + 3 >= topo && h.y <= topo + 2 && h.x + 4 >= jogo.px && h.x <= jogo.px + sw) { jogo.pegou++; bip(BIP.clique); return false; }
      if (h.y > 27) { jogo.perdeu++; bip(BIP.perdeu); return false; }
      return true;
    });
    if (Date.now() > jogo.fim) {
      const n = jogo.pegou; p.alegria = Math.min(100, p.alegria + Math.min(40, n * 3)); p.energia = Math.max(0, p.energia - 10); p.fome = Math.max(0, p.fome - 6); p.peso = Math.max(5, p.peso - 1); p.hoje.brincou++; p.cuidado += 1; sujar(SUJA.jogo);
      const ganho = Math.floor(n / 2); if (ganho) ganhar(ganho, 'no Pega corações');
      msg = n >= 8 ? `Uau! Pegou ${n} corações! +${ganho} ♥ 💗` : `Pegou ${n} corações. +${ganho} ♥`; jogo = null; tela = 'pet';
      if (n >= 8) { anim = { tipo: 'feliz', ate: Date.now() + 1800 }; bip(BIP.feliz); } else bip(BIP.ok);
      desenhar();
    }
  }
  function desenharPega(chao, sw) {
    bicho(jogo.px, chao, 'feliz');
    for (const h of jogo.hearts) desenha(MINI.coracao, h.x, h.y);
    const resta = Math.max(0, Math.ceil((jogo.fim - Date.now()) / 1000));
    ctx.fillStyle = '#3b0a2c'; ctx.font = 'bold 18px monospace'; ctx.fillText(`♥${jogo.pegou}  ${resta}s`, 6, 20);
  }
  function movePega(d) { const [sw] = tam(); jogo.px = Math.max(0, Math.min(W - sw, jogo.px + d * 3)); }

  // ---------- telas ----------
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lancheira = () => Object.entries(p.inventario || {}).filter(([id, n]) => n > 0 && COMIDA[id] && COMIDA[id].tipo !== 'perfume'); // perfume não entra no menu "Comer"
  function htmlTela() {
    if (tela === 'comer') { const inv = lancheira(); return inv.length ? `<div class="bv-lista" role="menu">${inv.map(([id, n], i) => `<button type="button" role="menuitem" data-comida="${id}" class="${i === menuSel ? 'is-sel' : ''}"><canvas width="40" height="40" data-mini="${id}"></canvas><span>${COMIDA[id].nome}<small>tem ${n}</small></span></button>`).join('')}</div>` : '<div class="bv-status"><p class="bv-st-tit">Lancheira vazia!</p><p>Compre comidinhas na lojinha aqui embaixo. 🛒</p></div>'; }
    if (tela === 'jogos') return `<div class="bv-lista bv-jogos" role="menu">${[['dance', 'Glitter Dance', 'repita os passos'], ['pega', 'Pega corações', '20 segundos']].map(([id, n, d], i) => `<button type="button" role="menuitem" data-jogo="${id}" class="${i === menuSel ? 'is-sel' : ''}"><span>${n}<small>${d}</small></span></button>`).join('')}</div>`;
    if (tela === 'status') {
      const fomeEm = horasAte(p.fome, 25, QUEDA.fome), sonoEm = horasAte(p.energia, 15, QUEDA.energia), acorda = (100 - p.energia) / 22;
      const sono = m => `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}`;
      const paginas = [
        `<p class="bv-st-tit">${esc(p.nome)}</p><p>Fase <b>${FASES[p.fase]}</b>${p.estilo ? ` · estilo <b>${{ coroa: 'realeza 👑', oculos: 'descolado 😎', laco: 'fofura 🎀' }[p.estilo]}</b>` : ''}</p><p>Idade <b>${idade()}</b></p><p>Peso <b>${Math.round(p.peso)} g</b></p>${!p.chocou ? '<p class="bv-hoje">Toque no ovo para ajudar a chocar!</p>' : ''}`,
        `<p>Fome ${coracoes(p.fome)}<small>${p.dormindo ? 'dormindo' : p.fome <= 25 ? 'com fome agora!' : 'fome em ~' + fmtH(fomeEm)}</small></p><p>Alegria ${coracoes(p.alegria)}<small>${p.alegria <= 25 ? 'quer brincar!' : 'tédio em ~' + fmtH(horasAte(p.alegria, 25, QUEDA.alegria))}</small></p>`,
        `<p>Energia ${coracoes(p.energia)}<small>${p.dormindo ? 'acorda em ~' + fmtH(acorda) : 'sono em ~' + fmtH(sonoEm)}</small></p><p>Limpeza ${coracoes(p.higiene)}<small>${p.cocos ? p.cocos + ' cocô(s) pra limpar' : 'próximo cocô em ~' + fmtH(3 - p.desdeCoco)}</small></p><p>Banho ${coracoes(p.banho ?? 100)}<small>${(p.banho ?? 100) <= 40 ? 'precisa de banho!' : 'cheirosinha'}</small></p>`,
        `<p class="bv-st-tit">Hoje</p><p>${p.hoje.refeicoes} refeição(ões) · ${p.hoje.lanches} lanche(s)</p><p>Brincou ${p.hoje.brincou}x · dormiu ${sono(p.hoje.sonoMin)}</p>${p.ontemSonoMin ? `<p>Ontem dormiu ${sono(p.ontemSonoMin)}</p>` : ''}${p.doente ? '<p class="bv-alerta">Está doente! Dê remédio. 💊</p>' : ''}${p.docesSeguidos >= 3 ? '<p class="bv-alerta">Muito doce! Que tal uma refeição?</p>' : ''}`,
      ];
      return `<div class="bv-status">${paginas[statusPag]}<p class="bv-pag">${statusPag + 1}/4 · A: próxima</p></div>`;
    }
    return '';
  }

  box.innerHTML = `<div class="bv-casca" data-cor="${esc(p.cor)}"><p class="bv-marca">MaryGochi <span class="bv-saldo-mini" data-saldo>♥ 0</span></p><span class="bv-ganho" data-ganho aria-live="polite"></span><div class="bv-lcd">
      <div class="bv-icones">${ICONES.slice(0, 3).map(([id, t], i) => `<button type="button" data-icone="${i}" title="${t}" aria-label="${t}"><i class="bv-i bv-i-${id}"></i></button>`).join('')}</div>
      <div class="bv-visor"><canvas width="${W * S}" height="${H * S}" data-cvs aria-label="Bichinho"></canvas><div class="bv-sobre" data-sobre></div><span class="bv-atencao" data-atencao title="Precisa de atenção" hidden></span></div>
      <div class="bv-icones">${ICONES.slice(3, 6).map(([id, t], i) => `<button type="button" data-icone="${i + 3}" title="${t}" aria-label="${t}"><i class="bv-i bv-i-${id}"></i></button>`).join('')}</div>
      <p class="bv-linha" data-linha aria-live="polite"></p></div>
    <div class="bv-abc"><button type="button" data-abc="A" aria-label="A: escolher">A</button><button type="button" data-abc="B" aria-label="B: confirmar">B</button><button type="button" data-abc="C" aria-label="C: voltar">C</button></div>
    <p class="bv-legenda">A escolhe · B confirma · C volta (ou clique nos ícones)</p>
    <div class="bv-dance" data-dance hidden role="group" aria-label="Passos do Glitter Dance">${ORDEM.map(ps => `<button type="button" data-passo="${ps}" aria-label="${PASSOS[ps][1]}"><span>${PASSOS[ps][0]}</span><small>${PASSOS[ps][1]}</small></button>`).join('')}</div>
    <div class="bv-rapidos" role="group" aria-label="Cuidar da bichinha">${RAPIDOS.map(([id, ico, nome]) => `<button type="button" data-rapido="${id}"><span aria-hidden="true">${ico}</span>${nome}</button>`).join('')}</div>
    <div class="bv-medidores" data-medidores></div>
    <section class="bv-modelos" data-modelos aria-label="Personalizar"></section>
    <section class="bv-loja" data-loja aria-label="Shopping e lancheira"></section>
    <div class="bv-rodape"><button type="button" data-renomear>Mudar nome</button><button type="button" data-mudo></button><button type="button" data-reiniciar>Novo ovo</button></div>
    <div class="bv-cores" role="group" aria-label="Cor da casca">${CORES.map(([id, n]) => `<button type="button" data-cor-btn="${id}" class="bv-cor-${id}" title="${n}" aria-label="Casca ${n}"></button>`).join('')}</div>
    <form class="bv-form" data-form-nome hidden><label>Nome do bichinho<input name="nome" maxlength="20" required autocomplete="off"></label><span><button>Salvar</button><button type="button" data-cancelar>Cancelar</button></span></form>
    <div class="bv-form" data-confirma hidden><p>Começar com um ovo novo? O bichinho atual vai embora.</p><span><button type="button" data-sim>Sim, novo ovo</button><button type="button" data-cancelar>Cancelar</button></span></div></div>`;
  // aparelho: dentro da casca só a tela e os botões A B C; nome, som, cores e legenda ficam embaixo, fora das bordas
  { const casca = box.querySelector('.bv-casca'), extras = document.createElement('div'); extras.className = 'bv-extras'; extras.append(...casca.querySelectorAll(':scope > .bv-legenda, :scope > .bv-dance, :scope > .bv-rapidos, :scope > .bv-medidores, :scope > .bv-modelos, :scope > .bv-loja, :scope > .bv-rodape, :scope > .bv-cores, :scope > .bv-form')); casca.after(extras);
    // Shopping e Personalizar numa coluna ao lado do aparelho (assim tudo cabe na tela)
    const lado = document.createElement('div'); lado.className = 'bv-lado'; lado.append(extras.querySelector(':scope > .bv-loja'), extras.querySelector(':scope > .bv-modelos')); extras.after(lado);
    casca.insertAdjacentHTML('beforeend', '<i class="bv-argola" aria-hidden="true"></i><i class="bv-som-furos" aria-hidden="true"></i>'); }
  const $ = s => box.querySelector(s);
  cvs = $('[data-cvs]'); ctx = cvs.getContext('2d'); ctx.imageSmoothingEnabled = false;

  function desenhar() {
    passarTempo(); mesada(); if (!jogo && !anim) cuidadoPerfeito(); gravar();
    box.querySelectorAll('[data-icone]').forEach(b => b.classList.toggle('is-sel', +b.dataset.icone === sel));
    const sobre = $('[data-sobre]'); sobre.innerHTML = htmlTela(); sobre.hidden = !sobre.innerHTML;
    sobre.querySelectorAll('[data-mini]').forEach(c => comidaArte(c.getContext('2d'), c.dataset.mini, c.width / 2, c.height / 2, c.width * .42));
    atualizarSaldo(); medidores();
    const dz = $('[data-dance]'); if (dz) dz.hidden = jogo?.tipo !== 'dance';
    const alertas = [p.fome <= 25 && 'com fome', p.alegria <= 25 && 'entediado', p.cocos && 'precisa limpar', (p.banho ?? 100) <= 25 && 'precisa de banho', p.doente && 'doente', p.energia <= 15 && 'com sono'].filter(Boolean);
    const ag = precisa();
    $('[data-atencao]').hidden = !ag;
    if (ag && !avisoAntes && !box.closest('[hidden]')) bip(BIP.alerta);
    avisoAntes = ag;
    $('[data-linha]').textContent = msg || (tela === 'comer' ? 'Escolha a comida' : tela === 'jogos' ? 'Escolha o jogo' : tela === 'status' ? 'Status' : !p.chocou ? `Um ovo! Toque nele para ajudar a chocar (${5 - p.toquesOvo}).` : p.dormindo ? `${p.nome} está dormindo · acorda em ~${fmtH((100 - p.energia) / 22)}` : alertas.length && !p.dormindo ? `${p.nome}: ${alertas.join(', ')}!` : `${p.nome} está bem ♥`);
    $('.bv-casca').dataset.cor = p.cor;
    $('[data-mudo]').textContent = p.mudo ? '🔇 Som desligado' : '🔊 Som ligado';
    box.querySelectorAll('[data-cor-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.corBtn === p.cor)));
    desenharCanvas();
  }

  // ---------- ações ----------
  function acao(id) {
    msg = '';
    if (!p.chocou) { msg = 'Ainda é um ovo! Toque nele para chocar. 🥚'; bip(BIP.erro); return desenhar(); }
    if (p.dormindo && id !== 'luz' && id !== 'status') { msg = 'Shhh… está dormindo. Acenda a luz para acordar.'; bip(BIP.erro); return desenhar(); }
    bip(BIP.clique);
    if (id === 'comer') { tela = 'comer'; menuSel = 0; }
    if (id === 'status') { tela = tela === 'status' ? 'pet' : 'status'; statusPag = 0; }
    if (id === 'luz') { p.dormindo = !p.dormindo; msg = p.dormindo ? 'Boa noite! 🌙' : 'Acordou!'; setTimeout(() => bip(p.dormindo ? BIP.dormir : BIP.acordar), 60); tela = 'pet'; if (p.dormindo && p.energia < 50) p.cuidado += 1; }
    if (id === 'limpar') { if (!p.cocos) msg = 'Já está tudo limpinho ✨'; else { p.cocos = 0; p.desdeCoco = 0; p.cuidado += 1; ganhar(2, 'pela faxina'); anim = { tipo: 'limpar', ate: Date.now() + 1400 }; bip(BIP.ok); } tela = 'pet'; }
    if (id === 'banho') {
      const b = p.banho ?? 100;
      if (b >= 95) msg = 'Já está cheirosinha! 🫧';
      else { p.banho = 100; p.alegria = Math.min(100, p.alegria + 6); p.cuidado += 1; if (b < 60) ganhar(2, 'pelo banho'); anim = { tipo: 'banho', ate: Date.now() + 2200 }; msg = b < 40 ? 'Que sujeirinha! Banho de espuma… ficou um brinco! 🛁✨' : 'Banho de espuma! Cheirosa de novo 🫧'; setTimeout(() => bip(BIP.feliz), 300); }
      tela = 'pet';
    }
    if (id === 'remedio') { if (!p.doente) { msg = 'Não está doente, não precisa de remédio.'; bip(BIP.erro); } else { p.doente = false; p.docesSeguidos = 0; p.alegria = Math.max(0, p.alegria - 5); p.cuidado += 2; anim = { tipo: 'remedio', ate: Date.now() + 1800 }; msg = 'Tomou o remédio. Melhorou! 💊'; setTimeout(() => bip(BIP.remedio), 60); } tela = 'pet'; }
    if (id === 'brincar') { if (p.energia < 10) { msg = 'Cansado demais para brincar.'; bip(BIP.erro); } else { tela = 'jogos'; menuSel = 0; } }
    desenhar();
  }
  function comer(id) {
    const c = COMIDA[id]; if (!c) return;
    if (!p.inventario?.[id]) { msg = 'Acabou essa comida! Compre mais na lojinha. 🛒'; bip(BIP.erro); tela = 'pet'; return desenhar(); }
    if (c.tipo === 'perfume') {
      if (p.dormindo) { msg = 'Shhh… está dormindo.'; bip(BIP.erro); return desenhar(); }
      p.banho = Math.min(100, (p.banho ?? 100) + c.banho); p.alegria = Math.min(100, p.alegria + c.alegria); p.energia = Math.min(100, p.energia + (c.energia || 0));
      p.inventario[id]--; tela = 'pet'; anim = { tipo: 'reacao', kind: 'perfume', cor: c.cor, ate: Date.now() + 2600 }; msg = c.fala; bip(BIP.feliz);
      renderLoja(); return desenhar();
    }
    if (p.fome >= 100 && c.tipo === 'refeição') { msg = 'Está de barriga cheia!'; bip(BIP.erro); tela = 'pet'; return desenhar(); }
    if (p.fome < 50) p.cuidado += 1;
    p.fome = Math.min(100, p.fome + c.fome); p.alegria = Math.min(100, p.alegria + c.alegria); p.energia = Math.min(100, p.energia + (c.energia || 0)); p.peso += c.peso; sujar(SUJA.comer);
    if (c.tipo === 'lanche') { p.hoje.lanches++; p.totalLanches++; p.docesSeguidos++; if (p.docesSeguidos >= 4) { p.doente = true; msg = 'Lanche demais… ficou com dor de barriga! 💊'; } }
    else { p.hoje.refeicoes++; p.totalRefeicoes++; p.docesSeguidos = 0; if (c.saude && p.doente && Math.random() < .3) p.doente = false; }
    p.inventario[id]--; if (c.cura && p.doente) { p.doente = false; p.docesSeguidos = 0; }
    tela = 'pet'; anim = { tipo: 'comer', comida: c.id, inicio: Date.now(), ate: Date.now() + 2000 }; bip(BIP.ok);
    if (c.reacao) setTimeout(() => { if (anim?.tipo === 'comer' || !anim) { anim = { tipo: 'reacao', kind: c.reacao, ate: Date.now() + 2600 }; msg = REACOES[c.reacao]; bip(BIP.feliz); desenhar(); } }, 2000);
    renderLoja(); desenhar();
  }
  function botao(b) {
    if (jogo?.tipo === 'pega') { if (b === 'A') movePega(-1); else if (b === 'C') movePega(1); return desenharCanvas(); }
    if (tela === 'jogo' && jogo?.tipo === 'dance') { if (b === 'A') dancar('esq'); else if (b === 'C') dancar('dir'); else dancar('pulo'); return; }
    if (tela === 'jogo') { jogo = null; tela = 'pet'; desenhar(); return; }
    bip(BIP.clique);
    if (tela === 'comer') { const inv = lancheira(); if (b === 'A' && inv.length) { menuSel = (menuSel + 1) % inv.length; desenhar(); } else if (b === 'B' && inv[menuSel]) comer(inv[menuSel][0]); else { tela = 'pet'; desenhar(); } return; }
    if (tela === 'jogos') { if (b === 'A') { menuSel = (menuSel + 1) % 2; desenhar(); } else if (b === 'B') (menuSel ? iniciarPega : iniciarDance)(); else { tela = 'pet'; desenhar(); } return; }
    if (tela === 'status') { if (b === 'A') { statusPag = (statusPag + 1) % 4; desenhar(); } else { tela = 'pet'; desenhar(); } return; }
    if (!p.chocou) { if (b === 'B') tocarOvo(); return; }
    if (b === 'A') { sel = (sel + 1) % ICONES.length; msg = ICONES[sel][1]; desenhar(); msg = ''; }
    else if (b === 'B' && sel >= 0) acao(ICONES[sel][0]);
    else { sel = -1; msg = ''; desenhar(); }
  }
  function tocarOvo() {
    p.toquesOvo++; bip(BIP.clique);
    if (p.toquesOvo >= 5) chocar(); else msg = ['Mexeu!', 'Rachou um pouquinho…', 'Tá quase!', 'Mais um!'][p.toquesOvo - 1];
    desenhar();
  }

  box.addEventListener('click', e => {
    const ic = e.target.closest('[data-icone]'), abc = e.target.closest('[data-abc]'), cm = e.target.closest('[data-comida]'), jg = e.target.closest('[data-jogo]'), cor = e.target.closest('[data-cor-btn]');
    if (ic) { sel = +ic.dataset.icone; return acao(ICONES[sel][0]); }
    if (abc) return botao(abc.dataset.abc);
    const dp = e.target.closest('[data-dep]'); if (dp) { p.shopDep = dp.dataset.dep; bip(BIP.clique); gravar(); return renderLoja(); }
    const rc = e.target.closest('[data-roupa-comprar]'); if (rc) return comprarRoupa(rc.dataset.roupaComprar);
    const vs = e.target.closest('[data-vestir]'); if (vs) return vestir(vs.dataset.vestir);
    const md = e.target.closest('[data-modelo]'); if (md) { p.modelo = md.dataset.modelo; bip(BIP.ok); msg = `Agora a ${p.nome} é ${MODELO[p.modelo].nome}! ✨`; if (p.chocou && !p.dormindo) anim = { tipo: 'feliz', ate: Date.now() + 1200 }; gravar(); renderModelos(); renderLoja(); return desenhar(); }
    const rp = e.target.closest('[data-rapido]'); if (rp) { if (jogo) { jogo = null; tela = 'pet'; } sel = ICONES.findIndex(([id]) => id === rp.dataset.rapido); return acao(rp.dataset.rapido); }
    if (cm) return comer(cm.dataset.comida);
    if (jg) return jg.dataset.jogo === 'pega' ? iniciarPega() : iniciarDance();
    const pa = e.target.closest('[data-passo]'); if (pa) return dancar(pa.dataset.passo);
    const ct = e.target.closest('[data-cat]'); if (ct) { p.lojaCat = ct.dataset.cat; bip(BIP.clique); return renderLoja(); }
    const cp = e.target.closest('[data-comprar]'); if (cp) return comprar(cp.dataset.comprar);
    const da = e.target.closest('[data-dar]'); if (da) { if (!p.chocou) { lojaMsg('Ainda é um ovo! Espere nascer. 🥚', true); return; } if (p.dormindo) { lojaMsg('Shhh… ela está dormindo. Acenda a luz primeiro. 🌙', true); return; } return comer(da.dataset.dar); }
    if (cor) { p.cor = cor.dataset.corBtn; bip(BIP.clique); return desenhar(); }
    if (e.target.closest('[data-mudo]')) { p.mudo = !p.mudo; bip(BIP.clique); return desenhar(); }
    const form = $('[data-form-nome]'), conf = $('[data-confirma]');
    if (e.target.closest('[data-renomear]')) { conf.hidden = true; form.hidden = false; form.nome.value = p.nome; form.nome.focus(); form.nome.select(); }
    if (e.target.closest('[data-reiniciar]')) { form.hidden = true; conf.hidden = false; }
    if (e.target.closest('[data-cancelar]')) { form.hidden = true; conf.hidden = true; }
    if (e.target.closest('[data-sim]')) { conf.hidden = true; p = { ...novo(p.nome, p.cor), ...EXTRAS(), moedas: p.moedas, inventario: p.inventario, danceRecorde: p.danceRecorde, mesadaDia: p.mesadaDia, lojaCat: p.lojaCat, modelo: p.modelo, guarda: p.guarda, veste: p.veste, shopDep: p.shopDep }; tela = 'pet'; jogo = null; anim = null; msg = 'Um ovo novinho! 🥚'; desenhar(); }
    if (e.target === cvs) {
      if (jogo?.tipo === 'pega') { const r = cvs.getBoundingClientRect(); movePega(e.clientX < r.left + r.width / 2 ? -1 : 1); return; }
      if (!p.chocou) return tocarOvo();
      if (!p.dormindo && tela === 'pet' && !anim) { p.alegria = Math.min(100, p.alegria + 2); if (p.carinhoDia !== hojeStr()) { p.carinhoDia = hojeStr(); p.carinhoN = 0; } if (p.carinhoN < 5) { p.carinhoN++; ganhar(1, 'de carinho'); } anim = { tipo: 'feliz', ate: Date.now() + 1200 }; bip(BIP.feliz); desenhar(); }
    }
  });
  box.addEventListener('submit', e => { e.preventDefault(); const n = e.target.nome.value.trim().slice(0, 20); if (!n) return; p.nome = n; e.target.hidden = true; msg = `Agora se chama ${n}! ✨`; desenhar(); });
  // setas do teclado no minijogo (só com a janela do bichinho aberta)
  document.addEventListener('keydown', e => {
    if (!jogo || box.closest('[hidden]') || e.target.closest?.('input,textarea,select')) return;
    if (jogo.tipo === 'dance') { const ps = { ArrowLeft: 'esq', ArrowRight: 'dir', ArrowUp: 'pulo', ArrowDown: 'giro' }[e.key]; if (ps) { e.preventDefault(); dancar(ps); } else if (e.key === 'Escape') { jogo = null; tela = 'pet'; desenhar(); } return; }
    const k = { ArrowLeft: 'A', ArrowRight: 'C', Enter: 'B' }[e.key]; if (!k) return;
    e.preventDefault(); botao(k);
  });

  // animação: anda pela casinha, pisca e quica (8 quadros por segundo)
  setInterval(() => {
    if (box.closest('[hidden]')) { if (jogo?.tipo === 'pega') jogo.fim += 125; return; }
    tick++;
    if (jogo?.tipo === 'pega') { passoPega(); return desenharCanvas(); }
    if (anim && Date.now() > anim.ate) { anim = null; return desenhar(); } // fim da animação: confere na hora se todos os quadros encheram
    if (!anim && !jogo && !p.dormindo && p.chocou && tela === 'pet' && tick % 2 === 0) { x += dir * (Math.random() < .7 ? 1 : 0); const [sw] = tam(); if (x > W - sw - 2 || x < 2) dir *= -1; else if (Math.random() < .06) dir *= -1; }
    desenharCanvas();
  }, 125);
  setInterval(() => { if (!box.closest('[hidden]')) { if (msg && !anim && !jogo) msg = ''; desenhar(); } }, 20e3);
  renderModelos();
  renderLoja();
  desenhar();
})();
