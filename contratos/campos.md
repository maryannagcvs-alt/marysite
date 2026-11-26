# Campos dos modelos de contrato

Marcadores usados em `contratos/modelos/*.html`. O sistema (`src/contratos.js`) preenche cada um; o que estiver vazio aparece como `[PREENCHER: ...]` em destaque.

| Marcador | De onde vem |
|---|---|
| `{{contratada.nome}}` `{{contratada.documento}}` `{{contratada.endereco}}` `{{contratada.email}}` | Dados da MA RY (Central → Contratos → Dados da MA RY) |
| `{{contratante.nome}}` `{{contratante.documento}}` `{{contratante.endereco}}` `{{contratante.email}}` `{{contratante.telefone}}` | Cadastro do cliente |
| `{{contratante.representacao}}` | Montado automaticamente: para empresa, "neste ato representada por NOME, CPF ..."; para pessoa física, vazio |
| `{{contrato.escopo}}` | Itens do escopo (um por linha), vira lista |
| `{{contrato.nao_incluso}}` | O que não está incluído (um por linha), vira lista |
| `{{contrato.valor}}` `{{contrato.valor_extenso}}` | Valor (mensal no social media; total em soluções) |
| `{{contrato.condicoes_pagamento}}` | Soluções: entrada, parcelas etc. |
| `{{contrato.dia_vencimento}}` `{{contrato.forma_pagamento}}` | Parâmetros do contrato |
| `{{contrato.inicio}}` `{{contrato.prazo_meses}}` | Vigência |
| `{{contrato.revisoes}}` `{{contrato.prazo_aprovacao_dias}}` | Revisões por peça e prazo de aprovação do cliente |
| `{{contrato.aviso_previo_dias}}` | Aviso prévio para rescisão |
| `{{contrato.prazo_entrega}}` `{{contrato.garantia_dias}}` | Soluções: prazo e garantia de correção |
| `{{contrato.foro}}` `{{contrato.cidade}}` `{{contrato.data}}` | Foro, cidade e data da assinatura |
