---
{"slug": "homologacao-software", "nome": "Termo de homologação de software", "categoria": "termo", "tipo": "B", "declaracao": "concordancia", "descricao": "Registro dos testes de uma entrega de site, sistema, automação ou agente de IA, com os cenários testados, falhas pendentes e a autorização expressa para publicação em produção.", "versao": "1.0", "anexos": [], "revisao_humana": []}
---
# TERMO DE HOMOLOGAÇÃO DE SOFTWARE

{{bloco:identificacao-termo}}

## [necessaria] Entrega homologada
- Solução: **{{contrato.nome_sistema}}**. Etapa ou versão homologada: {{contrato.versao_homologada}}.
- Ambiente de testes utilizado: {{contrato.ambiente_testes|ambiente de homologação disponibilizado pela MA RY}}.
- Cenários testados pelo(a) CLIENTE: {{contrato.cenarios_testados}}
- Falhas conhecidas não impeditivas, com prazo de correção: {{contrato.falhas_pendentes|nenhuma}}.

## [necessaria] Declaração de homologação
- O(A) CLIENTE declara que testou a entrega identificada nos cenários acima, que ela funciona conforme o escopo aprovado e que **autoriza a sua publicação ou ativação em produção**.
- A homologação: (a) encerra a etapa correspondente; (b) torna exigíveis as parcelas vinculadas a ela; e (c) dá início ao prazo de garantia previsto no contrato.

## [necessaria] Direitos preservados
- A homologação **não afasta a garantia** contratual de correção de falhas nem os direitos previstos em lei para vícios ocultos. Falhas pendentes listadas acima serão corrigidas no prazo indicado, sem custo.
- Pedidos de mudança de comportamento, tela ou regra não previstos no escopo continuam sendo tratados como alteração de escopo.

{{bloco:finais-termo}}
