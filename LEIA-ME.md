# Site MA RY

Perfil público estilo Orkut + Área do Cliente estilo Windows XP, agora com servidor próprio (sem depender do ChatGPT).

## Como rodar

Precisa do Node.js 22.13 ou mais novo. Não há dependências para instalar.

```
npm run criar-admin -- seu@email.com   # cria a conta da Mary (pede a senha)
npm start                              # abre em http://localhost:3000
npm test                               # testes de segurança e fluxos
```

Variáveis opcionais: `PORT`, `DATA_DIR` (padrão `data/`), `BASE_URL` (endereço público, usado nos convites), `GIPHY_KEY` (chave do GIPHY, fica só no servidor), `TRUST_PROXY=1` (atrás de proxy/HTTPS).

## Como os clientes entram

1. No painel, a Mary cria um projeto com o e-mail do cliente.
2. O painel mostra um link de convite (vale 7 dias, uso único). A Mary envia esse link.
3. O cliente cria a própria senha e passa a entrar em `/cliente` com e-mail e senha.

## Onde ficam as coisas

- `server.js` – servidor e segurança (cabeçalhos, origem dos formulários, sessões)
- `src/` – banco (SQLite), login, projetos, APIs, páginas
- `views/` – páginas do site (vieram da versão publicada no ChatGPT)
- `public/assets/` – estilos, logo, capas e cursores
- `data/` – banco e arquivos enviados (**faça backup desta pasta**)
- `paginas/` e `arquivos/` – cópia original capturada do site antigo (referência)
- `data-dev/` – contas de teste (`CONTAS-DE-TESTE.txt`); não usar em produção

## Visual da Área do Cliente (XP)

- `public/assets/xp.css` e `xp.js` – menu Iniciar, janela Propriedades (fundos, cores, ponteiros), foto do cliente, boas-vindas, desligar
- `public/assets/player.css` e `player.js` – Mini Player no visual do Windows Media Player
- `public/assets/ma-ry-logo-transparente.png` – logo sem fundo (gerada por `scripts/logo-transparente.js`)
- Os arquivos em `views/` agora são a fonte das páginas. Os scripts `preparar-views.js` e `aplicar-xp.js` foram usados uma única vez na migração; não rode `preparar-views.js` de novo (ele sobrescreveria as páginas).

## Nany (assistente de IA no site)

- Usa a API do Claude (modelo `claude-opus-5-5`, com fallback automático do servidor ativado). Para ligar, defina `ANTHROPIC_API_KEY` no servidor. Sem a chave, a Nany responde indicando o WhatsApp.
- Instruções: `prompts/nany-prompt-mestre.md` (prompt-mestre) e `prompts/nany-site.md` (regras do site). O texto das comunidades e álbuns é lido das próprias páginas.
- Ferramenta real: `registrar_contato`, que grava o contato no CRM (origem "Nany · site").
- Conversas ficam na tabela `nany_conversations` do banco. Limites: 15 mensagens a cada 10 minutos por visitante e 30 mensagens por conversa.
- Custos: cada mensagem é cobrada pela Anthropic conforme o uso de tokens.

## Fonte do texto da área de trabalho

Glacial Indifference (licença SIL OFL). Coloque `GlacialIndifference-Bold.otf` e `GlacialIndifference-Regular.otf` em `public/assets/fonts/`. Sem os arquivos, aparece Century Gothic, ou a fonte parecida disponível no aparelho.

## Nena e Nany (assistentes de IA)

- **Nena**: recepcionista do site público (janela de mensageiro no canto). Usa só informações públicas. Registra pedidos de contato/orçamento no CRM e transfere para a Mary.
- **Nany**: programa dentro do XP da Área do Cliente. Consulta só os projetos do cliente logado, por funções do servidor; registra solicitações (quando o cliente pede) e abre janelas.
- **Central**: janelas "Atendimentos" (ver conversas, assumir, responder, devolver para a IA, encerrar, excluir) e "Base de conhecimento" (o que as assistentes sabem). Só para administradoras.
- Regras: `prompts/regras-comuns.md`, `prompts/nena.md`, `prompts/nany.md`, `prompts/metodologia-comercial.md`.
- Variáveis: `ANTHROPIC_API_KEY` (obrigatória para responderem), `ASSISTENTES_LIMITE_DIARIO` (padrão 400 mensagens/dia), `ATENDIMENTO_RETENCAO_DIAS` (padrão 180; conversas mais antigas são apagadas).
- Sem a chave, ou acima do limite, a mensagem fica guardada como "Aguardando Mary".
- Avatares: `public/assets/nany.png` (arte da Mary, fundo removido com `scripts/remover-fundo-escuro.js`) e `public/assets/nena.png` (arte da Mary, fundo removido).

