// Banco inicial de perguntas da Cidade do Saber (perfil infantil). Só dados.
// Níveis: 1 = 6 a 8 anos · 2 = 9 a 10 anos · 3 = 11 a 14 anos.
// Cada linha: [enunciado, [alternativas], índice da correta, explicação curta].
// O id de cada pergunta é materia.nivel.posição: para acrescentar, coloque SEMPRE no fim da lista do nível
// (mudar a ordem troca os ids). A Mary pode editar, desativar e criar perguntas pela Central; as que ela
// editou não são sobrescritas por este arquivo.
// Atualidades: só fatos que dá para conferir em fontes oficiais, com a data em que foram conferidos.

import fs from 'node:fs';
import path from 'node:path';

export const MATERIAS = [
  { id: 'matematica', nome: 'Matemática', local: 'Torre dos Números', emoji: '🔢', predio: 'banco', cor: '#FB0790' },
  { id: 'portugues', nome: 'Português', local: 'Café das Palavras', emoji: '📖', predio: 'cafeteria', cor: '#B03D9F' },
  { id: 'historia', nome: 'História', local: 'Museu da História', emoji: '🏛️', predio: 'prefeitura', cor: '#c0661a' },
  { id: 'geografia', nome: 'Geografia', local: 'Feira do Mundo', emoji: '🌎', predio: 'mercado', cor: '#2e8b57' },
  { id: 'ciencias', nome: 'Ciências', local: 'Laboratório Maluco', emoji: '🔬', predio: 'fabrica', cor: '#1f7fbf' },
  { id: 'atualidades', nome: 'Atualidades', local: 'Jornal da Cidade', emoji: '📰', predio: 'estudio', cor: '#6a4c93' },
  { id: 'anime', nome: 'Anime e cultura pop', local: 'Lan House Otaku', emoji: '🎌', predio: 'lanhouse', cor: '#e4148a' },
  { id: 'ingles', nome: 'Inglês', local: 'English Boutique', emoji: '💂', predio: 'boutique', cor: '#1d4ea0' },
  { id: 'espanhol', nome: 'Espanhol', local: 'Casa del Detective', emoji: '💃', predio: 'investigacao', cor: '#c8102e' },
];

export const NIVEIS = { 1: '6 a 8 anos', 2: '9 a 10 anos', 3: '11 a 14 anos' }; // 01/12/2026: o nível 3 passou a ser 11 a 14 (pedido da Mary, com o quiz novo)

