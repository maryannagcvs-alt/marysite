// Conteúdo inicial editável no painel. As imagens e coordenadas são dados, não lógica.
// Trajetos revisados em 25/11/2026 (tarde): só por ruas e calçadas, da praça até a porta de cada prédio.
export const CITY_ROUTES = {
  prefeitura:[[50,79],[40,80],[30,81],[22,81],[16,79],[15,76]],
  boutique:[[50,79],[60,80],[65,73],[67,63],[67,56],[70,52],[73,50],[75,48]],
  cafeteria:[[50,79],[40,80],[36,72],[35,63],[38,54],[44,49],[49,46],[49,43]],
  mercado:[[50,79],[40,80],[36,72],[35,63],[32,58],[29,52],[27,49]],
  banco:[[50,79],[60,80],[65,73],[67,63],[67,56],[70,52],[74,51],[77,49],[78,42],[80,36],[84,32]],
  estudio:[[50,79],[60,80],[65,73],[67,63],[63,52],[61.5,46],[61.5,38],[61.5,31],[62,26]],
  lanhouse:[[50,79],[60,80],[65,73],[67,63],[67,56],[70,52],[74,51],[77,49],[80,48],[83,48]],
  fabrica:[[50,79],[40,80],[36,72],[35,63],[38,54],[38,46],[37,38],[39,32],[41,29]],
  investigacao:[[50,79],[40,80],[36,72],[35,63],[32,58],[29,52],[23,47],[17,45],[14,42]],
  sede:[[50,79],[60,80],[68,82],[74,84],[78,84]]
};
export const CITY_BUILDINGS = [
  { id:'prefeitura', name:'Prefeitura', subtitle:'Registro empresarial', guide:'Nena · atendimento', services:[0,1,2,3,4], x:8, y:55, w:18, h:28, entrance:[15,76], interior:'prefeitura.webp' },
  { id:'boutique', name:'Boutique', subtitle:'Identidade da marca', guide:'Consultora de Marca', services:[0,1,2,3], x:62, y:27, w:17, h:25, entrance:[75,48], interior:'boutique.webp' },
  { id:'cafeteria', name:'Cafeteria', subtitle:'Público-alvo', guide:'Consultora de Público', services:[0,1,2,3], x:41, y:23, w:17, h:24, entrance:[49,43], interior:'cafeteria.webp' },
  { id:'mercado', name:'Mercado', subtitle:'Produtos e serviços', guide:'Consultor de Produtos', services:[0,1,2,3,4], x:21, y:24, w:17, h:28, entrance:[27,49], interior:'mercado.webp' },
  { id:'banco', name:'Banco', subtitle:'Estratégia comercial', guide:'Consultora de Estratégia', services:[0,1,2,3,4], x:79, y:8, w:20, h:28, entrance:[84,32], interior:'banco.webp' },
  { id:'estudio', name:'Estúdio de TV', subtitle:'Social media', guide:'Diretora de Conteúdo', services:[0,2], x:57, y:8, w:20, h:22, entrance:[62,26], interior:'estudio.webp' },
  { id:'lanhouse', name:'Lan House', subtitle:'Sites e lojas virtuais', guide:'Especialista Web', services:[3], x:82, y:32, w:18, h:22, entrance:[83,48], interior:'lanhouse.webp' },
  { id:'fabrica', name:'Fábrica', subtitle:'Sistemas e automações', guide:'Especialista de Processos', services:[4], x:27, y:8, w:20, h:25, entrance:[41,29], interior:'fabrica.webp' },
  { id:'investigacao', name:'Delegacia', subtitle:'Investigação de mercado', guide:'Investigadora de Mercado', services:[0,1,2,3], x:1, y:23, w:18, h:24, entrance:[14,42], interior:'investigacao.webp' },
  { id:'sede', name:'Agência da MA RY', subtitle:'Conclusão e validação', guide:'Mary', services:[0,1,2,3,4], x:72, y:51, w:27, h:34, entrance:[78,84], interior:'sede.webp' },
];

