# MA RY OS · Expansão — diagnóstico e plano

Feito em 22/11/2026, a partir do código real. Regra seguida: **nada do que existe muda** (nomes, formatos, telas, dados); tudo entra como peça nova, ligada por pontos de extensão.

## 1. O que existe hoje (inventário técnico)

| Área | Onde está | Observação para a expansão |
|---|---|---|
| Servidor | `server.js` + `src/api.js` (Node 22, `node:http`, `node:sqlite`, sem framework) | Rotas de API em `/api/<rota>`; módulos no padrão `createX({ db, dataDir })` com `handle(ctx)`. Módulos novos entram assim, sem mexer nos antigos. |
| Contas e sessão | `src/auth.js`, tabela `users` com `role IN ('admin','client')` | **Não existe conta de visitante.** Ver decisão 1. |
| Proteções | CSRF por `Origin`, `rateLimit()` em memória, CSP fechada (`default-src 'self'`), uploads com checagem de tipo real (`saveUpload`, `sniff`) | Tudo reaproveitável. A CSP não bloqueia câmera; em produção a webcam exige HTTPS. |
| Perfil público (Orkut) | `views/index.html`, `src/pages.js` | Scraps com moderação (`scraps.status`), depoimentos (`testimonials`), fotos (`gallery`). |
| Comunidades | `views/comunidade/*.html` (HTML fixo) + formulário "Conversar" (`leads`) | Não há tópicos nem postagens por comunidade no banco. |
| Área do Cliente (XP) | `views/painel.html`, `xp.js`, `central.js`… | Janelas `data-xp-window`, menu Iniciar, ícones da área de trabalho: ponto natural para apps novos. |
| Barra pública | `barra-publica.js/.css` | Menu Iniciar público com jogos: ponto natural para apps abertos a visitantes. |
| Jogos | `jogo.js` (Campo Minado), `paciencia.js`, `batalha.js`, `blocos.js`, `bichinho.js` | Bichinho salva no navegador (`mary-bichinho-v2`) e **já tem** estilos de adulto (coroa, óculos, laço). |
| Winks, emojis, sons | `src/winks.js`, `winks.js`, `chat.js` | Biblioteca com licença obrigatória, sons do sistema. Base para presentes e figurinhas. |
| Briefing | Projetos do cliente (`projects.data.answers`, `submitted`), Arquivo, notificações | Briefing.exe deve **alimentar este** briefing (cliente) ou virar um `lead` (visitante), sem criar outro. |
| Agentes de IA | `src/assistentes.js`, `prompts/` (Nena, Nany, Nana, Mary) | Regra em vigor: **não mexer no código das agentes** até treinar todas. Sem crédito na API hoje. |
| Lixeira | `src/lixeira.js` | Tudo que for apagado nos módulos novos deve ir para ela (registrar as tabelas novas em `TABELAS`). |
| Testes | `test/*.test.js` (`node --test`), 38 passando | Cada ciclo ganha testes próprios e roda os 38 antigos como regressão. |

## 2. Compatibilidade dos 16 módulos

Legenda: 🟢 dá para fazer já, sem decisão · 🟡 depende de uma decisão (seção 3) · 🔵 depende de conteúdo seu.

| # | Módulo | Status | Pontos de integração | Depende de |
|---|---|---|---|---|
| C | Conquistas e colecionáveis | 🟢 **feito no ciclo inicial** | `src/conquistas.js`, `conteudo/conquistas.json`, `/api/conquistas`, `conquistas.js` | — |
| B | Paint MA RY + memes | 🟢 | Janela nova na barra pública e no XP; tudo no navegador (canvas); exporta PNG; publicar usa `saveUpload` | Conquistas |
| E | CAOS.EXE (tela azul de mentira) | 🟢 | Ícone/arquivo secreto; só abre por clique; bloqueada se houver formulário com foco, janela de edição aberta ou checkout | Easter eggs |
| O | Protetores de tela | 🟢 | Menu Iniciar + Personalizar (XP); ociosidade opcional, desligada por padrão; respeita `prefers-reduced-motion`; nunca com jogo, chat ou formulário aberto | — |
| G | Easter eggs | 🟢 | Lista no catálogo de conquistas; pastas ocultas, códigos, cliques no museu | Conquistas |
| K | Acessórios do bichinho | 🟡 leve | Inventário do catálogo; desenho do acessório por cima do sprite atual. Exige **uma linha** nova em `bichinho.js` (um gancho de desenho), sem mudar o resto | Conquistas |
| H | Quiz de personalidade de marca | 🟢 | App novo, sem IA; resultado salvo no navegador e, com consentimento, levado ao diagnóstico/briefing | — |
| I | Diagnóstico de marca | 🟢 | App novo baseado só nas respostas dadas (regras, sem inventar dados); gera resumo e abre o Briefing.exe | Quiz |
| J | Identidade expressa | 🟢 / 🟡 IA | Paletas e pares tipográficos por regras (fontes locais, a CSP não permite Google Fonts); IA opcional depois | Quiz, diagnóstico |
| D | Briefing.exe com IA | 🟡 | Versão guiada sem IA já; a conversa com IA precisa de crédito e de liberação da regra das agentes. Destino: `lead` (visitante) ou briefing do projeto (cliente) | Decisões 2 e 3 |
| P | Museu da internet antiga | 🔵 | Janela nova com salas; textos e ilustrações próprios (SVG/pixel feitos aqui), sem logos e prints de terceiros | Seu aval nos textos |
| F | Missões e eventos | 🟢 | Missões descritas no mesmo JSON do catálogo (passos = eventos); progresso salvo | Conquistas, museu |
| A | Flogão / páginas pessoais | 🟡 | Precisa de "usuário cadastrado" para visitantes; reaproveita `gallery`, `uploads`, moderação dos scraps | Decisão 1 |
| L | Presentes e figurinhas | 🟡 | Enviar para alguém exige destinatário com conta; para visitantes, dá para anexar figurinha ao scrap (que já é moderado) | Decisão 1 |
| M | Desafios nas comunidades | 🟡 | Tabela nova de desafios/entradas com status de moderação (igual aos scraps); bloco novo nas páginas de comunidade | Decisão 1 (votação) |
| N | Cabine de webcam | 🟢 | Câmera só após clique e autorização do navegador; alternativa por upload; tudo local; nada é enviado sem a pessoa publicar | Flogão para publicar |

## 3. Decisões que são suas

1. **Contas de visitante ("usuários cadastrados").** Hoje só existem administradora e clientes. Opções:
   - (a) acrescentar o papel `membro` na tabela `users`. No SQLite, isso exige copiar a tabela para uma nova (a regra `CHECK` não pode ser alterada). A cópia não apaga nada, mas toca a tabela de login. Faria com backup automático e teste antes.
   - (b) uma tabela separada `membros`, com login próprio. Não toca em nada do que existe, mas é um segundo login, e o prompt pede para evitar sistemas paralelos.
   - (c) por enquanto, sem contas: o progresso dos visitantes fica no navegador, e o Flogão, os presentes e as votações esperam.

   **Recomendação:** (a), com backup.
2. **IA no Briefing.exe e na Identidade expressa:** só quando houver crédito na API. Os limites sugeridos são por pessoa e por dia (como já existe para a Nena).
3. **Regra das agentes:** o Briefing.exe com IA seria uma agente nova ou a Nena/Nany. Pela regra atual, isso espera o treinamento. Até lá, ele funciona como entrevista guiada sem IA.
4. **Moderação:** Flogão, desafios e presentes geram conteúdo de visitantes. Proposta: tudo entra como "pendente" e aparece na Central para você aprovar, como os scraps.

## 4. Riscos de regressão e como evitar

| Risco | Prevenção |
|---|---|
| CSS novo vazar para telas antigas | Todo CSS novo com prefixo próprio (`.cq-`, `.pt-`…), em arquivos novos carregados sob demanda; nada de seletor global |
| Mudar comportamento de jogos | Jogos não são editados; conquistas leem o estado salvo (ex.: fase do bichinho) sem alterar o jogo |
| Migrações destrutivas | Só `CREATE TABLE IF NOT EXISTS`; nenhuma coluna existente é alterada ou apagada |
| Sons automáticos | Conquistas e apps novos não tocam som sozinhos |
| Peso no carregamento | Apps novos só carregam o script quando a janela é aberta |
| Abuso e spam | `rateLimit` por IP e por conta, tipos de evento em lista fechada, moderação antes de publicar |
| Dados pessoais e comerciais | Respostas de quiz e diagnóstico ficam no navegador até a pessoa decidir enviar; envio só com consentimento explícito |

## 5. Plano em ciclos

1. **Ciclo inicial (feito agora):** auditoria, este documento e a base compartilhada de conquistas e inventário, com catálogo em JSON (novas conquistas e missões sem reprogramar), API, biblioteca no navegador, aviso visual "Conquista desbloqueada" e testes. Primeira ligação, só leitura: conquista do bichinho adulto.
2. **Entretenimento:** Paint e memes, protetores de tela, CAOS.EXE, primeiros easter eggs, acessórios do bichinho.
3. **Marca (sem IA):** quiz, diagnóstico, identidade expressa, Briefing.exe guiado, que vira `lead` ou briefing do projeto.
4. **Exploração:** museu, missões ("Operação: Salve a Internet de 2005"), segredos conectados.
5. **Social (depois da decisão 1):** contas de membro, Flogão, cabine de webcam com publicação, presentes e figurinhas, desafios com moderação.
6. **IA (depois das decisões 2 e 3):** conversa do Briefing.exe e sugestões por IA na identidade expressa.

Cada ciclo termina com: testes novos + os antigos passando, conferência no navegador (computador e celular) e este documento atualizado.

## 6. Ciclo inicial: o que foi entregue

- `conteudo/conquistas.json`: catálogo de conquistas, itens (cosméticos) e missões. Cada conquista diz qual evento a destrava (`evento`), quantas vezes (`vezes`) e que item entrega (`item`). Cada missão lista passos (eventos) e uma recompensa. Para criar novas, basta editar esse arquivo.
- `src/conquistas.js`: tabelas novas `conquistas_eventos`, `conquistas_obtidas` e `inventario` (só `CREATE TABLE IF NOT EXISTS`). Rotas:
  - `GET /api/conquistas`: catálogo, mais o progresso de quem está logado.
  - `POST /api/conquistas/evento`: registra um evento da lista fechada, com limite de envios, e devolve o que foi destravado.
- `public/assets/conquistas.js`: `MaryConquistas.registrar(evento)`. Visitante: progresso no navegador. Pessoa logada: progresso no servidor, juntando o que fez antes de entrar. Mostra um aviso visual sem som. Lê a fase do bichinho sem mexer no jogo.
- `test/conquistas.test.js`.

## 7. Contas de membro (decisão 1: papel `membro`), feito em 22/11/2026

- **Migração** (`src/membros.js`, roda uma vez ao iniciar):
  - Antes de tudo, faz um backup completo do banco em `<DATA_DIR>/backups/membro-*.db`.
  - Copia a tabela `users` para uma nova, que aceita `membro`, e confere: mesma contagem de linhas e chaves estrangeiras íntegras. Se algo falhar, nada muda.
  - Se o backup não puder ser feito, o site segue normal e só o cadastro de membro fica desligado.
  - Já rodou no banco de desenvolvimento: 4 contas preservadas e backup válido.
- **Segurança:** um membro é **visitante** em tudo o que já existia (Área do Cliente, Central, APIs antigas). Só `/api/membro/*` e `/api/conquistas/*` enxergam a conta. Se um membro abrir `/cliente`, é levado para `/?conta=1`.
- **Cadastro** (`POST /api/membro/cadastro`):
  - Pede nome de 2 a 40 caracteres, e-mail, senha de 10 caracteres ou mais, confirmação de 13 anos ou mais e aceite da política.
  - Limite de 3 cadastros por hora por IP.
  - A pessoa já entra logada, e o progresso de visitante vai junto para a conta.
- **Login:** o mesmo `/api/login` de sempre.
- **Exclusão** (`POST /api/membro/excluir`): exige a senha e apaga de vez o nome, o e-mail, as conquistas e os itens (LGPD).
- **Janela "Minha conta"** (`public/assets/conta.js/.css`):
  - Fica no menu Iniciar público.
  - Tem as abas Entrar e Criar conta e mostra conquistas, itens e missões.
  - Tem os botões Sair e Excluir minha conta.
- **Política de privacidade:** ganhou uma linha sobre a conta de membro e um parágrafo sobre o cookie e o progresso no navegador.
- **Ainda não feito:** lista de membros na Central, para a administradora ver ou bloquear contas.

## 8. Ciclo de entretenimento, feito em 22/11/2026

Tudo novo vive em `public/assets/os-apps.js/.css` e em `public/assets/apps/`. Os apps só são baixados quando abertos.

- **Menu Iniciar** (site público e Área do Cliente): itens novos Bloco de notas (só no site público), Paint MA RY, Criador de memes e Protetores de tela.
- **Bloco de notas = recados:** é o jeito de deixar um recado para a MA RY.
  - Usa o mesmo envio dos recados (`/api/scraps`). O recado entra como pendente e só aparece depois da aprovação na Central.
  - O link "Deixar um recado 💌" do perfil abre o Bloco de notas.
  - Se a pessoa fechar com texto escrito, ele pergunta antes.
- **"Scraps" virou "Recados" no texto visível** (pedido da fundadora): menus, abas, contadores, títulos, botões e a Central. Endereços (`?aba=scraps`, `/api/scraps`), tabelas e classes continuam iguais. O formulário antigo da aba Recados continua lá.
- **Paint MA RY:**
  - Ferramentas: lápis, pincel, spray, borracha, balde de tinta, conta-gotas, linha, retângulo, elipse, texto e 12 carimbos.
  - Duas cores (clique esquerdo e direito), paleta de 28 cores e outra cor à escolha.
  - Desfazer e refazer (Ctrl+Z e Ctrl+Y) e abrir imagem do computador.
  - Salvar PNG e "Usar no meme". Tudo no navegador. Salvar destrava "Picasso do Paint".
