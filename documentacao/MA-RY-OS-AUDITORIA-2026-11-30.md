# MA RY OS — Auditoria sistêmica, integração e homologação (30/11/2026)

Base: código-fonte (`src/`, `public/assets/`, `views/`), 104 tabelas do banco, rotas, testes (`npm test`: 205 passando, incluindo `test/homologacao.test.js`) e verificação no navegador com uma cópia dos dados de desenvolvimento (porta 3014, nada gravado em `data-dev`).

**Estados usados:** ✅ implementada e integrada · 🔸 implementada, mas isolada · ◐ parcial · 🖼 só interface · ✖ não implementada · 🔌 depende de integração externa · 🤖 depende de créditos de IA.

## 1. Matriz de funcionalidades

| Departamento | Funcionalidade | Tela | Entidade (fonte única) | Origem → destino | Integrações internas | Permissão | Testes | Estado | Pendência / dependência |
|---|---|---|---|---|---|---|---|---|---|
| Visão geral | Indicadores do mês, funil, atenção | Central › Visão geral | lê `fin_lancamentos`, `os_pagamentos`, `leads`, `os_propostas` | todos → painel | Financeiro, Comercial | admin | mary-os | ✅ | — |
| Clientes | Ficha 360° (campos com origem/validação) | Clientes › ficha | `os_perfil`, `fichas`, `os_marcas` | fundadora → ficha | — | admin | mary-os | ✅ | — |
| Clientes | **Dossiê consolidado** (novo) | Clientes › ficha › Dossiê | só leitura de 15 tabelas (ver §3) | departamentos → ficha | todos | admin | mary-os, homologação | ✅ | — |
| Serviços | Catálogo de serviços | Serviços e produtos | `os_servicos` | fundadora → propostas | Comercial | admin | mary-os | ✅ | — |
| Comercial | Funil, BANT, propostas com versões, aceite | Comercial | `leads` (JSON), `os_propostas(_versoes)` | Nena/fundadora/Atendimento/Ações → lead → proposta → Nana | Nana (tarefa), Visão | admin | mary-os, homologação | ✅ | Lead liga ao cliente só pelo e-mail do contato (sem `cliente_id`) |
| Comercial | Contrato a partir do aceite | — | `jur_documentos` | aceite → (manual) Central Jurídica | Jurídico | admin | juridico | ◐ | Aceite cria tarefa para a Nana; o contrato é gerado à mão na Central Jurídica (de propósito: nada é assinado sozinho) |
| Inteligência | Banco de inteligência (15 usos) | Inteligência | lê `city_answers` via `cityPerfil` | City → Inteligência | City | admin | mary-os | ✅ | — |
| Inteligência | Diagnósticos, SWOT, personas, dores, concorrentes, oportunidades | Inteligência | `os_intel_itens`, `os_intel_diag` | City/fundadora/regras → itens | **Ações, Dossiê** (antes: isolada) | admin | mary-os, homologação | ✅ | Sugestões por IA 🤖 (hoje só regras fixas) |
| **Ações estratégicas** (novo) | Recomendação → aceitar/rejeitar/adiar/converter → resultado | Ações estratégicas | `os_acoes` | Inteligência, Resultados, manual → tarefa, lead, pauta, requisito, criativo, conhecimento | Projetos, Comercial, Calendário, Desenvolvimento, Estúdio, Conhecimento | admin | mary-os, homologação | ✅ | — |
| Calendário editorial | Conteúdos, 11 etapas, aprovação, contrato | Calendário editorial | `os_conteudos` + regras/checks do projeto | Ações/fundadora → pauta → entrega → publicação → contrato | Projeto (entregas), Insta em Movimento, Cinema, Resultados | admin (cliente vê pelo Cinema/Insta) | mary-os, cinema, homologação | ✅ | — |
| Projetos e tarefas | Tarefas internas, dependências, recorrência, capacidade | Projetos e tarefas | `os_tarefas` | Ações, rotinas, Desenvolvimento, manual → tarefas | Financeiro (horas) | admin | mary-os | ✅ | Quadro do cliente é outra entidade (ver §4.1) |
| Estúdio criativo | Biblioteca, licenças, versões, portfólio, prompts sem IA | Estúdio criativo | `os_criativos` | fundadora/Ações → itens | Inteligência (City → prompt), Mary (tarefa) | admin | mary-os, homologação | ✅ | Apoio da Mary 🤖 (vira tarefa; resposta depende de crédito) |
| Desenvolvimento | Sites (lançamento, monitoramento, renovações) | Desenvolvimento › Sites | `os_sites` | fundadora → site → tarefas de renovação | Projetos, Automações (rotinas) | admin | mary-os, homologação | ✅ | Monitoramento só sob demanda (sem verificação periódica) |
| Desenvolvimento | SaaS: produtos, assinaturas, itens, versões | Desenvolvimento › SaaS | `os_produtos`, `os_assinaturas`, `os_dev_itens`, `os_releases` | fundadora/Ações → itens → versões | Nana (incidente) | admin | mary-os, homologação | ✅ | Cobrança das assinaturas não vai para o Financeiro sozinha (registrar recorrência) |
| Automações | Automações de clientes + monitoramento por webhook | Automações | `os_automacoes`, `os_automacao_execucoes` | ferramenta externa (token) → execuções → painel | Projetos (rotina) | admin; webhook por token | mary-os, homologação | ✅ | Ferramentas (n8n/Make) precisam do token configurado |
| Automações | Rotinas internas (§22) | Automações › Rotinas | `os_rotinas`, `os_rotinas_log` | regras → tarefas/sugestões | Projetos, Desenvolvimento, Financeiro, Atendimento | admin | mary-os, homologação | ✅ | Todas começam desligadas (decisão da fundadora ligar) |
| Financeiro | Lançamentos, pagamentos parciais, permuta, fluxo, rentabilidade | Financeiro | `fin_lancamentos`, `fin_recorrencias`, `os_pagamentos`, `os_horas` | fundadora/Asaas → financeiro → Meu Arquivo | Asaas, Projetos (horas), Visão | admin; cliente vê o dele | mary-os, auditoria, homologação | ✅ | — |
| Financeiro | Boleto e Pix | Financeiro › lançamento | `asaas_*` | Financeiro → Asaas → webhook | Meu Arquivo | admin | asaas (com Asaas falso) | 🔌 | Falta `ASAAS_API_KEY`/webhook reais |
| Atendimento | Caixa, chamados, SLA, NPS/CSAT, comunicados | Atendimento | `os_tickets`, `os_nps`, `os_comunicados` (lê mensagens/solicitações/atendimentos) | cliente/Nena/Nany → caixa → chamado → Nana/CRM | Comercial, Nana, notificações | admin | mary-os, homologação | ✅ | Cliente não acompanha o chamado (vê a solicitação no projeto) |
| Resultados | Métricas, importação CSV, leituras, tráfego pago, relatório | Resultados | `os_metricas`, `os_campanhas_ads` | fundadora/CSV → painel → Ações | Calendário (conteúdo), Ações | admin | mary-os, homologação | ✅ | Instagram/Meta/Google Ads 🔌; cliente não vê no painel (só PDF enviado) |
| Configurações | Meta mensal, **integrações externas** (novo) | Configurações | `os_config`; estado lido do ambiente | ambiente → painel | todas | admin | homologação | ✅ | Nunca mostra chave |
| Documentos | Central Jurídica e Meu Arquivo | janelas próprias | `jur_*`, `documentos` | fundadora → cliente | Projetos | admin/cliente (só os dele) | juridico, auditoria | ✅ | Abre pelo atalho da Central |
| Agentes de IA | Nena, Nany, Nana, Mary | Atendimentos, Tarefas dos agentes | `atendimentos`, `tarefas_agentes`, `memoria_agentes`, `conhecimento` | conversas → leads/solicitações/tarefas | Comercial, Atendimento, Agenda | por papel | assistentes, coordenação | 🤖 | Sem `ANTHROPIC_API_KEY` respondem com aviso de falha (não simulam) |
| Universo, Conhecimento, Segurança, Marketing | apps existentes | atalhos | `winks`, `conhecimento`, `sessions`… | — | — | admin | próprios | ✅ | — |

