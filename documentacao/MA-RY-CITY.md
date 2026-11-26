# MA RY City

Briefing interativo da Área do Cliente do MA RY OS. É por ela que o cliente responde o briefing e a MA RY conhece o negócio. O projeto existente, a autenticação e o briefing clássico continuam disponíveis. A City usa as mesmas contas e projetos, com tabelas próprias (`migrations/20261124_ma_ry_city.sql` e `migrations/20261125_city_motor.sql`).

## Acesso

- **Cliente:** no desktop, o ícone **MA RY City** fica no lugar de "Meus projetos". Ele abre a cidade numa janela maximizada do MA RY OS. Dentro da cidade, **Meu projeto** abre o projeto clássico (contrato, mensagens, quadro, briefing clássico, materiais, aprovações) e **Voltar ao desktop** minimiza a cidade. Também funciona direto em `/cliente/cidade?projeto=ID`.
- **Administradora:** o desktop dela continua com "Meus projetos" (a administração) e ganhou o atalho **MA RY City**, que pede o projeto e abre a cidade com o botão **Editar City**.
- A cidade roda num iframe para manter o visual próprio. Só a janela do próprio site pode enquadrá-la (`X-Frame-Options: SAMEORIGIN` apenas com `?janela=1`; o resto do site continua `DENY`).
- Desenvolvimento: Node.js 22.13 ou superior, `npm start`. `DATA_DIR` permite usar uma base isolada.

## Jornada

A cidade tem Prefeitura, Boutique, Cafeteria, Mercado, Banco, Estúdio de TV, Lan House, Fábrica, Delegacia e Sede MA RY. O passaporte mostra os dez locais com ícone e estado. Os locais que não se aplicam aos serviços do projeto continuam visíveis, marcados como não necessários. O roteiro numerado é só orientação: o cliente abre os locais em qualquer ordem.

O mapa ocupa a janela, com zoom, arrasto, tela cheia, trajeto luminoso e personagem que caminha até a entrada (a caminhada pode ser pulada ou desligada). Cada local abre o cenário, o personagem condutor com a fala da pergunta e **uma pergunta por vez**. O escritório da Mary tem quatro vistas, giradas por arrasto ou por botões de 90 graus.

### Motor de perguntas (25/11/2026)

Nenhuma pergunta está escrita no frontend. As perguntas moram na tabela `city_questions` e passam pelo motor central `src/city-motor.js`, que decide, sem IA:

- **o que aparece:** serviço contratado, segmento (`empresa.segmento`), condições em JSON, dependências, ramificações declaradas na pergunta "pai", e alternativas condicionais (ex.: quem não quer aparecer em vídeo não vê "Lives" nem "Entrevistas");
- **em que ordem:** estabelecimento → posição, com as perguntas complementares logo depois da pergunta que as abriu;
- **o que não se repete:** cada pergunta tem uma **chave semântica**. Perguntas com a mesma chave em estabelecimentos diferentes aparecem uma vez só; a resposta vai para o **perfil empresarial central** e é reaproveitada no texto de outras perguntas (`{empresa.nome}`), nas condições e no dossiê;
- **modo rápido x detalhado:** o rápido mostra só as perguntas obrigatórias de peso 4–5; o detalhado inclui as complementares;
- **progresso real e esforço restante:** só conta o que se aplica à jornada e ao modo do cliente, com estimativa em minutos.

Condições aceitas (editáveis no admin): `{"k":"empresa.momento","in":["planejando"]}`, `nin`, `eq`, `ne`, `has`, `hasAny`, `hasNone`, `gte`, `lte`, `count`, `{"k":"x","answered":true}`, `{"k":"x","special":"nao_sei"}`, `{"svc":["site"]}`, `{"seg":["saude"]}`, e combinações com `all`, `any` e `not`.

**Tipos de interação (22),** na ordem de preferência da fundadora, seleção antes da digitação: imagem, cartões ilustrados, seleção única, múltipla (com busca e grupos quando há muitas opções), comparação entre alternativas, ordenação por prioridade, escala, slider, pares deslizantes, "Não gostei · Gostei · Amei" com motivos, matriz para detalhar itens escolhidos, fluxo em etapas ordenáveis, cadastro de vários itens (com importação de planilha), data, horário, número, valor em reais, lista curta, link, resposta curta, resposta longa e arquivo.

