---
{"slug": "agentes-ia", "nome": "Contrato de criação e operação de agentes de inteligência artificial", "categoria": "principal", "tipo": "A", "descricao": "Configuração de assistentes virtuais com IA (atendimento, triagem, apoio interno), com base de conhecimento, limites, custos de API, supervisão humana, possibilidade de erro, avisos aos usuários e dados.", "versao": "1.0", "anexos": ["anexo-escopo", "dpa", "credenciamento-acessos", "homologacao-software"], "operacao": ["valor", "dia_vencimento", "inicio", "prazo_meses"], "revisao_humana": ["Regras setoriais sobre uso de IA no atendimento (saúde, finanças, jurídico).", "Transferência internacional de dados aos provedores de modelo de IA (art. 33 da LGPD).", "Acompanhar a evolução da regulação brasileira de inteligência artificial e atualizar esta minuta."]}
---
# CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE CRIAÇÃO E OPERAÇÃO DE AGENTES DE INTELIGÊNCIA ARTIFICIAL

{{bloco:partes}}

## [necessaria] Objeto
- Este contrato tem por objeto a criação, a configuração e, se contratada, a operação assistida, pela CONTRATADA, de **agente(s) de inteligência artificial** para o(a) CONTRATANTE, com as funções, canais, limites e regras de encaminhamento descritos a seguir e no Anexo de Escopo, Prazos e Valores: {{contrato.escopo}}
- O agente funciona com **modelos de linguagem de terceiros** (provedor indicado no Anexo: {{contrato.provedor_ia}}), acessados por API, e com a base de conhecimento fornecida e validada pelo(a) CONTRATANTE.
- **Não estão incluídos**: {{contrato.nao_incluso|custos de uso dos modelos de IA (tokens, chamadas de API) e dos canais de mensagem; criação de conteúdo para a base de conhecimento além do previsto; atendimento humano; integrações não listadas}}.

## [necessaria] Natureza da tecnologia e possibilidade de erro
- **O(A) CONTRATANTE declara estar ciente de que sistemas de inteligência artificial podem produzir respostas incorretas, incompletas, desatualizadas ou inadequadas**, inclusive com aparência de segurança, mesmo quando bem configurados. A CONTRATADA empregará boas práticas de configuração, instruções, limites de assunto e testes para reduzir esses riscos, mas **não garante a exatidão de todas as respostas**.
- O agente **não deve** ser configurado para tomar decisões definitivas que produzam efeitos relevantes para pessoas (por exemplo, aprovação de crédito, diagnóstico, orientação jurídica, recusa de atendimento) sem revisão humana, nem para fornecer orientações que exijam profissional habilitado.
- O agente responderá somente sobre os assuntos e com as informações definidas no escopo e na base de conhecimento. Preços, prazos, condições e promessas comerciais só serão informados se constarem da base validada pelo(a) CONTRATANTE, que é responsável por mantê-la atualizada.

## [necessaria] Supervisão humana e encaminhamento
- O(A) CONTRATANTE manterá **pessoa responsável pela supervisão** do agente, que acompanhará as conversas por amostragem, receberá os encaminhamentos e corrigirá a base de conhecimento. As regras de encaminhamento para atendimento humano (assuntos sensíveis, reclamações, pedidos fora do escopo, pedidos expressos do usuário) constam do Anexo.
- Os usuários deverão ser informados, de forma clara, de que estão conversando com um assistente virtual, e terão meio de pedir atendimento humano nos horários do(a) CONTRATANTE.
- Respostas inadequadas identificadas serão comunicadas à CONTRATADA, que ajustará a configuração dentro do escopo ou da franquia de manutenção, quando contratada.

## [necessaria] Custos de API, limites e consumo
- **Os custos de uso dos modelos de IA e dos canais são variáveis**, cobrados pelos provedores conforme o volume de uso (por exemplo, por tokens, mensagens ou chamadas), e podem ser alterados pelos provedores. Salvo previsão diversa no Anexo, **esses custos são do(a) CONTRATANTE**, preferencialmente em conta própria junto ao provedor.
- Serão configurados **limites de consumo** (por conversa, por dia ou por mês) e avisos de gasto, conforme o Anexo, para evitar custos inesperados. Atingido o limite, o agente poderá ser pausado ou passar a encaminhar para atendimento humano, conforme a configuração escolhida.
- A CONTRATADA **nunca solicitará** que o(a) CONTRATANTE envie chaves de API por mensagem; as chaves serão cadastradas diretamente na ferramenta, pelo(a) CONTRATANTE ou em sessão acompanhada, e poderão ser revogadas por ele(a) a qualquer momento.

## [necessaria] Dados pessoais e confidencialidade nas conversas
- O(A) CONTRATANTE é o **controlador** dos dados pessoais tratados nas conversas do agente com seus clientes e usuários; a CONTRATADA e o provedor de IA atuam como operadores, nos termos do Acordo de Tratamento de Dados Pessoais. O(A) CONTRATANTE deve informar os titulares, em sua política de privacidade, sobre o uso de assistente virtual e sobre os provedores envolvidos, inclusive eventual transferência internacional.
- O agente será configurado para **não solicitar dados pessoais sensíveis** nem dados desnecessários, salvo finalidade definida e base legal adequada indicada pelo(a) CONTRATANTE. Senhas, números completos de cartão e documentos não devem ser solicitados.
- A CONTRATADA configurará, quando disponível, a opção do provedor de **não utilizar as conversas para treinamento** de modelos, e informará se essa opção não existir.

## [necessaria] Testes e aceite
- Antes da ativação, o agente será testado com o roteiro de perguntas do Anexo, incluindo perguntas fora do escopo e tentativas de induzir respostas indevidas. O(A) CONTRATANTE aprovará expressamente a ativação; **sem aceite expresso, o agente não será publicado**.

{{bloco:terceiros-tecnologia}}

## [necessaria] Titularidade
- A base de conhecimento e os dados do(a) CONTRATANTE pertencem a ele(a). As instruções, os fluxos e as configurações criados pela CONTRATADA são licenciados ao(à) CONTRATANTE, enquanto durar o contrato e, após o pagamento integral da criação, de forma perpétua e não exclusiva, para uso próprio. Métodos, modelos de instrução genéricos e ferramentas da CONTRATADA permanecem dela.

## [necessaria] Preço
- Pela criação e configuração, o(a) CONTRATANTE pagará **{{contrato.valor}}** ({{contrato.valor_extenso}}), nas seguintes condições: {{contrato.condicoes_pagamento}}.
- Se contratada a operação assistida, o valor mensal será de {{contrato.valor_mensal_operacao|não contratada}}, com vencimento todo dia {{contrato.dia_vencimento|10}}, incluindo ajustes de base e de configuração dentro da franquia do Anexo.

{{bloco:financeiro}}

{{bloco:prazos}}

## [necessaria] Vigência e encerramento
- A criação será entregue no prazo de {{contrato.prazo_entrega}}. A operação assistida, se contratada, vigora por {{contrato.prazo_meses|12}} meses, renovável por prazo indeterminado, e pode ser encerrada por qualquer das Partes sem multa, com {{contrato.aviso_previo_dias|30}} dias de aviso prévio.
- No encerramento, a CONTRATADA entregará as instruções, a base de conhecimento e os registros que estiverem sob sua guarda, e o(a) CONTRATANTE revogará as chaves e acessos concedidos.

{{bloco:confidencialidade}}

{{bloco:lgpd}}

{{bloco:atendimento}}

{{bloco:finais}}