## 2. Matriz de integração entre departamentos

| De \ Para | Comercial | Projetos/tarefas | Calendário | Estúdio | Desenv. | Financeiro | Atendimento | Resultados | Ações | Cliente (área) |
|---|---|---|---|---|---|---|---|---|---|---|
| **Inteligência** | via Ações | via Ações | via Ações | prompt (brand kit + fatos) | via Ações | — | — | — | itens → recomendação | nunca |
| **Ações** | cria/anexa lead | cria tarefa | cria pauta | cria item | cria requisito | — | — | — | — | nunca (pauta só aparece no Cinema pelo título, depois da fase "ideia") |
| **Comercial** | — | Nana (tarefa) | — | — | — | — | — | — | — | — |
| **Calendário** | — | — | — | — | — | — | — | registro herda formato/pilar | — | Cinema, Insta em Movimento |
| **Projeto (cliente)** | — | quadro → Academia | entregas/aprovação | — | — | — | solicitações/mensagens → caixa | — | — | fonte da Área do Cliente |
| **Desenvolvimento** | — | renovações (pedido) | — | — | — | — | — | — | — | — |
| **Automações** | — | rotinas → tarefas | — | — | renovações | lista cobranças | lista risco | — | — | — |
| **Resultados** | — | — | — | — | — | — | — | — | leituras → ação | relatório PDF (manual) |
| **Financeiro** | — | horas → rentabilidade | — | — | — | — | — | — | — | Meu Arquivo › Financeiro, link Asaas |
| **Atendimento** | chamado → lead | chamado → Nana | — | — | — | — | — | — | — | notificações (comunicados) |
| **Dossiê** | lê | lê | lê | lê | lê | lê | lê | lê | lê | — |