**Opções especiais, com efeitos diferentes:**

| Opção | Efeito |
|---|---|
| Outro — especificar | Abre um campo; conta como resposta (fato). |
| Não sei responder | Não trava o cliente; vira **pendência** no dossiê; não abre nem fecha ramos. |
| Ainda não definido | Pendência de decisão. |
| Não se aplica | Tira o assunto da jornada: as perguntas que dependem dele somem. |
| Prefiro não informar | Reservado; também esconde as dependentes; não é cobrado. |
| Preciso de orientação da MA RY | Pendência marcada para a MA RY conversar com o cliente. |

Algumas perguntas perguntam também "Como você sabe disso?" (é o que eu acho / vejo no dia a dia / tenho dados), separando fato de hipótese.

Salvamento automático a cada escolha (as de escolha única já avançam sozinhas), retomada no ponto onde o cliente parou, voltar, corrigir, pular opcionais, "Voltar depois" sem perder nada, nenhum cronômetro e nenhuma penalidade. Ao concluir um local, o passaporte ganha o carimbo. Na Sede, **Revisar briefing** mostra tudo por local com "Corrigir", e o envio marca o briefing do projeto como enviado e notifica a MA RY.

### Banco inicial

`src/city-banco.js`: 404 perguntas (384 chaves semânticas), 144 condicionais, 47 específicas de segmento, 15 regras automáticas de contradição, sinal e recomendação. Cobre os tópicos da especificação de cada estabelecimento e as 150 perguntas do Briefing Master. O Banco é fictício: nenhuma pergunta pede senha, cartão, credencial ou acesso; os valores são por faixa e todos podem ser "Prefiro não informar".

O banco é semeado uma vez. Perguntas do banco inicial que a Mary **nunca editou** acompanham as correções feitas no código; as que ela editou, reordenou, importou ou criou nunca são tocadas pela semeadura. As 117 perguntas da primeira versão (texto aberto) foram desativadas, não apagadas: as respostas antigas aparecem no dossiê em "Respostas da versão anterior".

## Nany

A Nany é a guia: explica a pergunta, mostra exemplos, diz a diferença entre "Não sei" e "Não se aplica", recomenda o próximo local, lista pendências, pedidos da MA RY e contradições. Tudo isso é lógica comum, sem consumir tokens. A IA só entra quando o cliente pede para a Nany **interpretar as respostas abertas** (precisa de `ANTHROPIC_API_KEY`): as interpretações ficam como "aguardando validação" e só contam depois que o cliente confirma "É isso". Sem chave configurada, o botão nem aparece.

## Dossiê

Cada resposta cai numa gaveta: fatos fornecidos pelo cliente, informações importadas, dados comprovados (marcados pela MA RY), preferências, hipóteses do empresário, interpretações da IA, informações pendentes, contradições, recomendações estratégicas e "não se aplica ou reservado". Exporta completo ou por estabelecimento em página para imprimir/salvar PDF, planilha CSV (abre no Excel) e JSON.

## Administração (Editar City)

- **Perguntas:** criar, editar todos os campos (id, chave semântica, estabelecimento, categoria, subcategoria, texto, fala do personagem, tipo, alternativas com emoji/descrição/grupo, mínimo e máximo, obrigatória, ativa, serviços, segmentos, opções especiais, condições com construtor, dependências, ramificações, complementares, jornadas, orientação, exemplos, configuração do tipo, peso, sensibilidade, natureza), desativar, excluir (vai para a lixeira, com restaurar), duplicar, mover entre estabelecimentos, reordenar e ver versões com quantas respostas cada versão tem.
- **Simular jornada:** escolher serviços, modo e respostas e ver a jornada que o cliente receberia, sem gravar nada.
- **Importar e exportar:** JSON, CSV ou Excel (.xlsx). Prévia antes de aplicar; perguntas existentes ganham nova versão.
- **Clientes e respostas:** progresso de cada projeto, pendências, contradições, respostas, marcar resposta como comprovada, pedir complemento (o cliente é notificado e vê o pedido na cidade), anotar recomendação ou hipótese no dossiê, aprovar ou reabrir locais, histórico com quem alterou o quê.
- **Mapa e cenários:** posicionar áreas, trajeto, imagens, novos estabelecimentos (como antes).