- **Criador de memes:** 5 modelos próprios (Clássico, Ninguém/Eu, Expectativa × Realidade, Plaquinha e Tela azul), sem imagens de terceiros. Aceita imagem do computador ou do Paint e salva em PNG. Salvar destrava "Fábrica de memes".
- **Protetores de tela:**
  - Canos 3D, logo quicando, estrelas e labirinto.
  - Ociosidade desligada por padrão (opções de 1, 3, 5 ou 10 min). Nunca por cima de jogo, app, conversa, wink ou formulário.
  - Com "menos movimento" ligado no aparelho, não liga sozinho e a visualização fica parada.
- **CAOS.EXE:** tela azul de mentira com frases da MA RY. Qualquer tecla ou clique fecha. Não abre se a pessoa estiver escrevendo, com formulário preenchido ou com Paint ou meme sem salvar.
- **Easter eggs** (contam para "Curiosidade nível hacker"):
  - código Konami
  - digitar "caos" ou "2005" fora de campos de texto
  - clicar 5 vezes no logo
  - "Nova pasta (2)" quase invisível na área de trabalho do XP (duplo clique)
  - Os três últimos abrem o arquivo secreto `LEIA-ME_SECRETO.txt`, que conta como passo da missão.
- **Acessórios do bichinho:**
  - Boné, Asinhas de 2005 e Fone de MP3, desenhados em pixel por cima do bichinho.
  - `bichinho.js` ganhou uma única linha, um gancho protegido por try. O resto do jogo não mudou.
  - Em "Minha conta", cada acessório tem o botão "Usar no bichinho".
  - Por enquanto, o boné vem do bichinho adulto e as asas, da missão. O fone ainda não tem conquista que o entregue.

## 9. Ciclos de exploração, marca e social, feito em 22/11/2026

Os novos apps ficam em **Iniciar → Todos os programas** (Criatividade, Marca, Explorar, Social; Administração só para a fundadora). Arquivos em `public/assets/apps/`.

- **Museu da Internet Antiga** (`museu.js`):
  - 7 salas, 21 objetos com textos próprios e curtos, sons só no clique (modem e toque polifônico).
  - A lupa secreta na sala 7 é um easter egg e abre o arquivo secreto.
  - Conquistas "Guardiã(o) da memória" (21 objetos, entrega o Fone de MP3) e "Guia oficial do museu" (missão "Turnê pelo museu").
  - Com o museu, a missão "Salve a Internet de 2005" agora pode ser concluída.
- **Quiz de personalidade de marca, Diagnóstico e Identidade expressa** (`marca.js`):
  - Sem IA. O diagnóstico usa só as respostas, e a identidade é um estudo preliminar com paletas, fontes básicas e aplicações demonstrativas.
  - Resultados ficam no navegador só com autorização (`mary-marca`) e podem ser reaproveitados entre as ferramentas.
- **Briefing.exe** (`briefing.js`):
  - Entrevista guiada de 9 perguntas, sem recomendar serviços, que gera um briefing editável (copiar, baixar .txt ou enviar).
  - O envio usa `/api/community-contact` e vira lead "Site · briefing-exe".
  - Pode reaproveitar quiz e diagnóstico, com autorização.
- **Social** (`src/social.js`, telas em `social.js` e `cabine.js`):
  - **Flogão:** página pessoal do membro, com tema, fundo, bio, figurinhas das conquistas, modo privado, fotos (até 3 por dia) e livro de visitas. Tudo entra pendente e só aparece com aprovação. Denúncia em cada foto e página.
  - **Cabine de webcam:** câmera só após clique e autorização, ou foto enviada. Filtros (P&B, sépia, rosa, pixel, VHS, webcam 2005), molduras, adesivos e tirinha de 4 fotos. Baixar ou publicar no Flogão ou num desafio. Nada é enviado sozinho.
  - **Presentes:** 8 presentes, mensagem de até 140 caracteres, até 10 por dia e 3 por dia para a mesma pessoa. Quem recebe pode bloquear.
  - **Desafios criativos:** 3 iniciais (Meme da burocracia, Capa de CD fictícia, Mascote do sono). Uma participação por pessoa, aprovação antes de aparecer, reações (💗😂💡, sem ranking) e destaques escolhidos pela fundadora. Aparecem num bloco novo nas páginas das comunidades com desafio ativo.
  - **Publicar:** Paint, Criador de memes e Cabine têm "Publicar", que manda para o Flogão ou para um desafio.
- **Moderação** (só a administradora; menu Iniciar da Área do Cliente e "Todos os programas"):
  - aprovar ou recusar fotos, recados e participações
  - escolher destaques e mandar para a Lixeira
  - resolver denúncias
  - **lista de membros**, com suspender e reativar (membro suspenso tem a sessão encerrada e passa a ser visitante)
  - criar, encerrar e reabrir desafios
- **Tabelas novas:** `flogao_perfis`, `flogao_posts`, `flogao_recados`, `presentes`, `bloqueios`, `membros_status`, `denuncias`, `desafios`, `desafio_entradas`, `desafio_reacoes`. As de conteúdo entram na Lixeira.
- **Testes:** `test/social.test.js`, com 4 testes, cobre moderação, privacidade, limites, bloqueio, desafios e suspensão. Total: 50 testes.

### O que depende da fundadora
- Mudar o projeto para uma pasta permanente (hoje está numa pasta temporária ligada à conversa).
- Licença do áudio do wink "Não clique" (`nao-me-clique-1210.mp3`).
- Decisões da Nena, prints do PortexLite e do Sentinella, chave da API (pela Central) e treinamento das agentes.
- Versões com IA do Briefing.exe e da Identidade expressa, quando houver crédito e as agentes estiverem treinadas.

## 10. Ajustes pedidos pela fundadora, feitos em 22/11/2026
- **"O Flogão vai ser o Burn Book"** (escolha: juntar os dois):
  - O app dos visitantes passou a se chamar **Burn Book** (abas "Burn Book da galera" e "Meu Burn Book").
  - A página `/burn-book` da Mary continua igual, com os posts dela, e ganhou no fim a seção "📸 Burn Book da galera", com as fotos aprovadas mais recentes (`GET /api/flogao?recentes=1`).
  - Endereços internos (`/api/flogao`) e tabelas não mudaram.
- **Cabine de webcam com cara de câmera digital rosa** (referências enviadas):
  - Corpo rosa com alça de miçangas e tela com REC, tempo, ícones e painel de filtro, moldura e zoom.
  - Botão de disparo redondo com coração, anel com DISP., filtro ◀ ▶ e moldura ▼, além de zoom, tirinha e miniatura da última foto.
  - Sem marcas de terceiros: "MA RY VIDEO" e "MA RY cam".
- **Molduras:** de 6 para 18 (Câmera digital, Filmadora Y2K, Quadro memphis, Polaroid, Burn Book, Figurinha, Fita adesiva, Neon MA RY, Capa de revista, Celular flip, Janela XP, Webcam 2005, Corações 8-bit, Corações, Glitter, Capa de CD, Ingresso de show e Nenhuma).
- **Filtros:** de 7 para 10 (novos: Y2K, Filme e Sonho). Formatos retrato, paisagem e quadrado.

## 11. Novos pedidos da fundadora, feitos em 22/11/2026
- **Cadastro do Burn Book dentro da própria janela** (antes abria "Minha conta" atrás da janela do app):
  - Agora a pessoa cria a conta ou entra ali mesmo e cai direto no "Meu Burn Book". A janela "Minha conta" também passou a abrir sempre por cima.
  - A conquista conta quando a publicação é **concluída** (o servidor devolve as conquistas e o aviso aparece na hora), mas a foto só é exibida depois da **aprovação** da fundadora.
- **Webcam:** a cabine pede permissão na própria tela ("Posso abrir a sua webcam?") antes do pedido do navegador.
- **Molduras:** galeria com prévia de cada uma das 18 molduras, usando a foto da pessoa.
- **Formulários fora do menu:** Quiz, Diagnóstico, Identidade expressa e Briefing.exe saíram de "Todos os programas". Os arquivos continuam no projeto.
- **Caderno de perguntas** (`src/caderno.js`, `public/assets/apps/caderno.js`):
  - Visitantes: 17 perguntas de caderno da escola, desenho e assinatura.
  - Clientes: 14 perguntas para a Mary conhecê-los, num caderno único e editável na Área do Cliente.
  - Só a administradora lê, em "Cadernos recebidos" (menu Iniciar da Área do Cliente e "Todos os programas"). Tem marcação de lido e envio para a Lixeira.
- **Museu:**
  - De 7 salas e 21 objetos para 14 salas e 61 objetos. Salas novas: telefones, música, TV e desenhos, material escolar, cheiros e sabores, brinquedos, moda.
  - Busca dentro do museu e botão "🔎 Ver fotos reais no Google" em cada objeto (abre o Google Imagens numa aba nova; nenhuma foto de terceiros é copiada para o site).
  - Alguns objetos abrem apps do site (caderno, bichinho).
- **Milhão de Lembranças** (`milhao.js`):
  - Jogo de 16 perguntas sobre os anos 2000, com a Nena de apresentadora e pontos de brincadeira (não é dinheiro).
  - Ajudas: Disquetes, Plateia do recreio, Pular e Parar. Guarda o recorde.
- **Agência MA RY: Missão Viral** (`agencia.js`):
  - Jogo leve de social media, com 6 clientes (fases) e 24 missões de três tipos: escolha, múltipla e ordem.
  - A Nany traz os clientes e os dados, e a Nena dá o retorno.
  - Estrelas, seguidores, cargos (de Estágio a Lenda do feed) e missão do dia com bônus.
  - Conquistas: Primeiro cliente feliz, Agência em alta, Lenda do feed.
- **Testes:** 52 (novo: `test/caderno.test.js`).

- **Sem textos de explicação** (pedido da fundadora): avisos, dicas e regras explicativas foram tirados dos apps novos. Ficaram só o conteúdo, os consentimentos obrigatórios (idade e política de privacidade) e o pedido de permissão da webcam.

## 12. Jogos interativos da Agência e fotos do museu, feito em 22/11/2026
- **Agência MA RY** abre num menu navegável pelas setas, com Caça aos Diamantes, Labirinto Viral e Missões. As missões aceitam teclado: 1–9 escolhem, setas andam entre as opções, Enter confirma. `window.MaryAgencia` compartilha as missões e a pontuação.
- **Caça aos Diamantes** (`aventura.js`):
  - Plataforma em canvas, leve, com Nena ou Nany. Controles: ← → ou A/D, ↑, W ou Espaço (pulo variável), E ou Enter (missão), P ou Esc (pausa), além de botões de toque.
  - Diamantes 3D com facetas e brilho, ícones 📷📱✉️📶 e inimigos Spam, Hater, Bot e Fake (pular em cima bloqueia).
  - Em cada fase, 4 balões de missão; a loja do cliente só abre com as 4 feitas.
  - Vidas, checkpoint no último balão feito e recorde de diamantes por fase. Pausa sozinho quando a aba fica escondida.
- **Labirinto Viral** (`labirinto.js`):
  - Labirinto próprio de 19×15, com curtidas ❤️ para pegar e os chatos Spam, Bot, Hater e Fake, cada um com um jeito de perseguir.
  - Os ícones 📷📱✉️📶 dão alguns segundos de "bloquear".
  - Fases mais rápidas, recorde, setas ou WASD e deslizar no celular. Conquista "Sem tempo para haters".
- **Museu:**
  - O botão "Ver fotos reais no Google" foi retirado (pedido da fundadora).
  - Os objetos podem ter fotos próprias: álbum "Museu" da galeria, com `project` igual ao id do objeto. A rota `GET /api/museu/fotos` serve essas fotos.
  - Para adicionar: `npm run foto-museu -- <imagem> <id-do-objeto> ["legenda"]`.
- **Personagem Mary (boneca cabeçuda):** foto da fundadora com fundo transparente (`public/assets/mary-cabeca.webp`), cabeça bem maior que o corpo. Personagem padrão na Caça aos Diamantes e no Labirinto Viral; Nena e Nany continuam como opção.
- **Fotos do museu:** a fundadora confirmou ter permissão para usar as fotos que enviou (telefone de disco, discador, disquete, CD escrito com caneta, lan house), mas os arquivos ainda não chegaram. Adicionar com `npm run foto-museu` quando chegarem.

## 13. Mais pedidos da fundadora, feitos em 22–23/11/2026
- **Ilustrações próprias do museu** (`museu-arte.js`): os 61 objetos ganharam desenho em SVG (paleta MA RY, traço ameixa), na vitrine e em tamanho grande na ficha. Fotos próprias, quando adicionadas, aparecem junto.
- **Gabaritei os Anos 00** (`anos00.js`):
  - 30 cartas de "Você já…?", como baixar música no Ares, jogar bets, pular elástico, ler o João Bidu e a Capricho, rodar Beyblade.
  - Responde "Já!" ou "Nunca" com mouse, S/N, setas ou 1/2, com comentário divertido a cada resposta.
  - No final, nota de 0 a 30, título, lista do que faltou viver e botão de copiar o resultado. Conquista "Gabaritei os anos 00".
- **Capa do caderno de perguntas no estilo scrapbook:** papel rosa, letras recortadas, estrelas amarelas de papel, corações e rabiscos de canetinha, strass e figurinhas (sem personagens de terceiros).
- **Ver como visitante:** item da administradora no menu Iniciar.
  - Liga um cookie `mary_visitante` que só vale quando a sessão real é de administradora e só tira permissões.
  - Enquanto ligado, aparece uma faixa no topo com "Voltar a ser administradora".
  - Rotas: `/api/visitante/entrar` e `/api/visitante/sair`.