## 3. Dossiê empresarial consolidado

`src/mary-os-dossie.js` (sem tabela própria). A ficha do cliente (`GET /api/os/cliente/:id` → `dossie`) junta, só lendo:
estratégia (SWOT, personas, dores/desejos/objeções, concorrentes, diagnósticos, oportunidades, ações) · identidade visual (brand kits e criativos) · comercial (negociações e propostas) · contratos (Central Jurídica) · serviços contratados e projetos (serviços, resumo do contrato, mensalidades) · execução (entregas, tarefas do quadro do cliente e internas) · conteúdo (etapas do calendário) · resultados (registros e campanhas) · relacionamento (chamados, NPS, solicitações) · tecnologia (sites, assinaturas SaaS, automações). Identificação, marcas, briefing e documentos já estavam na ficha. Cada bloco diz a fonte, para editar no lugar certo.

## 4. Inconsistências encontradas e o que foi feito

1. **Duas listas de tarefas.** O quadro do projeto (`projects.data.tasks`, visível ao cliente e lido pela Academia) e `os_tarefas` (interno). **Mantido de propósito** (privacidade: tarefa interna não pode aparecer ao cliente). Agora as duas aparecem juntas no Dossiê, identificadas.
2. **Inteligência isolada** (só a própria tela). **Corrigido:** "Virar ação" em cada item e as conversões da Central de ações estratégicas; Dossiê.
3. **Leituras de Resultados sem saída.** **Corrigido:** "Virar ação" em cada leitura.
4. **Ficha 360° sem os departamentos novos.** **Corrigido:** Dossiê consolidado.
5. **Estado das integrações espalhado** (cada módulo avisava do seu jeito). **Corrigido:** tabela em Configurações, sem mostrar chaves.
6. **Lead × cliente** ligados só pelo e-mail do contato. **Não alterado** (mudar o CRM antigo exigiria migração dos leads em JSON); registrado como pendência.
7. **Conversão de ação em pauta** usa o título da ação. Quando a pauta sai de "ideia", o título aparece ao cliente no Cinema. **Orientação:** revise o título da pauta antes de mandar para aprovação. Referências e evidências nunca aparecem ao cliente (o Cinema só lê título, legenda, CTA e hashtags).
8. **Hipótese:** em nenhum caminho vira fato sozinha. Conversão em base de conhecimento bloqueada para ação baseada em hipótese (teste cobre).

## 5. Área do cliente × administração

| Item | Situação | Observação |
|---|---|---|
| Academia (Mary Gym) | ✅ sincronizada | Lê pendências reais: entregas a aprovar, pedidos de complemento, mensagens, tarefas do quadro com responsável cliente, documentos e pagamentos |
| Escola (Mary School) | ✖ não implementada | Pergunta "Como eu devo fazer?" ainda sem prédio |
| Copiadora | ✖ não implementada | Pergunta "O que posso utilizar?" ainda sem prédio |
| Aprovação de materiais | ✅ | Cinema + revisão do projeto; contam para o calendário (silêncio não é aprovação) |
| Progresso dos projetos | ✅ | Quadro, contrato, checks do contrato, Insta em Movimento |
| Documentos e contratos | ✅ | Central Jurídica + Meu Arquivo (só os do próprio cliente) |
| Solicitações e mensagens | ✅ | Ao vivo; a administração lê na caixa do Atendimento sem duplicar |
| Resultados | ◐ | Painel só na Central; ao cliente, o relatório em PDF que a fundadora envia |
| Serviços contratados | ✅ | Serviços do projeto e resumo do contrato |
| Financeiro do cliente | ✅ | Meu Arquivo › Financeiro com link de pagamento do Asaas (quando houver) |

