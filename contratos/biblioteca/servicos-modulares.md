---
{"slug": "servicos-modulares", "nome": "Contrato de serviços combinados por módulos", "categoria": "principal", "tipo": "A", "descricao": "Contrato-quadro que combina módulos (social media, design, site, software, automação, IA, consultoria). As condições gerais ficam aqui e cada módulo contratado tem regras próprias no Anexo de Módulos.", "versao": "1.0", "anexos": ["anexo-escopo", "ordem-servico", "politica-revisoes", "dpa", "autorizacao-portfolio"], "operacao": ["posts_mes", "stories_mes", "revisoes", "plano", "valor", "dia_vencimento", "inicio", "prazo_meses"], "revisao_humana": ["Coerência entre as condições gerais e as regras específicas de cada módulo escolhido no caso concreto.", "Desconto de pacote e efeitos da saída de um módulo."]}
---
# CONTRATO DE PRESTAÇÃO DE SERVIÇOS COMBINADOS POR MÓDULOS

{{bloco:partes}}

## [necessaria] Objeto e estrutura modular
- Este contrato estabelece as **condições gerais** da prestação de serviços pela CONTRATADA ao(à) CONTRATANTE nos módulos escolhidos abaixo, cujas quantidades, prazos, entregáveis e valores constam do Anexo de Escopo, Prazos e Valores: {{contrato.modulos}}
- Escopo detalhado: {{contrato.escopo}}
- Cada módulo é regido por estas condições gerais e pelas **regras específicas do módulo** previstas a seguir. Em caso de conflito, prevalece a regra específica do módulo. Novos módulos ou novas entregas pontuais poderão ser incluídos por aditivo ou por Ordem de Serviço aceita pelo(a) CONTRATANTE.
- **Não estão incluídos**: {{contrato.nao_incluso|verbas de mídia; custos de serviços de terceiros (hospedagem, domínio, licenças, APIs e modelos de IA); produção audiovisual externa; módulos não escolhidos}}.

## [necessaria] Regras específicas dos módulos de comunicação e criação
- **Social media**: até {{contrato.posts_mes|0}} publicações no feed e {{contrato.stories_mes|0}} stories por mês, com planejamento mensal e relatório simples; obrigação de meio, **sem garantia de seguidores, alcance, engajamento ou vendas**; publicação somente após aprovação expressa; acesso por permissões oficiais, sem senhas.
- **Design e conteúdo**: entregáveis definidos por formato e meio; cessão dos direitos patrimoniais das peças finais aprovadas e pagas para os canais do(a) CONTRATANTE; **arquivos editáveis não incluídos**, salvo previsão; elementos de terceiros sob licença.
- **Planejamento e consultoria**: entrega de recomendações e documentos; decisões de implementação cabem ao(à) CONTRATANTE; sem garantia de resultado.

## [necessaria] Regras específicas dos módulos de tecnologia
- **Sites e software sob encomenda**: entregas com homologação expressa; garantia de correção de {{contrato.garantia_dias|90}} dias após o aceite; código-fonte específico cedido após o pagamento integral, com licença perpétua dos componentes preexistentes; dependências sob licenças de terceiros; exportação dos dados em formato de uso comum.
- **SaaS (plano {{contrato.plano|não contratado}})**: licença de uso temporária e não exclusiva, sem transferência de código; meta de disponibilidade sem garantia de funcionamento ininterrupto; backup e exportação de dados conforme o Anexo; dados disponíveis para exportação por 30 (trinta) dias após o encerramento.
- **Automação e agentes de IA**: possibilidade de falha e de respostas incorretas; supervisão humana obrigatória para decisões relevantes; **custos variáveis de APIs e modelos por conta do(a) CONTRATANTE**, com limites de consumo configurados; chaves cadastradas pelo(a) CONTRATANTE, nunca enviadas por mensagem.

{{bloco:definicoes-criativas}}

{{bloco:aprovacoes}}

## [necessaria] Preço por módulo
- O(A) CONTRATANTE pagará o valor mensal total de **{{contrato.valor}}** ({{contrato.valor_extenso}}), com vencimento todo dia **{{contrato.dia_vencimento}}**, a partir de {{contrato.inicio}}, correspondente à soma dos módulos recorrentes, e os valores dos módulos pontuais nas condições do Anexo: {{contrato.condicoes_pagamento|sem módulos pontuais}}.
- O desconto por combinação de módulos, se houver, consta do Anexo. A exclusão de um módulo recalcula o valor dos demais pela tabela do Anexo, a partir do ciclo seguinte.

{{bloco:financeiro}}

{{bloco:prazos}}

{{bloco:terceiros-tecnologia}}

## [necessaria] Vigência, inclusão e exclusão de módulos
- Este contrato vigora por **{{contrato.prazo_meses}} meses** a partir de {{contrato.inicio}} e se renova por prazo indeterminado, salvo manifestação contrária com {{contrato.aviso_previo_dias|30}} dias de antecedência.
- Qualquer módulo recorrente pode ser excluído por qualquer das Partes, sem multa, com aviso prévio de {{contrato.aviso_previo_dias|30}} dias, mantidos os demais. Módulos pontuais seguem as regras de desistência do Anexo: pagamento das etapas realizadas e devolução das não iniciadas em até 10 (dez) dias úteis.
- A inclusão de módulos e a alteração de quantidades, limites de revisões ou planos dependem de aditivo.

{{bloco:confidencialidade}}

{{bloco:lgpd}}

{{bloco:atendimento}}

{{bloco:finais}}
