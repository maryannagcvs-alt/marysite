---
{"slug": "software-encomenda", "nome": "Contrato de desenvolvimento de software sob encomenda", "categoria": "principal", "tipo": "A", "descricao": "Desenvolvimento de sistema exclusivo para o cliente, com especificação, sprints ou etapas, homologação, código-fonte, dependências, ambientes, backup, portabilidade e garantia.", "versao": "1.0", "anexos": ["anexo-escopo", "homologacao-software", "dpa", "credenciamento-acessos", "entrega-acessos-ativos", "nda"], "operacao": ["valor", "inicio"], "revisao_humana": ["Titularidade do software: a Lei nº 9.609/1998 (art. 4º) atribui os direitos ao contratante salvo estipulação em contrário; confirmar a opção escolhida no caso concreto.", "Limitação de responsabilidade ao valor do contrato: validade e limites em relação de consumo.", "Escrow de código-fonte, se o cliente exigir."]}
---
# CONTRATO DE DESENVOLVIMENTO DE SOFTWARE SOB ENCOMENDA

{{bloco:partes}}

## [necessaria] Objeto e distinção em relação ao licenciamento
- Este contrato tem por objeto o desenvolvimento, pela CONTRATADA, de programa de computador **sob encomenda e exclusivo** para o(a) CONTRATANTE, denominado **{{contrato.nome_sistema}}**, conforme a especificação funcional do Anexo de Escopo, Prazos e Valores, que relaciona funcionalidades, perfis de usuário, integrações, requisitos não funcionais e critérios de aceite: {{contrato.escopo}}
- Este contrato **não é** licença de uso de software da CONTRATADA disponibilizado como serviço (SaaS). Se a solução usar plataforma própria da CONTRATADA oferecida a vários clientes, aplica-se o Contrato de Licenciamento de Software como Serviço, e não este.
- **Não estão incluídos**: {{contrato.nao_incluso|infraestrutura de produção e respectivos custos; licenças de software de terceiros; migração de dados além do previsto; suporte e manutenção após a garantia; aplicativos para lojas de aplicativos; adequação a normas setoriais específicas não listadas}}.

## [necessaria] Método, etapas e mudanças de escopo
- O desenvolvimento seguirá as etapas ou ciclos descritos no Anexo, com entregas parciais disponibilizadas em ambiente de homologação. Ao fim de cada etapa, o(a) CONTRATANTE homologará as funcionalidades entregues conforme o Termo de Homologação de Software.
- **Mudança de escopo** é qualquer funcionalidade, regra, tela, integração ou requisito não descrito na especificação aprovada. Toda mudança será registrada em Solicitação de Alteração de Escopo, estimada pela CONTRATADA e só será executada após aprovação do orçamento adicional ou de aditivo, com ajuste de prazo e preço.
- A especificação pode conter premissas técnicas. Se uma premissa se mostrar falsa por fato não imputável à CONTRATADA (por exemplo, API de terceiro com limitação não documentada), as Partes ajustarão o escopo, o prazo ou o preço de boa-fé.

## [necessaria] Homologação e aceite
- O(A) CONTRATANTE terá {{contrato.prazo_homologacao|5}} dias úteis, de cada disponibilização, para testar e apontar **falhas** por escrito, com descrição dos passos para reproduzi-las. Falha é comportamento diferente da especificação aprovada.
- **O aceite deve ser expresso** e registrado no Termo de Homologação. O silêncio não equivale a aceite; terminado o prazo sem manifestação, a etapa seguinte aguarda o(a) CONTRATANTE, os prazos da CONTRATADA ficam suspensos e são devidas as parcelas vinculadas à disponibilização da etapa para homologação.
- O uso em produção de funcionalidade disponibilizada, por decisão do(a) CONTRATANTE, equivale a aceite da funcionalidade utilizada, sem prejuízo da garantia.