const all = [0,1,2,3,4];
const Q = (building, rows, services=all) => rows.map((row,position) => {
  const [prompt,type='short',required=true,options=null,condition=null] = row;
  return { id:building+'-'+String(position+1).padStart(2,'0'), building, position,
    prompt, type, required, options, condition, services };
});
export const CITY_QUESTIONS = [
  ...Q('prefeitura', [
    ['Qual é o nome comercial da sua empresa?'],['Qual é a razão social?','short',false],
    ['Em qual segmento ela atua?'],['Onde a empresa está localizada?'],
    ['Conte a história da empresa.','long'],['Há quanto tempo atua no mercado?'],
    ['Quem são os responsáveis e quais são suas funções?','list'],
    ['Como a empresa está estruturada?','long',false],['Qual é o horário de funcionamento?'],
    ['Em quais regiões atende?','list'],['Qual é o modelo de negócio?','single',true,['Loja física','Atendimento presencial','Serviços online','Comércio eletrônico','Modelo misto']],
    ['Quais são os canais oficiais de contato?','list']
  ]),
  ...Q('boutique', [
    ['Como você quer que sua marca seja percebida?','multi',true,['Profissional','Acolhedora','Moderna','Criativa','Sofisticada','Divertida','Confiável','Ousada']],
    ['Qual posicionamento deseja construir?','long'],['Quais valores guiam a marca?','list'],
    ['Como a marca deve falar com as pessoas?','single',true,['Formal','Próxima','Bem-humorada','Didática','Direta']],
    ['Você já possui identidade visual?','single',true,['Sim','Parcialmente','Não']],
    ['Quais cores combinam com a marca?','list'],['Há fontes ou tipografias preferidas?','short',false],
    ['Envie links de referências estéticas que você ama.','list',false],
    ['Quais estilos você não quer usar?','long'],['Que sensações a marca deve transmitir?','list']
  ]),
  ...Q('cafeteria', [
    ['Quem compra hoje e quem você deseja atrair?','long'],
    ['Qual é a faixa etária principal?','single',false,['Até 24 anos','25 a 34 anos','35 a 44 anos','45 a 59 anos','60 anos ou mais','Variada']],
    ['Onde esse público está?','list'],['Quais hábitos ou interesses ele tem?','list'],
    ['Como costuma comprar?','long'],['Qual é a maior dor desse cliente?','long'],
    ['De que ele precisa e o que deseja?','long'],['Que objeções aparecem antes da compra?','list'],
    ['O que o motiva a escolher sua empresa?','long'],
    ['Por quais canais ele descobre seu negócio?','multi',false,['Indicação','Instagram','Busca na internet','Loja física','Anúncios','Outros']],
    ['Como a decisão de compra acontece?','long'],
    ['Essas informações foram observadas ou são hipóteses?','single',true,['Observadas em clientes reais','Pesquisa ou dados','Hipóteses a validar']]
  ]),
  ...Q('mercado', [
    ['Sua empresa oferece o quê?','multi',true,['Produtos','Serviços','Produtos e serviços']],
    ['Liste os produtos ou serviços principais.','list'],
    ['Como as ofertas são organizadas em categorias?','list',false],
    ['Quais preços ou faixas podem ser divulgados?','long',false],
    ['O que vende mais hoje?','short'],['Qual oferta é estratégica agora?','short'],
    ['Quais são seus diferenciais?','long'],['Há sazonalidade?','long',false],
    ['Quais promoções ou condições especiais existem?','long',false],
    ['Qual é a capacidade atual de atendimento ou estoque?','long'],
    ['Quais formas de pagamento são aceitas?','multi',false,['Pix','Cartão','Boleto','Dinheiro','Transferência','Outro']],
    ['Como funciona o processo de venda, do primeiro contato até a entrega?','long'],
    ['Anexe um catálogo ou apresentação de produtos, se houver.','file',false]
  ]),
  ...Q('banco', [
    ['Qual é a principal meta comercial?','long'],
    ['Deseja informar o faturamento atual?','single',true,['Sim','Prefiro não informar']],
    ['Qual é o faturamento atual?','money',false,null,{question:'banco-02',equals:'Sim'}],
    ['Deseja informar o faturamento desejado?','single',true,['Sim','Prefiro não informar']],
    ['Qual é o faturamento desejado?','money',false,null,{question:'banco-04',equals:'Sim'}],
    ['Qual é o ticket médio?','money',false],['Qual orçamento está disponível para este projeto?','money',false],
    ['Que investimentos já estão planejados?','long',false],
    ['Qual crescimento espera alcançar?','long'],['Quais são as prioridades?','ranking',true,['Vendas','Reconhecimento','Retenção','Eficiência','Expansão']],
    ['Como saberemos que o projeto deu certo?','long'],['Qual é o prazo para alcançar esse resultado?','date',false]
  ]),
  ...Q('estudio', [
    ['Quais redes sociais usa hoje?','multi',true,['Instagram','TikTok','Facebook','LinkedIn','YouTube','Pinterest','Outras']],
    ['Quais são os perfis oficiais?','list'],['Qual é o objetivo da comunicação?','long'],
    ['Quais campanhas já fez e como foram os resultados?','long',false],
    ['Com que frequência publica?','short'],['Quais formatos deseja explorar?','multi',true,['Reels','Stories','Carrosséis','Fotos','Lives','Vídeos longos']],
    ['Quem está disponível para gravar?','long'],['Que imagens e vídeos já existem?','long'],
    ['Há restrições de exposição de pessoas ou espaços?','long'],
    ['Que conteúdos deseja publicar?','list'],['Que conteúdos são proibidos?','list'],
    ['Quais datas comerciais são importantes?','list'],['Quais temas têm prioridade?','ranking',false],
    ['Quem aprova cada conteúdo e em quanto tempo?','long'],
    ['Quais métricas ou resultados anteriores estão disponíveis?','long',false],
    ['Quais dificuldades enfrenta hoje nas redes?','long'],
    ['Quantos novos contatos a equipe consegue atender?','short']
  ],[0,2]),
  ...Q('lanhouse', [
    ['Qual é o objetivo principal do site?','long'],['Quem vai usar o site?','long'],
    ['Já possui domínio? Qual?','short',false],['Como está a hospedagem hoje?','long',false],
    ['Quais páginas são necessárias?','list'],
    ['Que funcionalidades precisa?','features',true,['Catálogo','Loja','Agendamento','Formulário','Blog','Área do cliente','Busca','Chat','Integrações']],
    ['Haverá catálogo de produtos?','single',true,['Sim','Não','Ainda não sei']],
    ['Quais pagamentos devem funcionar no site?','multi',false,['Pix','Cartão','Boleto','Outro'],{question:'lanhouse-07',equals:'Sim'}],
    ['Como devem funcionar agendamentos?','long',false],
    ['Quais sistemas precisam ser integrados?','list',false],
    ['Haverá áreas restritas e para quem?','long',false],
    ['Envie links de referências visuais.','list',false],
    ['O conteúdo institucional já está pronto?','single',true,['Sim','Parcialmente','Não']],
    ['Há requisitos específicos de acessibilidade?','long',false],
    ['Quem cuidará da manutenção?','short'],['Descreva a jornada principal do visitante.','long']
  ],[3]),
  ...Q('fabrica', [
    ['Quais processos são feitos manualmente?','list'],
    ['Quais tarefas se repetem com frequência?','list'],
    ['Que sistemas a empresa já utiliza?','list'],
    ['Onde há mais demora, erro ou retrabalho?','long'],
    ['Quais departamentos participam do fluxo?','list'],
    ['Como funciona o atendimento de ponta a ponta?','long'],
    ['Quais são os gargalos?','list'],
    ['Quais integrações são necessárias?','list',false],
    ['Que regras de negócio o sistema deve respeitar?','long'],
    ['Quem pode ver, criar, editar e aprovar dados?','long'],
    ['Quais automações deseja?','list'],
    ['Quais relatórios precisa consultar?','list'],
    ['Quais dados existentes deverão ser migrados?','long',false],
    ['Em que formato estão os dados para importação?','short',false]
  ],[4]),
  ...Q('investigacao', [
    ['Quem são os concorrentes diretos?','list'],
    ['Quais concorrentes indiretos você observa?','list',false],
    ['Quais empresas admira e por quê?','list'],
    ['Quais referências de mercado são úteis?','list',false],
    ['Como percebe seus diferenciais?','long'],
    ['Quais são seus pontos fortes?','list'],
    ['Quais pontos fracos precisam de atenção?','list'],
    ['Que oportunidades você vê no mercado?','long'],
    ['Que ameaças podem afetar o negócio?','long',false]
  ],[0,1,2,3]),
  ...Q('sede', [
    ['Há algo importante que ainda não foi perguntado?','long',false],
    ['Que informações ainda aguardam confirmação?','list',false],
    ['Você revisou as respostas e autoriza o envio para análise estratégica?','single',true,['Sim, revisei e autorizo','Ainda preciso revisar']],
    ['Anexe documentos adicionais para análise, se houver.','file',false]
  ])
];