const B = {
  matematica: {
    1: [
      ['Ana tinha 5 balas e ganhou mais 3. Com quantas balas ela ficou?', ['7', '8', '9', '6'], 1, '5 + 3 = 8.'],
      ['Quantos lados tem um triângulo?', ['2', '3', '4', '5'], 1, 'Tri quer dizer três: o triângulo tem 3 lados.'],
      ['Qual número vem depois do 19?', ['18', '21', '20', '29'], 2, 'Contando: 18, 19, 20.'],
      ['Quantos dias tem uma semana?', ['5', '6', '7', '10'], 2, 'Domingo, segunda, terça, quarta, quinta, sexta e sábado: 7 dias.'],
      ['Qual destes números é o maior?', ['12', '21', '9', '17'], 1, '21 tem 2 dezenas, mais que os outros.'],
      ['Quanto é a metade de 10?', ['2', '4', '5', '6'], 2, 'Dividindo 10 em duas partes iguais, cada parte tem 5.'],
      ['Um quadrado tem quantos lados iguais?', ['3', '4', '5', '6'], 1, 'O quadrado tem 4 lados do mesmo tamanho.'],
      ['Quantas horas tem um dia inteiro?', ['12', '24', '30', '60'], 1, 'Um dia (dia e noite) tem 24 horas.'],
    ],
    2: [
      ['Quanto é 7 × 8?', ['54', '56', '58', '64'], 1, '7 × 8 = 56.'],
      ['Qual fração representa a metade?', ['1/3', '1/2', '1/4', '2/3'], 1, 'Metade é uma parte de duas: 1/2.'],
      ['Quantos minutos há em 2 horas?', ['60', '100', '120', '200'], 2, 'Cada hora tem 60 minutos: 2 × 60 = 120.'],
      ['Qual é o perímetro de um quadrado com lado de 5 cm?', ['10 cm', '20 cm', '25 cm', '15 cm'], 1, 'Perímetro é a soma dos lados: 5 + 5 + 5 + 5 = 20 cm.'],
      ['Quanto é 1.000 − 1?', ['900', '990', '999', '909'], 2, '1.000 − 1 = 999.'],
      ['Um ano comum tem quantos meses?', ['10', '12', '13', '52'], 1, 'De janeiro a dezembro são 12 meses.'],
      ['Qual destes números é par?', ['15', '23', '38', '41'], 2, 'Número par termina em 0, 2, 4, 6 ou 8.'],
      ['Quanto é 0,5 + 0,5?', ['0,10', '1', '0,55', '10'], 1, 'Meio mais meio dá um inteiro: 1.'],
    ],
    3: [
      ['Quanto é 2 + 3 × 4?', ['20', '14', '24', '9'], 1, 'Primeiro a multiplicação: 3 × 4 = 12; depois 2 + 12 = 14.'],
      ['Quanto é 2 elevado a 5 (2⁵)?', ['10', '25', '32', '64'], 2, '2 × 2 × 2 × 2 × 2 = 32.'],
      ['Qual é a soma dos ângulos internos de um triângulo?', ['90°', '180°', '270°', '360°'], 1, 'Em qualquer triângulo, os três ângulos somam 180°.'],
      ['Se x + 7 = 15, quanto vale x?', ['7', '8', '22', '9'], 1, 'x = 15 − 7 = 8.'],
      ['Quanto é −3 + 5?', ['−8', '−2', '2', '8'], 2, 'Andando 5 casas para a direita a partir do −3, chegamos ao 2.'],
      ['Qual é a área de um retângulo de 6 m por 4 m?', ['10 m²', '20 m²', '24 m²', '48 m²'], 2, 'Área = base × altura = 6 × 4 = 24 m².'],
      ['Qual é o próximo número primo depois do 7?', ['9', '11', '13', '8'], 1, '8, 9 e 10 têm outros divisores; 11 só é divisível por 1 e por ele mesmo.'],
      ['Um produto de R$ 80 está com 25% de desconto. Quanto custa agora?', ['R$ 55', 'R$ 60', 'R$ 65', 'R$ 70'], 1, '25% de 80 é 20; 80 − 20 = 60.'],
    ],
  },
  portugues: {
    1: [
      ['Qual é o plural de "flor"?', ['flors', 'flores', 'floris', 'floros'], 1, 'Palavras terminadas em R ganham "es": flores.'],
      ['Quantas sílabas tem a palavra "casa"?', ['1', '2', '3', '4'], 1, 'Ca-sa: 2 sílabas.'],
      ['Qual é o contrário de "alto"?', ['grande', 'baixo', 'largo', 'forte'], 1, 'O antônimo de alto é baixo.'],
      ['Qual destas palavras começa com vogal?', ['bola', 'ovo', 'pato', 'gato'], 1, 'As vogais são A, E, I, O, U. "Ovo" começa com O.'],
      ['Qual palavra está escrita certo?', ['caxorro', 'cachorro', 'cachoro', 'caxoro'], 1, 'Escreve-se cachorro, com CH e RR.'],
      ['Qual é a letra que vem depois do "M" no alfabeto?', ['L', 'N', 'O', 'P'], 1, '…L, M, N, O…'],
      ['Que palavra rima com "pão"?', ['mesa', 'mão', 'bola', 'dedo'], 1, 'Pão e mão terminam com o mesmo som: "ão".'],
    ],
    2: [
      ['Qual é um sinônimo de "feliz"?', ['triste', 'alegre', 'cansado', 'bravo'], 1, 'Sinônimo é palavra de sentido parecido: feliz e alegre.'],
      ['Em "O cachorro latiu", qual palavra é o verbo?', ['O', 'cachorro', 'latiu', 'nenhuma'], 2, 'Verbo indica ação: latiu.'],
      ['Qual destes é um substantivo próprio?', ['cidade', 'Uberaba', 'rio', 'escola'], 1, 'Nome próprio (de uma cidade específica) começa com letra maiúscula: Uberaba.'],
      ['Complete: "Eu não fui à festa, ___ estava doente."', ['mas', 'mais', 'porque', 'porquê'], 2, '"Porque" (junto, sem acento) explica o motivo.'],
      ['Qual é o aumentativo de "casa"?', ['casinha', 'casarão', 'casebre', 'caseiro'], 1, 'Casarão é uma casa grande.'],
      ['Qual destas palavras tem acento agudo?', ['você', 'café', 'avô', 'pôr'], 1, 'Café tem acento agudo (´); as outras têm circunflexo (^).'],
      ['"Tic-tac" do relógio é um exemplo de:', ['rima', 'onomatopeia', 'plural', 'verbo'], 1, 'Onomatopeia é a palavra que imita um som.'],
    ],
    3: [
      ['Qual frase está correta?', ['Fazem dois anos que me mudei.', 'Faz dois anos que me mudei.', 'Fazem dois ano que me mudei.', 'Faz dois anos que mudei-me eu.'], 1, 'Indicando tempo, o verbo "fazer" fica no singular: faz dois anos.'],
      ['Em "Ela é rápida como um raio", a figura de linguagem é:', ['metáfora', 'comparação', 'hipérbole', 'onomatopeia'], 1, 'Há o "como" ligando as duas ideias: é uma comparação.'],
      ['Qual frase usa a crase corretamente?', ['Vou à escola.', 'Vou à pé.', 'Comecei à estudar.', 'Falei à ele.'], 0, 'Crase = preposição "a" + artigo "a": vou a + a escola = à escola. Antes de palavra masculina, verbo ou pronome como "ele" não há crase.'],
      ['Qual é a forma correta numa pergunta?', ['Porque você saiu?', 'Por que você saiu?', 'Porquê você saiu?', 'Por quê você saiu?'], 1, 'No início de pergunta, "por que" é separado e sem acento.'],
      ['Em "Os meninos jogaram bola", o sujeito é:', ['bola', 'jogaram', 'Os meninos', 'jogaram bola'], 2, 'Sujeito é quem pratica a ação: os meninos.'],
      ['"Há" ou "a"? "Estudo aqui ___ três anos."', ['a', 'há', 'á', 'à'], 1, 'Para tempo passado usa-se "há" (do verbo haver).'],
      ['Qual palavra é proparoxítona?', ['café', 'lâmpada', 'cadeira', 'jacaré'], 1, 'Lâm-pa-da: a sílaba mais forte é a antepenúltima. Toda proparoxítona tem acento.'],
    ],
  },
  historia: {
    1: [
      ['Em que dia se comemora a Independência do Brasil?', ['21 de abril', '7 de setembro', '15 de novembro', '25 de dezembro'], 1, 'O Brasil declarou independência de Portugal em 7 de setembro de 1822.'],
      ['Quem já morava no Brasil quando os portugueses chegaram?', ['Os japoneses', 'Os povos indígenas', 'Os ingleses', 'Ninguém'], 1, 'Milhões de indígenas, de muitos povos diferentes, já viviam aqui.'],
      ['Em que ano os portugueses de Pedro Álvares Cabral chegaram ao Brasil?', ['1500', '1822', '1888', '1960'], 0, 'A esquadra de Cabral chegou em 22 de abril de 1500.'],
      ['Qual é a capital do Brasil hoje?', ['Rio de Janeiro', 'Salvador', 'Brasília', 'São Paulo'], 2, 'Desde 1960 a capital é Brasília.'],
      ['Que povo antigo construiu as famosas pirâmides de Gizé?', ['Os egípcios', 'Os vikings', 'Os astecas', 'Os romanos'], 0, 'As pirâmides de Gizé foram construídas no Egito Antigo.'],
      ['Quem foi o primeiro ser humano a pisar na Lua?', ['Yuri Gagarin', 'Neil Armstrong', 'Santos Dumont', 'Marcos Pontes'], 1, 'Neil Armstrong pisou na Lua em 1969, na missão Apollo 11.'],
    ],
    2: [
      ['Que lei acabou com a escravidão no Brasil, em 13 de maio de 1888?', ['Lei do Ventre Livre', 'Lei Áurea', 'Lei dos Sexagenários', 'Constituição'], 1, 'A Lei Áurea foi assinada pela Princesa Isabel.'],
      ['Quem proclamou a República no Brasil, em 15 de novembro de 1889?', ['Dom Pedro II', 'Tiradentes', 'Marechal Deodoro da Fonseca', 'Getúlio Vargas'], 2, 'Deodoro da Fonseca foi também o primeiro presidente.'],
      ['Tiradentes ficou conhecido por participar de qual movimento?', ['Inconfidência Mineira', 'Revolução Farroupilha', 'Guerra do Paraguai', 'Diretas Já'], 0, 'A Inconfidência Mineira (1789) queria a independência de Minas Gerais. 21 de abril é feriado em sua memória.'],
      ['Qual brasileiro voou no 14-Bis, em Paris, em 1906?', ['Santos Dumont', 'Oswaldo Cruz', 'Machado de Assis', 'Carlos Chagas'], 0, 'Alberto Santos Dumont é chamado de "Pai da Aviação" no Brasil.'],
      ['O Dia da Consciência Negra, 20 de novembro, lembra a morte de:', ['Zumbi dos Palmares', 'Dom Pedro I', 'Tiradentes', 'Anita Garibaldi'], 0, 'Zumbi liderou o Quilombo dos Palmares e morreu em 20 de novembro de 1695.'],
      ['Qual presidente inaugurou Brasília, em 1960?', ['Getúlio Vargas', 'Juscelino Kubitschek', 'Dom Pedro II', 'Deodoro da Fonseca'], 1, 'JK inaugurou Brasília em 21 de abril de 1960.'],
    ],
    3: [
      ['Em que anos aconteceu a Segunda Guerra Mundial?', ['1914–1918', '1939–1945', '1950–1953', '1964–1985'], 1, 'Ela começou em 1939 e terminou em 1945.'],
      ['Que cidade foi capital do Brasil antes do Rio de Janeiro?', ['São Paulo', 'Salvador', 'Recife', 'Ouro Preto'], 1, 'Salvador foi a capital de 1549 a 1763.'],
      ['A Constituição brasileira de 1988 ficou conhecida como:', ['Constituição Cidadã', 'Constituição Polaca', 'Lei Áurea', 'Carta Magna Inglesa'], 0, 'Ela ampliou direitos e marcou a volta da democracia depois da ditadura militar.'],
      ['Onde surgiram os Jogos Olímpicos da Antiguidade?', ['Roma', 'Egito', 'Grécia', 'China'], 2, 'Eles aconteciam em Olímpia, na Grécia Antiga.'],
      ['Em que ano caiu o Muro de Berlim?', ['1961', '1989', '1991', '2001'], 1, 'O muro caiu em 9 de novembro de 1989.'],
      ['Qual foi o principal produto da economia do Brasil colonial nos séculos XVI e XVII, no Nordeste?', ['Café', 'Açúcar (cana)', 'Borracha', 'Soja'], 1, 'Os engenhos de cana-de-açúcar dominaram a economia do Nordeste colonial.'],
    ],
  },
  geografia: {
    1: [
      ['Em que continente fica o Brasil?', ['Europa', 'América do Sul', 'África', 'Ásia'], 1, 'O Brasil é o maior país da América do Sul.'],
      ['Qual é o maior oceano do planeta?', ['Atlântico', 'Índico', 'Pacífico', 'Ártico'], 2, 'O Oceano Pacífico é o maior de todos.'],
      ['De que lado o Sol nasce?', ['Norte', 'Sul', 'Leste', 'Oeste'], 2, 'O Sol nasce a leste (nascente) e se põe a oeste (poente).'],
      ['Uberaba fica em qual estado?', ['São Paulo', 'Goiás', 'Minas Gerais', 'Bahia'], 2, 'Uberaba fica no Triângulo Mineiro, em Minas Gerais.'],
      ['Qual é a maior floresta tropical do mundo?', ['Mata Atlântica', 'Amazônia', 'Floresta Negra', 'Cerrado'], 1, 'A Floresta Amazônica é a maior floresta tropical do planeta.'],
      ['O mapa que mostra o mundo inteiro numa bola se chama:', ['bússola', 'globo terrestre', 'régua', 'telescópio'], 1, 'O globo é um modelo do formato da Terra.'],
    ],
    2: [
      ['Qual é a capital de Minas Gerais?', ['Uberlândia', 'Belo Horizonte', 'Uberaba', 'Juiz de Fora'], 1, 'Belo Horizonte é a capital mineira.'],
      ['Em quantas regiões o IBGE divide o Brasil?', ['3', '4', '5', '7'], 2, 'Norte, Nordeste, Centro-Oeste, Sudeste e Sul.'],
      ['Qual é a capital do Japão?', ['Pequim', 'Tóquio', 'Seul', 'Osaka'], 1, 'Tóquio é a capital do Japão.'],
      ['Qual é o maior rio do Brasil em volume de água?', ['Rio São Francisco', 'Rio Amazonas', 'Rio Tietê', 'Rio Paraná'], 1, 'O Amazonas é o rio com mais água do mundo.'],
      ['Qual é a montanha mais alta do mundo?', ['Monte Everest', 'Pico da Neblina', 'Aconcágua', 'Kilimanjaro'], 0, 'O Everest, no Himalaia, tem cerca de 8.849 metros.'],
      ['O Brasil tem 26 estados e mais:', ['o Distrito Federal', 'dois territórios', 'três capitais', 'nada'], 0, '26 estados + o Distrito Federal, onde fica Brasília.'],
    ],
    3: [
      ['Com quais dois países da América do Sul o Brasil NÃO faz fronteira?', ['Chile e Equador', 'Peru e Bolívia', 'Uruguai e Paraguai', 'Colômbia e Venezuela'], 0, 'O Brasil faz fronteira com todos os países sul-americanos, menos Chile e Equador.'],
      ['Qual é o bioma do Triângulo Mineiro, onde fica Uberaba?', ['Caatinga', 'Pampa', 'Cerrado', 'Pantanal'], 2, 'O Cerrado é a savana brasileira, com árvores de tronco torto e casca grossa.'],
      ['Qual linha imaginária passa pelo Amapá e divide a Terra em hemisférios Norte e Sul?', ['Trópico de Capricórnio', 'Linha do Equador', 'Meridiano de Greenwich', 'Círculo Polar'], 1, 'A Linha do Equador passa por Macapá, capital do Amapá.'],
      ['Qual é o maior deserto quente do mundo?', ['Atacama', 'Saara', 'Gobi', 'Kalahari'], 1, 'O Saara, no norte da África.'],
      ['Segundo o Censo 2022 do IBGE, o Brasil tinha cerca de quantos habitantes?', ['100 milhões', '150 milhões', '203 milhões', '300 milhões'], 2, 'O Censo 2022 contou cerca de 203 milhões de pessoas.'],
      ['Qual é a capital da Argentina?', ['Montevidéu', 'Santiago', 'Buenos Aires', 'Assunção'], 2, 'Buenos Aires é a capital argentina.'],
    ],
  },
  ciencias: {
    1: [
      ['De que as plantas precisam para crescer?', ['Só de chocolate', 'Luz, água e ar', 'Só de escuro', 'De nada'], 1, 'Com luz, água e ar as plantas produzem o próprio alimento.'],
      ['Qual destes animais é um mamífero?', ['Galinha', 'Baleia', 'Tubarão', 'Sapo'], 1, 'A baleia mama quando é filhote: é mamífero, mesmo vivendo no mar.'],
      ['Que parte do corpo usamos para sentir cheiro?', ['Orelha', 'Nariz', 'Joelho', 'Cotovelo'], 1, 'O olfato fica no nariz.'],
      ['A água vira gelo quando fica:', ['muito quente', 'muito fria', 'colorida', 'salgada'], 1, 'A água congela a 0 °C.'],
      ['Qual é a estrela mais perto da Terra?', ['A Lua', 'O Sol', 'Marte', 'Vênus'], 1, 'O Sol é uma estrela! A Lua e Marte não são estrelas.'],
      ['Quantas patas tem uma aranha?', ['4', '6', '8', '10'], 2, 'Aranhas têm 8 patas; insetos têm 6.'],
    ],
    2: [
      ['Qual é o maior planeta do Sistema Solar?', ['Terra', 'Saturno', 'Júpiter', 'Netuno'], 2, 'Júpiter é o gigante do Sistema Solar.'],
      ['Qual planeta fica mais perto do Sol?', ['Vênus', 'Mercúrio', 'Terra', 'Marte'], 1, 'Mercúrio é o primeiro planeta a partir do Sol.'],
      ['Qual órgão bombeia o sangue pelo corpo?', ['Pulmão', 'Estômago', 'Coração', 'Fígado'], 2, 'O coração é um músculo que bombeia o sangue.'],
      ['Quanto tempo a Terra leva para dar uma volta completa em torno do Sol?', ['Um dia', 'Um mês', 'Cerca de um ano', 'Dez anos'], 2, 'Cerca de 365 dias: um ano.'],
      ['Como se chama o processo em que a planta usa luz para fazer alimento?', ['Digestão', 'Fotossíntese', 'Respiração', 'Evaporação'], 1, 'Foto = luz; síntese = produção.'],
      ['O morcego é:', ['uma ave', 'um inseto', 'um mamífero', 'um réptil'], 2, 'O morcego é o único mamífero que voa de verdade.'],
    ],
    3: [
      ['Qual é a fórmula química da água?', ['CO₂', 'H₂O', 'O₂', 'NaCl'], 1, 'Dois átomos de hidrogênio e um de oxigênio.'],
      ['Ao nível do mar, a água ferve a:', ['50 °C', '90 °C', '100 °C', '150 °C'], 2, 'Em lugares altos ela ferve um pouco abaixo de 100 °C.'],
      ['Que gás as plantas liberam na fotossíntese?', ['Gás carbônico', 'Oxigênio', 'Nitrogênio', 'Hélio'], 1, 'Elas absorvem gás carbônico e liberam oxigênio.'],
      ['Quantos ossos tem, em média, o corpo de um adulto?', ['106', '206', '306', '506'], 1, 'Um adulto tem cerca de 206 ossos; o bebê nasce com mais, que depois se juntam.'],
      ['A menor unidade viva de um ser vivo é:', ['o átomo', 'a célula', 'o órgão', 'o tecido'], 1, 'Todo ser vivo é formado por uma ou mais células.'],
      ['O que as vacinas fazem?', ['Ensinam o corpo a se defender de doenças', 'Matam todos os micróbios do corpo', 'Substituem a alimentação', 'Servem só para adultos'], 0, 'A vacina treina o sistema imunológico para reconhecer o micróbio.'],
    ],
  },
  atualidades: {
    // fatos conferidos em 25/11/2026 em fontes oficiais (ONU, COI, FIFA, IBGE, Banco Central, Vaticano)
    1: [
      ['Em que cidade brasileira aconteceu a COP30, a conferência da ONU sobre o clima, em 2025?', ['Belém', 'Uberaba', 'Curitiba', 'Natal'], 0, 'A COP30 foi em Belém, no Pará, em novembro de 2025.'],
      ['O Pix, que passa dinheiro na hora pelo celular, foi criado por qual instituição?', ['Banco Central do Brasil', 'Uma loja de brinquedos', 'A NASA', 'A FIFA'], 0, 'O Banco Central lançou o Pix em novembro de 2020.'],
      ['Em 2027, a Copa do Mundo de Futebol Feminino vai acontecer em qual país?', ['Brasil', 'Japão', 'França', 'Canadá'], 0, 'A FIFA escolheu o Brasil como sede da Copa Feminina de 2027.'],
    ],
    2: [
      ['A Copa do Mundo de futebol masculino de 2026 aconteceu em quais países?', ['Brasil e Argentina', 'Estados Unidos, Canadá e México', 'Japão e Coreia', 'Catar'], 1, 'Foi a primeira Copa com três países-sede.'],
      ['Que ginasta brasileira ganhou ouro no solo nas Olimpíadas de Paris 2024?', ['Daiane dos Santos', 'Rebeca Andrade', 'Flávia Saraiva', 'Jade Barbosa'], 1, 'Rebeca Andrade venceu a final do solo em Paris.'],
      ['Desde 2024, o dia 20 de novembro é:', ['feriado nacional da Consciência Negra', 'Dia das Crianças', 'Dia da Independência', 'Dia do Saci'], 0, 'Uma lei de 2023 tornou o Dia da Consciência Negra feriado nacional a partir de 2024.'],
    ],
    3: [
      ['Qual cidade vai receber os Jogos Olímpicos de Verão de 2028?', ['Paris', 'Los Angeles', 'Brisbane', 'Rio de Janeiro'], 1, 'Los Angeles, nos Estados Unidos, recebe os Jogos de 2028.'],
      ['Qual papa foi eleito em maio de 2025?', ['Francisco', 'Bento XVI', 'Leão XIV', 'João Paulo III'], 2, 'O cardeal Robert Prevost foi eleito e escolheu o nome Leão XIV.'],
      ['Os Jogos Olímpicos de Inverno de 2026 foram em:', ['Milão e Cortina d\'Ampezzo (Itália)', 'Pequim (China)', 'Sochi (Rússia)', 'Oslo (Noruega)'], 0, 'Foram em fevereiro de 2026, no norte da Itália.'],
    ],
  },
  anime: {
    1: [
      ['De que tipo é o Pikachu, em Pokémon?', ['Fogo', 'Água', 'Elétrico', 'Planta'], 2, 'Pikachu é um Pokémon do tipo Elétrico.'],
      ['Na Turma da Mônica, qual é o nome do coelhinho azul da Mônica?', ['Floquinho', 'Sansão', 'Mingau', 'Bidu'], 1, 'Sansão é o coelho de pelúcia da Mônica. Floquinho é do Cebolinha.'],
      ['Quem criou a Turma da Mônica?', ['Ziraldo', 'Mauricio de Sousa', 'Monteiro Lobato', 'Walt Disney'], 1, 'Mauricio de Sousa criou a turma nos anos 1960.'],
      ['Qual é o nome do irmão do Mario, que usa roupa verde?', ['Wario', 'Luigi', 'Yoshi', 'Toad'], 1, 'Luigi é o irmão do Mario.'],
      ['Em "Frozen", qual é o nome da irmã da Elsa?', ['Anna', 'Moana', 'Rapunzel', 'Bela'], 0, 'Anna é a irmã mais nova da Elsa.'],
      ['Anime é o nome dado aos desenhos animados de qual país?', ['Estados Unidos', 'Japão', 'Brasil', 'França'], 1, 'Anime é a animação japonesa.'],
    ],
    2: [
      ['Em Naruto, qual é o grande sonho do Naruto?', ['Ser Hokage', 'Ser pirata', 'Ser Pokémon', 'Ser professor'], 0, 'Ele quer ser Hokage, o líder da Vila da Folha.'],
      ['Qual é o golpe mais famoso do Goku, em Dragon Ball?', ['Rasengan', 'Kamehameha', 'Hadouken', 'Gomu Gomu'], 1, 'O Kamehameha é a onda de energia clássica do Goku.'],
      ['Em One Piece, o Luffy quer se tornar:', ['Rei dos Piratas', 'Hokage', 'Mestre Pokémon', 'Caçador de tesouros espaciais'], 0, 'Luffy, o "Chapéu de Palha", quer ser o Rei dos Piratas.'],
      ['Qual estúdio japonês fez "Meu Amigo Totoro" e "A Viagem de Chihiro"?', ['Estúdio Ghibli', 'Pixar', 'DreamWorks', 'Toei'], 0, 'O Estúdio Ghibli, do diretor Hayao Miyazaki.'],
      ['Como se chama a história em quadrinhos japonesa?', ['Gibi', 'Mangá', 'Cosplay', 'Emoji'], 1, 'Mangá é o quadrinho japonês, tradicionalmente lido da direita para a esquerda.'],
      ['No Minecraft, qual criatura verde explode quando chega perto?', ['Zumbi', 'Creeper', 'Enderman', 'Aldeão'], 1, 'O Creeper é famoso pelo "tsss… BUM".'],
    ],
    3: [
      ['Em "Demon Slayer (Kimetsu no Yaiba)", qual é o nome da irmã do Tanjiro?', ['Nezuko', 'Mikasa', 'Sakura', 'Hinata'], 0, 'Nezuko vira um demônio e Tanjiro luta para curá-la.'],
      ['Em "My Hero Academia", qual herói passa seu poder para o Izuku Midoriya (Deku)?', ['Endeavor', 'All Might', 'Bakugo', 'Shoto'], 1, 'All Might passa o "One For All" para o Deku.'],
      ['Em "Spy x Family", qual é o poder secreto da Anya?', ['Voar', 'Ler mentes', 'Ficar invisível', 'Parar o tempo'], 1, 'Anya é telepata: lê a mente das pessoas.'],
      ['"Cosplay" é:', ['Um tipo de mangá', 'Fantasiar-se de um personagem', 'Um videogame', 'Uma comida japonesa'], 1, 'Vem de "costume play": se vestir como um personagem.'],
      ['Sonic, o ouriço azul, é um personagem de qual empresa de videogames?', ['Nintendo', 'SEGA', 'Sony', 'Microsoft'], 1, 'Sonic é o mascote da SEGA desde 1991.'],
      ['Na Turma da Mônica, que letra o Cebolinha troca pelo L?', ['S', 'R', 'M', 'T'], 1, 'Ele troca o R pelo L: diz "elado" em vez de "errado".'],
    ],
  },
  ingles: {
    1: [
      ['Como se diz "gato" em inglês?', ['dog', 'cat', 'bird', 'fish'], 1, 'Cat = gato. Dog = cachorro.'],
      ['"Red" é qual cor?', ['Azul', 'Verde', 'Vermelho', 'Amarelo'], 2, 'Red = vermelho.'],
      ['Como se diz "olá" em inglês?', ['Bye', 'Hello', 'Thanks', 'Please'], 1, 'Hello = olá. Bye = tchau.'],
      ['"Three" é qual número?', ['2', '3', '4', '13'], 1, 'One, two, three: three = 3.'],
      ['Como se diz "maçã" em inglês?', ['apple', 'banana', 'orange', 'grape'], 0, 'Apple = maçã.'],
      ['"Thank you" quer dizer:', ['Por favor', 'Desculpa', 'Obrigado(a)', 'Bom dia'], 2, 'Thank you = obrigado(a).'],
    ],
    2: [
      ['Qual é o dia da semana "Monday"?', ['Domingo', 'Segunda-feira', 'Sexta-feira', 'Sábado'], 1, 'Monday = segunda-feira.'],
      ['Complete: "I ___ ten years old."', ['is', 'are', 'am', 'be'], 2, 'Com "I" usamos "am": I am ten years old.'],
      ['"Library" quer dizer:', ['Livraria', 'Biblioteca', 'Laboratório', 'Liberdade'], 1, 'Cuidado: library = biblioteca. Livraria é "bookstore".'],
      ['Como se pergunta "Qual é o seu nome?"', ['How old are you?', 'What is your name?', 'Where are you?', 'What time is it?'], 1, 'What is your name? = Qual é o seu nome?'],
      ['O plural de "child" (criança) é:', ['childs', 'children', 'childes', 'childrens'], 1, 'Child é irregular: children.'],
      ['"Kitchen" é qual parte da casa?', ['Quarto', 'Banheiro', 'Cozinha', 'Sala'], 2, 'Kitchen = cozinha.'],
    ],
    3: [
      ['Qual é o passado de "go"?', ['goed', 'gone', 'went', 'going'], 2, 'Go é irregular: go → went → gone.'],
      ['"Pretend" quer dizer:', ['Pretender', 'Fingir', 'Prender', 'Prever'], 1, 'Falso amigo! Pretend = fingir. "Pretender" é "intend".'],
      ['Complete: "She ___ to school every day."', ['go', 'goes', 'going', 'gone'], 1, 'Com he/she/it no presente, o verbo ganha -s/-es: she goes.'],
      ['"Parents" quer dizer:', ['Parentes', 'Pais (mãe e pai)', 'Parceiros', 'Primos'], 1, 'Falso amigo! Parents = pais. Parentes = relatives.'],
      ['Qual é o comparativo correto de "big"?', ['more big', 'biger', 'bigger', 'most big'], 2, 'Big → bigger (dobra o G).'],
      ['"Push" escrito numa porta significa:', ['Puxe', 'Empurre', 'Feche', 'Abra'], 1, 'Push = empurre. Pull = puxe.'],
    ],
  },
  espanhol: {
    1: [
      ['Como se diz "olá" em espanhol?', ['Hola', 'Adiós', 'Gracias', 'Hello'], 0, 'Hola = olá. Adiós = tchau.'],
      ['"Perro" em espanhol quer dizer:', ['Gato', 'Cachorro', 'Pássaro', 'Peixe'], 1, 'Perro = cachorro.'],
      ['"Gracias" quer dizer:', ['Desculpa', 'Obrigado(a)', 'Por favor', 'Bom dia'], 1, 'Gracias = obrigado(a).'],
      ['"Rojo" é qual cor?', ['Roxo', 'Vermelho', 'Rosa', 'Laranja'], 1, 'Cuidado: rojo = vermelho. Roxo é "morado".'],
      ['Como se diz "um, dois, três" em espanhol?', ['uno, dos, tres', 'one, two, three', 'un, deux, trois', 'ichi, ni, san'], 0, 'Uno, dos, tres.'],
      ['"Buenos días" quer dizer:', ['Boa noite', 'Bom dia', 'Boa tarde', 'Até logo'], 1, 'Buenos días = bom dia.'],
    ],
    2: [
      ['"Ventana" quer dizer:', ['Ventilador', 'Janela', 'Vento', 'Venda'], 1, 'Ventana = janela.'],
      ['"Cumpleaños" quer dizer:', ['Aniversário', 'Comprimento', 'Cumprimento', 'Ano novo'], 0, 'Feliz cumpleaños = feliz aniversário.'],
      ['"Amarillo" é qual cor?', ['Azul', 'Amarelo', 'Marrom', 'Verde'], 1, 'Amarillo = amarelo.'],
      ['Como se diz "Eu me chamo Ana" em espanhol?', ['Me llamo Ana', 'Yo soy llamada', 'Mi nombre llamo Ana', 'Llamo me Ana'], 0, 'Me llamo Ana = eu me chamo Ana.'],
      ['"Pelo" em espanhol quer dizer:', ['Pena', 'Cabelo', 'Pele', 'Pé'], 1, 'Falso amigo: pelo = cabelo.'],
      ['"Cena" em espanhol é:', ['Cena de filme', 'Jantar', 'Cenoura', 'Palco'], 1, 'Falso amigo: cena = jantar.'],
    ],
    3: [
      ['"Exquisito" em espanhol quer dizer:', ['Esquisito', 'Delicioso', 'Estranho', 'Exagerado'], 1, 'Falso amigo! Exquisito = delicioso, muito bom.'],
      ['"Oficina" em espanhol é:', ['Oficina mecânica', 'Escritório', 'Fábrica', 'Loja'], 1, 'Falso amigo: oficina = escritório. Oficina mecânica é "taller".'],
      ['"Borrar" em espanhol quer dizer:', ['Borrar a tinta', 'Apagar', 'Bordar', 'Molhar'], 1, 'Borrar = apagar. Borracha é "goma".'],
      ['Qual é o artigo correto: "___ leche está fría"?', ['El', 'La', 'Lo', 'Los'], 1, 'Em espanhol "leche" é feminino: la leche. Em português o leite é masculino!'],
      ['"Zurdo" quer dizer:', ['Surdo', 'Canhoto', 'Sujo', 'Zangado'], 1, 'Zurdo = canhoto. Surdo é "sordo".'],
      ['"Rato" em espanhol quer dizer:', ['Rato (animal)', 'Um momento, um tempinho', 'Rasgo', 'Raio'], 1, 'Falso amigo: "un rato" = um tempinho. O animal é "ratón".'],
    ],
  },
};