## [necessaria] Código-fonte, titularidade e componentes
- Nos termos do art. 4º da Lei nº 9.609/1998, as Partes estipulam que, **após o pagamento integral**, pertencerão ao(à) CONTRATANTE os direitos patrimoniais sobre o código-fonte e a documentação desenvolvidos especificamente para este projeto, com entrega do repositório completo.
- **Componentes preexistentes** da CONTRATADA (bibliotecas, módulos, modelos, ferramentas internas e conhecimento técnico) continuam de titularidade da CONTRATADA, e o(a) CONTRATANTE recebe **licença de uso perpétua, gratuita, não exclusiva e irrevogável** desses componentes, na medida necessária para usar, manter, alterar e evoluir o software, por si ou por terceiros. A CONTRATADA identificará esses componentes na documentação.
- **Dependências de terceiros** (bibliotecas de código aberto, SDKs, APIs e serviços) seguem as respectivas licenças, listadas na documentação, que não são cedidas e devem ser respeitadas.
- Até a quitação, o código permanece com a CONTRATADA, e o(a) CONTRATANTE tem apenas licença de uso provisória para homologação.

{{bloco:terceiros-tecnologia}}

## [necessaria] Ambientes, backup, exportação e portabilidade
- Os ambientes de produção serão contratados em nome do(a) CONTRATANTE, salvo disposição diversa no Anexo. A rotina de **backup** do ambiente de produção (frequência, retenção e teste de restauração) será definida no Anexo; na falta de previsão, **cabe ao(à) CONTRATANTE**, por meio do provedor de infraestrutura, e a CONTRATADA documentará como realizá-la.
- Os dados inseridos no software pertencem ao(à) CONTRATANTE. O software terá meio de **exportação dos dados em formato estruturado e de uso comum** (por exemplo, CSV ou JSON), conforme a especificação, para permitir a portabilidade.
- Na entrega final, a CONTRATADA fornecerá o código-fonte em repositório indicado pelo(a) CONTRATANTE, instruções de instalação e publicação, lista de dependências e variáveis de configuração sem segredos, conforme o Termo de Entrega de Acessos e Ativos. Senhas, chaves e segredos serão gerados ou trocados pelo(a) CONTRATANTE.

## [necessaria] Garantia e limites de responsabilidade
- A CONTRATADA corrigirá sem custo, por {{contrato.garantia_dias|90}} dias após o aceite final, falhas do software em relação à especificação aprovada, comunicadas por escrito. A garantia não cobre mudanças de escopo, alterações feitas por terceiros, falhas de infraestrutura ou de serviços de terceiros, uso fora das especificações e atualizações de sistemas operacionais, navegadores ou dependências posteriores ao aceite.
- **Nenhum software está livre de falhas.** A CONTRATADA empregará boas práticas de desenvolvimento e segurança, mas não garante funcionamento ininterrupto ou isento de erros.
- **Em contratos entre empresas**, a responsabilidade total da CONTRATADA por danos decorrentes deste contrato limita-se ao valor efetivamente pago pelo(a) CONTRATANTE nos 12 (doze) meses anteriores ao evento, exceto em caso de dolo ou culpa grave. Esta limitação não se aplica se o(a) CONTRATANTE for consumidor.

## [necessaria] Preço
- Pelo desenvolvimento, o(a) CONTRATANTE pagará o valor total de **{{contrato.valor}}** ({{contrato.valor_extenso}}), nas seguintes condições: {{contrato.condicoes_pagamento}}.

{{bloco:financeiro}}

{{bloco:prazos}}

## [necessaria] Prazo, vigência e rescisão
- O cronograma estimado consta do Anexo, com prazo total de {{contrato.prazo_entrega}}, contado da data de início efetiva.
- Este contrato vigora até o fim da garantia e a quitação. Em caso de rescisão antecipada sem culpa da CONTRATADA, o(a) CONTRATANTE pagará as etapas concluídas e o trabalho realizado na etapa em andamento, e receberá o código das etapas pagas, com a licença dos componentes preexistentes nelas utilizados.

{{bloco:confidencialidade}}

{{bloco:lgpd}}

{{bloco:atendimento}}

{{bloco:finais}}
