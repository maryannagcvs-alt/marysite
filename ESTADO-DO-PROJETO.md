# MA RY — estado do projeto (para começar uma conversa nova)

Atualizado em 22/11/2026. Leia isto antes de mexer no código: resume o que existe, onde fica e o que falta.

## Como rodar
- Node 22, sem framework (`node:http` + `node:sqlite`). `npm test` roda 52 testes (todos passando).
- Servidor de desenvolvimento: `node --env-file-if-exists=ma-ry-site/.env.dev ma-ry-site/server.js` (porta 3000). Dados em `data-dev/` (variável `DATA_DIR`).
- `.env.dev`: `DATA_DIR`, `PORT`, `GIPHY_KEY` (preenchida), `ANTHROPIC_API_KEY` (vazia: a Mary ainda não tem crédito; sem ela Nena/Nany respondem com aviso de falha e a conversa fica em Atendimentos).
- Mudou algo em `src/` ou `server.js`? Reinicie o servidor. CSS/JS de `public/assets` recarregam sozinhos.
- Contas: a administradora entra com o e-mail dela (senha criada por link de convite: `npm run criar-admin -- email --convite`). Cliente de teste: `cliente1@teste.local` ("Loja Teste 1").

## Partes do site
- **Site público (perfil estilo Orkut):** `views/index.html` + `src/pages.js`. Abas perfil/scraps/fotos/comunidades/manifesto, Burn Book, política de privacidade (`/privacidade`, texto em `src/privacidade.js`).
- **Comunidades** (`views/comunidade/*.html`) e **álbuns de projeto** (`views/scrap/*.html`): HTML fixo; galerias vêm do banco pelo marcador `<!--galeria:projeto1,projeto2-->` (tabela `gallery`, álbum `Trabalhos`, campo `project`). Projetos: `social-media`, `portexcondo`, `portexlite`, `portextv`, `sentinela` (nome exibido "Sentinella"). Páginas dos 4 sistemas já têm logo de capa e texto completo; a comunidade "Eu odeio burocracia" mostra as 4 logos.
- **Barra Iniciar pública** (`public/assets/barra-publica.js/.css`): menu igual ao do XP com Jogos (Campo Minado, Paciência, Batalha Naval, Blocos, Bichinho virtual), Nena Messenger, Personalizar mouse e links. Janelas arrastáveis.
- **Mary Player** (antes visual Ares; nome e ícone trocados a pedido; a cor escolhida pinta a janela inteira; padrão rosa #FB0790; ícone `/assets/icones/mary-player.svg`; botão do canto com o M) — (`ares.js` + `ares.css`, por cima do `player.js`): abas Biblioteca/Reprodutor/Busca, tabela de músicas (clicar toca), play redondo azul; a playlist do Spotify fica na aba Reprodutor. Ícone `/assets/icones/ares.png`. Cor personalizável (🎨, salva no navegador) e, no site público, botão "A" redondo na cor escolhida no canto direito quando o player está minimizado. 50 músicas importadas (fundadora informou autorização para reproduzir). O script de cada página expõe `window.MaryMusica`.
- **Nena no site** (`flutuantes.js`): aos ~5 s aviso "Nena acabou de entrar" (som de contato online), ~2,5 s depois "Nena diz: Olá!…" (som de nova mensagem), e aos 15 s de site chama atenção. Os sons são pré-carregados (`MaryWinks.preparar`) para tocar junto com cada ação. Chat estilo MSN rosa com cor personalizável (`chat.js`, `chat.css`).
- **Área do Cliente / XP** (`views/painel.html`, `xp.js`): área de trabalho Windows XP, menu Iniciar, Meu Arquivo estilo Explorer (`arquivo.js`), Nany, Lixeira, jogos, personalização, sons de entrada/saída.
- **Central da MA RY (admin, no mesmo XP):** Atendimentos ao vivo (`central.js`), Base de conhecimento, Agenda Google, Clientes/contratos (`clientes-admin.js`), Financeiro, Tarefas dos agentes, Nana, Mary Estúdio, Biblioteca de Winks (`winks-admin.js`).
- **Agentes de IA** (`src/assistentes.js`, `src/agentes-internos.js`, `prompts/`): Nena (público), Nany (cliente), Nana (secretária), Mary (criativa). Modelo `claude-opus-5-5`.
- **Winks** (`src/winks.js`, `public/assets/winks.js`): biblioteca com upload, licença obrigatória, SWF via Ruffle isolado; tocam em tela cheia; sons do sistema configuráveis (mensagem, atenção, inicialização, saída, contato online) — todos já instalados.
- **Lixeira** (`src/lixeira.js`): tudo que é apagado vai para lá (restaurar/apagar de vez, 30 dias). Cliente tem a dele, com as entregas que não aprovou.
- **Contratos e arquivo** (`src/arquivo.js`, `contratos/modelos/`), **negócios/financeiro** (`src/negocios.js`), **Google Agenda** (`src/google.js`).

## Como adicionar imagens a um álbum (rotina usada)
Script com `saveUpload(...)` (kind `gallery`, `IMAGES`) + `INSERT INTO gallery (id, album='Trabalhos', project, caption, upload_id, created_at)`. As mais novas aparecem primeiro. Para capas escritas no HTML, use `/galeria/<id>?v=<8 primeiros do upload_id>` (o `?v` evita imagem velha no cache). Imagens coladas no chat ficam em `%TEMP%\claude\...\images\N.webp`; se não aparecerem lá, peça para arrastar o arquivo.

## Decisões e regras importantes
- Documento mestre da Nena (60 regras): `documentacao/agentes/nena-documento-mestre-v1.md`. **Não mexer no código das agentes** até treinar Nany, Nana e Mary. Conflitos e decisões: `nena-analise-de-compatibilidade.md`.
- Pendente de decisão da fundadora: texto inicial dentro do chat da Nena; wink "Oiii!" ao abrir; item "Política de preços" na base de conhecimento pública (a regra 13 diz que a Nena não conhece preços — tirar de público).
- Não embutir músicas/sons/imagens de terceiros sem a fundadora informar licença (ela já informou para os sons instalados).
- Sempre conferir no navegador e rodar `npm test` depois de mudar algo.

## Auditoria e proteção (23/11/2026)
- Publicação: `npm run build` gera `dist/` (JS/CSS minificados, sem source maps). Com `NODE_ENV=production` o servidor usa `dist/` e cacheia os estáticos versionados por 1 ano; em dev nada muda.
- Estáticos com gzip + ETag/304; arquivo `.map` nunca é servido. Índices novos em sessões, projetos, uploads, notificações, documentos, financeiro e tarefas.
- Encerrar recorrência apaga só as previsões futuras não pagas. Tarefa idêntica ainda aberta não é duplicada. Sessões vencidas são limpas a cada login.
- Testes de regressão: `test/auditoria.test.js`. Backup verificado antes da auditoria: `data-dev/backups/auditoria-*.db`.
- Pendências conhecidas: pagamento parcial não existe no financeiro; recuperação de senha é só por novo convite; fotos enviadas em data-dev precisam ir junto para produção.

## O que ainda falta
- Configurar `ANTHROPIC_API_KEY` quando houver crédito (pela própria Central, não pelo chat).
- Telas do PortexLite e do Sentinella (só as logos foram enviadas).
- Lacunas da Nena (seção 3 da análise): reserva única, remarcar/cancelar, descadastramento, confirmação por e-mail, horário de sábado.
- Treinar Nany, Nana e Mary.

## Expansão MA RY OS (16 módulos) — em andamento
- Diagnóstico, decisões pendentes e plano em ciclos: `documentacao/ma-ry-os-expansao-diagnostico.md`. Regra da fundadora: **não alterar nada do que existe, só adicionar**.
- Ciclo inicial feito: conquistas, itens e missões (`conteudo/conquistas.json` editável, `src/conquistas.js`, `/api/conquistas`, `public/assets/conquistas.js` → `MaryConquistas.registrar(evento, ref)`). Visitante guarda no navegador; quem está logado, no servidor.
- Ciclos de exploração, marca e social feitos (seção 9 do diagnóstico): museu, quiz, diagnóstico, identidade expressa, Briefing.exe, Flogão, cabine, presentes, desafios e Moderação com lista de membros.
- Ciclo de entretenimento feito (seção 8 do diagnóstico): Bloco de notas para recados, Paint, memes, protetores de tela, CAOS.EXE, easter eggs, acessórios do bichinho. "Scraps" virou "Recados" só no texto visível.
- Ícone da aba: `public/assets/favicon.svg` (o "m" da logo), em todas as páginas.
- Contas de membro (visitantes cadastrados) prontas: papel `membro` em `users` (migração com backup em `data*/backups/`), janela "Minha conta" no menu Iniciar público. Membro = visitante em tudo que já existia. Ver seção 7 do diagnóstico.

## Central Jurídica e Contratual (23/11/2026)
- 39 minutas integrais em `contratos/biblioteca/`, todas "Em revisão jurídica". Os pontos que pedem revisão humana estão em `REVISAO-JURIDICA.md`.
- Sistema em `src/juridico.js` (rota `/api/juridico`). Telas em `public/assets/juridico.js` e `public/assets/apps/juridico.js`.
- Mary: Iniciar → Central Jurídica, e a aba "Documentos, Termos e Autorizações" na ficha do cliente. Cliente: Iniciar → Documentos e Autorizações.
- Contrato assinado e aplicado à operação trava quantidades e revisões no projeto: só aditivo muda.
- Detalhes e pendências: seção 22 do diagnóstico. `npm test`: 81 testes.

## MA RY City no lugar de "Meus projetos" · motor de perguntas (25/11/2026)

A cidade virou o briefing interativo da Área do Cliente. Detalhes completos: `documentacao/MA-RY-CITY.md`.

- **Cliente:** o ícone "Meus projetos" virou **MA RY City** e abre a cidade numa janela maximizada do MA RY OS (iframe, só o próprio site pode enquadrar). "Meu projeto" dentro da cidade abre o projeto clássico (contrato, mensagens, aprovações…); "Voltar ao desktop" minimiza. A administradora continua com "Meus projetos" (administração) e ganhou o atalho MA RY City.
- **Motor central** `src/city-motor.js`: condições em JSON, segmento, dependências, ramificações, alternativas condicionais, chave semântica (mesma informação não é perguntada duas vezes; perfil empresarial central), modo rápido/detalhado, progresso real com minutos restantes. Sem IA.
- **Banco inicial** `src/city-banco.js`: 404 perguntas, 144 condicionais, 22 tipos de interação, opções especiais com efeitos diferentes (Outro, Não sei, Ainda não definido, Não se aplica, Prefiro não informar, Preciso de orientação), 15 regras automáticas. As 117 perguntas da 1ª versão foram desativadas (respostas preservadas).
- **Dossiê** por gavetas (fatos, importados, comprovados, preferências, hipóteses, interpretações da IA, pendências, contradições, recomendações), completo ou por local, em HTML/PDF, CSV e JSON.
- **Editor da Mary** (Editar City): perguntas com versões, desativar/excluir/restaurar/duplicar/mover/reordenar, construtor de condições, simulação de jornada, importação JSON/CSV/Excel com prévia, exportação, clientes e respostas, pedir complemento, marcar comprovado, notas, histórico.
- **Migration nova:** `migrations/20261125_city_motor.sql` + colunas novas criadas em `src/city.js`. Também troca as rotas antigas do mapa pelas novas (só se a Mary não editou).
- **Atenção:** perguntas do banco inicial nunca editadas pela Mary acompanham correções do código; as editadas ficam como ela deixou.
- `npm test`: 93 passando (8 da City). Build refeito. Testado no navegador como cliente (Loja Teste 1) e como administradora.
- **Pendências:** IA da Nany não testada com chave real; regras de contradição só no código; Excel lê só a primeira aba.

## Fundo "Colinas" e ajustes da City (25/11/2026, tarde)

- **Fundo de tela padrão "Colinas"** na Área do Cliente e no painel da administradora. A imagem foi enviada pela fundadora, que informou ter licença; o arquivo é `public/assets/fundos/colinas.webp`. No Personalizar, a nova categoria "Paisagens" tem "Colinas" e "Colinas MA RY" (a mesma paisagem com o céu nas cores da marca). Quem estava no padrão antigo ("Campo clássico") passa para Colinas uma vez; quem escolher o clássico de novo continua nele. O código está em `src/api.js` (`WALLPAPERS`, `DEFAULT_THEME`, `themeFor`), `views/painel.html`, `public/assets/xp.js` e no fim de `site.css`. A imagem tem 888×644 px, então em telas grandes fica um pouco suave.
- **MA RY City:** só modo detalhado, locais abertos em sequência, campo opcional de escrita em cada pergunta e caminhos refeitos pelas ruas. Detalhes no fim de `documentacao/MA-RY-CITY.md`. `npm test`: 94 passando.
- **Logo "The Mary City"** (enviada pela fundadora em 25/11): fundo removido em `public/assets/city/mary-city-logo.webp` (canto da cidade e tela de escolha de projeto) e `mary-city-icone.png` (atalhos). O atalho do cliente (no lugar de "Meus projetos") e o da administradora se chamam "The Mary City"; a administradora também tem o item no menu Iniciar (coluna da direita, abaixo de "Clientes") e em Todos os programas › Clientes e Comercial. No mapa, sem tracejado e sem as placas dos locais (a fundadora pediu).

## MA RY OS — Central de Administração dentro da The Mary City (25/11/2026)
- **Onde:** botão "🏙️ MA RY OS" na cidade (só a administradora) e na tela de escolha de projeto. Abre por cima da cidade (`public/assets/city/city-os.js` + `.css`, carregados sob demanda).
- **Trabalhar junto com o Insta em Movimento:** o botão "📸 Insta em Movimento" e os departamentos com ↗ abrem o programa numa janela própria do desktop **sem fechar a cidade** (mensagem `mary-city-abrir` tratada em `views/painel.html`, só para admin).
- **Fase 1 pronta** (`src/mary-os.js`, rotas `/api/os/*`, só admin, checado no servidor):
  - Visão geral: recebido, previsto, recorrente, clientes ativos, propostas (etapa Proposta do CRM), meta mensal (comparada com o recebido), "o que precisa da sua atenção" (mesmos números do Meu Painel) e funil. Nada é inventado: sem registro, aparece zero.
  - Clientes: lista e ficha 360° (identificação vem de `fichas`; briefing da City só leitura via `cityPerfil`; campos extras em `os_perfil` com origem, autor, data e "validado"; empresas/marcas/unidades em `os_marcas`; avaliação interna que o cliente nunca vê).
  - Serviços e produtos: catálogo `os_servicos` (preço-base, custos, margem simples, prazo, revisões, escopo, entregáveis, modelo de contrato, checklist de onboarding).
  - Configurações: meta mensal (`os_config`).
- **Os outros 15 departamentos** aparecem no menu com a fase do roadmap; os que já têm programa (CRM, Financeiro, Agenda, Documentos, Atendimento, Tarefas, Winks, Conhecimento, Insta) abrem ele. Os demais estão marcados "fase N" e ainda não foram construídos.
- Testes: `test/mary-os.test.js`. `npm test`: 98 passando.
- **Comercial (Fase 2) pronto** (`src/mary-os-comercial.js`, aba Comercial da Central):
  - Funil em colunas com os mesmos leads do CRM (os campos novos ficam dentro do lead; o CRM antigo os preserva). Novo lead não duplica negociação aberta com o mesmo contato.
  - Qualificação (orçamento, necessidade, urgência, poder de decisão: sim/parcial/não + observação) com pontuação 0–100; valor estimado; próxima ação/data; perda exige motivo.
  - Propostas (`os_propostas`): itens do catálogo ou livres, mensal ou não, desconto, validade, condições. Editar depois de enviada cria nova versão (`os_propostas_versoes`). Página para enviar ao cliente: `/api/os/proposta/:id/ver` (diz que não é contrato).
  - "Enviada" só registra (não manda nada). Aceite: lead vai para Fechado e a Nana recebe tarefa "preparar contrato"; não cria contrato nem cobrança. Decidida não muda mais.
  - Indicadores: receita potencial (propostas enviadas e válidas), conversão, ticket médio, ciclo de venda, propostas vencidas, motivos de perda. A Visão geral também usa esses números.
  - `npm test`: 99 passando.
- **Calendário editorial (Fase 3) pronto** (`src/mary-os-calendario.js`, aba Calendário editorial da Central):
  - Mês em grade (seg–dom) com todos os clientes ou um só, filtro por formato, banco de ideias (conteúdos sem data) e quadro **contratado × planejado × aprovado × publicado × registrado** por projeto (contratado vem dos compromissos do contrato do projeto, o mesmo cálculo do Insta em Movimento).
  - Ficha do conteúdo (`os_conteudos`): título, projeto, compromisso do contrato que cumpre (ou extra), data, horário, formato, plataforma, funil, pilar, responsável, objetivo, roteiro, copy, legenda, CTA, hashtags, referências, link publicado, métricas, histórico.
  - Fluxo: ideia → planejamento → copy → arte → revisão da Mary → aprovação do cliente → ajustes → agendado → publicado → monitoramento → analisado (ou cancelado).
  - **Aprovação:** lida da entrega ligada (fluxo que já existe) ou de uma aprovação externa registrada ("quando e como"). Sem isso, não passa para agendado/publicado: silêncio não é aprovação.
  - **Publicar registra a entrega no contrato** (o Insta em Movimento do cliente anda); voltar de publicado desfaz só o registro daquele conteúdo; além do contratado, conta como extra e não registra de novo.
  - `npm test`: 100 passando.
- **Financeiro (Fase 2) pronto** (`src/mary-os-financeiro.js`, aba Financeiro da Central; por cima de `fin_lancamentos`/`fin_recorrencias`, que continuam no financeiro clássico):
  - Pagamentos parciais e **permutas** (`os_pagamentos`): permuta exige descrição e não entra no caixa; nada com data futura; não passa do que falta. Quando quita, marca `pago_em` (as telas antigas e o Meu Painel continuam certos). Remover um pagamento reabre o lançamento.
  - Despesas com **centro de custo**, fornecedor e cliente (`os_lanc_meta`); **fluxo de caixa** de 6 meses para trás (realizado) e 6 para frente (projetado pelo que falta receber/pagar); **inadimplência** por cliente com dias de atraso.
  - **Rentabilidade** por cliente no mês: recebido (dinheiro + permuta) − despesas alocadas − horas × custo da hora (`os_horas`, `os_config.custo_hora`), com alerta abaixo de 20%. **Simulador** de contrato (nada é gravado).
  - Visão geral agora usa o recebido em dinheiro (com parciais) e mostra permuta separada.
  - **Decisão da fundadora (25/11): boletos e Pix serão gerados pelo Asaas** (integração ainda não feita). Não integrado (não inventado): boletos/Pix automático (Asaas), notas fiscais, comissões, contas a pagar recorrentes (assinaturas de software ainda são lançadas uma a uma).
  - `npm test`: 104 passando.

## Mensagens Mary ↔ cliente ao vivo (25/11/2026)
- Mesma conversa de sempre (guardada no projeto, `mensagens`), agora ao vivo. Visual igual; só entrou a linha "… está digitando…" (`.msg-digitando` no fim de `xp.css`).
- Servidor: `src/conversa-aovivo.js` + rotas em `src/api.js`: `GET /api/conversa` (contador de não lidas: Mary soma todos os clientes, cliente só os dele), `GET /api/conversa/:projeto?v=` (só reenvia as mensagens quando muda a versão: nova mensagem ou leitura) e `POST /api/conversa/:projeto/digitando` (fica só na memória, some em 6 s ou ao enviar). Permissões iguais às do projeto.
- Navegador (`public/assets/mensagens.js`): consulta a cada 2,5 s com a conversa à vista e 15 s com a aba escondida ou a janela minimizada; só marca como lida se a conversa estiver à vista. Contador no ícone "Mensagens" do cliente (área de trabalho e Iniciar) e aviso no canto com som para os dois lados. A caixa de entrada da Mary (`apps/mensagens-admin.js`) atualiza a cada 5 s e o aviso abre a conversa certa.
- Testes: 3 novos em `test/mensagens.test.js`. Testado no navegador como cliente1 e admin (mensagem chega em ~1 s).
- **Atendimento (Fase 3) pronto** (`src/mary-os-atendimento.js`, aba Atendimento da Central):
  - **Caixa de entrada** que só lê o que já existe (mensagens dos clientes nos projetos, solicitações formais, conversas da Nena e da Nany) e aponta para o programa de origem para responder. Nada é alterado nesses módulos.
  - **Chamados** (`os_tickets`, numerados): cada item da caixa vira chamado uma vez só; também chamado manual (telefone, WhatsApp…). Tipo, prioridade, status, nota interna, histórico. **SLA** em horas corridas (urgente 4h/24h, alta 8h/48h, normal 24h/72h, baixa 48h/7d) com atraso de resposta e de resolução.
  - Chamado → **tarefa da Nana** ou → **oportunidade no CRM** (lead com origem "Chamado #N"), sem duplicar.
  - **Satisfação:** CSAT 1–5 por chamado resolvido e NPS 0–10 por cliente (`os_nps`), registrados pela MA RY. **Risco de cancelamento:** reclamações em 90 dias + NPS ≤ 6 em 180 dias.
  - **Comunicados** (`os_comunicados`) para um cliente ou todos os ativos, nas notificações da Área do Cliente; sempre com prévia de quantos recebem e confirmação.
  - Ainda não: o cliente ver os próprios chamados, canais externos (WhatsApp/Instagram/e-mail), atas de reunião.
  - `npm test`: 105 passando.

## Implantação na Oracle Cloud Always Free (25/11/2026)
- Só acréscimos: `Dockerfile`, `.dockerignore`, `docker-compose.yml` (site + Caddy com HTTPS), `deploy/` (Caddyfile, `producao.env.exemplo`, `instalar-servidor.sh`, `backup.sh`, `restaurar.sh`, `atualizar.sh`, `windows/preparar-dados.ps1`, `windows/baixar-backup.ps1`), `scripts/backup-db.js`, `.github/workflows/deploy.yml`, `.gitattributes` e linhas novas no `.gitignore` (agora `data-dev/`, `*.db`, backups e chaves ficam fora do Git).
- Relatório (arquitetura, requisitos, segurança, custos): `documentacao/implantacao-oracle-relatorio.md`. Tutorial passo a passo para Windows: `documentacao/implantacao-oracle-tutorial-windows.md`.
- No servidor: código em `/srv/ma-ry/app`, dados em `/srv/ma-ry/dados` (DATA_DIR), variáveis em `/srv/ma-ry/producao.env`, backups diários (03:15, 14 dias) em `/srv/ma-ry/backups` + Object Storage opcional.
- A cota Ampere grátis caiu em 2026 para 2 OCPUs/12 GB no total; recomendado 1 OCPU/6 GB e conta Pay As You Go (evita a recuperação de VM ociosa).
- Ainda não existe repositório Git nem commit; a imagem Docker não foi construída neste computador (sem Docker).
- **Asaas (boleto e Pix) integrado** (`src/asaas.js`; botões em Central › Financeiro › Lançamentos, abrindo a cobrança):
  - Configuração só por variável de ambiente no servidor: `ASAAS_API_KEY`, `ASAAS_AMBIENTE` (`sandbox` padrão ou `producao`), `ASAAS_WEBHOOK_TOKEN` (inventado por você, diferente da chave). Sandbox: `https://api-sandbox.asaas.com/v3`; produção: `https://api.asaas.com/v3`.
  - Gerar Pix, boleto ou "cliente escolhe" (exige CPF/CNPJ na ficha; vencimento no passado vira hoje; mínimo R$ 5; não duplica). Guarda link de pagamento, PDF do boleto, Pix copia e cola e linha digitável (`asaas_cobrancas`; cliente no Asaas em `asaas_clientes`).
  - Cliente vê "Pagar (Pix ou boleto)" em Meu Arquivo › Financeiro enquanto estiver em aberto (só links `*.asaas.com`).
  - Baixa: webhook público `POST /api/asaas/webhook` (fora da checagem de Origin, validado pelo cabeçalho `asaas-access-token` com comparação segura; idempotente pelo id do evento em `asaas_eventos`) ou botão "Conferir pagamento". Registra o pagamento uma vez, quita no financeiro e lança a **taxa do Asaas** (value − netValue) como despesa paga. Estorno/contestação: só avisa a MA RY (não mexe sozinho no dinheiro). Cancelar só antes de pagar (cancelar não é estorno).
  - Testes com Asaas falso: `test/asaas.test.js`. `npm test`: 108 passando. **Ainda não testado contra o sandbox real** (falta a chave).
  - Para ligar: criar conta sandbox no Asaas, gerar a chave de API, configurar as 3 variáveis no servidor e cadastrar no Asaas o webhook `https://SEU-DOMINIO/api/asaas/webhook` com o mesmo token (eventos de cobrança). O webhook só funciona com o site publicado em HTTPS.

## Cantinho das Crianças · perfil infantil e The Mary City no modo infantil (25/11/2026)
- **Para quê:** os sobrinhos da Mary brincarem com a interface do site, só com os jogos e uma cidade educativa. Nada de projetos, contratos, financeiro, mensagens com clientes nem agentes de IA.
- **Conta:** papel novo `crianca` em `users` (migração com backup em `data*/backups/`, igual à do papel membro; se a do membro acabou de copiar o banco no mesmo arranque, essa cópia vale). Só a administradora cria: Iniciar › Todos os programas › Administração › **Cantinho das Crianças** (app `public/assets/apps/criancas-admin.js`). Usuário (3–20 letras minúsculas, sem e-mail) + senha (mín. 6) + faixa de idade. Dá para trocar idade e senha, pausar (derruba a sessão), excluir (apaga estrelas e respostas) e ver o progresso.
- **Entrada:** `/criancas` (`views/criancas.html`, `public/assets/criancas.js` + `.css`). Login com usuário e senha (`POST /api/criancas/entrar`, mesmo limite de tentativas do login normal).
- **Bloqueio (no servidor, `src/criancas.js` › `bloquear`, ligado em `server.js`):** logada, a criança só acessa `/criancas`, `/assets/*`, `/sair` e `/api/criancas/*` (menos `/admin`). Qualquer outra API responde **403**; qualquer outra página (inclusive `/` e `/cliente`) volta para `/criancas`.
- **Área de trabalho infantil:** fundo Colinas com as cores da marca, ícones grandes, barra Iniciar igual à do site. Jogos: Campo Minado, Paciência, Batalha Naval, Blocos, MaryGochi, Duelo de Algoritmos, Caça aos Diamantes, Jogo das Amigas, Labirinto Viral, Stop e Forca (os mesmos arquivos de sempre). Ficaram de fora os de nostalgia/marketing para adultos (Milhão, Anos 00, Agência) e os sociais. Os jogos dão **estrelas** para a criança (tabela `criancas_jogos`, com limite por partida e por dia), separadas dos pontos MA RY.
- **The Mary City no modo infantil** (pedido da Mary em 25/11: "a cidade é pra ser a Mary City, igual, só que com outras funções e perguntas"): o ícone "The Mary City" do Cantinho abre `/criancas/cidade?janela=1` numa janela maximizada (só o próprio site enquadra). É a mesma cidade, com as classes de `city.css`/`city-perguntas.css`: mesmo mapa (o que a Mary configurou), mesmos prédios e posições (lidos de `city_buildings`), personagens, caminhada pelas ruas, interiores, passaporte, zoom e arrastar. O código é próprio (`public/assets/city/city-kids.js` + `city-kids.css`); `city.js`, o briefing, a Central e o editor dos clientes não foram tocados. Cada prédio vira uma matéria: Banco = Matemática, Cafeteria = Português, Prefeitura = História, Mercado = Geografia, Fábrica = Ciências, Estúdio de TV = Atualidades, Lan House = Anime e cultura pop, Boutique = Inglês, Delegacia = Espanhol (a Agência fica só de enfeite). O passaporte ganha carimbo quando a criança acerta 10 perguntas diferentes num prédio. A guia dentro dos prédios é a "Tia Mary" (imagem, sem IA). Imagens enviadas pela Mary para a cidade dos clientes ficam atrás da permissão do projeto, então aqui vale a imagem padrão do prédio.
- **Perguntas:** 3 faixas de idade (6–8, 9–11, 12–14). Banco inicial `src/criancas-banco.js` (162 perguntas, todas com explicação; para acrescentar, sempre no fim da lista do nível). Matemática também gera contas na hora (o id carrega os números e o servidor recalcula; nunca há resposta errada). A resposta certa nunca vai para o navegador. **Atualidades** só com fatos conferidos em 25/11/2026 e fonte anotada; a Mary edita, desativa e cria perguntas no app (as editadas não são sobrescritas pelo código). Tabelas `criancas_perfis`, `criancas_perguntas`, `criancas_respostas`.
- **Estrelas e conquistas:** 10 ⭐ por pergunta acertada pela primeira vez, 3 ao repetir, até 400 por dia. Conquistas calculadas das respostas: primeira certa, 5 e 10 seguidas, explorador(a) (uma certa em cada lugar), craque de cada matéria (10 diferentes), 100 e 500 estrelas, jogos.
- **Prévia:** a administradora logada que abre `/criancas` vê a cidade em modo prévia (escolhe a idade, nada é salvo).
- Testes: `test/criancas.test.js` (9). `npm test`: 118 passando. Build refeito. Testado no navegador como criança (`sobrinho1`, senha em `data-dev/CONTAS-DE-TESTE.txt`) e como administradora.
- **Pendente:** confirmar com a Mary as idades e quantos sobrinhos são (o projeto já aceita várias contas e a idade é ajustável por conta); revisar o banco de Atualidades de tempos em tempos.
- **Projetos e tarefas (Fase 3) pronto** (`src/mary-os-projetos.js`, aba Projetos e tarefas da Central; departamento novo, agora são 20):
  - Tarefas universais (`os_tarefas`) com área, cliente, projeto, prioridade, responsável, início, prazo, horas estimadas e gastas, checklist, critérios, descrição, histórico.
  - Vistas: **Quadro** (A fazer → Em execução → Em aprovação → Concluído, setas ← → para mover), **Lista** e **Capacidade** (horas que faltam por semana × sua capacidade semanal, com sobrecarga). Filtros por cliente, área e responsável.
  - Regras: só começa depois das dependências; só conclui com dependências, subtarefas e checklist resolvidos; dependência circular bloqueada; recorrência semanal/mensal cria a próxima **uma única vez** ao concluir (checklist zerado).
  - **Tempo registrado numa tarefa de cliente vai para a rentabilidade do Financeiro** (`os_horas`).
  - As tarefas das agentes (Nana/Mary) continuam no módulo delas.
  - `npm test`: 117 passando.
- **"Fale com a Mary" (26/11/2026):** a conversa Mary ↔ cliente agora usa a mesma janela do chat da Nany (classes `msn-estilo` de `chat.css`), montada por `public/assets/mensagens.js`. Fotos de perfil: em cima a do outro lado, embaixo a própria (rota `GET /api/conversa/:projeto/foto?lado=mary|cliente`; sem foto, redireciona para a padrão). Ferramentas: winks, chamar atenção (máx. 1 a cada 20 s por lado), emoticons, cores, **stickers do Paint** (`MaryStickers`, guardados na mensagem como `sticker: id`) e anexos. Marca "✓✓ visto". O atalho e o item do Iniciar do cliente se chamam "Fale com a Mary"; a Mary responde pela caixa "Mensagens dos clientes". `npm test`: 120.
- **Perfil no jeito do site (26/11/2026, pedido da Mary):** logada, a criança vê o próprio perfil com o mesmo visual do site da MA RY (cabeçalho com a logo, foto e menu à esquerda, abas perfil/amigos/jogos/conquistas, amigos e The Mary City à direita) e a barra Iniciar embaixo. "Editar perfil" (quem sou eu, gosto de; telefone, e-mail e links ficam escondidos). A área de trabalho com ícones saiu. O botão do topo é a logo da The Mary City.
- **Só para quem a Mary criar:** perfis, fotos e bate-papo existem só entre contas `crianca`. Uma criança só vê o perfil e conversa com quem a Mary **liberar** (caixinhas "amigos liberados" em Contas, vale para os dois lados; tabela `criancas_contatos`). Sem liberação, o perfil do outro responde 404.
- **Foto:** a criança envia a própria foto no Personalizar (PNG/JPG/WEBP até 3 MB, `uploads/crianca_foto`). Só ela, os amigos liberados e a Mary veem (`/api/criancas/foto/<usuario>`). Sem foto, vale o bichinho escolhido.
- **Bate-papo ao vivo:** mesma janela do MSN da Nena e da Nany (`flutuantes.css` + `chat.css`), com botão "Bate-papo" no canto. Contatos: **Tia Mary** (sempre) e os amigos liberados. Atualiza a cada 2,5 s; emoticons e "chamar atenção"; contatos (telefone, e-mail, link, @) que a criança escreve ficam escondidos. A Mary conversa pela Central › Cantinho das Crianças › **Bate-papo** (lista com quem está online, contador de novas) e lá também lê todas as conversas entre as crianças (texto original). Tabela `criancas_chat`.
- **Personalizar:** foto, bichinho, cor das janelas e da barra, fundo (igual ao site, Colinas, Colinas MA RY, MA RY rosa, Creme, Campo clássico) e ponteiro do mouse (os mesmos do site). Fica salvo na conta (`criancas_perfis.tema`).
- **Capas dos jogos:** fotos reais de cada jogo em `public/assets/capas-jogos/*.webp` (usadas na aba jogos e no menu Iniciar).
- `npm test`: 122 passando (`test/criancas.test.js`: 10). Build refeito. Contas de teste: `sobrinho1` e `sobrinha2` (senhas em `data-dev/CONTAS-DE-TESTE.txt`), já liberadas como amigas.
- **Estúdio criativo (Fase 3) pronto** (`src/mary-os-estudio.js`, aba Estúdio criativo da Central; tabela `os_criativos`):
  - **Biblioteca** com 10 tipos: Brand Kit (cores em hex, fontes, tom de voz, elementos), Referências, Banco de imagens, Banco audiovisual, Personagens, Templates, Copywriting (headline/legenda/slogan/campanha), Roteiros (reels/anúncio/institucional), Campanhas (conceito + desdobramentos) e Prompts. Arquivo (imagem, GIF, PDF ou áudio até 40 MB, em `uploads/estudio`, só a administradora abre) e/ou link https.
  - **Licenças:** imagem e audiovisual só entram com licença informada; "Sem licença confirmada" ou vencida não aprova nem vai ao portfólio; aviso 30 dias antes de vencer. Referência é só inspiração interna (nunca aprovada para uso nem portfólio).
  - **Versões:** aprovado fica travado; mudança só por "Nova versão" (rascunho, mesmo grupo, anteriores guardadas). "Versão final" só numa aprovada, uma por grupo. A biblioteca mostra a final ou a mais recente.
  - **Portfólio:** só aprovado, com licença válida e, para trabalho de cliente, autorização escrita (quem, como, quando).
  - **Gerador de prompts** sem IA: brand kit do cliente + só respostas de fato da The Mary City (fatos, importados, comprovados, preferências; hipóteses e interpretações ficam de fora). Pode salvar na biblioteca.
  - **Apoio da Mary:** vira tarefa para a agente (`direcao_criativa`, em Agentes de IA › Tarefas). Ela sugere; quem aprova é sempre a fundadora. Código das agentes não foi mexido.
  - `createMaryOs` agora recebe `dataDir`. `npm test`: 122 passando. Testado no navegador (servidor temporário na porta 3014; a 3013 estava ocupada por outra sessão).
- **Cinema MA RY na The Mary City (26/11/2026):** prédio novo no mapa (acima da Delegacia/Mercado, com selo de pré-estreias) e botão "🎬 Cinema" no topo da cidade. É onde o cliente aprova o que a MA RY produziu (Aprovado, Amei!, Solicitar ajuste com comentário), com bilheteria Pré-estreia / Em cartaz / De volta à produção / Grandes sucessos / Próximos lançamentos. Não tem banco próprio: lê as entregas do projeto e o calendário editorial e grava pela mesma rota das Aprovações. A Mary escolhe o "Tipo de material" ao publicar a entrega. Fora da jornada do briefing. Detalhes: seção 30 do diagnóstico. `npm test`: 127.
