// Política de privacidade pública (/privacidade). Os dados da empresa vêm de "Dados da MA RY" na Central.
// Este texto descreve o que o sistema faz de fato; ao mudar o que é coletado, atualize aqui também.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ATUALIZADA_EM = '21/11/2026';

export function privacidadeHtml(empresa = {}, { retencaoDias = 180 } = {}) {
  const nome = empresa.nome ? esc(empresa.nome) : 'MA RY';
  const doc = empresa.documento ? ` (${empresa.tipo === 'pf' ? 'CPF' : 'CNPJ'} ${esc(empresa.documento)})` : '';
  const local = [empresa.cidade, empresa.uf].filter(Boolean).map(esc).join(' / ');
  const email = empresa.email ? `<a href="mailto:${esc(empresa.email)}">${esc(empresa.email)}</a>` : 'pelos canais oficiais da MA RY (formulário do site ou WhatsApp)';
  const faltando = !empresa.nome || !empresa.email
    ? '<p class="priv-aviso" role="note">Os dados de identificação da MA RY ainda estão sendo atualizados nesta página.</p>' : '';

  return `<article class="card privacidade">
  <p class="priv-topo">Atualizada em ${ATUALIZADA_EM}</p>
  <h1>Política de Privacidade</h1>
  <p class="priv-lead">A gente leva dado pessoal tão a sério quanto leva um bom briefing. 💗 Aqui está, sem juridiquês desnecessário, o que este site guarda, por que guarda, por quanto tempo e como você controla isso, de acordo com a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).</p>
  ${faltando}
  <nav class="priv-indice" aria-label="Nesta página"><a href="#quem">Quem cuida dos dados</a><a href="#quais">Quais dados</a><a href="#ia">Nena e Nany (IA)</a><a href="#compartilhamento">Com quem compartilhamos</a><a href="#tempo">Por quanto tempo</a><a href="#cookies">Cookies e navegador</a><a href="#seguranca">Segurança</a><a href="#direitos">Seus direitos</a></nav>

  <h2 id="quem">1. Quem cuida dos seus dados</h2>
  <p>A controladora dos dados é <strong>${nome}</strong>${doc}${local ? `, com sede em ${local}` : ''}. Para qualquer assunto sobre privacidade, fale com a gente em ${email}.</p>

  <h2 id="quais">2. Quais dados coletamos e para quê</h2>
  <div class="priv-tabela" role="table" aria-label="Dados coletados">
    <div role="row" class="priv-cab"><span role="columnheader">Situação</span><span role="columnheader">Dados</span><span role="columnheader">Para quê</span><span role="columnheader">Base legal</span></div>
    <div role="row"><span role="cell"><b>Scraps e recados</b></span><span role="cell">Nome que você escolher e a mensagem.</span><span role="cell">Publicar o recado no perfil depois da aprovação da Mary.</span><span role="cell">Consentimento</span></div>
    <div role="row"><span role="cell"><b>Pedido de contato ou orçamento</b> (formulário, comunidades ou Nena)</span><span role="cell">Nome, contato (WhatsApp ou e-mail), serviço de interesse e um resumo do que você precisa.</span><span role="cell">Responder você e preparar uma proposta.</span><span role="cell">Procedimentos preliminares a um contrato, a seu pedido</span></div>
    <div role="row"><span role="cell"><b>Reunião marcada</b></span><span role="cell">Nome, contato, data e horário.</span><span role="cell">Registrar a reunião na agenda da Mary.</span><span role="cell">Procedimentos preliminares a um contrato</span></div>
    <div role="row"><span role="cell"><b>Conta na Área do Cliente</b></span><span role="cell">Nome, e-mail e senha (guardada só em forma criptografada, que nem a MA RY consegue ler).</span><span role="cell">Dar acesso seguro ao seu projeto.</span><span role="cell">Execução de contrato</span></div>
    <div role="row"><span role="cell"><b>Conta de membro</b> (opcional, para quem quer guardar conquistas)</span><span role="cell">Nome que você escolher, e-mail e senha (guardada só em forma criptografada), além das conquistas, itens e missões que você destravar.</span><span role="cell">Guardar seu progresso no site e levá-lo para outros aparelhos. Você pode excluir a conta a qualquer momento em Minha conta, e tudo é apagado.</span><span role="cell">Consentimento</span></div>
    <div role="row"><span role="cell"><b>Ficha cadastral e contrato</b></span><span role="cell">Nome ou razão social, CPF ou CNPJ, representante legal, endereço, telefone e e-mails.</span><span role="cell">Preencher o contrato, emitir cobranças e cumprir obrigações fiscais.</span><span role="cell">Execução de contrato e obrigação legal</span></div>
    <div role="row"><span role="cell"><b>Projeto</b></span><span role="cell">Briefing, logos, fotos, textos, aprovações, pedidos de ajuste, mensagens e comprovantes que você enviar.</span><span role="cell">Fazer o trabalho contratado e manter o histórico do projeto.</span><span role="cell">Execução de contrato</span></div>
    <div role="row"><span role="cell"><b>Contas e Integrações</b></span><span role="cell">Nome da plataforma, usuário ou @, link público e a situação do acesso. <strong>Nunca pedimos nem guardamos senhas</strong>: o acesso é dado por convite ou permissão oficial da própria plataforma.</span><span role="cell">Organizar os acessos necessários ao serviço.</span><span role="cell">Execução de contrato</span></div>
    <div role="row"><span role="cell"><b>Segurança</b></span><span role="cell">Endereço IP, usado para limitar envios repetidos (nas conversas com a Nena guardamos só um código gerado a partir dele, que não revela o IP), e registros de ações importantes, como login e envio de documentos.</span><span role="cell">Evitar spam, abuso e acesso indevido.</span><span role="cell">Legítimo interesse e proteção do titular</span></div>
  </div>
  <p>Não vendemos dados, não usamos seus dados para publicidade de terceiros e não colocamos rastreadores de anúncios neste site.</p>

  <h2 id="ia">3. Nena e Nany: as assistentes de inteligência artificial</h2>
  <p>A <strong>Nena</strong> (no site) e a <strong>Nany</strong> (na Área do Cliente) são assistentes virtuais de IA, não pessoas. Elas avisam isso no começo de cada conversa e podem errar; quando o assunto precisa de decisão, passam a conversa para a Mary.</p>
  <ul>
    <li>Para responder, o texto da conversa é enviado ao serviço de IA da <strong>Anthropic</strong>, que fornece o modelo de linguagem. A chave de acesso fica só no nosso servidor.</li>
    <li>A Nena só conhece as informações públicas da MA RY. A Nany consulta apenas os dados do seu próprio projeto, por funções que conferem quem você é; ela não tem acesso aos dados de outros clientes.</li>
    <li>As conversas ficam guardadas por até <strong>${Number(retencaoDias)} dias</strong> para a Mary acompanhar o atendimento e depois são apagadas automaticamente.</li>
    <li>A Nena só registra seu contato quando você informa nome e contato e concorda em receber retorno.</li>
    <li>Não envie senhas, dados bancários ou documentos sensíveis pelo chat.</li>
  </ul>

  <h2 id="compartilhamento">4. Com quem compartilhamos</h2>
  <p>Só com quem é necessário para o site e o serviço funcionarem, e apenas o necessário:</p>
  <ul>
    <li><strong>Anthropic</strong>: processamento das conversas com a Nena e a Nany.</li>
    <li><strong>Google (Google Agenda)</strong>: quando uma reunião é marcada, nome, contato e horário vão para a agenda da Mary.</li>
    <li><strong>Provedor de hospedagem</strong>: onde o site e os arquivos ficam armazenados.</li>
    <li><strong>gov.br</strong>: a assinatura do contrato é feita por você no portal do governo; a MA RY recebe apenas o PDF assinado que você enviar.</li>
    <li><strong>Autoridades</strong>: somente quando a lei ou uma ordem judicial exigir.</li>
  </ul>
  <p>Alguns desses fornecedores podem processar dados fora do Brasil. Nesses casos, a transferência acontece para cumprir o serviço que você pediu e com fornecedores que adotam medidas de proteção compatíveis com a LGPD.</p>

  <h2 id="tempo">5. Por quanto tempo guardamos</h2>
  <ul>
    <li><strong>Conversas com a Nena e a Nany:</strong> até ${Number(retencaoDias)} dias.</li>
    <li><strong>Pedidos de contato que não viraram projeto:</strong> enquanto houver negociação, ou até você pedir a exclusão.</li>
    <li><strong>Contratos, cobranças e comprovantes:</strong> pelo prazo exigido pelas leis fiscais e civis.</li>
    <li><strong>Materiais e entregas do projeto:</strong> enquanto durar o contrato e depois pelo prazo combinado no contrato, para você poder baixar suas entregas.</li>
    <li><strong>Scraps e depoimentos:</strong> até você pedir para tirar do ar.</li>
  </ul>

  <h2 id="cookies">6. Cookies e dados no seu navegador</h2>
  <p>Usamos <strong>um único cookie</strong>, que só existe depois do login na Área do Cliente e serve para manter você conectado com segurança. Ele é apagado quando você sai.</p>
  <p>O mesmo cookie é usado quando você entra numa <strong>conta de membro</strong> (opcional). Sem conta, as conquistas, itens e missões ficam guardados só no seu navegador; ao criar uma conta ou entrar nela, esse progresso é levado para a sua conta.</p>
  <p>Algumas preferências ficam salvas só no seu próprio navegador e nunca são enviadas para nós: volume e estilo do Mini Player, recordes dos jogos e o seu bichinho virtual. Você pode apagar isso a qualquer momento limpando os dados do site no navegador. Na Área do Cliente, as personalizações do seu computador (papel de parede, cores, ícones) ficam salvas na sua conta para aparecerem em qualquer aparelho.</p>

  <h2 id="seguranca">7. Segurança</h2>
  <ul>
    <li>Senhas guardadas apenas de forma criptografada e bloqueio depois de várias tentativas erradas.</li>
    <li>Cada cliente vê somente os próprios projetos, documentos e conversas, inclusive em links diretos.</li>
    <li>Arquivos enviados são conferidos antes de serem aceitos.</li>
    <li>Chaves de acesso a serviços (IA, Google) ficam só no servidor e as credenciais da agenda são guardadas criptografadas.</li>
    <li>Limites de envio contra spam e registro das ações importantes.</li>
  </ul>
  <p>Nenhum sistema é 100% à prova de falhas. Se acontecer um incidente que possa afetar você, avisaremos você e a Autoridade Nacional de Proteção de Dados (ANPD), como manda a lei.</p>

  <h2 id="direitos">8. Seus direitos</h2>
  <p>Pela LGPD, você pode pedir a qualquer momento:</p>
  <ul class="priv-direitos">
    <li>confirmação de que tratamos seus dados e acesso a eles;</li>
    <li>correção de dados incompletos ou desatualizados (na Área do Cliente, boa parte você mesma atualiza na sua ficha);</li>
    <li>anonimização, bloqueio ou exclusão de dados desnecessários;</li>
    <li>portabilidade dos seus dados;</li>
    <li>exclusão dos dados tratados com base no seu consentimento, como scraps e recados;</li>
    <li>informação sobre com quem compartilhamos seus dados;</li>
    <li>revogação do consentimento;</li>
    <li>revisão de decisões tomadas só por meios automatizados (as assistentes de IA não tomam decisões sobre contratos, preços ou aprovações).</li>
  </ul>
  <p>Para exercer qualquer um deles, escreva para ${email}. Respondemos em até 15 dias. Alguns dados podem continuar guardados mesmo após o pedido quando a lei exigir, como contratos e notas fiscais. Se não ficar satisfeita com a resposta, você também pode procurar a ANPD.</p>

  <h2>9. Mudanças nesta política</h2>
  <p>Quando mudarmos algo importante, atualizaremos a data no topo desta página e avisaremos os clientes pela Área do Cliente.</p>
  <p class="priv-fim"><a href="/">← Voltar ao perfil da MA RY</a></p>
</article>`;
}