/** Lista plana do banco inicial, com ids estáveis. */
export function bancoInicial() {
  const out = [];
  for (const [materia, niveis] of Object.entries(B)) {
    for (const [nivel, linhas] of Object.entries(niveis)) {
      linhas.forEach(([enunciado, opcoes, correta, explicacao], i) => {
        out.push({ id: `${materia}.${nivel}.${String(i + 1).padStart(2, '0')}`, materia, nivel: Number(nivel), enunciado, opcoes, correta, explicacao,
          fonte: materia === 'atualidades' ? 'Conferido em 25/11/2026 (fontes oficiais).' : '' });
      });
    }
  }
  return out;
}

// ---------- Banco de 1600 perguntas enviado pela Mary (30/11/2026) ----------
// Arquivo original, sem alteração: conteudo/criancas/banco-1600-perguntas.json (200 por matéria: ciências, matemática,
// história, geografia, inglês, português, espanhol e atualidades). Fácil = 6 a 8 anos, médio = 9 a 11, difícil = 12 a 14.
// Ao carregar, só dois acertos de texto: o número "(Questão N)" que sobrou nas de ortografia e o artigo antes do país
// em "Qual é a capital de …?". O id de cada pergunta é "arq." + o id do arquivo (ex.: arq.CIE-001).
const NIVEL_DO_ARQUIVO = { facil: 1, medio: 2, dificil: 3 };
const PREP_PAIS = {
  do: ['Brasil', 'Chile', 'Uruguai', 'Paraguai', 'Peru', 'Equador', 'Suriname', 'Reino Unido', 'Canadá', 'México', 'Panamá', 'Japão', 'Vietnã', 'Nepal', 'Paquistão', 'Egito', 'Marrocos', 'Quênia', 'Senegal'],
  dos: ['Estados Unidos'], das: ['Filipinas'], de: ['Portugal', 'Cuba', 'Angola', 'Moçambique', 'Fiji', 'Gana'],
};
function preposicaoDoPais(pais) {
  for (const [p, lista] of Object.entries(PREP_PAIS)) if (lista.includes(pais)) return p;
  return 'da'; // os outros países da lista do arquivo são femininos (da Argentina, da França, da Índia…)
}
export function acertarTexto(enunciado) {
  let t = String(enunciado || '').trim();
  if (/^Qual alternativa apresenta a grafia correta\?\s*\(Quest[aã]o \d+\)$/i.test(t)) return 'Qual destas palavras está escrita corretamente?';
  t = t.replace(/\s*\(Quest[aã]o \d+\)\s*$/i, '');
  const cap = /^Qual é a capital de (.+)\?$/.exec(t);
  if (cap) t = `Qual é a capital ${preposicaoDoPais(cap[1])} ${cap[1]}?`;
  return t;
}
export const ARQUIVO_BANCO = 'banco-1600-perguntas.json';
export function bancoArquivo(pasta) {
  let lista;
  try { lista = JSON.parse(fs.readFileSync(path.join(pasta, ARQUIVO_BANCO), 'utf8')); } catch { return []; }
  const ids = new Set(MATERIAS.map(m => m.id));
  return (Array.isArray(lista) ? lista : []).filter(x => ids.has(x.disciplina) && Array.isArray(x.alternativas) && x.alternativas[x.indice_correto] === x.resposta_correta)
    .map(x => ({ id: 'arq.' + x.id, materia: x.disciplina, nivel: NIVEL_DO_ARQUIVO[x.dificuldade] || 2, enunciado: acertarTexto(x.pergunta), opcoes: x.alternativas.map(String), correta: Number(x.indice_correto),
      explicacao: `Resposta: ${x.resposta_correta}.`, fonte: x.disciplina === 'atualidades' ? 'Banco enviado pela Mary (30/11/2026).' : '' }));
}

