---
{"slug": "orcamento-adicional", "nome": "Orçamento adicional", "categoria": "termo", "tipo": "B", "declaracao": "concordancia", "descricao": "Orçamento para trabalho fora do escopo (peça nova, rodada extra, mudança de briefing, nova funcionalidade). O aceite autoriza a execução pontual pelo valor indicado.", "versao": "1.0", "anexos": [], "revisao_humana": []}
---
# ORÇAMENTO ADICIONAL Nº {{contrato.numero_orcamento}}

{{bloco:identificacao-termo}}

## [necessaria] Trabalho orçado
- Origem do pedido: {{contrato.origem_orcamento|solicitação do(a) CLIENTE}}.
- Descrição do trabalho adicional: {{contrato.escopo}}
- Motivo de estar fora do escopo contratado: {{contrato.motivo_fora_escopo}}.

## [necessaria] Valor, prazo e validade
- Valor: **{{contrato.valor}}** ({{contrato.valor_extenso}}), nas seguintes condições: {{contrato.condicoes_pagamento}}.
- Prazo de execução: {{contrato.prazo_entrega}}, contado do aceite e, se previsto, do pagamento.
- Este orçamento é válido por **{{contrato.validade_proposta|10 (dez) dias}}**, nos termos do art. 40 do Código de Defesa do Consumidor, quando aplicável. Sem aceite no prazo, nada será executado nem cobrado.

## [necessaria] Efeitos do aceite
- O aceite autoriza a execução do trabalho descrito, pelo valor e prazo acima, aplicando-se as cláusulas do contrato de referência. **Este orçamento é pontual**: não altera quantidades, limites ou valores recorrentes do contrato, que só mudam por aditivo.
- O(A) CLIENTE pode recusar o orçamento sem qualquer custo; nesse caso, o trabalho segue o escopo vigente.

{{bloco:finais-termo}}