- **Menu Iniciar no jeito do Windows XP:** poucos programas fixados (Bloco de notas, Caderno de perguntas, Paint) e "Todos os programas ▶" no fim da coluna, abrindo menus em cascata (Jogos, Criatividade, Explorar, Social, Acessórios e Administração), com mouse, setas, Enter e Esc. A logo do topo do menu fica branca, e a lateral direita usa a cor da personalização.
- **Boneca cabeçuda da Mary é a personagem única** da Caça aos Diamantes e do Labirinto Viral (a escolha de Nena e Nany foi retirada a pedido). Cabeça maior, vestido rosa e perninhas nos dois jogos.
- **Todos os programas** abre por cima da lateral direita do próprio menu (como no XP), crescendo para cima a partir do botão; pastas de A a Z e programas de A a Z dentro de cada pasta.
- **Molduras de imagem na cabine** (enviadas pela fundadora, em `public/assets/molduras/`): Adesivos brilhantes, TV rosa e Câmera rosa.
  - As de tela verde são recortadas no próprio navegador: o verde vira transparente e marca onde entra a foto.
  - Na de adesivos, o preto do meio e das bordas vira transparente, e os detalhes escuros dentro dos adesivos ficam.
  - Total: 21 molduras.
- **Todos os programas (versão final):** abre dentro do menu, ocupando exatamente o lugar da lateral direita.
  - Mostra as pastas de A a Z; clicar numa pasta mostra os programas dela de A a Z no mesmo lugar, com "◀ Voltar". Nada sai do menu.
  - Teclado: setas, Enter, ← e Esc para voltar.
- **Todos os programas (ajuste final, pedido da fundadora):** listas **brancas** no estilo XP, sem barra colorida e sem "Voltar".
  - As pastas sobem a partir do botão, e os programas da pasta abrem ao lado, como continuação.
  - As duas listas ficam sempre dentro da janela do Iniciar. A pasta aberta fica destacada na cor da personalização. Abre ao passar o mouse ou clicar, e funciona com o teclado.

## 14. Todos os programas no jeito do XP e calendário, feito em 22/11/2026
- **Todos os programas:** listas brancas que saem do botão, como no Windows XP. Primeiro vêm as pastas com ▶ (Acessórios, Administração só para a administradora, Criatividade, Explorar, Jogos, Social), depois uma linha e os programas soltos (Bloco de notas, Caderno de perguntas, Mary Player, Nena Messenger, Paint MA RY). A pasta abre ao lado, na altura dela. Clicar na lista não fecha o menu, e clicar fora fecha.
- **Calendário:** o relógio da barra de tarefas (site público e Área do Cliente) mostra a hora e a data embaixo. Ao clicar (ou Enter/Espaço), abre a janela "Data e hora", com o calendário do mês (◀ ▶ para trocar o mês, "Hoje", o dia de hoje destacado), um relógio de ponteiros com segundos, a hora digital e a data por extenso. Fecha no ×, com Esc ou clicando fora. Usa a cor da personalização.
- **Sem mexer no que existia:** a data fica num atributo `data-os-data` mostrado pelo CSS. Os relógios antigos continuam atualizando só a hora, do mesmo jeito. Código em `public/assets/os-apps.js` (bloco `calendario`) e estilos `.os-cal*` / `.os-relogio-cal` em `public/assets/os-apps.css`. No celular, o relógio com a data aparece compacto na barra.

## 15. Nena respeitando a visita, feito em 22/11/2026
- O aviso, a mensagem e a chamada de atenção não aparecem com jogo ou programa aberto (janelas antigas `.pub-win` e novas `.os-win`).
- Fechar o aviso no × encerra a sequência daquela visita (sem insistência).
- Nos álbuns de projeto (`/scrap/portexcondo`, `portexlite`, `sentinela`, `portextv`, `social-media`), a mensagem fala do projeto que a pessoa está vendo. No resto do site fica a mensagem-base.
- Chamar atenção: só depois de 5 min de inatividade, uma vez por visita, sempre em tela cheia e nunca no meio de um jogo. Regras completas em `documentacao/agentes/nena-documento-mestre-v1.md`, seção 12 (C1–C5).
- Pendente para a fase de código das agentes: mandar à Nena a página e o programa que o visitante está usando, para as respostas dentro do chat seguirem o mesmo contexto.

## 16. Ensaio da Nena, M no Iniciar e bichinho-aparelho, feito em 22/11/2026
- **Modo ensaio da Nena** (só a administradora liga): Iniciar › Todos os programas › Administração › "Ensaiar conversa com a Nena". A Nena responde com falas prontas, seguindo as regras dela: sem preço, sem prometer resultado, sem pedir senha, respeitando quem só quer passear e falando do projeto da página. Não usa IA, não gasta créditos e não grava nada no servidor. Uma faixa amarela "🎭 Modo ensaio" aparece na janela, com os botões **Testes** e **Sair**. O painel Testes simula a entrada da Nena (som de online), o aviso "Nena diz…" (som de nova mensagem), o chamar atenção em tela cheia e a checagem com jogo aberto. Winks e "Chamar atenção" dentro do chat também respondem. Arquivos: `public/assets/nena-ensaio.js` (novo), o desvio `postar()` em `chat.js` (só quando o ensaio está ligado e a assistente é a Nena) e o item no menu em `os-apps.js`. O ensaio vale só para a aba aberta (sessionStorage).
- **Botão Iniciar:** no lugar dos quadradinhos do Windows, aparece o M da logo MA RY em branco (regra `#xp-start .xp-logo` no fim de `site.css`), no site e na Área do Cliente.
- **Bichinho virtual com cara de aparelho:** casca de ovo com chaveirinho, tela com moldura clara e reflexo, botões A, B e C encaixados e furinhos de som. Dentro da casca ficam só a tela e os botões. Legenda, "Mudar nome", som, "Novo ovo" e as cores da casca vão para baixo do aparelho, sem passar das bordas. Também foi corrigido um problema antigo: as bolinhas de cor da casca apareciam brancas. Arquivos: `bichinho.js` (só move esses itens para `.bv-extras` e acrescenta a argola e os furinhos) e o fim de `central.css`.

## 17. Nena x Nany, MaryGochi e Cobrinha, feito em 22/11/2026
- **Nena só para visitantes, Nany só para clientes:** cliente logado não vê a Nena no site (`flutuantes.js` consulta `/api/membro/eu`). Na Agência, na Caça aos Diamantes e no Milhão de Lembranças, a guia é a Nena no site e a Nany na Área do Cliente (`GUIA` em `agencia.js`, `apres` em `milhao.js`). A descrição da Agência no menu não cita mais as duas. O que ainda falta no prompt da Nena está em `documentacao/agentes/nena-documento-mestre-v1.md`, C6.
- **MaryGochi:** novo nome do jogo do bichinho (menu do site, menu e janela da Área do Cliente, marca no aparelho). A bichinha agora é desenhada em traço liso, com olhos grandes com brilho, bochechas, laço, coroa e óculos, em vez de pixels. Ela ocupa o mesmo espaço do desenho antigo, então jogos, posições e acessórios continuam funcionando. A tela ficou menor dentro do aparelho.
- **Jogo das Amigas** (Iniciar › Todos os programas › Jogos; nome escolhido pela fundadora, antes "Cobrinha"): jogo da cobrinha em pixel, numa telinha verde de celular antigo dentro de um aparelho rosa. Come coraçõezinhos (+1) e, a cada 5, aparece um bônus que pisca (+5). A velocidade aumenta aos poucos e o recorde fica no aparelho. Comandos: setas ou W A S D e Espaço/P para pausar. No celular: deslizar o dedo na tela, ou o direcional ▲◀●▶▼, que também funciona com mouse. Pausa sozinha quando a aba fica escondida. Arquivos: `public/assets/apps/cobrinha.js` e `cobrinha.css`.
- **Mural de atualizações (início):** o cartão "Álbuns de projetos" agora repete as logos dos 5 projetos (PortexCondo, Sentinella, PortexTV, PortexLite, Social Media), iguais às da lateral "álbuns de projetos", no lugar dos links só de texto (`views/index.html`).

## 18. Refinamentos de 23/11/2026 (jogos, interface e login)
- **Contatos escondidos** em depoimentos e recados publicados (`src/contato.js`, teste `test/contato.test.js`): site, @, telefone e e-mail viram "🔒 contato oculto" só no que o público vê. O original continua guardado, e na aprovação a Mary vê como vai aparecer. Os formulários avisam que o contato não é divulgado.
- **Cabine de webcam:** a tirinha de 4 fotos sai com a moldura escolhida no download (a foto única já saía). 10 molduras novas: Scrapbook, Perfil 2004, Janela de chat, Fita VHS, Selo de carta, Arco-íris, Noite de estrelas, Bolhas de sabão, Lacinhos e pérolas, Docinho.
- **Cursor universal** (fim de `pink-cursor.css`): o mouse escolhido vale no site todo, inclusive nos botões de fechar das janelas. Ficam de fora só os campos de texto e a área de desenho do Paint.
- **Todos os programas sem repetição** (`gruposCascata` em `os-apps.js`): cada programa entra numa pasta só, e os soltos no fim da lista não repetem o que já está nas pastas.
- **Login:** identidade "MA RY · Caos, Criatividade e Soluções" (sem "MA RY OS"). Clientes e administradora já entram pela mesma tela (/cliente), e o servidor decide pelo papel.
- **Milhão de Lembranças:** a Mary cabeçuda é a apresentadora oficial, no site e na Área do Cliente. Ela tem reações (oi, suspense, feliz, triste, vitória), falas irônicas no tom da MA RY e um cenário de auditório com holofotes, luzinhas, selo AO VIVO e placa de APLAUSOS. Respeita "movimento reduzido". Regras, escada, ajudas e recorde continuam iguais.
- **Campo Minado:** níveis Iniciante, Intermediário e Avançado. Botão ⛏️/♥ para marcar no celular, tecla F, quadro de recordes por nível, tela de fim de partida (vitória ou "coração partido") com "Jogar de novo", e números e foco mais legíveis. A lógica central continua a mesma: primeiro clique seguro, abrir os vizinhos pelo número, contador e cronômetro.
- **MaryGochi:**
  - **Corações (♥) como moeda.** Saldo no aparelho e na lojinha. Começa com 30 e ganha a mesada do dia (+10), o Glitter Dance (+2 por rodada, +3 de bônus a cada 3 rodadas perfeitas), o Pega corações (metade dos corações pegos), a faxina (+2) e o carinho (+1, até 5 por dia).
  - **Lojinha com 28 comidas** em 5 categorias (doces, frutas, refeições, bebidas, especiais), com preços diferentes, desenhadas no mesmo traço liso da Glitter (`comidaArte`). Sem saldo, aparece uma mensagem divertida.
  - **Lancheira (inventário):** comprar, guardar e dar.
  - **Reações exclusivas:** algodão-doce, sorvete, chiclete, cafezinho, bolo, estrelinha, pimentinha e poção. A estrelinha e a poção também curam.
  - **Medidores em barra** de fome, alegria, energia e limpeza.
  - **Glitter Dance** no lugar do "Adivinha": ela dança uma sequência (⬅ ➡ ⬆ 🌀), você repete pelos botões, pelas setas ou pelos botões A/B/C, e a sequência cresce e acelera a cada rodada. Guarda o recorde.
  - **Progresso antigo preservado:** os campos novos entram com valor padrão, e um ovo novo mantém o cofrinho e a lancheira.