// Quiz para 11 a 14 anos (enviado pela Mary em 01/12/2026), arquivo original sem alteração:
// conteudo/criancas/quiz_1600_11_a_16.json. Todas entram no nível 3 (11 a 14 anos); ficam de fora as marcadas
// só para 15 e 16 anos (idade_min 15). O id de cada pergunta é "arq2." + o id do arquivo (ex.: arq2.MAT-A001).
export const ARQUIVO_QUIZ_11_14 = 'quiz_1600_11_a_16.json';
export function quiz11a14(pasta) {
  let lista;
  try { lista = JSON.parse(fs.readFileSync(path.join(pasta, ARQUIVO_QUIZ_11_14), 'utf8')); } catch { return []; }
  const ids = new Set(MATERIAS.map(m => m.id));
  return (Array.isArray(lista) ? lista : []).filter(x => ids.has(x.disciplina) && Number(x.idade_min || 11) <= 14 && Array.isArray(x.alternativas) && x.alternativas[x.indice_correto] === x.resposta_correta)
    .map(x => ({ id: 'arq2.' + x.id, materia: x.disciplina, nivel: 3, enunciado: acertarTexto(x.pergunta), opcoes: x.alternativas.map(String), correta: Number(x.indice_correto),
      explicacao: `Resposta: ${x.resposta_correta}.`, fonte: x.disciplina === 'atualidades' ? 'Quiz 11 a 14 anos enviado pela Mary (01/12/2026).' : '' }));
}
