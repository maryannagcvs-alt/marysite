// Milhão de Lembranças: jogo de perguntas sobre os anos 2000, apresentado pela Mary cabeçuda (no site e na Área do Cliente).
// Formato próprio (nome, visual e perguntas da MA RY). Os "prêmios" são pontos de brincadeira, não dinheiro.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/milhao.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/milhao.css?v=3'; document.head.append(L); }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // [pergunta, [certa, errada, errada, errada]]
  const FACEIS = [
    ['Qual era a capacidade de um disquete comum de 3,5 polegadas?', ['1,44 MB', '100 MB', '1 GB', '700 MB']],
    ['Qual era a velocidade máxima comum da internet discada?', ['56 kbps', '10 Mbps', '1 Gbps', '512 Mbps']],
    ['Em que ano o Brasil ganhou a Copa do Mundo pela quinta vez?', ['2002', '1998', '2006', '1994']],
    ['Quantos caracteres cabiam num SMS tradicional?', ['160', '140', '280', '500']],
    ['O que significa a sigla "CD"?', ['Compact Disc', 'Computer Data', 'Central Disk', 'Color Display']],
    ['O que muita gente usava para enrolar a fita cassete de volta?', ['Uma caneta', 'Um garfo', 'Uma régua', 'Um clipe']],
    ['Qual formato de imagem animada era o queridinho dos recados com glitter?', ['GIF', 'PDF', 'DOC', 'MP3']],
    ['O que era uma lan house?', ['Um lugar com computadores para usar por hora', 'Uma loja de discos', 'Uma escola de informática', 'Um tipo de videogame']],
    ['Para que servia a bina do telefone?', ['Mostrar quem estava ligando', 'Gravar as ligações', 'Bloquear o telefone', 'Aumentar o volume']],
    ['Que rede social com "depoimentos" e "comunidades" fez muito sucesso no Brasil nos anos 2000?', ['Orkut', 'TikTok', 'LinkedIn', 'Pinterest']],
  ];
  const MEDIAS = [
    ['Em que ano o YouTube foi criado?', ['2005', '2001', '2008', '2010']],
    ['Em que ano o Orkut foi lançado?', ['2004', '2000', '2007', '2009']],
    ['Qual empresa criou o Orkut?', ['Google', 'Microsoft', 'Yahoo', 'Apple']],
    ['Em que ano foi lançado o primeiro iPhone?', ['2007', '2004', '2009', '2011']],
    ['Em que ano a Wikipédia foi lançada?', ['2001', '1997', '2005', '2008']],
    ['Qual console da Sony foi lançado em 2000?', ['PlayStation 2', 'PlayStation 3', 'PSP', 'PlayStation 4']],
    ['O "bug do milênio" era um problema com o quê?', ['Datas com o ano escrito com 2 dígitos', 'Vírus de e-mail', 'Falta de energia', 'Cabos de internet']],
    ['Qual era a capacidade típica de um CD gravável?', ['700 MB', '4,7 GB', '64 MB', '2 GB']],
    ['Qual era a capacidade de um DVD comum, de uma camada?', ['4,7 GB', '700 MB', '25 GB', '1,44 MB']],
    ['Em que ano o iPod foi lançado?', ['2001', '1999', '2004', '2007']],
    ['Em que ano o Facebook foi criado?', ['2004', '2001', '2007', '2010']],
    ['O grupo RBD surgiu de qual novela?', ['Rebelde', 'Carrossel', 'Chiquititas', 'Floribella']],
    ['Em que ano "Harry Potter e a Pedra Filosofal" chegou aos cinemas?', ['2001', '1997', '2004', '1999']],
    ['Qual animação com um ogro verde estreou em 2001?', ['Shrek', 'Ratatouille', 'Up', 'Madagascar']],
  ];
  const DIFICEIS = [
    ['O que significa a sigla "MP3"?', ['MPEG-1 Audio Layer III', 'Music Player 3', 'Media Pack 3', 'Multi Pista 3']],
    ['Em que ano o Twitter foi criado?', ['2006', '2004', '2009', '2002']],
    ['Em que ano as notas e moedas de euro começaram a circular?', ['2002', '1999', '2005', '1995']],
    ['Em que ano o Google foi fundado?', ['1998', '2001', '1995', '2004']],
    ['Em que ano Ronaldinho Gaúcho ganhou a Bola de Ouro?', ['2005', '2002', '2007', '1999']],
    ['O nome "Bluetooth" homenageia quem?', ['Um antigo rei dinamarquês', 'Um cientista americano', 'Uma cidade sueca', 'Um dentista famoso']],
    ['"High School Musical" estreou em qual ano?', ['2006', '2003', '2009', '2001']],
    ['Em que ano o Windows XP foi lançado?', ['2001', '1998', '2005', '2009']],
    ['Na conta usada pelos computadores, 1 GB tem quantos MB?', ['1024', '100', '1.000.000', '512']],
    ['Em qual emissora a novela Floribella foi exibida no Brasil?', ['Band', 'Globo', 'SBT', 'Record']],
  ];
  // Atualidades: feitas para crianças de uns 12 anos conseguirem responder (meio ambiente, ciência, esportes, tecnologia, cinema).
  // Só fatos já confirmados até 2025; nada de resultado que ainda pode mudar.
  const ATUAL_F = [
    ['Qual cidade brasileira recebeu a COP30, a grande conferência do clima da ONU, em 2025?', ['Belém', 'Rio de Janeiro', 'Curitiba', 'Fortaleza']],
    ['Onde foram os Jogos Olímpicos de 2024?', ['Paris', 'Tóquio', 'Rio de Janeiro', 'Londres']],
    ['Que tipo de energia é gerada pela força do vento?', ['Eólica', 'Solar', 'Nuclear', 'Hidrelétrica']],
    ['Que tipo de energia é gerada pela luz do Sol?', ['Solar', 'Eólica', 'Térmica a carvão', 'Nuclear']],
    ['Qual é a maior floresta tropical do mundo, que fica em grande parte no Brasil?', ['Amazônia', 'Mata Atlântica', 'Cerrado', 'Floresta Negra']],
    ['Para que serve o Pix, criado pelo Banco Central do Brasil?', ['Pagar e transferir dinheiro na hora', 'Assistir a filmes', 'Mandar figurinhas', 'Pedir comida']],
    ['Em 2025, uma lei passou a restringir o uso de quê nas escolas do Brasil?', ['Celular', 'Mochila de rodinha', 'Lápis de cor', 'Uniforme']],
    ['Qual planeta é chamado de "planeta vermelho" e é explorado por robôs da NASA?', ['Marte', 'Vênus', 'Júpiter', 'Netuno']],
    ['Na coleta seletiva, qual é a cor da lixeira para papel?', ['Azul', 'Verde', 'Amarela', 'Vermelha']],
    ['Na coleta seletiva, qual é a cor da lixeira para plástico?', ['Vermelha', 'Azul', 'Verde', 'Marrom']],
    ['O que são "fake news"?', ['Notícias falsas', 'Notícias de esporte', 'Jornais impressos', 'Notícias de outro país']],
    ['Por que as abelhas são tão importantes para a natureza?', ['Elas polinizam as plantas', 'Elas comem os insetos ruins', 'Elas limpam os rios', 'Elas fazem chover']],
    ['Em "Divertida Mente 2" (2024), qual nova emoção chega para "comandar" a cabeça da Riley?', ['Ansiedade', 'Coragem', 'Fome', 'Ciúme']],
    ['Qual jogo de construir com blocos num mundo aberto ganhou um filme em 2025?', ['Minecraft', 'Fortnite', 'Free Fire', 'Among Us']],
    ['Qual app de vídeos curtos ficou famoso pelas dancinhas e desafios?', ['TikTok', 'WhatsApp', 'Google Maps', 'Spotify']],
    ['A skatista Rayssa Leal ficou conhecida por qual apelido?', ['Fadinha', 'Foguetinho', 'Princesinha', 'Furacão']],
    ['Qual país ganhou a Copa do Mundo de futebol masculino de 2022?', ['Argentina', 'França', 'Brasil', 'Alemanha']],
    ['O que um carro 100% elétrico usa para andar no lugar da gasolina?', ['Bateria recarregável', 'Carvão', 'Óleo de cozinha', 'Gás de cozinha']],
    ['A sigla "IA" significa o quê?', ['Inteligência Artificial', 'Internet Avançada', 'Imagem Animada', 'Informação Automática']],
  ];
  const ATUAL_M = [
    ['Em quais países foi disputada a Copa do Mundo de futebol masculino de 2026?', ['Estados Unidos, Canadá e México', 'Brasil, Argentina e Uruguai', 'Catar', 'Espanha, Portugal e Marrocos']],
    ['Qual cidade vai receber os Jogos Olímpicos de 2028?', ['Los Angeles', 'Paris', 'Brisbane', 'Pequim']],
    ['Em Paris 2024, Rebeca Andrade ganhou ouro em qual esporte?', ['Ginástica artística', 'Natação', 'Atletismo', 'Judô']],
    ['Em Paris 2024, Beatriz Souza ganhou a medalha de ouro em qual esporte?', ['Judô', 'Boxe', 'Surfe', 'Vôlei']],
    ['Ana Patrícia e Duda ganharam ouro em Paris 2024 em qual esporte?', ['Vôlei de praia', 'Tênis', 'Basquete', 'Canoagem']],
    ['Qual filme brasileiro, com Fernanda Torres, ganhou o Oscar de Melhor Filme Internacional em 2025?', ['Ainda Estou Aqui', 'Cidade de Deus', 'Central do Brasil', 'O Auto da Compadecida 2']],
    ['Qual é o nome do telescópio espacial lançado em 2021, considerado o sucessor do Hubble?', ['James Webb', 'Galileu', 'Apollo', 'Voyager']],
    ['Qual empresa criou o ChatGPT?', ['OpenAI', 'Nintendo', 'Netflix', 'Samsung']],
    ['O que é um "deepfake"?', ['Vídeo ou foto falsa feita com inteligência artificial', 'Um mergulho em águas profundas', 'Um tipo de senha forte', 'Um jogo de cartas']],
    ['Qual combustível brasileiro é feito principalmente da cana-de-açúcar?', ['Etanol', 'Diesel', 'Querosene', 'Carvão']],
    ['Qual gás, liberado ao queimar gasolina e carvão, mais contribui para o aquecimento global?', ['Gás carbônico', 'Oxigênio', 'Hélio', 'Neon']],
    ['O programa Artemis, da NASA, quer levar astronautas de volta para onde?', ['A Lua', 'Marte', 'O Sol', 'Saturno']],
    ['Em "Wicked" (2024), qual é o nome da bruxa de pele verde?', ['Elphaba', 'Glinda', 'Malévola', 'Úrsula']],
    ['Qual país sediou a Copa do Mundo de futebol masculino de 2022?', ['Catar', 'Rússia', 'Brasil', 'Japão']],
    ['Como se chama o processo em que as plantas usam a luz do Sol para produzir seu alimento?', ['Fotossíntese', 'Digestão', 'Evaporação', 'Reciclagem']],
    ['Qual destas atitudes ajuda a diminuir o lixo plástico?', ['Usar garrafinha reutilizável', 'Comprar mais canudos de plástico', 'Jogar lixo no rio', 'Usar copo descartável todo dia']],
  ];
  const ATUAL_D = [
    ['Quantas medalhas de ouro o Brasil ganhou nos Jogos Olímpicos de Paris 2024?', ['3', '1', '7', '10']],
    ['A Copa do Mundo de futebol masculino de 2026 foi a primeira com quantas seleções?', ['48', '32', '24', '64']],
    ['Qual país passou a ter a maior população do mundo em 2023?', ['Índia', 'China', 'Estados Unidos', 'Brasil']],
    ['Que Copa do Mundo o Brasil vai sediar em 2027?', ['A de futebol feminino', 'A de futebol masculino', 'A de vôlei', 'A de basquete']],
    ['Qual papa foi eleito em 2025?', ['Leão XIV', 'Francisco', 'João Paulo III', 'Bento XVII']],
    ['Como se chama o robô da NASA que explora a cratera Jezero, em Marte, desde 2021?', ['Perseverance', 'Curiosity', 'Wall-E', 'Opportunity']],
    ['Qual camada da atmosfera protege a Terra dos raios ultravioleta do Sol?', ['Camada de ozônio', 'Camada de nuvens', 'Camada de gelo', 'Camada de poeira']],
    ['Em "Ainda Estou Aqui", que deu o Globo de Ouro de 2025 a Fernanda Torres, quem ela interpreta?', ['Eunice Paiva', 'Dona Hermínia', 'Chica da Silva', 'Carmen Miranda']],
    ['Quantos estados tem o Brasil, sem contar o Distrito Federal?', ['26', '27', '25', '24']],
    ['Qual é o maior planeta do Sistema Solar?', ['Júpiter', 'Saturno', 'Terra', 'Netuno']],
    ['Qual é o maior oceano do mundo?', ['Pacífico', 'Atlântico', 'Índico', 'Ártico']],
    ['Quantos planetas existem no Sistema Solar?', ['8', '9', '7', '10']],
    ['Perto de qual cidade fica o "Encontro das Águas" dos rios Negro e Solimões?', ['Manaus', 'Belém', 'Porto Velho', 'Macapá']],
  ];
  // Animes: o 3º item é o selo da pergunta. Para Naruto, Hamtaro, Sakura (Card Captors) e Shinobu o selo mostra a foto do
  // personagem em /assets/animes/<nome>.webp (imagens licenciadas pela fundadora em 28/11/2026); sem o arquivo, fica o emoji.
  const FOTOS_ANIME = { '🍥': 'naruto', '🐹': 'hamtaro', '🌸': 'sakura', '🦋': 'shinobu' };
  const ANIME_F = [
    ['Qual é a comida favorita do Naruto?', ['Lámen', 'Pizza', 'Sushi', 'Hambúrguer'], '🍥'],
    ['Qual é o grande sonho do Naruto?', ['Virar Hokage, o líder da vila', 'Ser cozinheiro', 'Virar pirata', 'Ganhar uma corrida'], '🍥'],
    ['Qual é a cor do cabelo do Naruto?', ['Loiro', 'Rosa', 'Azul', 'Preto'], '🍥'],
    ['Qual é a cor do cabelo da Sakura Haruno, do time 7 de Naruto?', ['Rosa', 'Loiro', 'Verde', 'Ruivo'], '🍥'],
    ['Que animal é o Hamtaro?', ['Hamster', 'Coelho', 'Esquilo', 'Porquinho-da-índia'], '🐹'],
    ['Qual é o petisco preferido do Hamtaro?', ['Semente de girassol', 'Chocolate', 'Cenoura', 'Queijo'], '🐹'],
    ['Em "Sakura Card Captors", o que a Sakura precisa recuperar?', ['As cartas Clow', 'As esferas do dragão', 'Os cristais de prata', 'Os pergaminhos ninja'], '🌸'],
    ['O que a Nezuko, de Demon Slayer, usa na boca?', ['Um bambu', 'Uma chupeta', 'Um apito', 'Uma flor'], '🎋'],
    ['Qual Pokémon é o parceiro inseparável do Ash?', ['Pikachu', 'Charmander', 'Squirtle', 'Bulbasaur'], '⚡'],
    ['De que tipo é o Pikachu?', ['Elétrico', 'Fogo', 'Água', 'Planta'], '⚡'],
    ['O que o Luffy, de One Piece, quer ser?', ['O Rei dos Piratas', 'Um ninja', 'Um caçador de demônios', 'Um mestre Pokémon'], '🏴‍☠️'],
    ['O Doraemon é um gato-robô que veio de onde?', ['Do futuro', 'De Marte', 'Do fundo do mar', 'De um videogame'], '🔔'],
    ['A palavra "anime" é usada para falar de quê?', ['Animação japonesa', 'Música coreana', 'Filme de super-herói americano', 'Novela brasileira'], '📺'],
    ['O que é um mangá?', ['Uma história em quadrinhos japonesa', 'Uma fruta', 'Um tipo de dança', 'Um videogame'], '📚'],
    ['Em Dragon Ball, quantas esferas do dragão é preciso juntar para fazer um pedido?', ['7', '3', '5', '10'], '🐉'],
    ['Em Spy x Family, qual é o poder secreto da Anya?', ['Ler mentes', 'Voar', 'Ficar invisível', 'Soltar fogo'], '🥜'],
  ];
  const ANIME_M = [
    ['Qual é o sobrenome do Naruto?', ['Uzumaki', 'Uchiha', 'Hyuga', 'Haruno'], '🍥'],
    ['Em qual vila o Naruto mora?', ['Vila da Folha (Konoha)', 'Vila da Areia', 'Vila da Névoa', 'Vila da Pedra'], '🍥'],
    ['Quem é o professor do time 7, de Naruto?', ['Kakashi', 'Jiraiya', 'Gaara', 'Itachi'], '🍥'],
    ['Sasuke faz parte de qual clã?', ['Uchiha', 'Uzumaki', 'Hyuga', 'Nara'], '🍥'],
    ['Qual criatura está selada dentro do Naruto?', ['A Raposa de Nove Caudas', 'Um dragão de três cabeças', 'Um lobo gigante', 'Uma serpente branca'], '🍥'],
    ['Em Sakura Card Captors, qual é o nome do guardião amarelo que parece um bichinho de pelúcia?', ['Kero', 'Pikachu', 'Meowth', 'Totoro'], '🌸'],
    ['Quem faz as roupas que a Sakura usa para capturar as cartas?', ['Tomoyo', 'Touya', 'Yukito', 'Meiling'], '🌸'],
    ['Shinobu Kocho é personagem de qual anime?', ['Demon Slayer', 'Naruto', 'One Piece', 'Pokémon'], '🦋'],
    ['Qual é o nome do protagonista de Demon Slayer?', ['Tanjiro', 'Zenitsu', 'Inosuke', 'Giyu'], '🎋'],
    ['Que tipo de máscara o Inosuke, de Demon Slayer, usa?', ['De javali', 'De raposa', 'De gato', 'De dragão'], '🐗'],
    ['Em Demon Slayer, o Zenitsu usa a Respiração do quê?', ['Trovão', 'Água', 'Fogo', 'Vento'], '🎋'],
    ['O Goku, de Dragon Ball, é de qual raça?', ['Saiyajin', 'Namekusei', 'Humano', 'Androide'], '🐉'],
    ['Qual é o poder do Luffy?', ['Corpo de borracha', 'Controlar o gelo', 'Ficar invisível', 'Ler mentes'], '🏴‍☠️'],
    ['Na dublagem brasileira de Pokémon, quem dá o primeiro Pokémon ao Ash?', ['Professor Carvalho', 'Professor Girassol', 'Professor Pardal', 'Professor Xavier'], '⚡'],
    ['Qual estúdio japonês fez "Meu Amigo Totoro" e "A Viagem de Chihiro"?', ['Studio Ghibli', 'Pixar', 'DreamWorks', 'Disney'], '🌳'],
    ['Em My Hero Academia, qual é o nome de herói do Izuku Midoriya?', ['Deku', 'All Might', 'Bakugo', 'Shoto'], '💥'],
    ['Os mangás tradicionais japoneses são lidos em qual sentido?', ['Da direita para a esquerda', 'Da esquerda para a direita', 'De baixo para cima', 'Em círculo'], '📚'],
    ['Em Sailor Moon, como se chama a gata preta que ajuda a Usagi?', ['Luna', 'Mimi', 'Kiki', 'Jiji'], '🌙'],
  ];
  const ANIME_D = [
    ['Qual é o nome da Raposa de Nove Caudas que vive dentro do Naruto?', ['Kurama', 'Shukaku', 'Gamabunta', 'Manda'], '🍥'],
    ['Quem ensinou o Rasengan ao Naruto?', ['Jiraiya', 'Kakashi', 'Iruka', 'Tsunade'], '🍥'],
    ['Como se chama o filho do Naruto?', ['Boruto', 'Konohamaru', 'Shikamaru', 'Kiba'], '🍥'],
    ['Quem é o autor do mangá de Naruto?', ['Masashi Kishimoto', 'Akira Toriyama', 'Eiichiro Oda', 'Rumiko Takahashi'], '🍥'],
    ['Qual é o título da Shinobu entre os caçadores de demônios?', ['Hashira do Inseto', 'Hashira da Água', 'Hashira das Chamas', 'Hashira do Som'], '🦋'],
    ['Em vez de cortar a cabeça dos demônios, a Shinobu usa o quê para derrotá-los?', ['Veneno feito de glicínia', 'Fogo', 'Um escudo', 'Gelo'], '🦋'],
    ['Em Demon Slayer, qual é o sobrenome do Tanjiro e da Nezuko?', ['Kamado', 'Kocho', 'Agatsuma', 'Tomioka'], '🎋'],
    ['Quem criou as cartas que a Sakura precisa recuperar?', ['Clow Reed', 'Kero', 'Yue', 'Tomoyo'], '🌸'],
    ['Qual grupo de autoras criou "Sakura Card Captors"?', ['CLAMP', 'Studio Ghibli', 'Toei', 'Shueisha'], '🌸'],
    ['Como se chama o irmão mais velho da Sakura, de Card Captors?', ['Touya', 'Yukito', 'Syaoran', 'Fujitaka'], '🌸'],
    ['Como se chama o grupo de amiguinhos hamsters do Hamtaro?', ['Ham-Hams', 'Ham-Clube', 'Os Roedores', 'Patrulha Ham'], '🐹'],
    ['Qual diretor fez "A Viagem de Chihiro", que ganhou o Oscar de Melhor Animação?', ['Hayao Miyazaki', 'Akira Toriyama', 'Masashi Kishimoto', 'Eiichiro Oda'], '🌳'],
    ['Quem criou Dragon Ball?', ['Akira Toriyama', 'Masashi Kishimoto', 'Hayao Miyazaki', 'Naoko Takeuchi'], '🐉'],
    ['Em qual Pokémon o Pikachu evolui?', ['Raichu', 'Pichu', 'Plusle', 'Jolteon'], '⚡'],
    ['Qual é o navio do bando do Chapéu de Palha depois do Going Merry?', ['Thousand Sunny', 'Pérola Negra', 'Red Force', 'Moby Dick'], '🏴‍☠️'],
  ];
  // Marketing e Instagram: formatos, métricas e estratégia do dia a dia de social media
  const MKT_F = [
    ['No Instagram, qual formato some depois de 24 horas?', ['Stories', 'Reels', 'Carrossel', 'Destaques']],
    ['Como se chama o post com várias imagens que a gente arrasta para o lado?', ['Carrossel', 'Reels', 'Live', 'Enquete']],
    ['Para que serve a hashtag (#) num post?', ['Agrupar posts do mesmo assunto', 'Bloquear comentários', 'Apagar o post', 'Trocar a foto de perfil']],
    ['Como se chamam os vídeos curtos e verticais do Instagram?', ['Reels', 'Stories', 'Lives', 'Destaques']],
    ['Onde ficam os stories que a pessoa quer deixar fixos no perfil?', ['Nos destaques', 'No arquivo secreto', 'Na bio', 'No direct']],
    ['Como se chama a caixa de mensagens privadas do Instagram?', ['Direct', 'Feed', 'Explorar', 'Bio']],
    ['Como se chama o textinho de apresentação no topo do perfil?', ['Bio', 'Legenda', 'Headline', 'Story']],
    ['Qual figurinha dos stories serve para o público votar?', ['Enquete', 'GIF', 'Localização', 'Música']],
    ['O que é a "chamada para ação" (CTA) no fim de um post?', ['O convite para comentar, salvar ou clicar', 'Um filtro de foto', 'A senha da conta', 'O nome do perfil']],
    ['O que entra na conta do engajamento de um post?', ['Curtidas, comentários, salvamentos e compartilhamentos', 'Só o número de seguidores', 'Só as fotos do perfil', 'O horário da postagem']],
    ['O que é uma "live"?', ['Uma transmissão ao vivo', 'Uma foto antiga', 'Um anúncio pago', 'Uma mensagem apagada']],
  ];
  const MKT_M = [
    ['O alcance de um post mede o quê?', ['Quantas contas diferentes viram', 'Quantas vezes ele apareceu, contando repetições', 'Quantas pessoas compraram', 'Quantos comentários teve']],
    ['O que são as impressões de um post?', ['Quantas vezes ele apareceu na tela, contando repetições', 'Quantas pessoas diferentes viram', 'Quantas vezes foi impresso', 'Quantos seguidores novos vieram']],
    ['O que é a persona no marketing?', ['O retrato do cliente ideal', 'A foto de perfil da marca', 'Um tipo de anúncio', 'O logotipo da empresa']],
    ['O que é tráfego pago?', ['Pagar anúncios para alcançar mais pessoas', 'Pagar para seguir perfis', 'Comprar curtidas falsas', 'Pagar a internet do escritório']],
    ['O que é tráfego orgânico?', ['Pessoas que chegam sem anúncio', 'Visitas de quem só compra orgânicos', 'Visitas compradas', 'Robôs que visitam o site']],
    ['O funil de vendas tem topo, meio e…?', ['Fundo', 'Lado', 'Centro', 'Borda']],
    ['O que é remarketing?', ['Anunciar de novo para quem já demonstrou interesse', 'Refazer o logotipo', 'Apagar posts antigos', 'Mudar o nome da marca']],
    ['O que é prova social?', ['Depoimentos e avaliações de quem já comprou', 'Uma prova escrita sobre redes sociais', 'O número de funcionários', 'Um concurso cultural']],
    ['O que é o "gancho" de um vídeo?', ['A primeira frase, que faz a pessoa parar de rolar', 'A música de fundo', 'O último segundo do vídeo', 'O filtro de cor']],
    ['O que é um calendário editorial?', ['O planejamento do que vai ao ar, quando e onde', 'A agenda de feriados', 'Um calendário de parede da empresa', 'A lista de seguidores']],
    ['O que é um briefing?', ['O documento com tudo que a equipe precisa saber antes de criar', 'Um resumo de reunião de condomínio', 'Um tipo de post', 'Uma reclamação de cliente']],
    ['Qual empresa é dona do Instagram?', ['Meta', 'Google', 'Microsoft', 'Apple']],
    ['O que é um lead?', ['O contato de alguém interessado no que você vende', 'Um seguidor falso', 'Um tipo de story', 'O post mais curtido']],
  ];
  const MKT_D = [
    ['O que mede o CTR?', ['A taxa de cliques: quem viu e clicou', 'O tempo de carregamento do site', 'O total de seguidores', 'O custo do anúncio por dia']],
    ['O que significa ROI?', ['Retorno sobre o investimento', 'Rede de Origem Instagram', 'Relatório de Operações Internas', 'Ranking Orgânico de Interações']],
    ['O que é o ticket médio?', ['O valor médio gasto por compra', 'O preço do ingresso de um evento', 'A média de comentários', 'O custo médio de um anúncio']],
    ['Em que ano o Instagram foi lançado?', ['2010', '2004', '2014', '2008']],
    ['Em que ano o Facebook comprou o Instagram?', ['2012', '2010', '2016', '2019']],
    ['Em que ano os Stories chegaram ao Instagram?', ['2016', '2012', '2019', '2010']],
    ['Quando o Instagram foi lançado, as fotos tinham que ter qual formato?', ['Quadrado', 'Redondo', 'Panorâmico', 'Vertical de tela inteira']],
    ['Qual métrica costuma mostrar que o post foi útil a ponto de a pessoa querer guardar?', ['Salvamentos', 'Impressões', 'Seguidores', 'Visitas ao perfil']],
    ['O que é a taxa de conversão?', ['A porcentagem de pessoas que fizeram a ação desejada', 'A troca de real por dólar', 'O número de posts por semana', 'A velocidade da internet']],
    ['O que é uma landing page?', ['Uma página feita para uma única ação, como cadastro ou compra', 'A página inicial de um aeroporto', 'O perfil principal da marca', 'Um post fixado']],
    ['O que é o posicionamento de uma marca?', ['O lugar que ela quer ocupar na cabeça das pessoas', 'O endereço da loja', 'A posição do logo no post', 'A ordem dos destaques']],
  ];
  const TEMAS = {
    anos: { nome: 'Anos 00', ico: '📼', listas: [FACEIS, MEDIAS, DIFICEIS], intro: 'Boa noite, auditório! 🎤 Eu sou a Mary e hoje vamos descobrir se você viveu os anos 2000 ou só viu meme deles.' },
    atual: { nome: 'Atualidades', ico: '📰', listas: [ATUAL_F, ATUAL_M, ATUAL_D], intro: 'Boa noite, auditório! 🎤 Hoje é noite de Atualidades: planeta, ciência, esporte e cinema. Bora ver quem está por dentro!' },
    animes: { nome: 'Animes', ico: '🍥', listas: [ANIME_F, ANIME_M, ANIME_D], intro: 'Boa noite, otakus do auditório! 🎤 Naruto, Hamtaro, Sakura, Shinobu e companhia. Preparou o lámen?' },
    marketing: { nome: 'Marketing e Instagram', ico: '📈', listas: [MKT_F, MKT_M, MKT_D], intro: 'Boa noite, auditório! 🎤 Hoje o assunto é marketing e Instagram: Reels, métricas e estratégia. Vamos ver quem manja de social media!' },
  };
  // perguntas que já apareceram ficam guardadas: a próxima partida só repete quando todas daquele nível já saíram
  const VISTAS = 'mary-milhao-vistas';
  const lerVistas = () => { try { return JSON.parse(localStorage.getItem(VISTAS)) || {}; } catch { return {}; } };
  const marcarVista = (tema, q) => { const v = lerVistas(); v[tema] = [...new Set([...(v[tema] || []), q])]; try { localStorage.setItem(VISTAS, JSON.stringify(v)); } catch {} };
  const PREMIOS = ['1 mil', '2 mil', '3 mil', '4 mil', '5 mil', '10 mil', '20 mil', '30 mil', '40 mil', '50 mil', '100 mil', '200 mil', '300 mil', '400 mil', '500 mil', '1 MILHÃO'];
  const VALOR = [1e3, 2e3, 3e3, 4e3, 5e3, 1e4, 2e4, 3e4, 4e4, 5e4, 1e5, 2e5, 3e5, 4e5, 5e5, 1e6];
  const fmt = n => n >= 1e6 ? '1 milhão' : n >= 1e3 ? (n / 1e3).toLocaleString('pt-BR') + ' mil' : String(n);
  const embaralhar = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const RECORDE = 'mary-milhao-recorde';
  const FALAS_CERTO = ['Certa resposta! 🎉', 'Acertou! Tá ligadíssima(o) nos anos 2000!', 'É isso aí! 💗', 'Resposta certíssima!',
    'ACERTOU! Alguém aqui tinha fotolog, hein? 💅', 'Certíssima! Nem precisou pedir ajuda pro primo que entendia de computador.', 'Isso! Tô quase te contratando pra MA RY.', 'Acertou e ainda fez cara de quem sabia. Respeito.'];
  // a Mary é a apresentadora: cabeçona (a mesma foto da boneca da Caça aos Diamantes) sobre um corpinho de palco
  const MARY = '/assets/mary-cabeca.webp';
  const FALAS_CERTO_GERAL = ['Certa resposta! 🎉', 'Acertou! Tá por dentro, hein?', 'É isso aí! 💗', 'Resposta certíssima!', 'Isso! Tô quase te contratando pra MA RY.', 'Acertou e ainda fez cara de quem sabia. Respeito.', 'Na mosca! A plateia foi à loucura!'];
  const SUSPENSE = ['Hmmm… é sua resposta final? Sem pressão. (Muita pressão.)', 'Pausa dramática de programa de domingo…', 'Plateia, segura o coração!', 'Vou olhar pra câmera com cara de mistério… 👀', 'A produção tá me mandando enrolar. Vou enrolar.'];
  const FALAS_ERRO = ['Ihhh… errou, mas com estilo.', 'Essa doeu até em mim. 💔', 'Errou feio, errou rude… mas a gente te ama.', 'O modem caiu bem nessa hora, né? Acontece.'];
  const FALAS_AJUDA = { disquetes: 'Tirei duas erradas pra você. Não acostuma. 💾', plateia: 'A plateia do recreio votou. Confia? Eu confiaria… mais ou menos.', pular: 'Pulou! Covardia estratégica. Respeito muito.' };
  const sorteio = l => l[Math.floor(Math.random() * l.length)];

  window.MaryAppsRegistro.milhao = {
    montar(w, { evento }) {
      const c = w.corpo; c.className = 'os-win-corpo mi';
      let jogo = null;
      const recorde = () => { try { return Number(localStorage.getItem(RECORDE)) || 0; } catch { return 0; } };
      // a apresentadora oficial é a Mary (no site e na Área do Cliente). humor: oi, pensa, feliz, triste, vitoria
      const nena = (txt, humor = 'oi') => `<div class="mi-show" data-humor="${humor}"><div class="mi-mary" aria-hidden="true"><i class="mi-corpo"></i><img src="${MARY}" alt=""><i class="mi-mic"></i></div><p class="mi-fala" aria-live="polite"><b>Mary:</b> ${txt}</p></div>`;
      const falar = (txt, humor) => { const sh = c.querySelector('.mi-show'); if (!sh) return; sh.dataset.humor = humor; sh.querySelector('.mi-fala').innerHTML = '<b>Mary:</b> ' + txt; };
      const topo = () => '<div class="mi-topo"><span class="mi-aovivo">● AO VIVO</span><span class="mi-placa">APLAUSOS</span></div>';
      const aplausos = on => c.querySelector('.mi-placa')?.classList.toggle('is-on', on);
      let tema = 'anos';
      const falasCerto = () => (tema === 'anos' ? FALAS_CERTO : FALAS_CERTO_GERAL);
      function inicio() {
        c.innerHTML = `${topo()}<div class="mi-palco"><h3 class="mi-logo">💰 Milhão de<br><span>Lembranças</span></h3>${nena('Boa noite, auditório! 🎤 Eu sou a Mary. Escolha o tema das perguntas e bora pro milhão! As perguntas não se repetem até você ver todas.', 'oi')}
          <p class="mi-rec">Seu recorde: <b>${fmt(recorde())}</b> pontos</p>
          <div class="mi-temas" role="group" aria-label="Escolha o tema">${['atual', 'animes', 'anos', 'marketing'].map(id => [id, TEMAS[id]]).map(([id, t]) => `<button type="button" class="mi-btn mi-tema" data-tema="${id}"><span aria-hidden="true">${t.ico}</span> ${t.nome}</button>`).join('')}</div></div>`;
        c.querySelectorAll('[data-tema]').forEach(b => b.addEventListener('click', () => { tema = b.dataset.tema; comecar(); }));
      }
      // ordena as perguntas do nível: primeiro as que ainda não saíram, depois as já vistas.
      // Só quando TODAS daquele nível já saíram é que o nível recomeça do zero.
      function escolher(lista) {
        const vistas = new Set(lerVistas()[tema] || []);
        const novas = embaralhar(lista.filter(p => !vistas.has(p[0])));
        if (!novas.length) { const v = lerVistas(); v[tema] = (v[tema] || []).filter(q => !lista.some(p => p[0] === q)); try { localStorage.setItem(VISTAS, JSON.stringify(v)); } catch {} return embaralhar(lista); }
        return [...novas, ...embaralhar(lista.filter(p => vistas.has(p[0])))];
      }
      function comecar() {
        const [F, M, D] = TEMAS[tema].listas, f = escolher(F), m = escolher(M), d = escolher(D);
        jogo = { n: 0, perguntas: [...f.slice(0, 5), ...m.slice(0, 6), ...d.slice(0, 5)], reserva: [f.slice(5), m.slice(6), d.slice(5)], disquetes: 1, plateia: 1, pulos: 3, ganho: 0 };
        evento('milhao_jogou');
        pergunta(TEMAS[tema].intro);
      }
      function pergunta(extra = '') {
        const [q, opcoes, selo] = jogo.perguntas[jogo.n];
        marcarVista(tema, q);
        const certa = opcoes[0], ops = embaralhar(opcoes);
        jogo.atual = { certa, ops };
        c.innerHTML = `${topo()}<div class="mi-jogo"><div class="mi-escada" aria-label="Escada de pontos">${PREMIOS.map((p, i) => `<span class="${i === jogo.n ? 'is-agora' : i < jogo.n ? 'is-feito' : ''}">${i + 1}. ${p}</span>`).reverse().join('')}</div>
          <div class="mi-centro">${nena(extra || `Pergunta ${jogo.n + 1}, valendo <b>${PREMIOS[jogo.n]}</b>! ${jogo.n === 15 ? 'A pergunta do MILHÃO. Respira.' : jogo.n >= 11 ? 'Agora o bicho pega.' : ''}`, extra ? 'feliz' : jogo.n >= 11 ? 'pensa' : 'oi')}
            <p class="mi-tema-atual">${TEMAS[tema].ico} ${TEMAS[tema].nome}</p>
            <p class="mi-pergunta">${selo ? `<span class="mi-selo" aria-hidden="true">${selo}${FOTOS_ANIME[selo] ? `<img src="/assets/animes/${FOTOS_ANIME[selo]}.webp" alt="">` : ''}</span>` : ''}${esc(q)}</p><div class="mi-ops">${ops.map((o, i) => `<button type="button" data-o="${i}"><b>${'ABCD'[i]}</b> ${esc(o)}</button>`).join('')}</div>
            <div class="mi-ajudas"><button type="button" data-aj="disquetes"${jogo.disquetes ? '' : ' disabled'}>💾 Disquetes</button><button type="button" data-aj="plateia"${jogo.plateia ? '' : ' disabled'}>🙋 Plateia</button><button type="button" data-aj="pular"${jogo.pulos ? '' : ' disabled'}>⏭️ Pular (${jogo.pulos})</button><button type="button" data-aj="parar">🛑 Parar com ${fmt(jogo.ganho)}</button></div>
            <div class="mi-plateia" hidden></div></div></div>`;
        c.querySelectorAll('.mi-selo img').forEach(im => { const sem = () => im.remove(), com = () => im.parentElement?.classList.add('tem-foto'); if (im.complete) (im.naturalWidth ? com : sem)(); else { im.addEventListener('error', sem); im.addEventListener('load', com); } });
        c.querySelector('.mi-ops').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b) responder(b); });
        c.querySelector('.mi-ajudas').addEventListener('click', e => { const b = e.target.closest('[data-aj]'); if (b && !b.disabled) ajuda(b.dataset.aj); });
      }
      function ajuda(tipo) {
        const { certa, ops } = jogo.atual, botoes = [...c.querySelectorAll('[data-o]')];
        if (FALAS_AJUDA[tipo]) falar(FALAS_AJUDA[tipo], 'feliz');
        window.MarySons?.tocar('poder');
        if (tipo === 'disquetes') { jogo.disquetes = 0; embaralhar(botoes.filter(b => ops[b.dataset.o] !== certa)).slice(0, 2).forEach(b => { b.disabled = true; b.classList.add('is-fora'); }); c.querySelector('[data-aj=disquetes]').disabled = true; }
        if (tipo === 'plateia') {
          jogo.plateia = 0; c.querySelector('[data-aj=plateia]').disabled = true;
          const acerto = jogo.n < 5 ? 70 : jogo.n < 11 ? 55 : 40; let resto = 100 - acerto;
          const votos = ops.map(o => o === certa ? acerto : 0);
          ops.forEach((o, i) => { if (o !== certa) { const v = i === ops.length - 1 || ops.slice(i + 1).every(x => x === certa) ? resto : Math.floor(Math.random() * resto); votos[i] = v; resto -= v; } });
          const box = c.querySelector('.mi-plateia'); box.hidden = false;
          box.innerHTML = '<b>🙋 A plateia do recreio votou:</b>' + ops.map((o, i) => `<div><span>${'ABCD'[i]}</span><i style="--v:${votos[i]}%"></i><small>${votos[i]}%</small></div>`).join('');
        }
        if (tipo === 'pular') {
          jogo.pulos--; const nivel = jogo.n < 5 ? 0 : jogo.n < 11 ? 1 : 2;
          const reserva = jogo.reserva[nivel].length ? jogo.reserva[nivel] : jogo.reserva.find(r => r.length) || [];
          if (reserva.length) jogo.perguntas[jogo.n] = reserva.shift();
          pergunta('Pulou! Vamos de outra pergunta…');
        }
        if (tipo === 'parar') fim(jogo.ganho, `Você parou e levou <b>${fmt(jogo.ganho)}</b> pontos! Decisão de quem sabe o que quer. 😎`, 'feliz');
      }
      function responder(b) {
        const { certa, ops } = jogo.atual, escolhida = ops[b.dataset.o];
        c.querySelectorAll('[data-o], [data-aj]').forEach(x => (x.disabled = true));
        b.classList.add('is-marcada');
        falar(sorteio(SUSPENSE), 'pensa'); window.MarySons?.tocar('suspense');
        setTimeout(() => {
          const ok = escolhida === certa;
          if (ok) { falar(sorteio(falasCerto()), 'feliz'); aplausos(true); window.MarySons?.tocar('acerto'); } else { falar(sorteio(FALAS_ERRO), 'triste'); window.MarySons?.tocar('erro'); }
          c.querySelectorAll('[data-o]').forEach(x => { if (ops[x.dataset.o] === certa) x.classList.add('is-certa'); });
          if (!ok) { b.classList.add('is-errada'); const fica = Math.floor(jogo.ganho / 2); setTimeout(() => fim(fica, `Ihhh, a resposta certa era <b>${esc(certa)}</b>. Você fica com metade: <b>${fmt(fica)}</b> pontos. Volta logo, o auditório já sente sua falta.`, 'triste'), 1600); return; }
          jogo.ganho = VALOR[jogo.n]; jogo.n++;
          if (jogo.n >= PREMIOS.length) { evento('milhao_vitoria'); setTimeout(() => window.MarySons?.tocar('vitoria'), 1300); setTimeout(() => fim(1e6, 'VOCÊ GANHOU <b>1 MILHÃO DE LEMBRANÇAS!</b> 🏆✨ Eu choro, a plateia chora, o modem chora. ' + (tema === 'anos' ? 'Os anos 2000 têm orgulho de você!' : tema === 'animes' ? 'Nível Hokage desbloqueado! 🍥' : tema === 'marketing' ? 'Pode assumir as redes da MA RY! 📈' : 'Você está por dentro de tudo! 📰'), 'vitoria'), 1300); return; }
          setTimeout(() => pergunta(sorteio(falasCerto()) + ` Agora valendo <b>${PREMIOS[jogo.n]}</b>!`), 1500);
        }, 1400);
      }
      function fim(pontos, texto, humor = 'oi') {
        if (jogo?.n) window.MaryApps?.pontuar?.('milhao', jogo.n * 4); // pontos MA RY: 4 por pergunta acertada
        const novo = pontos > recorde(); if (novo) { try { localStorage.setItem(RECORDE, String(pontos)); } catch {} }
        c.innerHTML = `${topo()}<div class="mi-palco">${nena(texto, humor)}<p class="mi-rec">${novo ? '🌟 Novo recorde!' : 'Seu recorde:'} <b>${fmt(Math.max(pontos, recorde()))}</b> pontos</p><div class="mi-temas"><button type="button" class="mi-btn" data-de-novo>Jogar de novo ${TEMAS[tema].ico}</button><button type="button" class="mi-btn mi-btn-2" data-trocar>Trocar tema</button></div></div>`;
        c.querySelector('[data-de-novo]').addEventListener('click', comecar);
        c.querySelector('[data-trocar]').addEventListener('click', inicio);
      }
      inicio();
    },
  };
})();
