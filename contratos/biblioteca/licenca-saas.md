---
{"slug": "licenca-saas", "nome": "Contrato de licenciamento de software como serviço (SaaS)", "categoria": "principal", "tipo": "A", "descricao": "Licença de uso, por assinatura, de sistema da MA RY hospedado e mantido por ela (como PortexCondo, PortexLite, PortexTV e Sentinella), com plano, limites, disponibilidade, backup, exportação e encerramento.", "versao": "1.0", "anexos": ["anexo-escopo", "dpa", "termos-uso-portal", "politica-cancelamento", "implantacao-treinamento"], "operacao": ["plano", "valor", "dia_vencimento", "inicio", "prazo_meses"], "revisao_humana": ["Meta de disponibilidade e créditos: confirmar o que a infraestrutura atual consegue sustentar antes de publicar números.", "Prazo de retenção e de exportação dos dados após o encerramento.", "Transferência internacional de dados (art. 33 da LGPD) conforme o provedor de nuvem usado."]}
---
# CONTRATO DE LICENCIAMENTO DE USO DE SOFTWARE COMO SERVIÇO (SaaS)

{{bloco:partes}}

## [necessaria] Objeto e natureza da licença
- Este contrato tem por objeto a concessão, pela CONTRATADA ao(à) CONTRATANTE, de **licença de uso temporária, não exclusiva, intransferível e não sublicenciável** do software **{{contrato.nome_sistema}}**, disponibilizado pela internet e hospedado sob responsabilidade da CONTRATADA, no **plano {{contrato.plano}}**, com os módulos, limites de usuários, unidades, armazenamento e demais condições do Anexo de Escopo, Prazos e Valores, nos termos do art. 9º da Lei nº 9.609/1998.
- **Este contrato não transfere ao(à) CONTRATANTE a propriedade do software, do código-fonte nem de qualquer direito sobre ele**, que permanecem integralmente com a CONTRATADA. Não se trata de desenvolvimento sob encomenda: funcionalidades criadas a pedido de um cliente poderão ser incorporadas ao produto e oferecidas a todos, sem cessão ao(à) CONTRATANTE, salvo contrato específico.
- A implantação, a configuração inicial, a importação de dados e o treinamento não estão incluídos na assinatura, salvo previsão no plano, e podem ser contratados pelo Contrato de Implantação, Configuração e Treinamento.

## [necessaria] Uso permitido e vedações
- O(A) CONTRATANTE pode usar o software para as suas atividades próprias, pelos usuários cadastrados dentro dos limites do plano, observados os Termos de Uso. É vedado: (a) copiar, modificar, descompilar ou tentar acessar o código-fonte; (b) sublicenciar, revender ou disponibilizar o acesso a terceiros não autorizados; (c) compartilhar credenciais de usuário; (d) usar o software para fins ilícitos, para enviar comunicações não solicitadas ou para tratar dados sem base legal; (e) realizar testes de carga ou de invasão sem autorização por escrito.
- Cada usuário é responsável pelas próprias credenciais. O(A) CONTRATANTE deve remover imediatamente os usuários desligados e comunicar à CONTRATADA qualquer uso suspeito.
- O excesso dos limites do plano será comunicado, e o(a) CONTRATANTE poderá migrar de plano ou reduzir o uso. Não haverá cobrança de excedente sem aviso prévio e concordância do(a) CONTRATANTE.

