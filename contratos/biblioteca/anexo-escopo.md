---
{"slug": "anexo-escopo", "nome": "Anexo de escopo, prazos e valores", "categoria": "complementar", "tipo": "A", "descricao": "Anexo que integra o contrato principal e detalha entregáveis, quantidades, revisões, cronograma, valores, vencimentos e responsáveis. Assinado junto com o contrato.", "versao": "1.0", "anexos": [], "operacao": ["posts_mes", "stories_mes", "revisoes", "plano", "valor", "dia_vencimento", "inicio", "prazo_meses"], "revisao_humana": []}
---
# ANEXO I — ESCOPO, PRAZOS E VALORES

Anexo integrante do contrato de referência firmado entre **{{contratada.nome}}** ({{contratada.documento}}) e **{{contratante.nome}}** ({{contratante.documento}}): {{contrato.contrato_principal}}.

## [necessaria] Escopo e entregáveis
- Serviço: **{{contrato.servico}}**.
- Entregáveis e quantidades: {{contrato.escopo}}
- Quantidades recorrentes por mês, quando aplicáveis: publicações no feed: {{contrato.posts_mes|não se aplica}}; stories: {{contrato.stories_mes|não se aplica}}; plano de software: {{contrato.plano|não se aplica}}.
- Rodadas de revisão por entregável: **{{contrato.revisoes|2}}**.
- Prazo do(a) CONTRATANTE para aprovar ou pedir ajustes: {{contrato.prazo_aprovacao_dias|2}} dia(s) útil(eis).
- Não incluído: {{contrato.nao_incluso|itens não listados acima, verbas de mídia e serviços de terceiros}}.

## [necessaria] Cronograma
- Data prevista de início, condicionada às providências do(a) CONTRATANTE: {{contrato.inicio}}.
- Etapas e prazos: {{contrato.cronograma}}
- Os prazos são contados em dias úteis a partir da data de início efetiva e prorrogados pelos atrasos do(a) CONTRATANTE, nos termos do contrato.

## [necessaria] Valores e vencimentos
- Valor: **{{contrato.valor}}** ({{contrato.valor_extenso}}).
- Condições: {{contrato.condicoes_pagamento|mensal}}; vencimento: dia {{contrato.dia_vencimento|não se aplica}} de cada mês, quando recorrente; forma: {{contrato.forma_pagamento|Pix}}.
- Vigência: {{contrato.prazo_meses|até a conclusão do escopo}} mes(es), quando recorrente.

## [necessaria] Responsáveis
- Pelo(a) CONTRATANTE, responsável pelas aprovações: {{contrato.responsavel_aprovacao}}.
- Pela MA RY, responsável pelo atendimento: {{contrato.responsavel_mary|a própria contratada, pelos canais oficiais}}.

## [necessaria] Alterações
- Este Anexo só pode ser alterado por aditivo. A Área do Cliente reflete o que está aqui, mas não o altera.

{{local_data}}

{{assinaturas}}