Coordenadas do mapa e do trajeto são percentuais (0 a 100). Cada linha do **Trajeto do personagem** é `x,y`, da praça até a entrada. A rede geral de ruas desenhada fica em `public/assets/city/city.js` (`routeSegments`).

## Dados, versões e privacidade

Respostas, anexos, histórico, progresso, pedidos e interpretações ficam vinculados ao projeto e ao cliente no SQLite existente. Todo acesso exige sessão e passa por `requireProject` (cliente só vê o próprio projeto; demonstração é só leitura para cliente). Editar uma pergunta guarda a versão anterior em `city_question_versions`; cada resposta guarda a versão em que foi dada. O histórico (`city_answer_history`) registra cada alteração com quem fez. Imagens base em `public/assets/city` (WebP servido; PNG como fonte). A Delegacia substitui a antiga Agência de Investigação.

## Arquivos

- Servidor: `src/city.js` (rotas e regras), `src/city-motor.js` (motor), `src/city-banco.js` (banco inicial e regras), `src/city-catalog.js` (mapa, prédios, rotas), `src/planilha.js` (CSV e Excel).
- Navegador: `public/assets/city/city.js` (cidade), `city-perguntas.js/.css` (todos os tipos de interação), `city-admin.js` (editor), `city-janela.css` (janela no MA RY OS).
- Área do Cliente: `views/painel.html` (atalho e janela).
- Testes: `test/city.test.js` (8 testes).

## Limitações conhecidas

- A interpretação por IA não foi testada com chave real (o site está sem `ANTHROPIC_API_KEY`).
- As regras automáticas de contradição ficam em `src/city-banco.js` (não são editáveis no admin).
- Na planilha Excel, só a primeira aba é lida.
- O cartão de estilo do "Não gostei · Gostei · Amei" é desenhado em CSS (sem imagens de terceiros); a Mary pode trocar por imagens próprias no campo `image` das alternativas.

## Ajustes de 25/11/2026 (tarde), pedidos da fundadora

Estes ajustes valem por cima do que está escrito acima.

- **Só o modo detalhado.** Não existe mais o modo rápido: toda pergunta que se aplica ao cliente entra na jornada e no progresso. Os botões de modo saíram da cidade e do editor.
- **Escolha onde der, escrita onde não der.** Toda pergunta de escolha tem "Outro — especificar". Toda pergunta que não é de texto tem um campo opcional "✍️ Quer explicar com suas palavras?", que vai para o dossiê como "Nas palavras do cliente".
- **Locais abrem em sequência.** A ordem é a da especificação (numerada no passaporte): 1 Prefeitura, 2 Boutique, 3 Cafeteria, 4 Mercado, 5 Banco, 6 Estúdio de TV, 7 Lan House, 8 Fábrica, 9 Delegacia e 10 Sede MA RY, pulando os locais que não se aplicam. Um local só abre quando todas as perguntas obrigatórias do anterior estão respondidas. "Não sei" e as outras opções especiais contam como resposta. Os locais bloqueados aparecem com 🔒 no passaporte e nas placas e mostram qual local falta terminar. O servidor também recusa respostas em local bloqueado. A MA RY pode editar qualquer local.
- **Caminhos refeitos.** Os trajetos agora seguem as ruas e calçadas desenhadas no mapa: da praça (50,79) até a porta de cada prédio. As entradas também foram ajustadas para as portas reais. Antes, o trajeto do Banco terminava na Boutique, o da Delegacia no Mercado e o da Lan House no meio da rua. A migração troca trajetos e entradas antigos só onde a Mary não editou. A rede luminosa (`routeSegments` em `public/assets/city/city.js`) segue os mesmos caminhos.
- A visita da administradora à cidade de um cliente não muda mais o ponto de retomada dele.
