// Museu da Internet Antiga (MA RY OS): salas com objetos clicáveis, textos próprios e curtos.
// Cada objeto descoberto conta para conquistas e missões (evento museu_descoberta). Sons só quando a pessoa clica.
(function () {
  const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/museu.css?v=1'; document.head.append(L);
  const SALAS = [
    { id: 'discada', nome: 'Sala 1 · Conexão discada', cor: '#2e63c9', intro: 'Antes do Wi-Fi existia um ritual: esperar todo mundo desligar o telefone, clicar em "Conectar" e rezar.', objetos: [
      { id: 'modem', ico: '📞', nome: 'Modem de 56k', texto: 'Ele cantava antes de funcionar. Um chiado que hoje parece música experimental e, na época, significava: "vai dar certo, eu acho".', som: 'modem' },
      { id: 'meia-noite', ico: '🌙', nome: 'Relógio da madrugada', texto: 'Em muitas casas, a internet era liberada depois da meia-noite ou no fim de semana, quando o pulso telefônico saía mais barato. A gente virava a noite por economia. Dizia que era por economia.' },
      { id: 'barra', ico: '⏳', nome: 'Barra de download', texto: 'Uma música podia levar meia hora para baixar. E se alguém atendesse o telefone no meio, era recomeçar do zero e aprender o significado de frustração.' },
    ] },
    { id: 'midias', nome: 'Sala 2 · Disquetes e CDs', cor: '#8a4fd1', intro: 'Guardar arquivos era um esporte físico. Tudo cabia num bolso, desde que fosse pouca coisa.', objetos: [
      { id: 'disquete', ico: '💾', nome: 'Disquete de 1,44 MB', texto: 'Cabia um trabalho de escola, se ele fosse curto e sem fotos. Até hoje é o ícone de "salvar", então tecnicamente o disquete ainda trabalha mais que muita gente.', pista: 'Você encontrou o disquete que o arquivo secreto mencionava! 💾' },
      { id: 'cd-gravado', ico: '💿', nome: 'CD gravado com caneta', texto: '"Músicas boas 3 (a melhor)". Escrito à mão, emprestado, nunca devolvido. Era o presente mais sincero da adolescência.' },
      { id: 'pendrive', ico: '🔌', nome: 'Pen drive de 128 MB', texto: 'Parecia infinito. Pendurado no pescoço com cordão, era acessório de moda e de trabalho ao mesmo tempo.' },
    ] },
    { id: 'lan', nome: 'Sala 3 · Lan house', cor: '#14a37f', intro: 'O primeiro coworking do Brasil tinha cadeira de plástico, ventilador barulhento e campeonato toda sexta.', objetos: [
      { id: 'ficha', ico: '🎟️', nome: 'Ficha de uma hora', texto: 'Uma hora de internet custava pouco e rendia muito: e-mail, recado, música, jogo e ainda sobrava tempo para imprimir o trabalho de alguém.' },
      { id: 'fone-lan', ico: '🎧', nome: 'Fone coletivo', texto: 'Já tinha passado por muitas orelhas. Ninguém perguntava de quem. Ninguém queria saber.' },
      { id: 'impressora', ico: '🖨️', nome: 'Impressora da lan', texto: '"Imprime pra mim?" movimentava uma economia paralela de trabalhos escolares, currículos e letras de música.' },
    ] },
    { id: 'mensageiros', nome: 'Sala 4 · Mensageiros', cor: '#e4148a', intro: 'Conversar era uma arte: o status dizia mais que a mensagem.', objetos: [
      { id: 'status', ico: '💬', nome: 'Frase de status', texto: 'Uma indireta bem escrita no status era comunicação estratégica de altíssimo nível. Ninguém respondia, mas todo mundo lia.' },
      { id: 'chamar-atencao', ico: '📳', nome: 'Botão de chamar atenção', texto: 'A janela tremia e a pessoa do outro lado entendia na hora: é urgente (não era).', acao: 'tremer' },
      { id: 'emoticons', ico: '😎', nome: 'Pacote de emoticons', texto: 'Antes dos emojis padronizados, cada um tinha sua coleção. Instalar emoticons novos era uma forma de expressão pessoal.' },
    ] },
    { id: 'fotologs', nome: 'Sala 5 · Fotologs e comunidades', cor: '#fb0790', intro: 'Uma foto por dia, comentários infinitos e comunidades que diziam quem você era.', objetos: [
      { id: 'fotolog', ico: '📸', nome: 'Foto do dia', texto: 'Uma foto por dia: tinha que valer a pena. Ângulo de cima, flash estourado e legenda com letra de música.' },
      { id: 'comunidade', ico: '👥', nome: 'Lista de comunidades', texto: 'Seu perfil era a soma das comunidades que você participava. Aqui na MA RY elas continuam vivas: "Eu odeio acordar cedo" está aí para provar.', link: '/?aba=projetos' },
      { id: 'depoimento', ico: '📝', nome: 'Depoimento pendente', texto: 'Aceitar ou não aceitar um depoimento era uma decisão diplomática que exigia reflexão.' },
    ] },
    { id: 'celulares', nome: 'Sala 6 · Celulares antigos', cor: '#d4a106', intro: 'Bateria de uma semana, tela de duas cores e a resistência de um tijolo.', objetos: [
      { id: 'tijolao', ico: '📱', nome: 'Celular indestrutível', texto: 'Caía no chão, se desmontava em três partes, você montava de novo e ele ligava. Engenharia de outro planeta.' },
      { id: 'toque', ico: '🎵', nome: 'Toque polifônico', texto: 'Escolher o toque era uma declaração de identidade. Compor o próprio toque nota por nota era coisa de gênio.', som: 'toque' },
      { id: 'sms', ico: '✉️', nome: 'SMS de 160 caracteres', texto: 'Cada mensagem custava, então a gente inventava abreviações: "vc", "tb", "bjs". Economia linguística pura.' },
    ] },
    { id: 'personalizacao', nome: 'Sala 7 · Personalização', cor: '#ff7f27', intro: 'Ninguém aceitava o computador do jeito que vinha. Cada detalhe tinha que ter a sua cara.', objetos: [
      { id: 'papel-parede', ico: '🖼️', nome: 'Papel de parede', texto: 'Trocar o papel de parede era o jeito mais rápido de mudar de vida sem sair do quarto.' },
      { id: 'cursor', ico: '🖱️', nome: 'Cursor com brilho', texto: 'Um cursor com rastro de estrelinhas era o máximo da sofisticação. Aqui você pode escolher o seu em Iniciar → Personalizar mouse.' },
      { id: 'glitter', ico: '✨', nome: 'Glitter digital', texto: 'Recado com glitter animado era carinho em forma de pixel. Quanto mais brilho, mais amizade.' },
    ] },
    { id: 'telefones', nome: 'Sala 8 · Telefones', cor: '#c0182f', intro: 'Antes do celular no bolso, o telefone tinha lugar fixo na casa (e fila para usar).', objetos: [
      { id: 'telefone-disco', ico: '☎️', nome: 'Telefone de disco', texto: 'Discar um número com muitos 9 e 0 era exercício de paciência. E se errasse o último dígito, começava tudo de novo.', busca: 'telefone de disco antigo' },
      { id: 'orelhao', ico: '📞', nome: 'Orelhão', texto: 'O telefone público com cara de capacete virou símbolo das ruas brasileiras. Ligar de lá era sinal de aventura ou de bateria acabando.', busca: 'orelhão telefone público brasil' },
      { id: 'cartao-telefonico', ico: '💳', nome: 'Cartão telefônico', texto: 'Tinha gente que colecionava, trocava e guardava em álbum. Cada cartão tinha uma arte diferente e uma quantidade de unidades que parecia acabar rápido demais.', busca: 'cartão telefônico coleção antigo' },
      { id: 'sem-fio', ico: '📲', nome: 'Telefone sem fio', texto: 'A liberdade de conversar andando pela casa, até a ligação chiar porque você foi longe demais da base.', busca: 'telefone sem fio anos 2000' },
      { id: 'bina', ico: '🔢', nome: 'Bina', texto: 'O aparelhinho que mostrava quem estava ligando antes de atender. Tecnologia de ponta para fugir de ligação indesejada.', busca: 'bina identificador de chamadas antigo' },
      { id: 'pager', ico: '📟', nome: 'Pager', texto: 'Para mandar recado, você ligava para uma central e uma atendente digitava a mensagem. Sim, alguém lia o seu recado no meio do caminho.', busca: 'pager anos 90' },
    ] },
    { id: 'musica', nome: 'Sala 9 · Música', cor: '#8a4fd1', intro: 'Ouvir música exigia esforço, estratégia e, às vezes, uma caneta.', objetos: [
      { id: 'fita-cassete', ico: '📼', nome: 'Fita cassete e caneta', texto: 'Quando a fita enrolava, a caneta resolvia: era só girar com cuidado. Quem viveu sabe o barulhinho.', busca: 'fita cassete caneta bic' },
      { id: 'radio-gravando', ico: '📻', nome: 'Gravando do rádio', texto: 'Esperar a música preferida tocar no rádio para apertar REC no tempo certo, e torcer para o locutor não falar por cima.', busca: 'rádio gravador cassete anos 90' },
      { id: 'walkman', ico: '🎶', nome: 'Toca-fitas de bolso', texto: 'Música só sua, no fone, na rua. Pilhas sempre acabando no meio da melhor parte.', busca: 'walkman toca fitas portátil' },
      { id: 'discman', ico: '💽', nome: 'CD player portátil', texto: 'Não podia balançar muito senão a música pulava. Andar com ele exigia passos de bailarina.', busca: 'discman cd player portátil' },
      { id: 'mp3-pilha', ico: '🎵', nome: 'MP3 player de pilha', texto: 'Cabiam umas 30 músicas. Era preciso escolher com muito critério o que entrava.', busca: 'mp3 player de pilha anos 2000' },
      { id: 'caixinha-pc', ico: '🔊', nome: 'Caixinha de som do PC', texto: 'Duas caixinhas bege, volume no máximo e a casa inteira sabendo o que você estava ouvindo.', busca: 'caixa de som computador antiga bege' },
    ] },
    { id: 'tv', nome: 'Sala 10 · TV e desenhos', cor: '#2e63c9', intro: 'A programação decidia o seu horário. E ninguém mexia na antena.', objetos: [
      { id: 'tv-tubo', ico: '📺', nome: 'TV de tubo', texto: 'Pesada, funda e com um estalo de estática ao ligar. Às vezes, um tapinha do lado resolvia o problema.', busca: 'televisão de tubo antiga' },
      { id: 'antena', ico: '📡', nome: 'Antena com bombril', texto: 'Um pouco de palha de aço na ponta da antena e alguém segurando em pé no canto da sala: engenharia caseira para melhorar a imagem.', busca: 'antena tv bombril' },
      { id: 'vhs', ico: '📼', nome: 'Fita VHS', texto: '"Seja gentil, rebobine." Devolver a fita na locadora sem rebobinar podia render multa e julgamento.', busca: 'fita vhs locadora' },
      { id: 'locadora', ico: '🎬', nome: 'Locadora de sexta', texto: 'Escolher o filme do fim de semana na prateleira, torcer para o lançamento estar disponível e levar um de reserva.', busca: 'locadora de vídeo anos 90' },
      { id: 'desenho-manha', ico: '🥣', nome: 'Desenho de manhã', texto: 'Acordar cedo no fim de semana só para ver desenho, com o café da manhã no colo.', busca: 'programa infantil manhã anos 90 tv' },
    ] },
    { id: 'escola', nome: 'Sala 11 · Material escolar', cor: '#14a37f', intro: 'O primeiro dia de aula era a estreia do material novo.', objetos: [
      { id: 'ficharios', ico: '📒', nome: 'Fichário cheio de adesivos', texto: 'Capa decorada, divisórias coloridas e folhas que sempre rasgavam no furinho.', busca: 'fichário escolar anos 2000 adesivos' },
      { id: 'lapis-36', ico: '🖍️', nome: 'Lápis de cor de 36 cores', texto: 'Ter a caixa grande era status. Emprestar o branco, um mistério: ninguém sabia para que servia.', busca: 'caixa lápis de cor 36 cores' },
      { id: 'borracha-cheiro', ico: '🧽', nome: 'Borracha com cheirinho', texto: 'Cheirava a morango ou tutti-frutti e quase ninguém tinha coragem de usar para apagar.', busca: 'borracha perfumada escolar' },
      { id: 'papel-carta', ico: '💌', nome: 'Papel de carta', texto: 'Colecionado, trocado e guardado em pasta. Os mais bonitos nunca eram usados para escrever carta nenhuma.', busca: 'papel de carta coleção anos 90' },
      { id: 'mochila-rodinha', ico: '🎒', nome: 'Mochila de rodinha', texto: 'Arrastada pelos corredores com um barulho que anunciava a sua chegada.', busca: 'mochila de rodinhas escolar anos 2000' },
      { id: 'caderno-perguntas', ico: '📔', nome: 'Caderno de perguntas', texto: 'Passava de mão em mão: nome, signo, cor favorita, crush… Aqui na MA RY ele voltou! Abra em Iniciar → Caderno de perguntas.', app: 'caderno', busca: 'caderno de perguntas anos 90' },
    ] },
    { id: 'cheiros', nome: 'Sala 12 · Cheiros e sabores', cor: '#ff7f27', intro: 'Tem lembrança que volta pelo nariz antes de chegar na cabeça.', objetos: [
      { id: 'chiclete-tatuagem', ico: '🍬', nome: 'Chiclete com tatuagem', texto: 'O chiclete perdia o gosto em dois minutos, mas a tatuagem de papel no braço durava a semana inteira.', busca: 'chiclete tatuagem anos 90' },
      { id: 'livro-novo', ico: '📘', nome: 'Cheiro de livro novo', texto: 'Abrir o livro didático no primeiro dia e sentir aquele cheiro de papel e tinta.', busca: 'livro didático antigo anos 90' },
      { id: 'suco-saquinho', ico: '🧃', nome: 'Suco de pacotinho', texto: 'Misturava com água e açúcar, e o sabor laranja tinha cor de laranja fluorescente.', busca: 'suco em pó anos 90' },
      { id: 'salgadinho', ico: '🍿', nome: 'Salgadinho com brinde', texto: 'Comprado mais pelo brinde do que pelo salgadinho. Abrir o pacote era uma loteria.', busca: 'salgadinho brinde tazos anos 90' },
      { id: 'protetor-praia', ico: '🏖️', nome: 'Cheiro de férias', texto: 'Protetor solar, picolé derretendo e areia no carro inteiro na volta.', busca: 'praia férias anos 90 família' },
    ] },
    { id: 'brinquedos', nome: 'Sala 13 · Brinquedos e jogos', cor: '#e4148a', intro: 'Diversão analógica, digital e tudo no meio do caminho.', objetos: [
      { id: 'soprar-cartucho', ico: '🎮', nome: 'Soprar o cartucho', texto: 'Ninguém sabe se funcionava de verdade, mas todo mundo assoprava antes de encaixar.', busca: 'cartucho videogame anos 90' },
      { id: 'fliperama', ico: '🕹️', nome: 'Fliperama da padaria', texto: 'Uma ficha, uma fila de gente assistindo e a pressão de não perder na frente de todo mundo.', busca: 'fliperama padaria anos 90' },
      { id: 'bichinho-virtual', ico: '🐣', nome: 'Bichinho virtual', texto: 'Precisava de comida, carinho e limpeza, até na hora da aula. O daqui da MA RY está no menu Iniciar.', app: 'bichinho', busca: 'bichinho virtual anos 90' },
      { id: 'ioio', ico: '🪀', nome: 'Ioiô', texto: 'Tinha campeonato no recreio e manobras com nomes misteriosos.', busca: 'ioiô campeonato anos 90' },
      { id: 'tazos', ico: '🥏', nome: 'Discos colecionáveis', texto: 'Vinham nos salgadinhos, viravam moeda de troca e eram disputados no bafo.', busca: 'tazos coleção' },
      { id: 'figurinhas-album', ico: '📗', nome: 'Álbum de figurinhas', texto: '"Tenho, tenho, falta!" Trocar as repetidas no portão da escola era quase uma bolsa de valores.', busca: 'álbum de figurinhas troca repetidas' },
    ] },
    { id: 'moda', nome: 'Sala 14 · Moda dos anos 2000', cor: '#b03d9f', intro: 'Brilho, cintura baixa e acessório em excesso: nada era demais.', objetos: [
      { id: 'presilha-borboleta', ico: '🦋', nome: 'Presilha de borboleta', texto: 'Quanto mais presilhas, melhor. Coloridas, com glitter, espalhadas pelo cabelo todo.', busca: 'presilha borboleta anos 2000' },
      { id: 'cintura-baixa', ico: '👖', nome: 'Calça de cintura baixa', texto: 'Bem baixa, com cinto largo e, de preferência, com a barra arrastando no chão.', busca: 'calça cintura baixa anos 2000 moda' },
      { id: 'anel-humor', ico: '💍', nome: 'Anel do humor', texto: 'Mudava de cor de acordo com o seu humor (ou com a temperatura da mão, mas ninguém queria saber disso).', busca: 'anel do humor muda de cor' },
      { id: 'pulseira-silicone', ico: '📿', nome: 'Pulseirinhas de silicone', texto: 'Cada cor tinha um significado secreto, e o braço ficava cheio delas.', busca: 'pulseiras de silicone coloridas anos 2000' },
      { id: 'bone-aba-reta', ico: '🧢', nome: 'Boné de aba reta', texto: 'Com o adesivo dourado ainda na aba, para todo mundo ver que era novo.', busca: 'boné aba reta adesivo' },
      { id: 'gloss', ico: '💄', nome: 'Gloss brilhante', texto: 'Com glitter, cheiro de fruta e tão grudento que o cabelo colava na boca com qualquer vento.', busca: 'gloss labial anos 2000 glitter' },
    ] },
  ];
  const TOTAL = SALAS.reduce((n, s) => n + s.objetos.length, 0);
  const CHAVE = 'mary-museu-visto';
  const vistos = () => { try { return new Set(JSON.parse(localStorage.getItem(CHAVE) || '[]')); } catch { return new Set(); } };
  const marcar = id => { const v = vistos(); v.add(id); try { localStorage.setItem(CHAVE, JSON.stringify([...v])); } catch {} return v; };

  function som(tipo) {
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const ctx = new C(), t0 = ctx.currentTime, g = ctx.createGain(); g.gain.value = .08; g.connect(ctx.destination);
      if (tipo === 'modem') {
        [[1200, 0, .25], [2100, .25, .25], [980, .5, .2], [1650, .7, .3]].forEach(([f, d, dur]) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(t0 + d); o.stop(t0 + d + dur); });
        const n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * .9, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; const ng = ctx.createGain(); ng.gain.value = .03; n.connect(ng).connect(ctx.destination); n.start(t0 + 1); n.stop(t0 + 1.9);
      } else {
        [659, 784, 988, 784, 1319, 988].forEach((f, i) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(t0 + i * .14); o.stop(t0 + i * .14 + .12); });
      }
      setTimeout(() => ctx.close(), 2500);
    } catch {}
  }

  function google(q) {
    const a = document.createElement('a'); a.className = 'mu-google'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.href = 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q); a.textContent = '🔎 Ver fotos reais no Google';
    a.title = 'Abre a busca de imagens do Google numa aba nova'; return a;
  }
  if (!window.MaryMuseuArte) { const sc = document.createElement('script'); sc.src = '/assets/apps/museu-arte.js?v=1'; sc.onload = () => document.querySelectorAll('.os-win[data-os-win="museu"] .mu-salas .is-on').forEach(b => b.click()); document.body.append(sc); }
  fetch('/api/museu/fotos').then(r => r.json()).then(d => { window.__museuFotos = d.fotos || []; }).catch(() => {});
  window.MaryAppsRegistro.museu = {
    montar(w, { evento, el }) {
      const c = w.corpo; c.classList.add('mu');
      let sala = 0;
      const render = () => {
        const s = SALAS[sala], v = vistos();
        c.innerHTML = '';
        const topo = el('div', 'mu-topo');
        topo.append(el('strong', '', '🏛️ Museu da Internet Antiga'), el('span', 'mu-cont', `${[...v].filter(id => SALAS.some(x => x.objetos.some(o => o.id === id))).length} de ${TOTAL} descobertas`));
        const busca = el('form', 'mu-busca'); busca.setAttribute('role', 'search');
        busca.innerHTML = '<input type="search" placeholder="Buscar no museu: telefone, fita, chiclete…" aria-label="Buscar no museu" maxlength="60"><button type="submit" class="os-btn">Buscar</button>';
        const achados = el('div', 'mu-achados');
        busca.addEventListener('submit', e => {
          e.preventDefault(); const q = busca.querySelector('input').value.trim(); achados.innerHTML = ''; if (!q) return;
          const n = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
          const res = []; SALAS.forEach((x, i) => x.objetos.forEach(o => { const t = (o.nome + ' ' + o.texto + ' ' + (o.busca || '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); if (t.includes(n)) res.push([i, o]); }));
          achados.append(el('small', '', res.length ? res.length + ' achado(s) no museu:' : 'Nada no museu com esse nome (ainda!).'));
          res.slice(0, 12).forEach(([i, o]) => { const b = el('button', 'mu-achado', o.ico + ' ' + o.nome); b.type = 'button'; b.addEventListener('click', () => { sala = i; render(); setTimeout(() => [...c.querySelectorAll('.mu-obj')].find(x => x.querySelector('small')?.textContent === o.nome)?.click(), 30); }); achados.append(b); });
        });
        const nav = el('nav', 'mu-salas'); nav.setAttribute('aria-label', 'Salas do museu');
        SALAS.forEach((x, i) => { const b = el('button', i === sala ? 'is-on' : '', String(i + 1)); b.type = 'button'; b.title = x.nome; b.setAttribute('aria-label', x.nome); b.addEventListener('click', () => { sala = i; render(); }); nav.append(b); });
        const palco = el('section', 'mu-sala'); palco.style.setProperty('--mu-cor', s.cor);
        palco.append(el('h3', '', s.nome), el('p', 'mu-intro', s.intro));
        const vitrine = el('div', 'mu-vitrine');
        const ficha = el('div', 'mu-ficha'); ficha.setAttribute('aria-live', 'polite');
        for (const o of s.objetos) {
          const b = el('button', 'mu-obj' + (v.has(o.id) ? ' is-visto' : '')); b.type = 'button';
          const arte = window.MaryMuseuArte?.(o.id); const ico = el('span', 'mu-ico' + (arte ? ' mu-arte' : '')); if (arte) ico.innerHTML = arte; else ico.textContent = o.ico;
          b.append(ico, el('small', '', o.nome));
          b.setAttribute('aria-label', o.nome + (v.has(o.id) ? ' (já descoberto)' : ''));
          b.addEventListener('click', () => {
            const novo = !vistos().has(o.id); marcar(o.id);
            b.classList.add('is-visto');
            ficha.replaceChildren(el('h4', '', o.nome));
            const arteG = window.MaryMuseuArte?.(o.id); if (arteG) { const ag = el('div', 'mu-arte-grande'); ag.innerHTML = arteG; ficha.append(ag); }
            const fotos = (window.__museuFotos || []).filter(x => x.objeto === o.id);
            if (fotos.length) { const box = el('div', 'mu-fotos'); for (const x of fotos) { const im = el('img'); im.src = x.url; im.alt = x.legenda || o.nome; im.loading = 'lazy'; box.append(im); } ficha.append(box); }
            ficha.append(el('p', '', o.texto));
            if (o.pista) ficha.append(el('p', 'mu-pista', o.pista));
            if (o.link) { const a = el('a', 'mu-link', 'Ver as comunidades →'); a.href = o.link; ficha.append(a); }
            if (o.app) { const b2 = el('button', 'mu-link mu-btn', 'Abrir agora →'); b2.type = 'button'; b2.addEventListener('click', () => o.app === 'bichinho' ? document.querySelector('[data-pub-abrir="bichinho"], [data-xp-action="bichinho"]')?.click() : window.MaryApps?.abrir(o.app)); ficha.append(b2); }
            if (o.som) som(o.som);
            if (o.acao === 'tremer') { w.classList.remove('mu-treme'); void w.offsetWidth; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) w.classList.add('mu-treme'); }
            evento('museu_descoberta', o.id);
            if (novo) topo.querySelector('.mu-cont').textContent = `${[...vistos()].filter(id => SALAS.some(x => x.objetos.some(q => q.id === id))).length} de ${TOTAL} descobertas`;
          });
          vitrine.append(b);
        }
        // segredo: uma lupa quase invisível na última sala
        if (s.id === 'personalizacao') {
          const lupa = el('button', 'mu-lupa', '🔎'); lupa.type = 'button'; lupa.setAttribute('aria-label', 'Algo brilha no canto da vitrine');
          lupa.addEventListener('click', () => { ficha.replaceChildren(el('h4', '', '🔎 Etiqueta escondida'), el('p', '', 'Atrás da vitrine há uma etiqueta: "Este museu foi montado por quem não aceita a palavra impossível. Arquivo LEIA-ME_SECRETO liberado."')); evento('easter_egg', 'lupa-do-museu'); window.MaryApps?.arquivoSecreto(); });
          vitrine.append(lupa);
        }
        palco.append(vitrine, ficha);
        const pe = el('div', 'mu-pe');
        const ant = el('button', 'os-btn', '← Sala anterior'), prox = el('button', 'os-btn', 'Próxima sala →');
        ant.type = prox.type = 'button'; ant.disabled = sala === 0; prox.disabled = sala === SALAS.length - 1;
        ant.addEventListener('click', () => { sala--; render(); }); prox.addEventListener('click', () => { sala++; render(); });
        pe.append(ant, prox);
        c.append(topo, busca, achados, nav, palco, pe);
      };
      render();
    },
  };
})();