## [necessaria] Disponibilidade, manutenção e suporte
- A CONTRATADA empregará esforços razoáveis para manter o software disponível de forma contínua, com meta de disponibilidade mensal de **{{contrato.disponibilidade|99%}}**, desconsideradas as manutenções programadas, comunicadas com antecedência mínima de 48 (quarenta e oito) horas e realizadas preferencialmente fora do horário comercial, as manutenções emergenciais de segurança e as falhas de provedores de infraestrutura, de internet e de serviços de terceiros.
- A meta de disponibilidade **não é garantia de funcionamento ininterrupto**. Se a disponibilidade mensal, por causa atribuível à CONTRATADA, ficar abaixo da meta, o(a) CONTRATANTE terá crédito de {{contrato.credito_indisponibilidade|5% (cinco por cento) da mensalidade por ponto percentual abaixo da meta, limitado a 30% (trinta por cento)}}, mediante solicitação em até 30 (trinta) dias, sem prejuízo dos direitos do consumidor, quando aplicável.
- O suporte técnico é prestado pelos canais oficiais, no horário de atendimento da MA RY, com os tempos de resposta do plano. Suporte não inclui treinamento de novos usuários, configurações de rotina que o próprio cliente pode fazer, nem desenvolvimento de funcionalidades.
- A CONTRATADA pode atualizar o software, inclusive alterando a interface e funcionalidades, desde que não elimine funcionalidade essencial do plano contratado sem aviso prévio de 30 (trinta) dias. Se a alteração prejudicar o uso, o(a) CONTRATANTE poderá encerrar o contrato sem multa.

## [necessaria] Dados do(a) CONTRATANTE, backup e portabilidade
- **Os dados inseridos no software pertencem ao(à) CONTRATANTE**, que é o controlador dos dados pessoais neles contidos; a CONTRATADA atua como operadora, nos termos do Acordo de Tratamento de Dados Pessoais, que integra este contrato.
- A CONTRATADA mantém **cópias de segurança (backup)** do banco de dados com a frequência de {{contrato.backup_frequencia|uma vez ao dia}} e retenção de {{contrato.backup_retencao|7 (sete) dias}}, para recuperação de desastres. O backup não é serviço de arquivamento: restaurações a pedido do(a) CONTRATANTE, por erro de uso, dependem de viabilidade técnica e podem ser orçadas.
- O(A) CONTRATANTE pode **exportar seus dados**, a qualquer tempo durante a vigência, em formato estruturado e de uso comum (por exemplo, CSV ou JSON), pelas funções do software ou mediante solicitação.
- **Encerrado o contrato**, os dados ficarão disponíveis para exportação por **{{contrato.prazo_exportacao|30 (trinta) dias}}**. Depois desse prazo, a CONTRATADA eliminará os dados, ressalvada a conservação permitida pelo art. 16 da LGPD, e emitirá declaração de eliminação, se solicitada.

{{bloco:terceiros-tecnologia}}

## [necessaria] Preço da assinatura
- Pela licença, o(a) CONTRATANTE pagará a mensalidade de **{{contrato.valor}}** ({{contrato.valor_extenso}}), com vencimento todo dia **{{contrato.dia_vencimento}}**, a partir de {{contrato.inicio}}, correspondente ao plano {{contrato.plano}}.
- A mudança de plano vale a partir do ciclo seguinte ao pedido, salvo acordo diverso, e será formalizada por aditivo ou por aceite eletrônico do novo plano.
- Em caso de inadimplência, aplica-se a cláusula de pagamento e atraso; durante a suspensão por inadimplência, **o acesso poderá ser limitado a consulta e exportação dos dados**, sem bloqueio da exportação, para não impedir o(a) CONTRATANTE de reaver suas informações.

{{bloco:financeiro}}

## [necessaria] Vigência, renovação, cancelamento e encerramento
- Este contrato vigora por {{contrato.prazo_meses|12}} meses a partir de {{contrato.inicio}} e se renova automaticamente por iguais períodos, salvo manifestação contrária com antecedência mínima de {{contrato.aviso_previo_dias|30}} dias do término. A CONTRATADA avisará a proximidade da renovação com pelo menos 15 (quinze) dias de antecedência.
- O(A) CONTRATANTE pode cancelar a assinatura a qualquer tempo, com efeito ao fim do ciclo mensal em curso, **sem multa**, salvo se tiver aderido a plano com desconto por permanência mínima, caso em que se aplica a Política de Cancelamento, Reembolso e Renovação.
- A CONTRATADA pode encerrar o contrato com aviso prévio de 60 (sessenta) dias, garantido o prazo de exportação dos dados, ou de imediato em caso de uso ilícito ou violação grave dos Termos de Uso.

{{bloco:confidencialidade}}

{{bloco:lgpd}}

{{bloco:atendimento}}

{{bloco:finais}}
