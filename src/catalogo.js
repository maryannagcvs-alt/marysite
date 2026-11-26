// Estrutura do arquivo do cliente (11 pastas) e catálogo de documentos por serviço.
// Os documentos do catálogo NÃO são criados vazios: viram pendências até existirem de verdade.

export const PASTAS = [
  { id: '01', nome: 'Cadastro e informações', desc: 'Dados do cliente e da empresa' },
  { id: '02', nome: 'Contratos e documentos', desc: 'Propostas, contratos e aditivos' },
  { id: '03', nome: 'Briefings', desc: 'Informações, objetivos e referências' },
  { id: '04', nome: 'Estratégia e planejamento', desc: 'Diagnóstico, plano e cronograma' },
  { id: '05', nome: 'Identidade e materiais da marca', desc: 'Logos, fontes, fotos e arquivos de marca' },
  { id: '06', nome: 'Conteúdos e campanhas', desc: 'Peças, roteiros, vídeos e legendas' },
  { id: '07', nome: 'Aprovações e revisões', desc: 'Versões, feedbacks e decisões' },
  { id: '08', nome: 'Relatórios e resultados', desc: 'Indicadores e análises' },
  { id: '09', nome: 'Financeiro e pagamentos', desc: 'Faturas, recibos e comprovantes' },
  { id: '10', nome: 'Atendimento e solicitações', desc: 'Conversas com a Nany e chamados' },
  { id: '11', nome: 'Entregas finais', desc: 'Materiais concluídos e disponibilizados' },
];
export const PASTA_IDS = PASTAS.map(p => p.id);

// Situação de cada documento/versão.
export const ESTADOS = { em_elaboracao: 'Em elaboração', em_revisao: 'Em revisão', aguardando_assinatura: 'Aguardando assinatura', assinado_cliente: 'Assinado pelo cliente', assinado: 'Assinado pelas partes', aprovado: 'Aprovado', final: 'Final' };

// Serviços dos projetos (índices usados em projects.services) → chave do catálogo.
export const SERVICO_POR_INDICE = { 0: 'social_media', 1: 'design', 2: 'campanhas', 3: 'sites', 4: 'sites' };
export const SERVICOS = { social_media: 'Social Media', design: 'Design e Branding', sites: 'Sites e Softwares', campanhas: 'Campanhas e Publicidade' };

// quem: 'cliente' (o cliente envia/preenche) ou 'mary' (a MA RY produz). quando: 'sempre' ou 'se_contratado'.
const doc = (chave, nome, pasta, quem, quando = 'sempre') => ({ chave, nome, pasta, quem, quando });

export const ESSENCIAIS = [
  doc('ficha', 'Ficha cadastral', '01', 'cliente'),
  doc('proposta', 'Proposta comercial aprovada', '02', 'mary'),
  doc('contrato', 'Contrato de prestação de serviços', '02', 'mary'),
  doc('briefing', 'Briefing inicial', '03', 'cliente'),
  doc('escopo', 'Escopo contratado', '02', 'mary'),
  doc('cronograma', 'Cronograma de entregas', '04', 'mary'),
  doc('encerramento', 'Termo de encerramento ou conclusão', '02', 'mary', 'no_encerramento'),
];

