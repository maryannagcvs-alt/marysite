# Nena: o que o site faz hoje × documento mestre v1.0 (60 regras)

Data da análise: 21/11/2026.
Referência: `documentacao/agentes/nena-documento-mestre-v1.md` (60/60 aprovadas).

Conforme o documento, **nada no código das agentes foi alterado** nesta etapa.
Este arquivo lista o que já está de acordo, o que conflita com o que existe hoje e o que depende de decisões ou integrações pendentes, para a implementação futura (junto com o treinamento de Nany, Nana e Mary).

## 1. Conflitos com o que já está no ar (precisam de decisão da fundadora)

| # | Regra | Hoje o site faz | O documento pede | Decisão necessária |
|---|---|---|---|---|
| 1 | 01 Saudação | Aviso "Nena acabou de entrar" sobe **3 vezes, 2 segundos** depois de abrir o site, **com som** do Messenger (pedido de 21/11). Ao abrir o chat, a Nena manda o wink "Oiii!" com som. | Saudação **depois de mais de 5 segundos**, **discreta e não bloqueante**, sem repetir a cada navegação. Mensagem-base: "Olá! Sou Nena, assistente virtual da MA RY. Precisa de ajuda?" | Manter os 3 avisos com som ou trocar por 1 aviso discreto após 5 s? Manter o wink de "Oiii!" ao abrir o chat? |
| 2 | 01 Mensagem inicial | "Oiii, bonita! 💗 Eu sou a Nena, assistente virtual da Ma Ry. Tá procurando uma ideia genial…" (especificação anterior). | "Olá! Sou Nena, assistente virtual da MA RY. Precisa de ajuda?" | Qual texto vale? |
| 3 | 11 Inatividade | Depois de **60 s sem resposta**, a Nena (e a Nany) **"chama atenção"**: cartão em tela cheia, tela tremendo e **som** (pedido anterior). | Depois de 60 s de inatividade genuína, **só destaque visual no ícone**: sem som, sem mensagem, sem interromper jogos, respeitando movimento reduzido. | Trocar o "chamar atenção" automático pelo destaque visual discreto? (O botão 📳 que a pessoa aperta continua.) |
| 4 | 13 Preços | A base de conhecimento **pública** tem o item "Política de preços" dizendo que contratos mensais partem de um salário mínimo. A Nena recebe esse texto. | **A Nena não conhece preços**, nem valores mínimos. | Tirar esse item do conhecimento da Nena (marcar como interno) ou reescrever sem valores. |
| 5 | 11 / 01 Som | O som do aviso e do "chamar atenção" toca sozinho (quando o navegador deixa). | Saudação discreta; inatividade **sem som**. | Junto com as decisões 1 e 3. |

### Decisões já tomadas

- **21/11/2026 · Conflito 1 (saudação):** a fundadora escolheu **um aviso só, discreto, depois de 5 segundos e sem som**, com a mensagem-base da regra 01. Aplicado no site: aparece uma vez por visita, não aparece se a conversa ou um jogo estiver aberto, e "Opções → Não mostrar mais" respeita a dispensa. O wink "Oiii!" ao abrir o chat continua (pendente de decisão).

## 2. Já está de acordo

- **Única IA no site público (01, 41):** só a Nena conversa no site; Nany fica no portal autenticado; Nana e Mary só no painel da fundadora. O menu Iniciar público tem apenas Jogos e "Nena Messenger".
- **Transparência de IA (06, 22, 26):** a janela avisa que é IA, pode errar e quanto tempo a conversa fica guardada; o prompt manda se identificar como IA.
- **Jogos sem cadastro (05):** Campo Minado, Paciência, Batalha Naval, Blocos e Bichinho abrem para qualquer visitante.
- **Clientes vão para a Nany (04, 28):** o prompt da Nena orienta clientes a usarem a Área do Cliente.
- **Sem acesso a dados privados (08, 20, seção 8):** a Nena não tem ferramentas de projetos, contratos, finanças, Nana ou Mary; isso é imposto pelo servidor, não só pelo prompt (testado).
- **Tentativas de manipulação (14, 48):** o prompt trata mensagens como dados; o servidor bloqueia acesso administrativo pelo chat.
- **Atendimento humano (09):** ferramenta `transferir_para_mary`; ao assumir, a IA para de responder.
- **Agendamento só com horário real (03, 46):** `ver_horarios_livres` e `agendar_reuniao` consultam o Google Agenda de verdade (quando conectado) e só confirmam após sucesso.
- **Videoconferência (20):** o sistema não presume Zoom nem Meet; a Nena diz que a Mary envia o link.
- **Sem WhatsApp próprio (40):** a Nena só existe no site; o botão de WhatsApp é o institucional.
- **Memória da sessão (30):** o identificador da conversa fica só na aba do navegador (sessionStorage); a Nena não reconhece o visitante em outra sessão.
- **Parcerias e oportunidades → Nana (17, 34, 52):** `registrar_contato` cria a oportunidade no CRM e uma tarefa para a Nana.
- **Controles da interface (16):** a Nena não tem ferramenta para abrir janelas ou mudar papel de parede.

## 3. Lacunas para a implementação futura (não existem hoje)

| Regra | Falta |
|---|---|
| 31, 57, 59 | Cancelar/remarcar reunião com verificação, **uma única reserva ativa por oportunidade** (hoje nada impede duas reservas da mesma pessoa) e limites de faltas/remarcações. |
| 37 | Pedido de descadastramento de mensagens comerciais e encaminhamento de pedidos LGPD (acesso, correção, exclusão). |
| 47 | Registro de "pedido de horário excepcional" separado do agendamento normal. |
| 51 | Confirmação de agendamento por e-mail quando a pessoa não quer dar WhatsApp (hoje o e-mail só vai como convite do Google, se informado). |
| 54 | Lista de promoções/condições autorizadas para a Nena checar (hoje não existe; ela deve dizer que não confirma). |
| 56 | Origem de campanha (UTM) chegando à conversa. |
| 58 | Resumo da conversa para o visitante copiar e mandar no WhatsApp quando o registro falhar. |
| 10 | Tratamento de menores de idade (sem coleta comercial). Hoje só depende do prompt. |
| 35 | Horário de sábado (pendente) e feriados. Hoje o prompt fala só de segunda a sexta. |
| 33 | Cadastro de cases e depoimentos **autorizados para uso comercial** (hoje há depoimentos aprovados para o perfil, mas sem marcação de "pode usar em venda"). |
| 11 | Destaque visual discreto no ícone da Nena (substituindo o "chamar atenção" automático, se a decisão 3 for "sim"). |

## 4. Dependências externas (seção 9 do documento)

Videoconferência (Zoom × Meet), Google Agenda comercial (já existe a conexão OAuth, falta definir o calendário e as permissões de alterar/cancelar), WhatsApp comercial com provedor e consentimento, e-mail transacional, estrutura final do CRM, horário de sábado, limites de faltas, catálogo aprovado, portfólio e cases autorizados, procedimentos de privacidade, recuperação de falhas e origem de campanhas.

## 5. Ordem sugerida quando for implementar

1. Decidir os 5 conflitos da seção 1.
2. Tirar preços do conhecimento da Nena (regra 13) — é o risco mais alto.
3. Treinar Nany, Nana e Mary (o documento pede para não implementar a Nena isoladamente).
4. Definir as integrações da seção 4.
5. Implementar as lacunas da seção 3 e escrever os testes dos critérios de aceitação (seção 10 do documento), incluindo os cenários adversos.
