---
{"slug": "aditivo", "nome": "Termo aditivo", "categoria": "complementar", "tipo": "A", "descricao": "Altera de forma permanente escopo, quantidades, limite de revisões, plano, valor, vencimento ou prazo do contrato principal. É o único caminho para mudar obrigações ligadas à operação.", "versao": "1.0", "anexos": [], "operacao": ["posts_mes", "stories_mes", "revisoes", "plano", "valor", "dia_vencimento", "inicio", "prazo_meses"], "revisao_humana": ["Aditivos que reduzam direitos do consumidor ou alterem preço no meio da vigência."]}
---
# TERMO ADITIVO Nº {{contrato.numero_aditivo}} AO CONTRATO DE REFERÊNCIA

{{bloco:partes}}

Considerando que as Partes firmaram o contrato de referência ({{contrato.contrato_principal}}) e desejam alterá-lo, resolvem celebrar o presente Termo Aditivo, nas condições seguintes.

## [necessaria] Alterações
- A partir de **{{contrato.data_efeito}}**, o contrato de referência passa a vigorar com as seguintes alterações: {{contrato.alteracoes}}
- Condições operacionais vigentes após este aditivo, quando aplicáveis: publicações no feed por mês: {{contrato.posts_mes|sem alteração}}; stories por mês: {{contrato.stories_mes|sem alteração}}; rodadas de revisão por entregável: {{contrato.revisoes|sem alteração}}; plano de software: {{contrato.plano|sem alteração}}; prazo de vigência: {{contrato.prazo_meses|sem alteração}} mes(es).
- Valor após este aditivo: {{contrato.valor|sem alteração}} ({{contrato.valor_extenso|sem alteração}}), com vencimento todo dia {{contrato.dia_vencimento|sem alteração}}.

## [necessaria] Efeitos
- As alterações valem a partir da data de efeito e não retroagem, salvo disposição expressa. Valores de períodos anteriores permanecem conforme as condições então vigentes.
- Permanecem inalteradas e em vigor todas as demais cláusulas do contrato de referência que não conflitem com este aditivo.
- A Área do Cliente e o financeiro da MA RY serão atualizados conforme este aditivo somente depois de assinado pelas Partes.

{{bloco:finais}}