## 19. Área do Cliente, Mensagens, painel administrativo e segurança (23/11/2026)
- **Tema global (Área do Cliente):** a cor escolhida em "Personalizar" (ou o rosa oficial #FB0790/#B03D9F, se nenhuma foi escolhida, e não mais o azul do XP) pinta a barra de tarefas, o Menu Iniciar, as janelas (barra, borda, botões), os cartões, botões, campos e títulos dentro das janelas, os programas (`.os-win`), o calendário, as listas de "Todos os programas" e as Mensagens. Os tokens `--tema`, `--tema-claro`, `--tema-escuro` e `--tema-tinta` ficam no fim de `public/assets/xp.css`. O `xp.js` também copia a cor para a raiz da página. Documentos assinados não mudam.
- **Menu Iniciar do cliente:** Meus Projetos, Contratos e Documentos, Arquivos, Mensagens ("Conversa direta com a Mary"), Aprovações, Briefings, Atendimento com Nany e, separados sob o rótulo **Diversão**, o Mary Player e os jogos. À direita ficam Meu Perfil, Personalizar, Depoimentos, Contrato e Entregas, **Segurança da conta**, Ajuda e Site.
- **Janelas:** minimizar, maximizar e fechar já existiam em todas, e o arraste já ficava dentro da tela. Agora, quando a tela muda de tamanho (girar o celular), as janelas abertas voltam para dentro (`trazerParaTela` em `os-apps.js`).
- **Permissões no servidor (auditoria):** a nova bateria `test/permissoes.test.js` confirma que o cliente é barrado em todas as rotas administrativas (leitura e escrita), que o visitante é barrado, que um cliente não vê nem abre pela URL o projeto de outro e que `?cliente=` de outra pessoa é ignorado. A lixeira e "Contas e Integrações" do cliente mostram só os itens dele.
- **Mensagens Mary ↔ cliente:** o módulo "Mensagens" (antes só a lista de solicitações) virou uma conversa humana e privada por projeto, guardada no próprio projeto (`mensagens` no JSON, sem tabela nova; projetos antigos começam com a conversa vazia). Tem balões estilo messenger, horários, separação por dia, anexos (usam o envio de arquivos do projeto, imagens aparecem na conversa), "✓ enviada / ✓✓ lida", som de nova mensagem, atualização a cada 12 s e aviso no sininho para o outro lado. A **caixa de entrada da Mary** (programa "Mensagens dos clientes") mostra as conversas com não lidas primeiro (`/api/mensagens`, só admin). As solicitações formais continuam abaixo, como antes. A Nany não escreve nem responde aqui. Arquivos: `public/assets/mensagens.js`, `public/assets/apps/mensagens-admin.js`, ações `mensagem` e `mensagens_lidas` em `src/projects.js`, avisos em `src/negocios.js`. Testes: `test/mensagens.test.js`.
- **Painel administrativo, fase 1 (parte):**
  - **Menu Iniciar da administradora por áreas**, em "Todos os programas": Central de Comando (Meu Painel, Agenda e reuniões, Tarefas e lembretes, Notificações), Clientes e Comercial (CRM e negociações, Clientes/contratos/documentos, Mensagens dos clientes, Atendimentos), Social Media e Criação (Projetos/entregas/aprovações, Cadernos recebidos), Financeiro (Contas a receber e a pagar) e Administração (Nana, Estúdio, Base de conhecimento, Winks, Moderação, Lixeira, Ver como visitante). Os itens de gestão deixam de se repetir na coluna da direita.
  - **Meu Painel** (`src/painel-admin.js`, `/api/painel-admin`, programa `apps/painel-admin.js`): 14 quadros com números reais do banco, cada um abrindo o lugar certo. São eles: mensagens não lidas, aguardando aprovação do cliente (silêncio não é aprovação), ajustes pedidos, entregas do período (contratadas x registradas, pelas regras de entrega dos contratos), prazos em 7 dias, solicitações abertas, recebimentos vencidos, a receber em 7 dias, recebido no mês (só o que foi marcado como pago), reuniões agendadas, negociações em andamento (e com retorno atrasado), tarefas abertas, atendimentos com novidade e documentos sem confirmação. Também mostra uma tabela de entregas por cliente. A ordem dos grupos pode ser trocada (↑ ↓).
- **Segurança da conta:** programa "Segurança da conta" (cliente e administradora), que mostra os aparelhos conectados e tem "Sair de todos os outros aparelhos" (`/api/sessoes`, `/api/sessoes/encerrar-outras`; nunca expõe tokens). Já existiam: senha com scrypt, token de sessão guardado só como hash, cookie HttpOnly e SameSite (Secure em HTTPS), sessão de 30 dias, bloqueio de 15 min por e-mail+IP depois de várias tentativas, login único em /cliente com o papel decidido no servidor.
- **Identidade:** o título da janela de administração passou de "MA RY OS · administração" para "MA RY · administração".

### Pendências registradas (não feitas nesta rodada)
- **Painel administrativo, fase 1 (resto):** ficha completa do cliente com abas de todo o histórico, contrato estruturado com campos financeiros (valor, forma de pagamento, renovação, obrigações) gerando entregáveis individuais com status, **calendário editorial** com ficha de post (tipo, legenda, CTA, pilar, campanha, canal) e fluxo Ideia → … → Publicado, e envio de post para aprovação com arte e legenda juntas e versões. Hoje a aprovação de entregas já existe por arquivo (com versões e "ajuste solicitado"), e as quantidades por contrato já existem nas regras de entrega do projeto.
- **Fase 2:** CRM com conversão de lead em cliente e lembretes, propostas, contas a receber geradas pelo contrato, cobranças, tarefas recorrentes.
- **Fase 3:** stories com prévia vertical, estratégia por cliente com versões, relatórios gerenciais, biblioteca de arquivos com filtros, área de SaaS (produtos, implantação, suporte), Nana ajudando na organização.
- **Área do Cliente:** "Meu Painel" do cliente e "Agenda e Reuniões" do cliente não foram criados (hoje a agenda é só da administradora; não há horário inventado).
- **Login:** verificação em duas etapas (MFA) obrigatória para a administradora, recuperação de senha pelo próprio usuário (hoje é por novo convite da Mary) e registro de aparelho/IP nas sessões (a tabela `sessions` não guarda isso). Tudo isso mexe no fluxo de login e precisa de decisão da fundadora sobre o método (app autenticador, e-mail).
- **Agentes:** `prompts/nena.md` (linha 5) ainda cita a Nany para clientes (regra C6). E quando o código das agentes for liberado, a Nany deve explicar que "Mensagens" é a conversa humana com a Mary.

## 20. Nome "MA RY OS" vira "MA RY" (23/11/2026)
Pedido da fundadora: "troca MA RY OS, só pra MA RY". Mudou só o que aparece para as pessoas:
- **Área do Cliente:** título "Configurar MA RY".
- **Agência:** a missão "Lançamento do site da MA RY".
- **Briefing.exe e ferramentas de marca:** rodapé e títulos dos textos exportados.
- **Cabine:** ingresso "ADMIT ONE · MA RY TOUR".
- **Criador de memes:** marca d'água "MA RY".
- **Textos:** três objetos do Museu, a Moderação ("Moderação da MA RY") e a tela do CAOS.EXE.
- **Conquista:** "segredo escondido no site da MA RY".
- **Celular:** nome do app ao instalar (`manifest.webmanifest`: "MA RY · Criatividade, Caos e Soluções", nome curto "MA RY").

Comentários de código, ids (`maryos`), nomes de arquivos e chaves salvas continuam iguais, para não quebrar nada nem perder progresso. A aparência e o funcionamento não mudaram.
- **Batalha Naval (23/11/2026):** os navios agora são rosa brilhante (degradê #FF7CC3 → #FB0790, com contorno). Para não confundir com o navio, o acerto ficou rosa-escuro (#A4086B) e o afundado ficou vinho (#5D2147). As regras não mudaram. Regras no fim de `central.css`.

## 21. Navios ilustrados, caderno, Stop, Forca e Pontos MA RY (23/11/2026)
- **Batalha Naval:** os navios viraram ilustrações planas em rosa, uma por tipo, desenhadas pela MA RY (não é cópia de imagem): porta-aviões com convés, torre e aviõezinhos, encouraçado com torres de canhão, cruzador com mastro e radar, submarino e destróier. Cada navio cobre as casas que ocupa, na horizontal ou na vertical, numa camada por cima da grade (`.bn-frota`). No mar do computador, o navio só aparece depois de afundado. Acerto e afundado ficam por cima do desenho. Arquivos: `batalha.js` (`naviosSvg`) e o fim de `central.css`.
- **Caderno de perguntas:** 20 perguntas novas para conhecer quem usa o site (faixa de idade, estado, trabalho, negócio, área, redes, tempo nas redes, conteúdo preferido, compras por post, marcas, dificuldades, como a MA RY pode ajudar, por onde chegou, aparelho, jogo favorito, o que faria voltar, o que faltou e a nota de 0 a 10). Todas são opcionais e nenhuma pede dado sensível. Estão em `src/caderno.js` (`PERGUNTAS.visitante`, agora com 37).
- **Stop MA RY (adedonha)** (`apps/stop.js`): capa estilo scrapbook, sorteio da letra e 8 categorias (Nome; Cidade/estado/país; Fruta/verdura/legume; Animal; Cor; Objeto; Profissão; Filme/série/novela), 90 s ou botão STOP. A Mary joga contra, com um dicionário próprio. Pontuação: 10 para resposta confirmada no dicionário e diferente da Mary, 5 se igual à da Mary ou fora do dicionário, 0 se não começar com a letra.
- **Forca dos Anos 90 e 00** (`apps/forca.js`): 54 palavras de tecnologia, cultura pop e música dos anos 90 e 2000, cada uma com dica. Teclado da tela e do computador, 6 erros, pontos por acerto e sequência.
- Os dois jogos estão em Todos os programas › Jogos. O visual fica em `apps/palavras.css`.
- **Pontos MA RY** (`src/pontos.js`, tabela nova `pontos` com CREATE TABLE IF NOT EXISTS, rota `/api/pontos`):
  - **Quais jogos rendem pontos:** Stop, Forca, Jogo das Amigas, Milhão, Campo Minado (vitória), Anos 00 e Glitter Dance.
  - **Onde ficam guardados:** só na conta (membro ou cliente). Sem conta, aparece o convite para criar uma.
  - **Limites contra pontos "fabricados":** cada jogo tem um máximo por partida e por dia, porque o jogo roda no navegador.
  - **Onde aparecem:** o saldo fica em "Minha conta", com o texto "podem virar desconto para fechar parceria; a Mary combina o valor". A Mary vê o ranking em `/api/pontos/admin`.
  - **Testes:** `test/pontos.test.js`.
- **Pendente (decisão da fundadora):** quanto cada ponto vale de desconto, qual o desconto máximo, se os pontos vencem e se valem para cliente atual ou só para novas parcerias. Até ela decidir, o site não promete valor nenhum, e a Nena continua sem falar de preço.
- **Forca da MA RY (23/11/2026):** agora tem dois temas, escolhidos na capa: **Anos 90 e 00** e **Marketing** (49 termos de métricas, estratégia, planejamento, formatos, copywriting, anúncios, vendas, redes e design, cada um com dica). A bonequinha é a **Mary cabeçuda** (foto `mary-cabeca.webp` sobre um corpinho desenhado). Quando perde, aparece "a Mary foi pra forca!". As palavras agora têm acento na tela (TRÁFEGO PAGO, MALHAÇÃO…), e o jogo aceita a letra sem acento. Tem o botão "Trocar tema". No menu, o jogo passou a se chamar "Forca da MA RY".

## 22. Central Jurídica e Contratual (23/11/2026)

**O que é:** uma biblioteca de minutas integrais e um sistema de contratos, termos e autorizações, ligado à ficha do cliente, ao CRM, aos projetos e ao financeiro. Tudo foi acrescentado; o módulo antigo de contratos (`src/arquivo.js`, `contratos/modelos/`) não foi alterado e continua funcionando.

### Minutas (`contratos/biblioteca/`)
- **39 minutas** em português jurídico claro, adaptadas à lei brasileira. São 14 contratos principais: social media, planejamento estratégico, design gráfico, identidade visual, conteúdo avulso, sites e lojas, software sob encomenda, licença SaaS, implantação e treinamento, suporte e manutenção, automação e integrações, agentes de IA, consultoria e serviços por módulos.
- Há também 24 complementares: NDA, proposta, ordem de serviço, anexo de escopo, prazos e valores, política de revisões, aprovação de conteúdo, entrega e aceite, alteração de escopo, orçamento adicional, aditivo, suspensão, notificação de pendência, notificação de inadimplência, rescisão, uso de marca e imagem, responsabilidade por materiais, credenciamento de acessos, DPA, política de privacidade, termos de uso do portal, cancelamento, reembolso e renovação, atendimento, homologação de software e entrega de acessos e ativos.
- A última é o **Termo de autorização de reprodução e divulgação de conteúdo para portfólio e promoção da MA RY**, opcional e independente da contratação.
- As cláusulas comuns ficam em `blocos/`: partes, prazos, aprovações, definições de revisão, financeiro, LGPD por tratamento, confidencialidade, atendimento, terceiros de tecnologia e disposições finais. As cláusulas obrigatórias de cada modalidade ficam no próprio arquivo dela.
- Cada cláusula é marcada como **legalmente necessária**, **comercialmente recomendada** ou **opcional** (pode ser retirada na geração). O formato está em `contratos/biblioteca/LEIA-ME.md` e os campos em `campos.json`.
- **Revisão jurídica humana:** os pontos gerais estão em `contratos/biblioteca/REVISAO-JURIDICA.md`. Os de cada minuta estão no campo `revisao_humana` dela e aparecem na Central.
- Nada foi inventado. CPF, CNPJ, endereço, dados bancários e valores vêm do cadastro; o que faltar vira **[PREENCHER]** e bloqueia o envio. O **sábado continua "a definir"** (campo `empresa.atendimento_sabado`).

### Sistema (`src/juridico.js`, rota `/api/juridico/...`)
- **Tabelas novas** (só `CREATE TABLE IF NOT EXISTS`): `jur_modelos`, `jur_modelo_versoes`, `jur_historico`, `jur_documentos`, `jur_eventos` e `jur_obrigacoes`.
- **Biblioteca de modelos:** cada modelo tem nome, categoria, descrição, versão, data, estado, cláusulas, anexos, campos dinâmicos e histórico. Os estados são Rascunho → Em revisão jurídica → Aprovado para uso → Arquivado.
  - Ao iniciar, o servidor importa as minutas novas da pasta, **sempre como "Em revisão jurídica"**.
  - Para aprovar, é preciso uma nota dizendo quem revisou.
  - Uma nova versão (colada na tela ou importada do arquivo) volta para revisão.
  - As versões não podem ser alteradas: um gatilho no banco impede.
- **Geração:** usa a ficha do cliente, os Dados da MA RY, as Configurações jurídicas e o CRM. As sugestões de escopo e serviço vêm da proposta do lead e só entram quando a Mary clica em "usar sugestão". **Só um modelo aprovado e sem pendências pode ser enviado.**
- **Tipo A (contratos):** o documento fica com "Assinatura pendente". O cliente envia o PDF assinado pelo gov.br e o documento passa a "em conferência". A Mary registra a evidência (método, conferência em validar.iti.gov.br e PDF) e só então ele vira "Assinado". Sem evidência, o sistema recusa.
- **Tipo B (termos e políticas):** o aceite é feito por caixa **nunca pré-marcada**, com a declaração própria do termo (ciência, concordância, autorização ou solicitação), incluindo o nome e a versão. O servidor confere o hash do texto lido, para garantir que a versão é exatamente a aceita.
- **Portfólio:**
  - as opções "Autorizo" e "Não autorizo" se excluem;
  - a caixa de leitura é separada;
  - dá para limitar por material e por canal, e nada vem marcado;
  - a retirada fica registrada e cria uma tarefa para a Nana remover as divulgações em até 10 dias úteis.
- **Registro imutável (`jur_eventos`):** gatilhos impedem alterar ou apagar. Cada registro guarda usuário, documento, versão, cópia integral do texto, data e hora, decisão, id do evento, IP, navegador e hashes encadeados.
  - Uma correção entra como evento novo.
  - Se a versão mudar de forma material, o botão "Pedir novo aceite" gera e envia a versão nova; a antiga fica no histórico.
- **Ligação com a operação:** com o contrato assinado, "Aplicar à operação" grava as revisões por entrega, os posts e stories por mês (regras do projeto), o plano SaaS e a recorrência no financeiro.
  - Revisões em branco usam o padrão escrito no texto (2).
  - Depois disso, o projeto **bloqueia** pela interface novos compromissos e mudanças no limite de revisões: só um **aditivo** altera. O aditivo encerra a recorrência antiga a partir da data de efeito, sem mexer no que já foi pago.
  - O contador de revisões fica em `/api/juridico/operacao/<projeto>`.
- **Acréscimos em arquivos existentes:**
  - `server.js`: cria o módulo;
  - `src/api.js`: a rota e a trava do aditivo antes de `applyAction`;
  - `views/painel.html`: uma tag `<script src="/assets/juridico.js" defer>`.
- `os-apps.js` **não** foi editado: os programas entram pelo registro público `MaryApps.APPS`.

### Telas
- **Mary:** menu Iniciar → **Central Jurídica**, com as abas Biblioteca, Gerar documento, Documentos, Registro de aceites, Portfólio e divulgação (com filtro de quem autoriza) e Configurações. Na janela Clientes, a ficha ganhou a aba **"Documentos, Termos e Autorizações"**.
- **Cliente:** menu Iniciar → **Documentos e Autorizações**. Ali ele lê, aceita, envia o PDF assinado, decide sobre o portfólio, retira a autorização e baixa o documento e o comprovante. Os avisos do sino abrem o programa.
- **Correção de 24/11/2026:** as janelas de confirmação (aprovar modelo, mudar estado, registrar correção, cancelar, aplicar à operação, retirar autorização) usavam `prompt`/`confirm`/`alert`, que alguns navegadores bloqueiam, inclusive o navegador do app do Claude. Nesses navegadores, os botões não faziam nada. Agora aparece uma caixa dentro da própria janela. O carregador (`public/assets/juridico.js`) pede o app e o CSS com a versão própria `VERSAO`: troque esse número quando mudar `apps/juridico.js` ou `juridico.css`, para o cache longo de produção não servir a versão antiga.
- **Pré-visualização (24/11/2026):** a Central ganhou a aba **"👁️ Pré-visualização"**.
  - Mostra qualquer modelo no formato de folha. Sem cliente, os campos aparecem em amarelo; com cliente, entram os dados da ficha e da MA RY.
  - Pode mostrar o tipo de cada cláusula.
  - O botão "Abrir em página inteira / salvar PDF" abre a página para imprimir.
  - Atalhos: botão "👁️ Pré-visualizar" em cada linha da Biblioteca e no detalhe do modelo.
  - Rota: `/api/juridico/modelos/<id>/previa` (`?formato=json`, `&cliente=`, `&classes=1`). A prévia não cria documento.
- **Páginas de impressão e comprovante:** `/api/juridico/documentos/<id>/imprimir` e `/api/juridico/eventos/<id>/comprovante`. Com `?baixar=1`, o arquivo é baixado.

### Testes
- `test/juridico.test.js` tem 7 testes. `npm test`: **81 passando** (74 antigos + 7 novos).
- **No navegador:** servidor isolado na porta 3200, com banco temporário apagado depois. Foram conferidos:
  - biblioteca, detalhe do modelo, aprovação e configurações;
  - geração com prévia e envio;
  - aceite de política e portfólio com limites;
  - envio de PDF pelo cliente (fica "em conferência");
  - registro de assinatura (recusado sem a confirmação);
  - aplicação à operação e trava do aditivo;
  - filtro de divulgação, aba na ficha e largura de celular.
- **Observação:** durante o teste, a ferramenta de pré-visualização abriu por engano o servidor "ma-ry-dev" (com `data-dev`) duas vezes, por poucos segundos. O único efeito em `data-dev` foi a criação das 6 tabelas novas e a importação das 39 minutas como "Em revisão jurídica", o mesmo que acontece no próximo início do servidor. Nenhum documento foi gerado e nenhum dado existente foi alterado.

### Decisões de 24/11/2026 (gravadas em `data-dev`, com backup antes em `data-dev/backups/antes-central-juridica-202611242352.db`)
- **Os 39 modelos foram aprovados pela fundadora.** Nota no histórico: "texto redigido com apoio da IA da MA RY, sem revisão de advogado(a) inscrito(a) na OAB, por decisão da fundadora". Os contratos levam só duas assinaturas, a da MA RY e a do cliente.
- **Atendimento aos sábados:** "somente com horário agendado previamente".
- **Encarregado de dados:** Mary, fundadora da MA RY, maryannagcvs@gmail.com.
- **Fornecedores que tratam dados:** Anthropic (IA), Google (Agenda) e o provedor de hospedagem, a ser informado quando o site for publicado.

### Pendências
- Conferir os Dados da MA RY (razão social, CNPJ e endereço).
- Assinatura eletrônica: não há integração com serviço de assinatura. O fluxo é gov.br com conferência manual.
- Reiniciar o servidor de desenvolvimento para carregar o módulo e rodar `npm run build` antes de publicar.
- O modelo antigo de contratos (janela Clientes → Contratos) continua ativo. Falta decidir se ele será aposentado em favor da Central.

## 22. Meu Insta em Movimento (24/11/2026)
Painel animado de acompanhamento de social media, que não é jogo. Fica na Área do Cliente (Iniciar, logo depois de Aprovações). A administradora vê em Todos os programas › Social Media e Criação.
- **Dados reais, sem cadastro novo:**
  - `src/quest.js` calcula as missões do mês a partir das regras de entrega do contrato do projeto (mensais e semanais, com prazo dentro do mês e da vigência).
  - Missão concluída é a entrega registrada pela MA RY.
  - Aguardando aprovação e ajustes vêm do fluxo de aprovação que já existe. Conteúdo aprovado NÃO conta como entregue.
  - Rota `/api/quest/:projeto?mes=AAAA-MM` (o cliente só vê o próprio projeto). Nome e @ do Instagram vêm da ficha e de "Contas e Integrações". Sem Instagram cadastrado, aparece o botão "Cadastrar meu Instagram". Com mais de um, dá para escolher.
- **Mapa** (`apps/insta.js` + `insta.css`):
  - Prado pastel, nuvens, árvores e pirulitos, estrada de bala sinuosa de baixo para cima.
  - Bandeira de Início, uma parada numerada por entrega, com ícone do tipo (post, story, reels, carrossel, campanha), e troféu de Fim do mês.
  - Paradas feitas ficam douradas com estrela, a atual pulsa em rosa, as futuras ficam claras. Barra "X de Y entregas", navegação de mês e aviso de aprovação pendente.
- **A Mary bonequinha** (foto da cabeça + corpinho igual à ilustração dela: camiseta rosa, corrente dourada, cinto, calça cargo rosa com bolsos, tênis branco, tatuagem de flores):
  - Respira parada, balança e mexe as pernas andando, pula ao chegar, aponta, espera (⏳) e comemora com os braços.
  - Anda pela curva da estrada (`getPointAtLength`) só quando há entrega registrada nova. Não volta à toa.
  - Quem volta depois de muitas etapas vê só o último trecho. O mapa acompanha a Mary.
  - Respeita o "movimento reduzido".
- **Clique na Mary:** balão com o que está registrado (o que falta, conteúdo, status, última atualização, próxima etapa e ação do cliente, com o botão "Ver e aprovar agora"). As frases são textos fixos, escolhidos conforme o registro, nunca inventados. Sem nada pendente: "Por aqui está tudo em dia!".
- **Clique numa parada:** detalhe da entrega com as 8 etapas (Estratégia → Publicação).
- **Mês completo:** a Mary vai até o troféu e aparece "MISSÃO CUMPRIDA! … Próxima fase desbloqueada: dezembro!".
- **Testes:** `test/insta.test.js`.
- **Pendências:**
  1. As etapas internas de cada post (estratégia, arte, legenda…) só vão acender quando o **calendário editorial** existir, porque hoje só a entrega final é registrada.
  2. Usar a **ilustração da bonequinha enviada pela fundadora como arquivo**: a imagem do chat não ficou salva no projeto. Hoje o corpo é um desenho no mesmo estilo.
- **Bonequinha oficial (24/11/2026):** a ilustração enviada pela fundadora virou `public/assets/mary-bonequinha.webp` (1129×1393, fundo transparente, 215 KB). No Meu Insta em Movimento, ela é a personagem que anda pela estrada e aparece no balão. As animações mexem a imagem inteira: respira parada, balança ao andar, pula ao chegar, comemora, espera (⏳) e aponta. Também respeitam o movimento reduzido. Fica resolvida a pendência 2 da seção 22.
- **Fogos de artifício na conclusão (24/11/2026):** quando a Mary chega ao troféu com todas as entregas do mês registradas, fogos tomam a tela inteira por cerca de 7 s. As cores são a paleta MA RY (#FB0790, #B03D9F, #FEFFC7, rosa-claro, amarelo, branco), com corações e um brilho a cada estouro. Disparam automaticamente uma vez por mês e por projeto. O cartão "MISSÃO CUMPRIDA!" tem o botão "🎆 Ver os fogos de novo" e um × para fechar, e um clique nos fogos encerra a festa. O movimento é calculado pelo tempo real, então dura o mesmo num celular mais lento. Com "movimento reduzido" ligado, não há fogos, só o cartão. Fica em `fogos()`, em `apps/insta.js`, e `.mi2-fogos`, em `insta.css`.
- **Login no estilo dos anos 2000 (24/11/2026):** a página `/cliente` usa fontes no estilo das redes sociais antigas (referência enviada pela fundadora). Os textos ficaram em Verdana, com as palavras-chave em negrito magenta (Conecte, Acompanhe, Compartilhe), o resto em cinza-escuro e os links em azul sublinhado ("Fale com a Mary pelo WhatsApp", "CONHEÇA MEU TRABALHO"). Os textos e os dados da MA RY continuam os mesmos. A pedido dela, saíram o slogan de baixo da logo e a linha repetida "MA RY · Caos, Criatividade e Soluções" (o rodapé continua). Os estilos ficam no fim de `site.css` (`.login-page …`).
- **Formulário do login (24/11/2026):** "E-mail:" e "Senha:" ficam ao lado dos campos, como na referência, com a dica cinza "ex.: voce@seunegocio.com.br" e um botão "Entrar" discreto. No celular estreito, os rótulos voltam para cima do campo. O funcionamento do login não mudou (mesmos campos, mesma rota). Arquivos: `loginForm` em `src/pages.js` e `.login-linha`/`.login-dica` no fim de `site.css`.

## 23. Jogos na Área do Cliente, "Ver como cliente" e boas-vindas com som (24/11/2026)
- **Jogos na Área do Cliente:** o submenu **Iniciar › Jogos** agora lista TODOS os jogos do site: os antigos (Campo Minado, Paciência, Batalha Naval, Blocos, MaryGochi) e os novos (Agência, Caça aos Diamantes, Labirinto, Anos 00, Milhão, Jogo das Amigas, Stop e Forca). Fica em `jogosNoSubmenu()`, em `os-apps.js`. Também foi corrigido o nome "APaciência" em Todos os programas.
- **"Ver como cliente"** (`/cliente?painel=1&visao=cliente`): mostra exatamente o que o cliente vê, sem itens de administração e com os itens do cliente (Meu Insta em Movimento, Documentos e Autorizações). Mudou em `central.js`, `os-apps.js` e `juridico.js`. O servidor continua sabendo que é a administradora, então só a interface muda.
- **Boas-vindas sincronizadas com o som:**
  - **O que acontecia:** a tela "bem-vindo(a)" aparecia antes de o som carregar, e quando o navegador bloqueava o som da página nova, ele tocava só no primeiro clique, fora de hora.
  - **Como ficou:** as boas-vindas acontecem no próprio clique em **Entrar** (`public/assets/boas-vindas.js`). A tela e o som começam juntos, e só depois que o som termina (no máximo ~6 s) o site segue para o painel, que não repete a tela nem o som. No primeiro acesso, a tela com o nome aparece no painel sem som.
  - **Medição:** som aos 129 ms e tela aos 157 ms do clique.

## 24. Sons e chegada da Nany, Iniciar do cliente e estrada em serpentina (24/11/2026)
- **Sons da Área do Cliente:**
  - **O problema:** abrir a Nany disparava o "chamar atenção" em tela cheia, com som de tremida. Dentro da conversa, ela chamava atenção depois de só 60 s.
  - **Como ficou:** abrir a conversa manda o wink "Oiii!" dentro do chat, igual à Nena, e o chamado só vem depois de 5 min parada, nunca com jogo ou programa aberto (`chat.js`).
- **Chegada da Nany igual à da Nena** (`nany-xp.js`), só para clientes (e para a Mary no "Ver como cliente"), depois que a tela de boas-vindas sai:
  1. Aos ~5 s, "Nany acabou de entrar", com o som de online.
  2. Em seguida, "Nany diz: Olá! Sou a Nany…", com o som de nova mensagem.
  3. Depois de 5 min sem mexer, chama atenção em tela cheia, uma vez.
  - Nunca aparece com a conversa, um jogo ou um programa aberto. Fechar o aviso ou "Não mostrar mais" respeita a escolha. Acontece uma vez por visita.
- **Iniciar do cliente no formato do site:**
  - **Coluna da esquerda:** só Meus Projetos, Mensagens, Aprovações, Meu Insta em Movimento, Atendimento com Nany e "Todos os programas ▶".
  - **Pastas dentro de "Todos os programas":** **Meu trabalho** (Contratos e Documentos, Arquivos, Briefings, Documentos e Autorizações), Jogos (todos), Criatividade, Explorar, Social e Acessórios (Bloco de notas, Mary Player).
  - **O que saiu:** a sanfona de jogos dentro do menu e o rótulo "Diversão".
  - **Arquivos:** classe `os-menu-cliente` (fim de `xp.css`) e grupos em `gruposCascata` (`os-apps.js`). A administradora continua com as pastas por área.
- **Estrada do Meu Insta em Movimento:** virou uma serpentina de curvas largas (seno achatado, desenhado ponto a ponto). As paradas ficam distribuídas por igual ao longo do comprimento, e a Mary segue a curva.
- **Testes:** conferido numa CÓPIA dos dados de desenvolvimento, já apagada, entrando como o cliente de teste. O banco original não foi tocado.
- **Estrada em formato de M (24/11/2026, referência da fundadora):** o mapa do Meu Insta em Movimento agora é em paisagem (800×470), com a pista no formato do **M da MA RY**: sobe, desce até o vale, sobe e desce, com cantos arredondados. A pista é rosa, com borda creme e brilho, e as paradas são discos creme distribuídas por igual ao longo do M (douradas com ⭐ quando registradas, e a atual brilhando). O cenário de doces é todo desenhado no próprio código, sem imagem pesada: céu lilás, montanhas lilás e azul, nuvens, dunas de creme, árvores de suspiro, pirulitos, canudinhos de wafer, sorvete, cupcake com cereja, donut com granulado e água azul. A bandeira de Início fica antes do M e o troféu de Fim do mês depois. A Mary anda em cima da pista, seguindo a curva. Arquivos: `geometria()`/`cenario()` em `apps/insta.js` e o fim de `insta.css`. Testado numa cópia dos dados (apagada).

### Meu Insta em Movimento sem projeto (24/11/2026)

A tela agora abre completa mesmo quando o cliente ainda não tem projeto: mapa em M, bandeira de Início, troféu de Fim do mês, Mary no começo do caminho, nome e @ do Instagram (ou o botão para cadastrar), navegação de meses e balão da Mary explicando que o caminho começa quando o contrato de social media começar. Nada de dado inventado: sem projeto, não há paradas. Alteração só em `public/assets/apps/insta.js` (`semProjeto` + `caminhoVazio()`), sem mudança no servidor nem no banco.


### Sons do login sem choque (24/11/2026)

Na tela de login (`#login-form`), a Nena não faz mais a chegada com som (aviso de online e mensagem): esses sons tocavam por cima do som de boas-vindas do botão Entrar. O botão da Nena continua na tela. Dentro da Área do Cliente a chegada da Nany segue igual (online aos ~5,5 s, mensagem ~2,5 s depois), conferida com uma cópia dos dados. Alteração só em `public/assets/flutuantes.js`.


### Sons do Labirinto Viral (24/11/2026)

Sons próprios, gerados no navegador (Web Audio, sem arquivo de terceiros), em `public/assets/apps/labirinto.js` (objeto `SOM`): vinheta de abertura (~1,5 s) ao começar a partida, vinheta curta ao passar de fase, "pop" ao comer cada curtida, brilho ao pegar um ícone 📷📱✉️📶, "zap" ao bloquear um chato e espiral descendo ao perder vida. Respeitam o som ligado/desligado do site (`MaryWinks.prefs`). Os arquivos de som do Pac-Man enviados não foram usados: são da Namco, sem licença.


### Refinos do Meu Insta em Movimento (24/11/2026)

Sem mudar o desenho: botão "+ Cadastrar meu Instagram" como pílula rosa tracejada (o tema da Área do Cliente o deixava cinza); botão "Voltar para este mês" quando se navega para outro mês; porcentagem na barra ("4 de 10 entregas do mês registradas · 40%"); legenda das paradas embaixo do mapa (entregue ⭐ / próxima parada / a fazer), só quando há entregas; dica ao passar o mouse em cada parada (tipo, número e prazo ou data da entrega); balãozinho da Mary um pouco mais alto, com rabinho, sem encostar no cabelo; destaque de foco/teclado nas paradas. Arquivos: `public/assets/apps/insta.js` e `insta.css`.


### Sonzinhos em todos os joguinhos (24/11/2026)

Kit próprio `public/assets/sons-jogos.js` (`window.MarySons.tocar(nome)`): sons curtos gerados no navegador (Web Audio), sem arquivo de terceiros, respeitando o som ligado/desligado do site (`MaryWinks.prefs`). Nenhum som em loop. O `os-apps.js` carrega o kit em toda página que abre os jogos (site e Área do Cliente).

- Caça aos Diamantes: pulo, diamante, ícone, bloquear hater, perder vida, vitória/derrota no fim.
- Agência (missões, inclusive dentro da Caça aos Diamantes): erro (0★), acerto (1-2★), vitória (3★).
- Gabaritei os Anos 00: carta virando a cada resposta, vinheta no resultado.
- Milhão de Lembranças: suspense ao marcar, acerto/erro, ajuda, vitória no milhão.
- Jogo das Amigas (cobrinha): começo, comer coração, bônus, fim.
- Stop: roleta da letra, início, contagem nos últimos 5 s, STOP e resultado (vitória/empate/derrota).
- Forca: acerto/erro por letra, vitória ou derrota.
- Campo Minado: clique ao abrir, marcar, explosão + derrota, vitória.
- Paciência: virar carta do monte, carta na mesa, encaixe na saída, vitória.
- Batalha Naval: água ou explosão (seus tiros e os do computador), vitória/derrota.
- Blocos: girar, encaixe da peça, linha completa, fim de jogo.

Labirinto Viral já tinha sons próprios; MaryGochi mantém os dele. Conferido no navegador (site e Área do Cliente, servidor de teste isolado), sem erros no console.


Paradas sem números (pedido da fundadora): cada parada mostra um ícone ilustrado na paleta MA RY conforme o tipo da entrega: câmera (post), claquete com play (reels), anel degradê com coração (story), cartões empilhados (carrossel), megafone (campanha) e presente (entrega). Entregue = disco dourado + estrelinha; próxima parada brilha e o ícone flutua; a fazer fica um pouco mais suave. No trecho já percorrido aparecem brilhinhos piscando entre as paradas. O número continua só na dica do mouse e na leitura de tela (`DESENHO` em `insta.js`).


- MaryGochi (`bichinho.js`): já tinha som 8 bits próprio (cliques, comer, Glitter Dance e Pega corações). Acrescentados, com o mesmo bip dele (respeita o "mudo" do bichinho): tilintar ao ganhar corações, bip baixo quando um coração cai no chão no Pega corações, dormir/acordar na luz, remédio e lojinha sem corações suficientes.
- Conferido: não há outros jogos no site além destes (o menu público usa os mesmos Campo Minado, Paciência, Batalha Naval, Blocos e MaryGochi).


### MaryGochi: banho, botões grandes, lojinha maior e prêmio por quadros cheios (24/11/2026)

Em `public/assets/bichinho.js` (estilos no fim de `central.css`):
- **Banho:** novo medidor 🛁 Banho (`p.banho`). Ela se suja com o tempo (-5/h acordada), brincando (-10 por jogo) e comendo (-2). Com o banho baixo aparecem manchinhas e mosquinhas; abaixo de 25 entra nos alertas. O banho tem animação de espuma e bolhas, +6 de alegria e +2 ♥ quando ela estava sujinha (abaixo de 60). O medidor de cocô passou a se chamar 🧹 Casinha.
- **Mais fácil de jogar:** barra de botões grandes embaixo do aparelho (Comer, Banho, Faxina, Brincar, Luz, Remédio, Status). Os botões A/B/C continuam funcionando.
- **Lojinha:** 17 comidas novas com desenho próprio (pudim, picolé, bombom, cookie, macaron, abacaxi, kiwi, laranja, pão de queijo, hambúrguer, batata frita, sushi, achocolatado, água de coco, chazinho, bombom de coração e gelatina arco-íris). Agora são 45. A prateleira rola quando há muitos itens.
- **Quadros cheios:** quando os 5 medidores estão em 90 ou mais (e ela não está doente, dormindo nem com cocô), ganha +15 ♥ com festa. Limite de 3 vezes por dia, com 2 h entre uma vez e outra, para não virar fábrica de moedas. Um aviso mostra quantos quadros estão cheios (x/5).
- Bichinhos salvos continuam: quem não tinha `banho` começa com 100.


### Stickers pré-carregados no Paint (24/11/2026)

Nova categoria **Stickers MA RY** no carimbo do Paint (logo depois de "Favoritos MA RY"), com 25 stickers desenhados em SVG próprio (`public/assets/apps/paint-stickers.js`, `window.MaryStickers`), no clima rosa anos 2000 das referências enviadas pela fundadora: coração em camadas, globo espelhado, cerejinhas, beijo, bolo de coração "eu sou um amor", spray anti-drama, lixeira "opiniões não pedidas", celular de flip, fita cassete, patins, rádio de fita, CD "mix do verão 2003", lua com soninho, estrela "hoje eu tô fofa", lâmpada de lava, cartinha, óculos de coração, tiara, "pronta pra festa", "vai dar certo, bb", gatinho fazendo a unha, batatinha, bolha de chiclete "POP!", disquete "meus segredos" e câmera digital. Cada um tem borda branca de adesivo. O tamanho segue o seletor Tamanho (28 = ~94 px). Ajustes em `paint.js` (só acréscimo) e estilo da grade no fim de `paint.css`.

As imagens de referência (fotos de atores e de crianças, personagens de desenho e logos como McDonald's, Barbie, Polly Pocket, Game Boy) **não** foram embutidas no site: são de terceiros, com direito autoral e de imagem. Se a MA RY tiver arte própria ou licenciada, dá para acrescentar à lista.


#### Stickers com a cara da MA RY (24/11/2026)

A pedido da fundadora ("mais estilo MA RY"), a categoria **Stickers MA RY** ficou com 44 stickers, nesta ordem:

- **Turma da MA RY** (ilustrações da própria marca, montadas num canvas com balão pink): Mary "Bonito não basta.", Mary "Faço programas. Dos que rodam.", Mary "Caos com método.", Nena "Deixa comigo.", Nany "Já achei seu arquivo!", Mary bonequinha e selo com o logo MA RY.
- **Frases na voz da MA RY** (SVG): janelinhas MA RY.exe/Aviso.exe/Erro.exe ("Isso não é processo.", "Era pra ser simples.", "Sem paciência. Com prazo."), balões ("Postar não é estratégia.", "Briefing? Que briefing?", "Faço programas. Dos que rodam."), etiquetas creme com sombra roxa ("Bonito não basta.", "Caos com método.", "Marketing chama. Atendimento decide."), estouros ("APROVADO! sem refação", "SAI DO LUGAR primeiro") e o selo "Criatividade, Caos & Soluções".
- **Objetos anos 2000** (os 25 anteriores) com a paleta oficial (#FEFFC7, #FB0790, #B03D9F) e o brilho de 4 pontas da MA RY.

No Paint, a turma aparece quando termina de montar (`window.MaryStickersPronto`). Conferido no navegador.

### Paint e Bloco de notas fecham de novo (24/11/2026)

Com desenho não salvo (Paint) ou recado não enviado (Bloco de notas), a janela perguntava com o `confirm()` do navegador. Alguns navegadores (inclusive o navegador embutido do app) bloqueiam essa caixinha e respondem "não" na hora, e a janela nunca fechava. Agora a pergunta aparece dentro da própria janela, no estilo do site:

- Paint: **Salvar e fechar** (baixa o PNG e fecha), **Fechar sem salvar** e **Voltar**. Sem desenho, fecha direto como antes.
- Bloco de notas: **Fechar sem enviar** e **Voltar**.

Arquivos: `apps/paint.js` (`aoFechar`), `os-apps.js` (`blocoDeNotas`), estilo `.pt-sair` no fim de `os-apps.css`. Conferido no navegador.

### MaryGochi: tela inteira, Shopping, 4 modelos e roupinhas (24/11/2026)

- **Tela:** a janela ficou larga, em duas colunas: o aparelho, os botões de cuidar e os medidores à esquerda; o Shopping e o Personalizar à direita. Cada coluna rola sozinha e tudo cabe na tela. O aparelho ficou maior (a telinha passou de 170 px para ~234 px) e as letras também. Em tela estreita (até 720 px) volta a ser uma coluna só. CSS no fim de `central.css`.
- **Personalizar:** 4 modelos grátis (Glitter clássica, Gatinha lilás com orelhas, Coelhinha creme com orelhas longas e Unicórnio menta com chifre dourado). Campo `p.modelo`.
- **Shopping:** dois departamentos, Comidinhas (a lojinha de antes, igual) e Roupinhas. São 13 roupinhas, uma por lugar: cabeça (boné, chapéu de bruxinha, tiara, gorrinho, florzinha, fone), rosto (óculos de coração, óculos escuros), pescoço (cachecol, colar de pérolas, gravatinha) e corpo (saia tutu, capa). Comprou, é dela para sempre: dá para vestir e tirar. Campos `p.guarda` e `p.veste`. Um ovo novo mantém o modelo e as roupinhas.
- Conferido no navegador num servidor de teste isolado (compra, vestir, tirar, trocar de modelo, layout). Na Área do Cliente usa a mesma janela `#xp-bichinho`, mas ainda não foi conferido no navegador.

**Perfumaria no MaryGochi (24/11/2026):** nova aba da lojinha com Ops!, Ma Chérie, Mamãe e Bebê, Petit e Capricho (7 a 12 ♥). Perfume não mata a fome: enche o Banho (+22 a +35) e a alegria, com nuvem perfumada de corações e uma fala própria. Vai para a "nécessaire" (aparece na lancheira, fora do menu Comer). Os vidrinhos são desenhados no código, sem logotipo das marcas; os nomes são das linhas reais, a pedido da fundadora.


## 25. Duelo de Algoritmos (24/11/2026)

Jogo de cartas "Batalha pela Atenção": MA RY contra o Algoritmo (IA). As regras vieram do protótipo que a fundadora mandou (`duelo_algoritmos.zip`, um `index.html` só; lido antes e sem nada executado de dentro dele). O visual segue a imagem de referência dela: rosa neon e roxo.

- **Arquivos novos:** `public/assets/apps/duelo.js` e `public/assets/apps/duelo.css` (prefixo `.du-`). O app registra `window.MaryAppsRegistro.duelo.montar(w)`.
- **Launcher:** em `public/assets/os-apps.js`, nova entrada `duelo` em `APPS` (janela de 1180 px) e no grupo `Jogos` de `GRUPOS`. Assim ele aparece em Iniciar › Todos os programas › Jogos e no submenu de jogos, no site público e na Área do Cliente, que usam o mesmo arquivo.
- **Pontos:** `duelo` entrou em `JOGOS_PONTOS` (`src/pontos.js`): até 60 por partida e 180 por dia. São 10 pontos por missão cumprida e mais 30 pela vitória, enviados com `MaryApps.pontuar('duelo', n)`.
- **Tela:** menu lateral (Início, Meu Deck, Coleção, Campanha, Duelo, Estatísticas, Configurações e Personalizar Fundo). No topo ficam as barras de Atenção (5.000 cada) e o título. No centro, o Campo de Batalha · Feed, com 5 casas de cada lado, a mão do Algoritmo virada e as pilhas. Também tem a bonequinha da MA RY com coroa, o robô do Algoritmo em CSS, o quadro de Turno/"Sua vez!" e os botões Invocar Carta, Equipar, Usar Efeito e Finalizar Turno. Embaixo ficam a Missão do Duelo (papelzinho creme), a mão em leque e o seletor de Fundo Personalizável.
- **Cartas:** são 60 (22 conteúdos, 4 deles lendários, 11 estratégias, 10 equipamentos, 8 ações e 9 armadilhas). Os nomes da referência foram mantidos (Reels Viral, Carrossel Estratégico, Stories Interativo, Storytelling Poderoso, Ring Light Profissional, Trend do Momento como Ação, O Sobrinho Faz Mais Barato como Armadilha, CTA Irresistível). A arte é um emoji grande numa moldura temática por tipo, e as lendárias têm brilho holográfico. Cada carta mostra o efeito que ela realmente tem: as frases do protótipo que prometiam efeitos não programados foram trocadas.
- **Mudanças nas regras do protótipo:** o campo passou de 3 para 5 casas, como na referência. Conteúdo recém-publicado (💤) só ataca no turno seguinte: sem isso, as partidas acabavam em 2 ou 3 turnos. Os efeitos agora são campos da carta, e não comparações pelo nome.
- **Campanha:** Algoritmo v1.0 (no máximo 2 cartas por turno), v2.0 (o do protótipo, que aprende) e v3.0 (+1 de Energia). Vencer uma versão libera a próxima.
- **"IA" do Algoritmo:** igual à do protótipo. Ele guarda neste navegador qual estilo (agressivo, equilibrado ou defensivo) venceu mais e prefere esse. Não usa IA generativa nem envia nada.
- **Armazenamento:** só `localStorage`, com o prefixo `mary-duelo-v1-` (deck, aprendizado, estatísticas, campanha, nível, fundo e o modo "Algoritmo rápido"). O fundo enviado pela pessoa é reduzido para 1280 px em JPEG e fica só no navegador.
- **Imagens e sons:** só da marca (`mary-bonequinha.webp` e `mary-cabeca.webp`). Robô, versos das cartas e fundos são CSS. Sons do kit próprio `MarySons`: carta, poder, explosão, moeda, erro, virar, clique, início, vitória e derrota.
- **Ajuste pedido pela fundadora na mesma sessão:** cartas com arte maior e mais personalidade. O fone de ouvido desenhado sobre a bonequinha foi tirado, porque "ficou nada a ver".
- **Conferido:** no navegador, numa aba nova com o dev server da porta 3000. O jogo abre por Iniciar › Todos os programas › Jogos, um duelo completo vai até "MA RY venceu!" com as 3 missões e o console fica sem erros. `npm test`: 84 passando.
- **Pendências:** conferir com uma conta de cliente logada na Área do Cliente (o código é o mesmo e não foi aberto logado). Rodar `npm run build` antes de publicar, para o `dist/` receber o jogo.

**Duelo sem rolagem (24/11/2026, pedido da fundadora):** a tela do duelo agora cabe inteira na janela, sem barra de rolagem.
- A janela do Duelo ocupa a altura da tela (`.du-win`: `100dvh - 60px`) e até 1320 px de largura. Campo, mão e lateral se ajustam à altura: casas do campo com `container-type:size`, mão em faixa compacta.
- **Nova forma de escolher a carta:** a mão virou uma faixa de cartas pequenas (as que custam mais Energia do que você tem ficam apagadas). A carta tocada aparece grande na lateral, com um botão só que muda de nome conforme o tipo: Invocar Carta, Equipar ou Usar Efeito. Clicar duas vezes na carta da mão continua jogando direto.
- A Missão do Duelo fica em cima da bonequinha, na coluna da esquerda. O seletor de fundo saiu da mesa e continua em "Personalizar Fundo". O robô grande da lateral saiu; o robô fica no placar do Algoritmo, e a versão do BOT aparece no quadro do Turno.
- **Conferido:** sem rolagem em 1366×768, 1280×650 e 920×700, com partida completa e o resultado dentro da janela. No celular (375 px) não cabe, então lá a tela continua rolando. `npm test`: 84 passando.

**Duelo sem rolagem em nenhum tamanho (24/11/2026, a fundadora reforçou: "não quero rolagem"):**
- A janela do Duelo ocupa a tela toda: largura `100vw - 16px` e altura `100dvh - 60px`, sem cobrir a barra do Iniciar.
- **Celular (até 720 px):** o menu vira uma linha só de ícones. O placar fica compacto. A lateral vira uma barra com Turno, o botão de jogar (o nome muda conforme a carta) e Finalizar Turno. As cartas da mão encolhem para caber todas. A missão, a bonequinha, o histórico e a carta grande somem nessa largura.
- **Telas baixas:** abaixo de 700 px de altura o logo do menu some. Abaixo de 560 px somem também a missão e o histórico.
- **Telas grandes:** as cartas do campo mantêm o formato de carta (5:7) e não esticam. Acima de 880 px de altura, a mão e os textos crescem.
- **Conferido sem rolagem e sem nada saindo da janela:** 375×812 (celular), 920×700, 1024×600, 1280×650, 1366×768 e 1920×1080. `npm test`: 84 passando.

## 26. Caça aos Diamantes v2 (24/11/2026)

Pedido da fundadora: não conseguia passar das fases; queria mais obstáculos, mais fases, obstáculos jogáveis e um coração que dá poder de correr mais rápido e derrubar inimigos só de encostar.

- **12 fases** (antes 6): cada cliente da Agência tem uma **Corrida** (só plataforma, termina na bandeira 🏁) e a fase de **Missões** (a antiga, com os 4 balões e o portão). A Corrida de um cliente abre quando as missões do anterior estão feitas (no jogo ou na Agência); a fase de Missões abre depois da Corrida. Quem já tinha concluído as missões de um cliente continua com as duas fases dele abertas. Progresso em `mary-agencia` (`aventura['<id>-corrida']`).
- **Obstáculos novos:** fogo do Cancelamento (pular por cima), Drone-robô voando de cima para baixo (passar por baixo quando sobe ou pisar), Troll que pula, plataforma "VIRAL" que vai e volta nos vãos largos, escadinhas de plataformas e megafone-mola 📣 que lança até plataformas altas com bônus. Chão comprido ganha dois obstáculos. A quantidade sobe a cada fase.
- **💖 Coração de Fã:** 1 por fase (2 a partir da fase 4). Dá 8 s de poder: corre 50% mais rápido, derruba qualquer inimigo encostando, passa pelo fogo, e devolve 1 vida (até 5). Barra de poder no placar e rastro de coraçõezinhos.
- **Bandeiras 🚩 de checkpoint** a cada ~800 px. Cair no buraco volta para a última bandeira; encostar em inimigo tira 1 vida e empurra para trás, sem voltar.
- **Justiça dos níveis:** buraco simples no máximo 130 px (o pulo cobre ~160 px); nada no ar a menos de 75 px do começo ou 140 px do fim de um chão (para a cabeça não bater no meio do pulo); fogo e inimigos longe da beira dos buracos. Conferido com um robô que joga o arquivo real fora do navegador (`sim-aventura.mjs`, não faz parte do site): ele termina 11 das 12 fases sozinho, e na 12ª fica no portão por ter pulado um balão (uma pessoa volta e responde).
- `npm run build` refeito depois da mudança; `npm test`: 85 passando.

**Jogos na Área do Cliente e no painel da administração (24/11/2026).** O Stop e o Milhão (e os outros jogos do MA RY OS) "não funcionavam" lá porque a regra `.client-os button` do `site.css` pintava todos os botões de rosa e, ao passar o mouse, trocava o fundo para rosa-claro: no Milhão as respostas ficavam com texto branco sobre rosa-claro, ilegíveis. A regra agora tem `:where(:not(:is(.ag,.av,.lb,.du-corpo,.a0,.mi,.cb2,.sp,.fc) *))` (mesma especificidade), então dentro das janelas dos jogos valem os botões de cada jogo, iguais aos do site público. Os outros programas (Caderno, Central Jurídica, Mensagens…) e a barra de título das janelas continuam com o botão rosa do painel. Jogo novo com classe própria no corpo precisa entrar nessa lista. Testado logado como cliente e como administradora de teste (senhas redefinidas em `data-dev/CONTAS-DE-TESTE.txt`).

## 27. Menus suspensos com a cara do site (24/11/2026)

A fundadora pediu que os submenus de "Todos os programas" (Acessórios, Criatividade, Explorar, Jogos, Meu trabalho, Social e as listas que abrem deles) tivessem a aparência do site: na Área do Cliente e na da administradora cada item aparecia numa caixinha com borda.
- Em `os-apps.css` (fim do arquivo): cartão branco-rosado com borda rosa arredondada e toque creme no canto, itens em pílula sem caixinha, ícone numa bolinha rosa clara, seta rosa e destaque rosa (`--xp-taskbar`, então acompanha a cor que a pessoa escolher para a barra). Separador pontilhado rosa.
- O mesmo visual vale para o submenu antigo de Jogos do painel (`.xp-jogos-sub`, antes azul do XP) e para os menus Arquivo/Editar/Exibir do Meu Arquivo (`.xpe-drop`, antes azul do XP).
- Conferido no site público e simulando o painel (com `xp.css`, `central.css` e `mobile.css` aplicados); não testado logada como cliente para não trocar a sessão aberta no navegador. Build refeito.

## 28. Stop e Milhão na Área do Cliente/administradora e cache dos apps (24/11/2026)

A fundadora relatou que o Stop e o Milhão "não funcionavam" no painel (cliente e administradora).
- Testado logada como cliente de teste e como administradora de teste (em `127.0.0.1`, para não trocar a sessão dela em `localhost`): os dois abrem pelo Iniciar › Todos os programas › Jogos, a partida roda até o fim e os pontos são gravados.
- **Capa do Stop no painel:** a regra `.client-os details` (xp.css/site.css) transformava o "Como funcionam os pontos" num cartão branco enorme, e o texto branco ficava ilegível sobre as bolinhas. Corrigido em `apps/palavras.css` (fim do arquivo); Stop e Forca carregam `palavras.css?v=2`.
- **Causa provável de "abrir a versão velha":** o carregador dos apps (`os-apps.js`) pedia todo app, CSS e sons com `?v=1` fixo, e o servidor em produção guardava qualquer `?v=` por 1 ano (`immutable`). Ou seja, depois de publicado, quem abriu um jogo uma vez ficaria com aquela versão para sempre.
  - `os-apps.js` agora usa a versão que o servidor carimba no próprio `os-apps.js` (`VER`) para apps, `os-apps.css` e `sons-jogos.js`.
  - `src/http.js`: cache de 1 ano só quando o `?v=` é a versão atual (`ASSET_VERSION`); qualquer outro (`?v=1`, `?v=2` escritos à mão nos apps) é revalidado por ETag a cada acesso.
  - Conferido simulando produção: versão atual → `max-age=31536000, immutable`; `?v=1` e sem versão → `no-cache`.
- Como mudou `src/`, o servidor precisa ser reiniciado. Build refeito.

## 29. Temas no Milhão e na Forca, sem perguntas repetidas (25/11/2026)

Pedido da fundadora: escolher o tema das perguntas, ter Atualidades (para os sobrinhos de 12 anos conseguirem responder) e Animes, e as perguntas sempre variarem sem repetir.
- **Temas nos dois jogos, nesta ordem:** 📰 Atualidades · 🍥 Animes · 📼 Anos 00 · 📈 Marketing e Instagram.
- **Milhão de Lembranças** (`apps/milhao.js`): bancos separados por nível (fácil/médio/difícil). Atualidades 19/16/13, Animes 16/18/15, Anos 00 10/14/10 (os que já existiam), Marketing e Instagram 11/13/11. A tela inicial mostra os 4 temas; no fim, "Jogar de novo" (mesmo tema) ou "Trocar tema". O tema aparece numa etiqueta acima da pergunta.
- **Forca** (`apps/forca.js`): novos temas Atualidades (34 palavras) e Animes (32); Marketing ganhou 6 palavras de Instagram (destaques, direct, feed, arroba, collab, filtro) e virou "Marketing e Instagram".
- **Sem repetição:** as perguntas/palavras que já apareceram ficam guardadas no navegador (`mary-milhao-vistas` e `mary-forca-vistas`, por tema). O jogo sempre escolhe primeiro as inéditas e só recomeça o tema quando todas já saíram. Conferido no navegador: o 1º item de partidas seguidas não repetiu até esgotar o banco (19, 16, 10 e 11 seguidas no Milhão; 32 na Forca de Animes).
- **Atualidades:** só fatos confirmados até 2025 (COP30 em Belém, Paris 2024, Copa 2026 nos EUA/Canadá/México, lei do celular nas escolas, "Ainda Estou Aqui", Pix, energia limpa, coleta seletiva, espaço). Nada de resultado que ainda pode mudar. Revisar e acrescentar perguntas de tempos em tempos para continuar "atual".
- **Animes:** Naruto, Hamtaro, Sakura (Card Captors e a Sakura Haruno), Shinobu/Demon Slayer, Pokémon, Dragon Ball, One Piece, Doraemon, Ghibli, Sailor Moon, Spy x Family e My Hero Academia. **Sem fotos dos personagens:** são imagens com direito autoral e a regra do projeto é não usar imagem de terceiros sem licença. No lugar, cada pergunta tem um selo ilustrado com emoji (🍥 Naruto, 🐹 Hamtaro, 🌸 Sakura, 🦋 Shinobu…). Se a fundadora tiver imagens com licença de uso, dá para trocar o selo pela foto.
- Build refeito.

## 30. Cinema MA RY na The Mary City (26/11/2026)

O lugar onde o cliente **avalia e aprova os materiais que a MA RY produziu**. Pergunta do lugar: **"O que preciso aprovar?"**. Aprovação (Cinema: o cliente aprova o que a MA RY fez) não é revisão (Escola: a MA RY revisa o que o cliente fez); o Cinema só trata de aprovação.

**Sem sistema paralelo.** O Cinema não tem tabela própria:
- Lê as **entregas do projeto** (`files` com `delivery`, as mesmas do item "Aprovações" do Iniciar), já filtradas como o cliente as vê (`projectView`: entrega sem aprovação interna da Mary não aparece).
- Lê o **calendário editorial** (`os_conteudos`) para título, data, horário, plataforma, legenda, chamada e hashtags da entrega ligada, e para o que ainda não tem entrega.
- **Grava a decisão pela rota de sempre** (`POST /api/project/:id`, `kind: "review"`): mesmas regras (ajuste exige comentário, uma decisão por versão, revisões do contrato contadas), mesmo histórico, mesma notificação para a Mary, e a entrega com ajuste continua indo para a Lixeira do cliente como "Entrega não aprovada".

**As três ações:** ✓ **Aprovado** (= "Aprovado"), ♥ **Amei!** (= "Destaque", o antigo superlike, que também aprova) e ✎ **Solicitar ajuste** (= "Ajuste solicitado", abre o campo "O que precisa mudar?" e não envia sem texto). Estilo Tinder: arrastar a tela para a direita aprova, para a esquerda pede ajuste, para cima é Amei!; no teclado, setas → ← ↑. Cada material aparece como um filme com a cartela, por exemplo: "Cinema MA RY · Pré-estreia · 01/12 — Conteúdo 01 — Campanha da semana — Formato: Arte para o feed · Instagram". Imagem e vídeo tocam na tela; link e outros arquivos abrem em nova aba. Quando as revisões do contrato já acabaram, a tela avisa que um novo ajuste fica fora do escopo.

**Bilheteria (sessões):**

| Sessão | O que entra (só dado real) |
|---|---|
| Pré-estreia | Entrega liberada pela Mary, versão atual, ainda sem decisão do cliente |
| Em cartaz | Entrega "Aprovado" ou "Amei!" ainda não publicada (mostra "programado para…" se o conteúdo ligado está Agendado); conteúdo Agendado sem entrega (aprovação externa registrada no calendário) |
| De volta à produção | Entrega com "Ajuste solicitado" (com o comentário); conteúdo na etapa Ajustes sem entrega |
| Grandes sucessos | Conteúdo publicado/monitoramento/analisado, com link da publicação quando a Mary preencheu |
| Próximos lançamentos | Conteúdo do calendário de hoje em diante nas etapas planejamento, copy, arte, revisão ou aprovação (sem entrega ainda). Ideia do banco de ideias e cancelados não aparecem |

**Tipos de material:** Reels e vídeos, Carrossel, Stories, Arte para o feed, Legenda, Campanha publicitária, Identidade visual, Apresentação de site e Material gráfico. A Mary escolhe no formulário "Publicar entrega" do projeto (campo novo "Tipo de material", opcional; nova versão herda o tipo da anterior). Sem escolha, o tipo vem do formato do conteúdo ligado no calendário (Reels/Vídeo, Carrossel, Stories, Post → feed, Campanha) ou, para vídeo, do próprio arquivo; senão aparece "Material".

**Na cidade:** prédio do Cinema desenhado em SVG próprio (sem imagem de terceiros), no bosque acima da Delegacia e do Mercado (`CINEMA_POS` em `public/assets/city/city.js`), com selo rosa contando as pré-estreias, e o botão "🎬 Cinema" (com o mesmo número) no topo da cidade. Fica **fora da jornada do briefing**: não entra no passaporte, nem na ordem dos locais, nem no progresso. Segue a regra da fundadora de não mostrar placas no mapa (o letreiro "CINEMA" faz parte do desenho). A administradora vê o Cinema do projeto como o cliente vê, sem os botões (só o cliente decide).

**Arquivos:** `src/cinema.js` (rota `GET /api/cinema/:projeto`, só leitura, `requireProject`), ligado em `server.js`; `public/assets/city/city-cinema.js` + `city-cinema.css` (carregados pela cidade); acréscimos em `public/assets/city/city.js` (prédio, botão, contagem), `src/city.js` (link do CSS na página da cidade), `src/projects.js` (campo `material` na entrega) e `views/painel.html` (select "Tipo de material" em "Publicar entrega").

**Correção junto:** o calendário editorial (`src/mary-os-calendario.js`) só considerava aprovada a entrega com "Aprovado"; "Destaque" (superlike/Amei!) ficava como "aguardando", e o conteúdo não podia ir para Agendado. Agora os dois contam como aprovação, como já acontecia na autorização de publicação.

**Estabelecimentos e perguntas (orientação da cidade):** Academia = O que eu preciso fazer?; Escola = Como eu devo fazer?; Copiadora = O que posso utilizar?; **Cinema = O que preciso aprovar?** (feito); Estúdio de TV = O que está sendo produzido e publicado?. Academia, Escola e Copiadora **ainda não existem** na cidade. O Estúdio de TV existe, mas hoje é a etapa "Social media" do briefing; não foi mudado.

**Testes:** `test/cinema.test.js` (3): sessões com dados reais, entrega sem aprovação interna escondida, ideia fora; outro cliente recebe 404 e a administradora não decide; aprovar, Amei! e ajuste gravam na entrega do projeto e "Amei!" conta como aprovado no calendário. `npm test`: 127 passando. Build refeito.

**Testado no navegador** como cliente de teste (cliente1, "Loja Teste 1"): a cidade abre, o selo mostra 3, o Cinema abre pelo prédio e pelo botão, Aprovado (clique), Solicitar ajuste (sem texto pede o comentário; com texto grava) e Amei! (tecla ↑) gravam, e as sessões Em cartaz e De volta à produção mostram o resultado. O navegador embutido não abre `127.0.0.1`; o teste foi em `cinema.localhost:3011` (servidor próprio na porta 3011, mesmo `data-dev`), que também tem cookies separados de `localhost`, então a sessão da fundadora não foi tocada. **Dados de teste deixados em `data-dev`** no projeto "Loja Teste 1": 3 entregas com nome começando por `TESTE-cinema-` (feitas com cenários da própria cidade) e 2 conteúdos do calendário com título "TESTE Cinema · …".

**Pendências:** a posição do prédio é fixa no código (o editor do mapa não move o Cinema); vídeo real não foi testado (só imagem); celular estreito não foi conferido no navegador (o CSS empilha a bilheteria abaixo de 760 px).

### Caça aos Diamantes: todas as fases testadas e dificuldade crescente (28/11/2026)

- **Teste automático** `test/aventura.test.js` gera as 12 fases e confere que cada uma é passável: buracos de no máximo 140 px (ou com plataforma móvel encostada nas duas beiras e com pelo menos 70 px), toda plataforma no ar alcançável pelo pulo (95 px), por outra plataforma ou por uma mola, fogo com chão para pousar dos dois lados e sem fogos colados, inimigos andando só em chão firme, coração e checkpoints no chão e 4 balões nas fases de Missões. Também confere que a dificuldade sobe: cada cliente é mais difícil que o anterior, inimigos mais rápidos a cada fase e as 4 últimas fases com pelo menos 2,6 vezes mais perigo que as 4 primeiras. `aventura.js` expõe `window.MaryAventuraNivel` só para esse teste.
- **Curva nova** (`nivel()` em `aventura.js`): as fases 1 a 3 continuam tranquilas. Da 4 em diante, os inimigos ficam mais rápidos, entram mais plataformas móveis (menores e mais rápidas) e o chão fica mais comprido e mais cheio de obstáculos (2 por chão médio a partir da fase 6 e 3 por chão comprido a partir da 7). Trolls pulam mais vezes, drones sobem e descem mais, aparece inimigo embaixo das plataformas a partir da fase 8, os checkpoints ficam mais espaçados e nas fases 10 a 12 há um coração só. Perigo por trecho: 0,8 na fase 1 até 3,4 na fase 12 (antes ia de 0,8 a 2,0, com altos e baixos).
- As 12 fases abriram no navegador sem erro.


### 29.1 Fotos dos personagens de anime (28/11/2026)
A fundadora informou que tem licença para usar as imagens dos personagens. O Milhão e a Forca já estão prontos para mostrá-las:
- Pasta: `public/assets/animes/`, com os arquivos `naruto.webp`, `hamtaro.webp`, `sakura.webp` (Sakura Card Captors) e `shinobu.webp`.
- **Milhão (tema Animes):** a foto entra no selo redondo ao lado da pergunta (🍥 Naruto, 🐹 Hamtaro, 🌸 Sakura, 🦋 Shinobu/Demon Slayer). A pergunta da Sakura Haruno usa o selo do Naruto.
- **Forca (tema Animes):** a foto aparece ao lado da dica nas categorias Naruto, Hamtaro, Sakura Card Captors e Demon Slayer.
- Sem o arquivo, o jogo continua igual (emoji no Milhão, nada na Forca). Testado com uma imagem provisória da marca no lugar do Naruto, depois apagada.
- **Pendente:** receber os arquivos da fundadora (de preferência quadrados, rosto centralizado). Cada um vira `.webp` com o nome acima.
- **Recebidas e instaladas (28/11/2026):** a fundadora mandou as 4 imagens (licenciadas). Recortadas no rosto, 256×256, `.webp` em `public/assets/animes/` (naruto, shinobu, hamtaro, sakura). O Hamtaro tinha fundo preto, removido com `scripts/remover-fundo-escuro.js`. Conferido no Milhão (tema Animes).

## 31. Academia MA RY na The Mary City (28/11/2026)

Pergunta do lugar: **"O que eu preciso fazer?"** (tarefas e responsabilidades do cliente). É uma "ficha de treino" que **junta o que já está pendente com o cliente** em outros módulos e leva, com um botão, até o lugar de resolver. Não tem banco próprio e não inventa nada: se não há pendência, mostra "Treino em dia!".

**O que entra (cada grupo só aparece se tiver item):**

| Grupo | De onde vem | Botão leva para |
|---|---|---|
| Aprovar materiais | Pré-estreias do Cinema (entregas liberadas sem decisão) | Cinema |
| Responder a MA RY | Pedidos de complemento abertos na cidade (`city_requests`); interpretações da Nany aguardando "É isso"; mensagens da Mary não lidas; alinhamento publicado e não confirmado | O local/pergunta na cidade; a ajuda da Nany; "Fale com a Mary"; o projeto |
| Briefing na cidade | Próximo local do briefing (o mesmo de "Próximo local") com respostas feitas/necessárias | O local, na pergunta onde parou |
| Tarefas do projeto | Tarefas do quadro com **Responsável: cliente** que não estão em "Concluído" (ordem de prazo; atrasadas em rosa) | **Marcar como feita** (aqui mesmo) |
| Documentos | Central Jurídica: documentos do titular "Aguardando aceite" ou "Assinatura pendente" | Documentos e Autorizações |
| Pagamentos | Financeiro: contas a receber do titular sem `pago_em` (com valor, vencimento e "Atrasado") | Meu Arquivo |

**Responsável nas tarefas (acréscimo no quadro):** ao criar uma tarefa, a administradora escolhe "Responsável: Cliente (aparece na Academia) / MA RY / Sem definir"; em cada cartão há um seletor para trocar (ação `task_responsavel`, só admin). Tarefas antigas ficam "sem definir" e não aparecem na Academia até a Mary marcar. O cliente vê "Responsável: você" no quadro. **Marcar como feita** (ação `task_feita`, só o cliente e só em tarefa dele) move a tarefa para "Concluído", registra no histórico do projeto e avisa a MA RY ("Tarefa concluída pelo cliente"). A administradora vê a Academia como o cliente vê, sem poder marcar.

**Na cidade:** prédio próprio em SVG (fachada com halteres e letreiro "ACADEMIA"), no canteiro entre a praça e a Agência (`ACADEMIA_POS` em `public/assets/city/city.js`), com selo roxo contando as pendências, e botão "🏋️ Academia" no topo da cidade. Fora da jornada do briefing (não entra no passaporte nem no progresso). Aprovar no Cinema atualiza o selo da Academia.

**Abrir programas do desktop a partir da cidade (cliente):** mensagem nova `mary-city-academia` em `views/painel.html`, com lista fechada de destinos (`solicitacoes` = Fale com a Mary, `documentos` = Documentos e Autorizações, `arquivo` = Meu Arquivo). Minimiza a cidade e abre o programa.

**Arquivos:** `src/academia.js` (rota `GET /api/academia/:projeto`, só leitura, `requireProject`), ligado em `server.js`; `public/assets/city/city-academia.js` + `.css`; acréscimos em `public/assets/city/city.js`, `src/city.js` (CSS na página), `src/projects.js` (`responsavel`, `task_responsavel`, `task_feita`), `src/negocios.js` (aviso para a MA RY) e `views/painel.html` (seletor de responsável e mensagem da cidade).

**Testes:** `test/academia.test.js` (5): só pendências reais (entrega sem aprovação interna, tarefa da MA RY, tarefa concluída e conta paga não aparecem); projeto vazio não inventa nada; outro cliente 404; administradora vê mas não marca; cliente marca só a própria tarefa (repetir dá 409); responsável definido pela administradora. `npm test`: 197 passando. Build refeito.

**Testado no navegador** (em `cinema.localhost:3011`, mesmo `data-dev`, cookies separados de `localhost`): como administradora de teste, criei uma tarefa "TESTE Academia · Enviar 5 fotos da loja" com responsável cliente no projeto "Loja Teste 1" e troquei o responsável pelo seletor do quadro; como cliente1, a cidade mostrou o selo 4, a Academia abriu pelo prédio com Briefing, a tarefa e 2 pagamentos de teste já existentes; "Marcar como feita" tirou a tarefa (ficou 3), "Ir até lá" abriu a Prefeitura na pergunta onde ela parou e "Ver no Meu Arquivo" minimizou a cidade e abriu o Meu Arquivo.

**Ainda não feito / pendências:** Documentos e mensagens não lidas não foram testados no navegador (a cliente de teste não tinha nenhum), só pelo código. "Ver no Meu Arquivo" abre o Meu Arquivo, não direto na pasta do financeiro. A posição do prédio é fixa no código. A **Escola** ("Como eu devo fazer?") e a **Copiadora** ("O que posso utilizar?") continuam por fazer: a Escola precisa de um fluxo novo (o cliente envia o que produziu e a MA RY revisa) e de conteúdo de orientação escrito pela fundadora.