export const POR_SERVICO = {
  social_media: [
    doc('diagnostico_digital', 'Diagnóstico de presença digital', '04', 'mary'),
    doc('briefing_redes', 'Briefing de redes sociais', '03', 'cliente'),
    doc('guia_linguagem', 'Guia de linguagem e identidade', '04', 'mary'),
    doc('estrategia_editorial', 'Estratégia editorial', '04', 'mary'),
    doc('calendario', 'Calendário de conteúdo', '04', 'mary'),
    doc('materiais_marca', 'Logo e materiais da marca', '05', 'cliente'),
    doc('relatorio', 'Relatórios periódicos', '08', 'mary', 'se_contratado'),
    doc('acessos', 'Registro de permissões e acessos', 'acessos', 'cliente'),
  ],
  design: [
    doc('briefing_identidade', 'Briefing de identidade visual', '03', 'cliente'),
    doc('referencias', 'Pesquisa e referências autorizadas', '04', 'mary'),
    doc('conceitos', 'Conceitos e apresentações', '06', 'mary'),
    doc('manual_marca', 'Manual de marca', '11', 'mary', 'se_contratado'),
    doc('arquivos_finais', 'Logotipos, paleta, tipografia e arquivos finais', '11', 'mary'),
    doc('cessao_direitos', 'Termo de uso ou cessão de direitos', '02', 'mary', 'se_contratado'),
  ],
  sites: [
    doc('briefing_funcional', 'Briefing funcional', '03', 'cliente'),
    doc('requisitos', 'Requisitos e escopo', '04', 'mary'),
    doc('proposta_tecnica', 'Proposta técnica', '02', 'mary'),
    doc('prototipos', 'Protótipos', '06', 'mary'),
    doc('homologacao', 'Registros de testes e homologação', '07', 'mary'),
    doc('documentacao_uso', 'Documentação de utilização', '11', 'mary'),
    doc('integracoes', 'Documentação das integrações contratadas', '11', 'mary', 'se_contratado'),
    doc('aceite', 'Registro de entrega e aceite', '11', 'mary'),
    doc('suporte', 'Condições de suporte e manutenção', '02', 'mary'),
    doc('titularidade', 'Titularidade e transferência de ativos', '02', 'mary', 'se_contratado'),
  ],
  campanhas: [
    doc('briefing_campanha', 'Briefing de campanha', '03', 'cliente'),
    doc('objetivos_publico', 'Objetivos e público', '04', 'mary'),
    doc('conceito', 'Conceito criativo', '06', 'mary'),
    doc('plano_comunicacao', 'Plano de comunicação', '04', 'mary'),
    doc('orcamento_campanha', 'Orçamento aprovado', '02', 'mary'),
    doc('autorizacoes', 'Autorizações necessárias', '02', 'cliente'),
    doc('relatorio_campanha', 'Relatório de desempenho', '08', 'mary', 'se_contratado'),
  ],
};

/** Lista de documentos esperados para um cliente, conforme os serviços contratados. */
export function esperados(servicosIdx = []) {
  const chaves = [...new Set(servicosIdx.map(i => SERVICO_POR_INDICE[i]).filter(Boolean))];
  return [
    ...ESSENCIAIS.map(d => ({ ...d, servico: 'essencial' })),
    ...chaves.flatMap(s => POR_SERVICO[s].map(d => ({ ...d, servico: s }))),
  ];
}

// Documentos internos (nunca aparecem para o cliente) e quem pode ver.
export const INTERNOS = {
  diagnostico_comercial: { nome: 'Diagnóstico comercial interno', acesso: ['admin', 'nena', 'nana'] },
  negociacao: { nome: 'Lead score e análise de negociação', acesso: ['admin', 'nena'] },
  custos_margem: { nome: 'Custos internos e margem de lucro', acesso: ['admin', 'nana'] },
  precificacao: { nome: 'Estratégias de precificação e concessões', acesso: ['admin'] },
  anotacoes: { nome: 'Anotações internas de gestão', acesso: ['admin', 'nana'] },
  metodologia: { nome: 'Biblioteca interna de metodologias e processos', acesso: ['admin', 'nana', 'mary'] },
};

// Contas e Integrações: estados possíveis (sem senha, sem token em campo comum).
export const ACESSO_ESTADOS = { pendente: 'Pendente', aguardando_autorizacao: 'Aguardando autorização', conectado: 'Conectado', acesso_insuficiente: 'Acesso insuficiente', revogado: 'Revogado', nao_necessario: 'Não necessário neste contrato' };
export const PLATAFORMAS_SUGERIDAS = {
  social_media: [['Instagram / Meta Business Suite', 'Publicar e acompanhar resultados (convide a MA RY como parceira no Meta Business Suite)'], ['Canva', 'Editar peças no espaço da marca (convite de equipe)']],
  campanhas: [['Gerenciador de Anúncios da Meta', 'Criar e acompanhar campanhas (acesso de parceiro)'], ['Google Ads', 'Campanhas de busca (convite de acesso)']],
  sites: [['Domínio', 'Apontamentos de DNS (convite ou acesso delegado no registrador)'], ['Hospedagem', 'Publicação do site/sistema (usuário próprio para a MA RY)'], ['Google Analytics', 'Medição de acessos (convite de usuário)']],
  design: [],
};
