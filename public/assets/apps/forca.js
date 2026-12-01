// Forca da MA RY: quatro temas, Anos 90 e 00 (tecnologia, cultura pop, músicas e cantores), Atualidades, Animes e Marketing. A bonequinha é a Mary cabeçuda.
// Teclado da tela ou do computador. 6 erros e a bonequinha "cai". Cada palavra acertada vale pontos MA RY.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/palavras.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/palavras.css?v=3'; document.head.append(L); }
  // [palavra, categoria, dica]
  const PALAVRAS = [
    ['DISQUETE', 'Tecnologia', 'Guardava 1,44 MB e ainda virou o ícone de "salvar".'],
    ['INTERNET DISCADA', 'Tecnologia', 'Fazia barulho de robô e ocupava o telefone de casa.'],
    ['MODEM', 'Tecnologia', 'O aparelhinho que "cantava" para conectar.'],
    ['ORKUT', 'Tecnologia', 'Rede social de comunidades, depoimentos e scraps.'],
    ['FOTOLOG', 'Tecnologia', 'Uma foto por dia e o livro de visitas lotado.'],
    ['TAMAGOTCHI', 'Tecnologia', 'Bichinho virtual de chaveiro que pedia comida até na aula.'],
    ['WALKMAN', 'Tecnologia', 'Tocava fita cassete no ônibus.'],
    ['DISCMAN', 'Tecnologia', 'Tocador de CD portátil que pulava a música se você andasse.'],
    ['PAGER', 'Tecnologia', 'Aparelhinho que recebia recados antes do celular.'],
    ['LAN HOUSE', 'Tecnologia', 'Lugar para jogar em rede e imprimir trabalho da escola.'],
    ['WINDOWS XP', 'Tecnologia', 'Sistema com aquele papel de parede de colina verde.'],
    ['TORPEDO', 'Tecnologia', 'Era assim que muita gente chamava o SMS.'],
    ['TOQUE POLIFÔNICO', 'Tecnologia', 'Música no celular que parecia de videogame.'],
    ['CD-ROM', 'Tecnologia', 'Disco com enciclopédia, jogo ou programa para instalar.'],
    ['PEN DRIVE', 'Tecnologia', 'Chegou para aposentar o disquete.'],
    ['BATE-PAPO', 'Tecnologia', 'Salas de conversa por idade e cidade.'],
    ['FITA CASSETE', 'Tecnologia', 'Precisava de uma caneta para rebobinar.'],
    ['VIDEOCASSETE', 'Tecnologia', 'Gravava a novela e alugava filme na locadora.'],
    ['LOCADORA', 'Cultura pop', 'Sexta à noite era dia de escolher filme lá.'],
    ['CHIQUITITAS', 'Cultura pop', 'Novela do orfanato com muita música.'],
    ['CASTELO RÁ-TIM-BUM', 'Cultura pop', 'Programa infantil com o Nino e a Morgana.'],
    ['CAVALEIROS DO ZODÍACO', 'Cultura pop', 'Anime de armaduras e signos.'],
    ['DRAGON BALL', 'Cultura pop', 'Sete esferas que realizam um desejo.'],
    ['POKÉMON', 'Cultura pop', 'Temos que pegar!'],
    ['SAILOR MOON', 'Cultura pop', 'Anime das guerreiras com nomes de planetas.'],
    ['HARRY POTTER', 'Cultura pop', 'O bruxinho com cicatriz de raio.'],
    ['MATRIX', 'Cultura pop', 'Pílula vermelha ou azul?'],
    ['TITANIC', 'Cultura pop', 'Filme de 1997 com um navio e uma porta polêmica.'],
    ['SHREK', 'Cultura pop', 'Ogro verde que morava num pântano.'],
    ['MALHAÇÃO', 'Cultura pop', 'Novela teen que começou numa academia.'],
    ['HIGH SCHOOL MUSICAL', 'Cultura pop', 'Filme musical de 2006 com o time de basquete.'],
    ['HANNAH MONTANA', 'Cultura pop', 'Estudante de dia, estrela pop de peruca à noite.'],
    ['FLORIBELLA', 'Cultura pop', 'Novela musical exibida pela Band.'],
    ['IOIÔ', 'Cultura pop', 'Brinquedo que sobe e desce numa cordinha.'],
    ['BEYBLADE', 'Cultura pop', 'Pião de batalha: deixa rasgar!'],
    ['BAMBOLÊ', 'Cultura pop', 'Argola para girar na cintura.'],
    ['ELÁSTICO', 'Cultura pop', 'Brincadeira de pular no recreio.'],
    ['SANDY E JÚNIOR', 'Música', 'Dupla de irmãos que cantava sobre ilariê e vamos pular.'],
    ['BACKSTREET BOYS', 'Música', 'Boy band americana de "I Want It That Way".'],
    ['SPICE GIRLS', 'Música', 'Girl band britânica com cinco apelidos.'],
    ['BRITNEY SPEARS', 'Música', 'Princesa do pop de "...Baby One More Time".'],
    ['MAMONAS ASSASSINAS', 'Música', 'Banda irreverente de "Pelados em Santos".'],
    ['KLB', 'Música', 'Trio de irmãos do pop romântico.'],
    ['RBD', 'Música', 'Grupo nascido da novela Rebelde.'],
    ['KELLY KEY', 'Música', 'Cantora de "Baba Baby".'],
    ['IVETE SANGALO', 'Música', 'Rainha do axé que saiu da Banda Eva.'],
    ['AVRIL LAVIGNE', 'Música', 'Cantora canadense de gravata e "Complicated".'],
    ['CHARLIE BROWN JR', 'Música', 'Banda de skate rock de Santos.'],
    ['PITTY', 'Música', 'Roqueira baiana de "Admirável Chip Novo".'],
    ['AXÉ', 'Música', 'Ritmo baiano que dominava o carnaval.'],
    ['BOY BAND', 'Música', 'Grupo de rapazes com coreografia ensaiada.'],
    ['CD PIRATA', 'Música', 'Vendido na rua com capa xerocada.'],
    ['MP3', 'Música', 'Formato que fazia caber centenas de músicas num CD.'],
  ];
  // Forca de Marketing: termos do dia a dia de social media, estratégia e vendas
  const MARKETING = [
    ['ENGAJAMENTO', 'Métricas', 'Curtidas, comentários, salvamentos e compartilhamentos juntos.'],
    ['ALCANCE', 'Métricas', 'Quantas contas diferentes viram o seu conteúdo.'],
    ['IMPRESSÕES', 'Métricas', 'Quantas vezes o conteúdo apareceu na tela, contando repetições.'],
    ['TAXA DE CONVERSÃO', 'Métricas', 'Quantos fizeram a ação que você queria, em porcentagem.'],
    ['ROI', 'Métricas', 'Retorno sobre o investimento.'],
    ['CTR', 'Métricas', 'Taxa de cliques: quem viu e clicou.'],
    ['SALVAMENTOS', 'Métricas', 'Sinal de que o post é útil a ponto de guardar para depois.'],
    ['PERSONA', 'Estratégia', 'Retrato do cliente ideal, com dores e desejos.'],
    ['POSICIONAMENTO', 'Estratégia', 'O lugar que a marca quer ocupar na cabeça das pessoas.'],
    ['PROPOSTA DE VALOR', 'Estratégia', 'Por que escolher você e não o concorrente.'],
    ['PILARES DE CONTEÚDO', 'Estratégia', 'Os grandes temas que organizam o que a marca posta.'],
    ['FUNIL DE VENDAS', 'Estratégia', 'Topo, meio e fundo: da descoberta à compra.'],
    ['TOM DE VOZ', 'Estratégia', 'O jeito de falar que deixa a marca reconhecível.'],
    ['BRANDING', 'Estratégia', 'Tudo que constrói a percepção de uma marca.'],
    ['NICHO', 'Estratégia', 'Um público específico, em vez de "todo mundo".'],
    ['CONCORRENTES', 'Estratégia', 'Quem disputa a mesma atenção e o mesmo bolso do seu cliente.'],
    ['CALENDÁRIO EDITORIAL', 'Planejamento', 'O que vai ao ar, quando e onde.'],
    ['BRIEFING', 'Planejamento', 'O documento com tudo que a equipe precisa saber antes de criar.'],
    ['CRONOGRAMA', 'Planejamento', 'Datas de cada etapa, da ideia à publicação.'],
    ['DATAS COMEMORATIVAS', 'Planejamento', 'Dia das Mães, Black Friday, Natal…'],
    ['CARROSSEL', 'Formatos', 'Post com várias telas para arrastar para o lado.'],
    ['REELS', 'Formatos', 'Vídeo curto vertical que ajuda a alcançar gente nova.'],
    ['STORIES', 'Formatos', 'Conteúdo que some em 24 horas.'],
    ['LIVE', 'Formatos', 'Transmissão ao vivo com a audiência.'],
    ['ENQUETE', 'Formatos', 'Figurinha de votação dos stories.'],
    ['LEGENDA', 'Formatos', 'O texto que acompanha o post.'],
    ['GANCHO', 'Copywriting', 'A primeira frase, que faz a pessoa parar de rolar.'],
    ['CHAMADA PARA AÇÃO', 'Copywriting', 'O "comente", "salve" ou "clique no link" do fim do post.'],
    ['GATILHO MENTAL', 'Copywriting', 'Escassez, urgência, prova social…'],
    ['PROVA SOCIAL', 'Copywriting', 'Depoimentos e avaliações de quem já comprou.'],
    ['STORYTELLING', 'Copywriting', 'Contar uma história para vender uma ideia.'],
    ['HEADLINE', 'Copywriting', 'O título que precisa chamar atenção.'],
    ['TRÁFEGO PAGO', 'Anúncios', 'Pagar para o conteúdo chegar a mais pessoas.'],
    ['TRÁFEGO ORGÂNICO', 'Anúncios', 'Pessoas que chegam sem anúncio.'],
    ['PÚBLICO-ALVO', 'Anúncios', 'Quem você quer atingir com a campanha.'],
    ['REMARKETING', 'Anúncios', 'Anunciar de novo para quem já demonstrou interesse.'],
    ['LANDING PAGE', 'Anúncios', 'Página feita para uma única ação, como cadastro ou compra.'],
    ['LEAD', 'Vendas', 'Contato de alguém interessado no que você vende.'],
    ['FIDELIZAÇÃO', 'Vendas', 'Fazer o cliente voltar e comprar de novo.'],
    ['TICKET MÉDIO', 'Vendas', 'Valor médio gasto por compra.'],
    ['INFLUENCIADOR', 'Redes', 'Pessoa com audiência que ajuda a divulgar marcas.'],
    ['ALGORITMO', 'Redes', 'Quem decide o que aparece no seu feed.'],
    ['HASHTAG', 'Redes', 'A palavra com # que agrupa assuntos.'],
    ['VIRALIZAR', 'Redes', 'Quando o conteúdo se espalha muito além do esperado.'],
    ['BIO', 'Redes', 'O cartão de visitas do perfil.'],
    ['IDENTIDADE VISUAL', 'Design', 'Logo, cores, fontes e elementos que fazem a marca ser reconhecida.'],
    ['PALETA DE CORES', 'Design', 'As cores escolhidas para a marca.'],
    ['TIPOGRAFIA', 'Design', 'A escolha e o uso das fontes.'],
    ['MOODBOARD', 'Design', 'Painel de referências visuais para inspirar a criação.'],
    ['DESTAQUES', 'Instagram', 'Onde ficam fixos os stories que você quer guardar no perfil.'],
    ['DIRECT', 'Instagram', 'A caixa de mensagens privadas.'],
    ['FEED', 'Instagram', 'A grade de posts do perfil.'],
    ['ARROBA', 'Instagram', 'O @ que vem antes do nome de usuário.'],
    ['COLLAB', 'Instagram', 'Post publicado junto por dois perfis.'],
    ['FILTRO', 'Instagram', 'Efeito que muda as cores ou o rosto na foto.'],
  ];
  // Atualidades para crianças de uns 12 anos: planeta, ciência, tecnologia, esportes e cinema (fatos confirmados até 2025)
  const ATUALIDADES = [
    ['INTELIGÊNCIA ARTIFICIAL', 'Tecnologia', 'Programas que aprendem e conversam com a gente, como os assistentes virtuais.'],
    ['ROBÔ', 'Tecnologia', 'Máquina que consegue fazer tarefas sozinha.'],
    ['PIX', 'Tecnologia', 'Jeito de pagar e transferir dinheiro na hora, criado no Brasil.'],
    ['STREAMING', 'Tecnologia', 'Ver filmes e ouvir músicas pela internet, sem baixar.'],
    ['PODCAST', 'Tecnologia', 'Programa de áudio que você ouve quando quiser.'],
    ['FAKE NEWS', 'Tecnologia', 'Notícia falsa: sempre confira antes de compartilhar!'],
    ['CARRO ELÉTRICO', 'Tecnologia', 'Anda com bateria, sem gasolina.'],
    ['MINECRAFT', 'Games', 'Jogo de blocos que virou filme em 2025.'],
    ['ROBLOX', 'Games', 'Plataforma com milhões de jogos criados pelos próprios jogadores.'],
    ['BELÉM', 'Meio ambiente', 'Cidade que recebeu a COP30, a conferência do clima, em 2025.'],
    ['AMAZÔNIA', 'Meio ambiente', 'A maior floresta tropical do mundo.'],
    ['AQUECIMENTO GLOBAL', 'Meio ambiente', 'A Terra esquentando por causa da poluição.'],
    ['RECICLAGEM', 'Meio ambiente', 'Transformar lixo em coisa nova.'],
    ['COLETA SELETIVA', 'Meio ambiente', 'Separar papel, plástico, vidro e metal nas lixeiras coloridas.'],
    ['ENERGIA SOLAR', 'Meio ambiente', 'Energia que vem da luz do Sol.'],
    ['ENERGIA EÓLICA', 'Meio ambiente', 'Energia gerada pelo vento.'],
    ['DESMATAMENTO', 'Meio ambiente', 'Quando derrubam as árvores de uma floresta.'],
    ['ABELHAS', 'Meio ambiente', 'Polinizam as flores e fazem mel.'],
    ['FOTOSSÍNTESE', 'Ciência', 'Como as plantas fazem seu alimento usando a luz do Sol.'],
    ['MARTE', 'Ciência', 'O planeta vermelho, explorado por robôs da NASA.'],
    ['JAMES WEBB', 'Ciência', 'Telescópio espacial lançado em 2021.'],
    ['LUA', 'Ciência', 'O programa Artemis quer levar astronautas de volta para lá.'],
    ['SATÉLITE', 'Ciência', 'Gira em volta da Terra e ajuda no GPS e na previsão do tempo.'],
    ['OLIMPÍADAS', 'Esportes', 'Em 2024 foram em Paris; em 2028 serão em Los Angeles.'],
    ['REBECA ANDRADE', 'Esportes', 'Ginasta brasileira, ouro no solo em Paris 2024.'],
    ['RAYSSA LEAL', 'Esportes', 'A "Fadinha" do skate.'],
    ['SKATE', 'Esportes', 'O esporte da Rayssa Leal.'],
    ['JUDÔ', 'Esportes', 'Esporte em que Beatriz Souza ganhou ouro em Paris 2024.'],
    ['VÔLEI DE PRAIA', 'Esportes', 'Ana Patrícia e Duda foram ouro nele em Paris 2024.'],
    ['COPA DO MUNDO', 'Esportes', 'A de 2026 foi nos Estados Unidos, no Canadá e no México.'],
    ['DIVERTIDA MENTE', 'Cinema', 'Filme das emoções; no segundo chega a Ansiedade.'],
    ['ANSIEDADE', 'Cinema', 'A emoção laranja que chega em Divertida Mente 2.'],
    ['AINDA ESTOU AQUI', 'Cinema', 'Filme brasileiro que ganhou o Oscar de Filme Internacional em 2025.'],
    ['MOANA', 'Cinema', 'Navegadora da Disney que ganhou continuação em 2024.'],
  ];
  // Animes: Naruto, Hamtaro, Sakura, Shinobu e outros clássicos. Fotos licenciadas pela fundadora (28/11/2026) em
  // /assets/animes/<nome>.webp aparecem ao lado da dica; sem o arquivo, nada aparece.
  const FOTOS_ANIME = { Naruto: 'naruto', Hamtaro: 'hamtaro', 'Sakura Card Captors': 'sakura', 'Demon Slayer': 'shinobu' };
  const ANIMES = [
    ['NARUTO', 'Naruto', 'Ninja loiro que sonha em ser Hokage.'],
    ['HOKAGE', 'Naruto', 'O líder da Vila da Folha.'],
    ['KONOHA', 'Naruto', 'O nome japonês da Vila da Folha.'],
    ['LÁMEN', 'Naruto', 'A comida favorita do Naruto.'],
    ['KAKASHI', 'Naruto', 'Professor do time 7, sempre de máscara.'],
    ['SASUKE', 'Naruto', 'Rival e amigo do Naruto, do clã Uchiha.'],
    ['RASENGAN', 'Naruto', 'Esfera de energia girando na mão do Naruto.'],
    ['KURAMA', 'Naruto', 'A Raposa de Nove Caudas.'],
    ['HAMTARO', 'Hamtaro', 'Hamster laranja e branco muito curioso.'],
    ['HAMSTER', 'Hamtaro', 'O bichinho que o Hamtaro é.'],
    ['SEMENTE DE GIRASSOL', 'Hamtaro', 'O petisco preferido do Hamtaro.'],
    ['SAKURA', 'Sakura Card Captors', 'Menina que captura as cartas Clow.'],
    ['KERO', 'Sakura Card Captors', 'Guardião amarelinho que adora doces.'],
    ['CARTAS CLOW', 'Sakura Card Captors', 'Cartas mágicas que se espalharam pela cidade.'],
    ['TOMOYO', 'Sakura Card Captors', 'Amiga que faz as roupas e filma a Sakura.'],
    ['SHINOBU', 'Demon Slayer', 'Hashira do Inseto, que luta com veneno.'],
    ['BORBOLETA', 'Demon Slayer', 'O inseto que enfeita o cabelo da Shinobu.'],
    ['NEZUKO', 'Demon Slayer', 'Irmã do Tanjiro, anda com um bambu na boca.'],
    ['TANJIRO', 'Demon Slayer', 'Caçador de demônios com uma cicatriz na testa.'],
    ['HASHIRA', 'Demon Slayer', 'Os caçadores mais fortes da tropa.'],
    ['PIKACHU', 'Pokémon', 'Pokémon elétrico e amarelo.'],
    ['POKÉBOLA', 'Pokémon', 'Bola vermelha e branca para capturar Pokémon.'],
    ['GOKU', 'Dragon Ball', 'Saiyajin que adora lutar e comer.'],
    ['ESFERAS DO DRAGÃO', 'Dragon Ball', 'Junte as sete e faça um pedido.'],
    ['LUFFY', 'One Piece', 'Pirata de chapéu de palha e corpo de borracha.'],
    ['CHAPÉU DE PALHA', 'One Piece', 'O apelido do bando do Luffy.'],
    ['DORAEMON', 'Animes', 'Gato-robô azul que veio do futuro.'],
    ['TOTORO', 'Studio Ghibli', 'Criatura fofa da floresta, vizinha das irmãs Satsuki e Mei.'],
    ['SAILOR MOON', 'Animes', 'Guerreira da Lua; o nome verdadeiro dela é Usagi.'],
    ['MANGÁ', 'Animes', 'Quadrinho japonês, lido da direita para a esquerda.'],
    ['ANYA', 'Spy x Family', 'Menina que lê mentes e ama amendoim.'],
    ['DEKU', 'My Hero Academia', 'Nome de herói do Izuku Midoriya.'],
  ];
  const TEMAS = { anos: { nome: 'Anos 00', lista: PALAVRAS, fim: 'Você lembra mesmo dos anos 90 e 00!' }, marketing: { nome: 'Marketing e Instagram', lista: MARKETING, fim: 'Isso é que é entender de marketing! 📈' },
    atual: { nome: 'Atualidades', lista: ATUALIDADES, fim: 'Você está por dentro das novidades! 📰' }, animes: { nome: 'Animes', lista: ANIMES, fim: 'Nível Hokage! 🍥' } };
  // palavras que já saíram ficam guardadas por tema: só repetem depois que todas do tema aparecerem
  const VISTAS = 'mary-forca-vistas';
  const lerVistas = () => { try { return JSON.parse(localStorage.getItem(VISTAS)) || {}; } catch { return {}; } };
  const gravarVistas = v => { try { localStorage.setItem(VISTAS, JSON.stringify(v)); } catch {} };
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
  const MAX = 6;
  let parar = () => {};

  window.MaryAppsRegistro.forca = {
    aoFechar: () => { parar(); return true; },
    montar(w) {
      const c = w.corpo; c.classList.add('pl', 'fc');
      let jogo = null, sequencia = 0, pontosSessao = 0, tema = 'anos';
      const ja = new Set();
      function capa() {
        c.innerHTML = `<div class="pl-capa fc-capa"><div class="pl-capa-selo">com a Mary</div><h3>FORCA<br><span>da MA RY</span></h3>
          <svg class="fc-capa-boneca" viewBox="0 0 120 120" aria-hidden="true">${forcaSvg(0, true)}</svg>
          <p>Escolha o tema. Cada palavra vem com uma dica. Errou seis vezes? A Mary vai pra forca!</p>
          <div class="fc-temas"><button type="button" class="pl-btn" data-jogar="atual">📰 Atualidades</button><button type="button" class="pl-btn" data-jogar="animes">🍥 Animes</button><button type="button" class="pl-btn" data-jogar="anos">📼 Anos 00</button><button type="button" class="pl-btn" data-jogar="marketing">📈 Marketing e Instagram</button></div><small>Use o teclado da tela ou o do computador. As palavras não se repetem até você ver todas do tema.</small></div>`;
        c.querySelectorAll('[data-jogar]').forEach(b => b.addEventListener('click', () => { tema = b.dataset.jogar; nova(); }));
      }
      function nova() {
        const lista = TEMAS[tema].lista, v = lerVistas(), vistas = new Set(v[tema] || []);
        let opc = lista.filter(p => !vistas.has(p[0]) && !ja.has(p[0]));
        if (!opc.length) { v[tema] = []; ja.clear(); opc = lista.filter(p => p[0] !== jogo?.palavra); } // viu todas: recomeça o tema
        const [palavra, cat, dica] = opc[Math.floor(Math.random() * opc.length)]; ja.add(palavra);
        v[tema] = [...new Set([...(v[tema] || []), palavra])]; gravarVistas(v);
        jogo = { palavra, alvo: norm(palavra), cat, dica, tentadas: new Set(), erros: 0, fim: false };
        desenhar();
      }
      // a bonequinha da forca é a Mary cabeçuda (a foto da cabeça dela sobre um corpinho desenhado)
      function forcaSvg(erros, capaDeco) {
        const p = n => erros >= n || capaDeco, triste = erros >= MAX && !capaDeco;
        return `<path d="M8 114 H66 M22 114 V8 H74 V16" fill="none" stroke="#7a1450" stroke-width="5" stroke-linecap="round"/>
          ${p(1) ? `<line x1="74" y1="16" x2="74" y2="24" stroke="#7a1450" stroke-width="3"/><image href="/assets/mary-cabeca.webp" x="52" y="18" width="44" height="44" preserveAspectRatio="xMidYMid meet"${triste ? ' transform="rotate(14 74 40)" opacity=".85"' : ''}/>` : ''}
          ${p(2) ? '<path d="M66 60 L62 86 L86 86 L82 60 Z" fill="#fb0790" stroke="#3b0a2c" stroke-width="2.5" stroke-linejoin="round"/><path d="M74 63 l2 5 l5 0 l-4 3 l2 5 l-5 -3 l-5 3 l2 -5 l-4 -3 l5 0 z" fill="#feffc7"/>' : ''}
          ${p(3) ? '<path d="M66 64 L55 78" stroke="#3b0a2c" stroke-width="3" stroke-linecap="round"/>' : ''}
          ${p(4) ? '<path d="M82 64 L93 78" stroke="#3b0a2c" stroke-width="3" stroke-linecap="round"/>' : ''}
          ${p(5) ? '<path d="M70 86 L68 104" stroke="#3b0a2c" stroke-width="3" stroke-linecap="round"/><ellipse cx="66" cy="105" rx="4" ry="2" fill="#a4086b"/>' : ''}
          ${p(6) ? '<path d="M78 86 L80 104" stroke="#3b0a2c" stroke-width="3" stroke-linecap="round"/><ellipse cx="82" cy="105" rx="4" ry="2" fill="#a4086b"/>' : ''}
          ${triste ? '<text x="98" y="30" font-size="14">💧</text>' : ''}`;
      }
      const venceu = () => [...jogo.alvo].every(ch => !/[A-Z0-9]/.test(ch) || jogo.tentadas.has(ch));
      function chutar(l) {
        if (!jogo || jogo.fim || jogo.tentadas.has(l)) return;
        jogo.tentadas.add(l);
        if (!jogo.alvo.includes(l)) { jogo.erros++; window.MarySons?.tocar('erro'); } else window.MarySons?.tocar('acerto');
        if (venceu()) {
          setTimeout(() => window.MarySons?.tocar('vitoria'), 150);
          jogo.fim = 'ganhou'; sequencia++;
          const pts = 10 + (MAX - jogo.erros) * 4 + Math.min(10, (sequencia - 1) * 2); pontosSessao += pts; jogo.pts = pts;
          window.MaryApps?.pontuar?.('forca', pts);
        } else if (jogo.erros >= MAX) { jogo.fim = 'perdeu'; sequencia = 0; setTimeout(() => window.MarySons?.tocar('derrota'), 250); }
        desenhar();
      }
      function desenhar() {
        const letras = [...jogo.palavra].map((ch, i) => { const n = jogo.alvo[i]; if (!/[A-Z0-9]/.test(n)) return ch === ' ' ? '<span class="fc-esp"></span>' : `<span class="fc-sim">${ch}</span>`; const mostra = jogo.tentadas.has(n) || jogo.fim; return `<span class="fc-letra${mostra && !jogo.tentadas.has(n) ? ' is-revelada' : ''}">${mostra ? ch : ''}</span>`; }).join('');
        c.innerHTML = `<div class="fc-topo"><span class="fc-cat">${TEMAS[tema].nome} · ${jogo.cat}</span><span>Sequência: <b>${sequencia}</b> · Pontos da sessão: <b>${pontosSessao}</b></span></div>
          <div class="fc-meio"><svg class="fc-forca" viewBox="0 0 120 120" role="img" aria-label="Erros: ${jogo.erros} de ${MAX}">${forcaSvg(jogo.erros)}</svg>
            <div>${tema === 'animes' && FOTOS_ANIME[jogo.cat] ? `<img class="fc-foto" src="/assets/animes/${FOTOS_ANIME[jogo.cat]}.webp" alt="">` : ''}<p class="fc-dica">💡 ${jogo.dica}</p><p class="fc-erros">Erros: ${'💔'.repeat(jogo.erros)}${'🤍'.repeat(MAX - jogo.erros)}</p></div></div>
          <div class="fc-palavra" aria-live="polite">${letras}</div>
          ${jogo.fim ? `<div class="pl-fim ${jogo.fim === 'ganhou' ? 'is-ok' : 'is-erro'}" role="status"><b>${jogo.fim === 'ganhou' ? 'Acertou! 🎉 +' + jogo.pts + ' pontos' : 'Ihhh, a Mary foi pra forca! 💔'}</b><span>${jogo.fim === 'perdeu' ? 'A resposta era: ' + jogo.palavra : TEMAS[tema].fim}</span><button type="button" class="pl-btn" data-nova>Próxima palavra ▶</button><button type="button" class="pl-btn-2" data-trocar>Trocar tema</button></div>`
            : `<div class="fc-teclado" role="group" aria-label="Letras">${LETRAS.map(l => `<button type="button" data-l="${l}" ${jogo.tentadas.has(l) ? 'disabled' : ''} class="${jogo.tentadas.has(l) ? (jogo.alvo.includes(l) ? 'is-certa' : 'is-errada') : ''}">${l}</button>`).join('')}</div>`}`;
        c.querySelectorAll('.fc-foto').forEach(im => { if (im.complete && !im.naturalWidth) im.remove(); else im.addEventListener('error', () => im.remove()); });
        c.querySelector('[data-nova]')?.focus();
      }
      c.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) return chutar(b.dataset.l); if (e.target.closest('[data-nova]')) nova(); if (e.target.closest('[data-trocar]')) { jogo = null; capa(); } });
      const tecla = e => {
        if (!c.isConnected) return parar();
        if (!jogo || e.target.closest?.('input,textarea,select') || w.hidden) return;
        const l = norm(e.key || ''); if (l.length === 1 && LETRAS.includes(l)) { e.preventDefault(); chutar(l); }
        else if (e.key === 'Enter' && jogo.fim) { e.preventDefault(); nova(); }
      };
      document.addEventListener('keydown', tecla);
      parar = () => { document.removeEventListener('keydown', tecla); parar = () => {}; };
      capa();
    },
  };
})();
