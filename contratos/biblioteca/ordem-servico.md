---
{"slug": "ordem-servico", "nome": "Ordem de serviço", "categoria": "complementar", "tipo": "B", "declaracao": "concordancia", "descricao": "Pedido pontual de execução dentro de contrato já assinado (por exemplo, uma peça extra ou um módulo pontual), com escopo, prazo e valor próprios.", "versao": "1.0", "anexos": [], "revisao_humana": []}
---
# ORDEM DE SERVIÇO Nº {{contrato.numero_os}}

{{bloco:identificacao-termo}}

## [necessaria] Serviço solicitado
- Por esta Ordem de Serviço, o(a) CLIENTE solicita e a MA RY se compromete a executar, nos termos do contrato de referência, o seguinte: **{{contrato.servico}}**.
- Entregáveis: {{contrato.escopo}}
- Rodadas de revisão incluídas: {{contrato.revisoes|2}} por entregável, conforme as definições do contrato de referência.

## [necessaria] Prazo e valor
- Prazo de entrega: {{contrato.prazo_entrega}}, contado da data de início efetiva, que depende do pagamento previsto abaixo e do envio das informações e materiais necessários.
- Valor desta Ordem de Serviço: **{{contrato.valor}}** ({{contrato.valor_extenso}}), nas seguintes condições: {{contrato.condicoes_pagamento}}. Este valor **é adicional** aos valores recorrentes do contrato de referência, salvo indicação de que está coberto pela franquia contratada.

## [necessaria] Regras aplicáveis
- Aplicam-se a esta Ordem de Serviço todas as cláusulas do contrato de referência, inclusive aprovações expressas (o silêncio não equivale a aprovação), direitos autorais, confidencialidade, proteção de dados, pagamento e atraso.
- Esta Ordem de Serviço **não altera** as quantidades, limites ou valores recorrentes do contrato de referência; alterações permanentes exigem aditivo.

{{bloco:finais-termo}}