## Google Agenda (reuniões marcadas pela Nena)

A Nena consulta os horários livres reais da agenda da Mary (segunda a sexta, 10h às 18h, reuniões de 60 minutos, com pelo menos 2 horas de antecedência) e cria o evento na agenda, com lembretes. Se o cliente informar e-mail, o Google envia o convite.

### Configurar (uma vez)

1. Entre em https://console.cloud.google.com com a conta Google da agenda e crie um projeto (ex.: "MA RY OS").
2. Em **APIs e serviços → Biblioteca**, ative a **Google Calendar API**.
3. Em **APIs e serviços → Tela de consentimento OAuth**: tipo **Externo**, nome "MA RY OS", seu e-mail. Em "Usuários de teste", adicione o seu próprio e-mail.
4. Em **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth**: tipo **Aplicativo da Web**. Em "URIs de redirecionamento autorizados", coloque o endereço do site + `/google/retorno` (ex.: `https://seusite.com.br/google/retorno`; para testar no computador: `http://localhost:3000/google/retorno`).
5. Copie o **ID do cliente** e a **Chave secreta** e coloque no servidor como `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` (nunca no código nem no navegador). Em produção, defina também `BASE_URL`.
6. Reinicie o servidor, entre como administradora, abra **Iniciar → Agenda** e clique em **Conectar Google Agenda**.

O acesso fica guardado criptografado no servidor (chave em `INTEGRACOES_CHAVE` ou no arquivo `data/.chave-integracoes`, que deve entrar no backup). Duração da reunião: `REUNIAO_MINUTOS` (padrão 60). Feriados não são considerados automaticamente: bloqueie esses dias na sua agenda.

Ainda não integrado: criar a sala do Zoom e enviar o link pelo WhatsApp. Por enquanto, o evento traz o lembrete "enviar o link da reunião ao cliente".

## Os quatro agentes do MA RY OS

| Agente | Onde | Acesso | Ferramentas |
|---|---|---|---|
| Nena | Site público | Visitantes | Base pública, registrar contato (cria tarefa para a Nana), agenda, transferir para a fundadora |
| Nany | Área do Cliente | Cliente logado (só os próprios dados) | Consultar projetos, registrar solicitação (cria tarefa para a Nana), abrir janelas |
| Nana | Painel da fundadora | Só administradora | Resumo operacional real, projetos, CRM, reuniões, tarefas (cria para si e para a Mary), notas próprias |
| Mary (IA) | Estúdio no painel | Só administradora | Biblioteca criativa própria, tarefas criativas, devolver para a Nana |

- Comunicação entre agentes só por **tarefas** (`tarefas_agentes`), com histórico e permissão de quem envia para quem.
- **Memória separada** por agente (`memoria_agentes`): a biblioteca da Mary não é vista pela Nana e vice-versa.
- **Registro de execuções** (`execucoes_agentes`): toda ferramenta chamada por qualquer agente, com sucesso ou erro. Visível em "Tarefas dos agentes → Registro de execuções".
- Prompts: `prompts/nana.md`, `prompts/mary.md` (+ os da Nena e da Nany).

## Winks, emojis e sons

- **Biblioteca de Winks** (menu Iniciar da MA RY): cadastre animações (GIF, WebP, PNG animado, MP4, WebM ou SWF antigo) informando a licença. Todo wink novo entra desativado. SWF roda no Ruffle 0.7.1 (carregado do unpkg) dentro de uma página isolada, sem acesso ao site nem à internet, e só pode ser ativado depois de você marcar "Funcionou" no teste.
- Cinco winks originais da MA RY já vêm prontos (feitos em código, sem arquivo de terceiros).
- "Nena e Nany podem usar": libera o wink para as assistentes (no máximo um a cada 6 mensagens; winks intensos nunca vão para elas).
- "Permitir winks nos scraps": o visitante escolhe um wink no recado, que passa pela aprovação junto com a mensagem.
- **Sons do sistema** (nova mensagem, chamar atenção, inicialização e saída): envie o arquivo com a licença de uso. Sem arquivo, o site usa sons próprios gerados no navegador.
- Cada pessoa pode desligar sons, winks automáticos e efeitos intensos no ⚙ do seletor de winks. Quem usa "movimento reduzido" no aparelho vê só um cartão parado.