Privacidade testada (homologação): o projeto visto pelo cliente não contém avaliação interna, evidências, validações ou ações; `/api/os/*` responde 403 a clientes; outro cliente não abre projeto, Academia nem Cinema alheios.

## 6. Agentes (auditoria sem créditos; código das agentes não alterado, por regra da fundadora)

| Agente | Acesso | Ferramentas | Isolamento | Lacunas |
|---|---|---|---|---|
| Nena | público | registrar contato (lead), horários livres, agendar reunião, winks | só visitante; não vê clientes | Precisa de crédito de IA |
| Nany | cliente autenticado | meus projetos, consultar projeto, registrar solicitação, abrir janela | só projetos do próprio cliente (`requireProject`) | Precisa de crédito de IA |
| Nana | admin | resumo operacional, tarefas, projetos, financeiro, oportunidades, reuniões, notas | só a administradora | Não lê `os_tarefas`, Inteligência, Ações, Resultados nem Desenvolvimento |
| Mary | admin | biblioteca criativa, tarefas próprias, enviar para a Nana | só a administradora | Não lê Estúdio criativo nem Inteligência; aprovação é sempre da fundadora |

**Preparação proposta (para quando houver crédito e a fundadora liberar mexer nas agentes):** ferramentas de leitura para a Nana (`resumo_central`: tarefas internas, ações aguardando decisão, alertas de Desenvolvimento/Automações) e para a Mary (`consultar_brandkit`, `consultar_inteligencia` só com itens validados/informados). Escrita só por tarefa ou recomendação (status "proposta"), nunca decisão.

## 7. Homologação (`test/homologacao.test.js`, banco temporário isolado)

1. **Social media:** lead → proposta → aceite (Nana) → projeto e contrato → Inteligência (persona validada) → ação → pauta → entrega v1 → ajuste (comentário obrigatório, decisão não se repete) → v2 → aprovação → publicação (conta no contrato) → resultado ligado à publicação → mensalidade (parcial e quitação) → solicitação → chamado (não duplica) → NPS → dossiê → encerramento (pago preservado, previsões futuras apagadas) → nada interno no projeto do cliente.
2. **Site:** venda → site com dados → onboarding automático (uma vez) → lançamento bloqueado até protótipo e checklist → monitoramento → renovação (não repete) → alteração → pagamento → isolamento entre clientes.
3. **SaaS:** plano válido → implantação antes de ativar → item da implantação × produto → incidente (Nana) → versão bloqueada por bug → produção → cancelamento com motivo e exportação.
4. **Múltiplos serviços:** brand kit → prompt sem IA → automação com dados sensíveis (exige descrição) → webhook com token → falha vira tarefa → IA pendente sem travar nada → integrações sem chave exposta → dossiê com tudo.

Não coberto pela homologação automática: contrato da Central Jurídica (coberto em `juridico.test.js`), briefing respondido pela cidade (coberto em `city.test.js`), conversa com IA real.

## 8. Pendências reais

- **Integrações externas** (🔌): Asaas (chaves reais), Instagram, Meta Ads, Google Ads (apps e OAuth), Google Agenda (conectar), IA das agentes (crédito Anthropic).
- **Área do cliente:** Escola e Copiadora; resultados visíveis ao cliente.
- **Agentes:** ferramentas de leitura da Central (proposta no §6), quando a fundadora liberar.
- **CRM:** `cliente_id` explícito nos leads.
- **SaaS → Financeiro:** a mensalidade da assinatura precisa ser registrada como recorrência.

## 9. O que continua exigindo decisão da fundadora (por segurança)

Aceitar/rejeitar/converter ações · validar hipóteses · aprovar criativos e versões finais · autorizar portfólio · ligar rotinas e modo "executar" · gerar boleto/Pix · cobrar inadimplentes · gerar e enviar contratos · colocar site no ar · versão em produção · cancelar assinatura · enviar comunicados · enviar o relatório de resultados ao cliente.

## Adendo (01/12/2026): pendências da auditoria resolvidas
- Título interno × título do cliente (Cinema e Copiadora) — resolvido.
- `cliente_id` nas negociações, com migração sem associação ambígua — resolvido.
- Assinaturas SaaS no Financeiro (previsão, lançamento, cobrança externa e pagamento separados) — resolvido.
- Resultados na área do cliente com revisão e liberação — resolvido.
- Escola e Copiadora na The Mary City — resolvidos.
- Minha Mesa (rotina administrativa com link ao registro original) — criada.
- Continuam abertos: integrações externas sem credenciais (Asaas, Instagram, Meta Ads, Google Ads, Google Agenda, crédito de IA) e ferramentas de leitura para Nana/Mary (código das agentes não alterado).
