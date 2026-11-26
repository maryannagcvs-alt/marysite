# MA RY OS na Oracle Cloud Always Free: relatório de preparação

Data: 25/11/2026. Tutorial passo a passo para Windows: [implantacao-oracle-tutorial-windows.md](implantacao-oracle-tutorial-windows.md).

**Resumo.** O site roda na Oracle sem mudar nenhuma funcionalidade, tela ou dado. Nenhum arquivo de `src/`, `public/`, `views/`, `prompts/` ou `server.js` foi alterado. Foram só **acrescentados** arquivos de implantação (Docker, Caddy, backups, GitHub Actions) e linhas no `.gitignore`. Custo de infraestrutura previsto: **zero por mês**. O único custo fixo é o domínio, cerca de R$ 40 por ano no Registro.br. A IA da Anthropic é cobrada por uso, e só quando a chave for colocada.

---

## 1. Arquitetura atual (o que foi analisado)

| Parte | Como é hoje |
|---|---|
| Servidor | `server.js`: Node 22 puro (`node:http`), sem framework, uma só porta (`PORT`, padrão 3000) |
| Banco | SQLite nativo (`node:sqlite`, `DatabaseSync`) em `DATA_DIR/ma-ry.db`, modo WAL. Migrações em `migrations/` e no próprio código (`CREATE TABLE IF NOT EXISTS`) |
| Arquivos enviados | `DATA_DIR/uploads/` (`gallery`, `music`, `personal`, `winks`). Hoje: 112 arquivos, ~169 MB |
| Chave das integrações | `DATA_DIR/.chave-integracoes` (AES-256-GCM, protege os tokens do Google). **Precisa ir junto com o banco.** |
| Estáticos | `public/` (56 MB). Em produção, `dist/` (JS/CSS minificados por `npm run build`, 1,5 MB) tem prioridade; o resto continua vindo de `public/` |
| Conteúdo lido em tempo de execução | `views/`, `prompts/`, `contratos/`, `conteudo/`, `migrations/`, `arquivos/galeria` + `scripts/galeria-inicial.json` (só na 1ª vez, para semear a galeria) |
| Dependências | Produção: só `@anthropic-ai/sdk`. Desenvolvimento: `esbuild` (só para o build). `npm audit`: **0 vulnerabilidades** |
| Serviços externos | Anthropic (IA), GIPHY (GIFs), Google Agenda (OAuth), Ruffle via unpkg.com (winks SWF), embeds do YouTube e Spotify |
| Testes | `npm test` (Node test runner), cada teste usa pasta temporária própria |

### Requisitos de infraestrutura (medidos/estimados)

| Recurso | Necessidade | Na Oracle Always Free |
|---|---|---|
| CPU | Baixa: tráfego pequeno; os picos vêm do scrypt no login e do gzip na 1ª entrega de cada arquivo | 1 OCPU Ampere sobra |
| Memória | Node ~100–250 MB. Envios grandes (até 22 MB) ficam na memória enquanto são lidos. Docker + Caddy ~150 MB | 6 GB (1 OCPU) é muito confortável |
| Disco | Sistema ~5 GB, imagens Docker ~1 GB, dados ~0,2 GB hoje, backups 14 × ~165 MB ≈ 2,3 GB | 50 GB de disco de boot (o grátis cobre até 200 GB) |
| Rede | Pequena. Músicas e fotos são os maiores tráfegos | 10 TB/mês de saída grátis |
| Arquitetura | Node 22 e `node:sqlite` são puro JavaScript + binário oficial do Node; não há módulo nativo compilado | ARM (Ampere A1) funciona; a imagem `node:22-bookworm-slim` é multiarquitetura |

**Limites atuais da Oracle (conferidos em 25/11/2026 na documentação oficial):**
- **Ampere A1:** 1.500 OCPU-horas e 9.000 GB-horas por mês, ou seja, **2 OCPUs e 12 GB de RAM no total**. Antes de 2026 eram 4 OCPUs e 24 GB; muitos tutoriais antigos ainda citam esses números.
- **Disco:** 200 GB somando boot e blocos.
- **Object Storage:** 20 GB.
- **Tráfego de saída:** 10 TB por mês.

**Recomendação de máquina:** `VM.Standard.A1.Flex` com **1 OCPU e 6 GB**. Assim sobra cota para uma segunda VM, ou para subir até 2/12 sem custo. A alternativa `VM.Standard.E2.1.Micro` (AMD, 1 GB) também roda o site; o script de instalação cria 2 GB de swap nesse caso, mas o build do Docker fica lento.

**Atenção à recuperação de VMs ociosas.** Em contas *só Always Free*, a Oracle pode recuperar uma VM ociosa. Ela é considerada ociosa quando, ao longo de 7 dias, CPU (percentil 95), rede e memória (no A1) ficam abaixo de 20%. Um site pequeno fica ocioso quase sempre. Há duas saídas:
1. **Recomendada:** fazer o upgrade da conta para **Pay As You Go**. Os recursos Always Free continuam grátis, a regra de ociosidade deixa de valer e acabam os erros de "sem capacidade". Junto com o upgrade, criar um **alerta de orçamento** (Budget) de R$ 5 para ser avisada se algo começar a cobrar.
2. Manter a conta grátis e aceitar o risco. Nesse caso os backups fora da VM (seção 4) são obrigatórios.

---

## 2. O que foi acrescentado

| Arquivo | Para que serve |
|---|---|
| `Dockerfile` | Imagem em 2 etapas: instala tudo e roda `npm run build`; a imagem final leva só as dependências de produção + `dist/`. Roda como usuário `node` (não root), com `NODE_ENV=production` e `DATA_DIR=/data`. Tem *healthcheck* |
| `.dockerignore` | Deixa de fora da imagem os dados, `.env*`, `*.db`, `node_modules`, `documentacao`, `paginas`, `test`, `.claude` |
| `docker-compose.yml` | Serviços `site` (Node) e `caddy` (HTTPS). `restart: unless-stopped` + Docker habilitado no systemd: tudo volta sozinho se a VM reiniciar. Dados em `/srv/ma-ry/dados` (fora do contêiner e do Git). Porta 3000 **não** é publicada; só o Caddy a enxerga. Logs com rotação (5 × 10 MB) |
| `deploy/Caddyfile` | HTTPS automático (Let's Encrypt), `www` → domínio, HSTS, `Permissions-Policy` (câmera liberada só para a própria página, por causa da Cabine), limite de 25 MB por envio, compressão |
| `deploy/producao.env.exemplo` | Modelo das variáveis de produção (sem nenhum valor secreto) |
| `deploy/instalar-servidor.sh` | Prepara a VM Ubuntu: atualizações automáticas de segurança, libera 80/443 no iptables da VM, instala o Docker oficial, cria as pastas, gera `SESSION_SALT` aleatório, agenda o backup diário (03:15) |
| `deploy/backup.sh` | Backup diário: cópia consistente do banco com o site no ar (`VACUUM INTO` + `integrity_check`), uploads e `.chave-integracoes` em um `.tar.gz`. Guarda 14 dias na VM; opcionalmente envia para o Object Storage (rclone) e guarda 30 dias lá |
| `deploy/restaurar.sh` | Põe no ar um pacote de backup. **Não apaga nada**: os dados atuais vão para `antes-da-restauracao-<data>/` |
| `deploy/atualizar.sh` | `git pull` + backup antes + reconstrução do contêiner. Usado pelo GitHub Actions ou pelo agendamento |
| `.github/workflows/deploy.yml` | A cada envio para `main`: `npm ci`, `npm test`, `npm run build`; se tudo passar, conecta por SSH (chave própria do deploy e verificação da identidade do servidor) e roda `atualizar.sh` |
| `deploy/windows/preparar-dados.ps1` | No Windows: empacota `data-dev` (banco copiado com segurança + uploads + chave) para levar ao servidor. Deixa de fora `CONTAS-DE-TESTE.txt`, `LINK-SENHA-*` e os backups antigos |
| `deploy/windows/baixar-backup.ps1` | Baixa o backup mais novo do servidor para `%USERPROFILE%\ma-ry-backups` (cópia extra fora da nuvem) |
| `scripts/backup-db.js` | Cópia consistente do banco para um arquivo novo (nunca sobrescreve) e confere a integridade |
| `.gitattributes` | Força fim de linha LF nos scripts do servidor. Sem isso, o Git do Windows salvaria com CRLF e o bash quebraria |
| `.gitignore` (só acréscimos) | `data-dev/`, `data-*/`, `*.db*`, `backups/`, `*.tar.gz`, `producao.env`, `rclone.conf`, chaves (`*.pem`, `*.key`, `id_*`) e `paginas/api/giphy-config.json` |

### Como foi verificado
- `scripts/backup-db.js` rodou contra o banco de `data-dev`, com a cópia gravada fora do projeto: integridade "ok", e ele se recusa a sobrescrever um destino que já existe.
- `preparar-dados.ps1` foi executado e gerou um pacote de 163 MB. Esse pacote foi extraído numa pasta temporária, que fez o papel do servidor: 4 usuários, 112 uploads, todos os arquivos presentes, `integrity_check` ok.
- `backup.sh` rodou no bash com o `docker` simulado e gerou o pacote no formato esperado (banco + uploads + chave, sem o banco "vivo").
- Os quatro scripts `.sh` passaram na checagem de sintaxe (`bash -n`).
- O servidor rodou com `NODE_ENV=production` numa pasta de dados temporária. A página inicial respondeu 200, o CSS veio de `dist/` (minificado) com `Cache-Control: public, max-age=31536000, immutable`, e um POST sem `Origin` foi recusado com 403.
- `npm test` passa no fim (ver seção 7).
- **Não testado aqui:** construir a imagem Docker e subir o Caddy. Este computador não tem Docker, e o HTTPS só funciona com o domínio apontado. Esse teste acontece no próprio servidor (etapa 10 do tutorial).

---

## 3. Variáveis de ambiente em produção

Ficam em `/srv/ma-ry/producao.env`, fora do Git, com `chmod 600`. O modelo é `deploy/producao.env.exemplo`.

| Variável | Obrigatória | Observação |
|---|---|---|
| `DOMINIO`, `BASE_URL`, `EMAIL_CERTIFICADO` | sim | domínio sem `https://`; URL completa; e-mail para o Let's Encrypt |
| `SESSION_SALT` | sim | gerada pelo script. Hoje, sem ela, o código usa `'mary'`, que é previsível (serve para anonimizar visitantes da Nena) |
| `ANTHROPIC_API_KEY` | não | sem ela as agentes avisam que estão indisponíveis (comportamento de hoje) |
| `GIPHY_KEY` | não | GIFs nos recados |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | não | Agenda. No Google Cloud, cadastrar o retorno `https://DOMINIO/google/retorno` |
| `NODE_ENV`, `DATA_DIR`, `PORT`, `TRUST_PROXY` | já fixas no compose | `TRUST_PROXY=1` é **essencial** atrás do Caddy: sem ela, todos os visitantes teriam o mesmo IP, e o bloqueio de login e o limite da Nena seriam compartilhados entre todo mundo |
| `INTEGRACOES_CHAVE` | **não preencher** | se o arquivo `.chave-integracoes` vier do computador. Trocar a chave impede de abrir os tokens do Google já salvos |

---

## 4. Persistência e backups

- **Dados persistentes:** `/srv/ma-ry/dados`, montado em `/data` no contêiner. Contém `ma-ry.db` (+ `-wal`/`-shm`), `uploads/`, `.chave-integracoes` e `backups/`. A pasta pertence ao usuário 1000 (o `node` do contêiner), com `chmod 700`. Reconstruir ou atualizar o contêiner não toca nesses dados.
- **Certificados HTTPS:** volume Docker `caddy_data`. Não apagar: o Let's Encrypt limita quantos certificados podem ser emitidos por semana.
- **Backup diário automático** às 03:15 (horário de Brasília, via `TZ`). Pacote `/srv/ma-ry/backups/ma-ry-AAAAMMDD-HHMM.tar.gz`, com 14 dias guardados na VM. A cópia do banco é feita **com o site no ar**, sem risco de pegar o arquivo pela metade.
- **Fora da VM (recomendado):** Object Storage da Oracle, 20 GB grátis, via rclone com a API compatível com S3 (*Customer Secret Key*), guardando 30 dias. Com os dados de hoje são ~5 GB. Se os uploads crescerem muito, diminua `MANTER_DIAS_REMOTO` em `/srv/ma-ry/backup.conf` para não passar de 20 GB (o que passar disso é cobrado numa conta Pay As You Go).
- **Terceira cópia:** `deploy/windows/baixar-backup.ps1` baixa o backup mais novo para o computador. Sugestão: uma vez por semana.
- **Restaurar:** `sudo bash deploy/restaurar.sh <pacote>`. É o mesmo comando da primeira subida dos dados.
- Os backups contêm dados pessoais de clientes (LGPD). O bucket deve ser **privado** (é o padrão) e os arquivos baixados para o computador devem ser tratados como confidenciais.

---

## 5. Segurança: o que foi encontrado antes da publicação

### Corrigido ou coberto pela configuração (sem mexer no código)
1. **CRÍTICO: `data-dev/` não estava no `.gitignore`.** Ao criar o repositório no GitHub, o banco com dados reais, os uploads (169 MB), `.chave-integracoes`, `CONTAS-DE-TESTE.txt` e `LINK-SENHA-CLIENTE-TESTE.txt` iriam junto. → Acrescentado ao `.gitignore`.
2. **Chave do GIPHY escrita em `paginas/api/giphy-config.json`** (cópia estática antiga, não usada pelo servidor). → Acrescentada ao `.gitignore`. A chave do GIPHY é visível no navegador por natureza; por isso, no painel da GIPHY, restrinja-a ao domínio do site.
3. **Sem HSTS.** → O Caddy envia `Strict-Transport-Security`.
4. **Cabeçalhos de proxy confiados sem condição** (`X-Forwarded-Proto` e, com `TRUST_PROXY`, `X-Forwarded-For`). O risco seria alguém acessar a porta 3000 direto e se passar por HTTPS ou por outro IP. → A porta 3000 não é publicada; só o Caddy fala com o Node. O Caddy (v2.5+) ignora o `X-Forwarded-For` enviado pelo visitante e coloca o IP real.
5. **Cookies `Secure`:** o código já marca como `Secure` quando a conexão é HTTPS (detectado pelo `X-Forwarded-Proto` que o Caddy envia). O cookie de sessão já é `HttpOnly; SameSite=Lax`. ✔
6. **Tamanho dos envios:** o maior limite do código é 22 MB (winks), e o corpo é lido inteiro na memória. → O Caddy recusa acima de 25 MB.
7. **`SESSION_SALT` padrão previsível.** → Gerado aleatoriamente na instalação.
8. **Segredos fora do Git e da imagem:** `.env*`, `producao.env`, `rclone.conf` e chaves estão no `.gitignore` e no `.dockerignore`. No GitHub Actions, a chave SSH vai como *secret*, e a identidade do servidor é conferida (`StrictHostKeyChecking=yes`).
9. **Servidor:** só as portas 22, 80 e 443 ficam abertas. SSH só por chave (padrão das imagens da Oracle). Atualizações de segurança automáticas (`unattended-upgrades`). O contêiner roda como usuário sem privilégios.

### Já estava bom no código
- Senhas com scrypt; bloqueio de 15 min após 5 tentativas (por e-mail + IP); sessões com token aleatório guardado como hash.
- Proteção contra envio de formulários de outros sites (o `Origin` precisa bater com o `Host`). Testado: POST sem `Origin` → 403.
- CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`; source maps nunca são servidos; caminhos de arquivo normalizados (sem `../`).
- Limites por IP e por usuário nas agentes (Nena 15/10 min, Nany 30/10 min) e limite diário total (`ASSISTENTES_LIMITE_DIARIO`, padrão 400).
- `npm audit`: 0 vulnerabilidades.

### Pontos para decisão da fundadora (não alterados, porque mudariam o código existente)
- **CSP com `'unsafe-inline'` em scripts:** reduz a proteção contra XSS. Tirar exigiria mexer nas páginas. Risco moderado.
- **Contas e dados de teste no banco de `data-dev`** (ex.: `cliente1@teste.local`, "Loja Teste 1"): o pacote os leva para a produção. Decidir se ficam ou se são desativados pela Central depois da subida.
- **`invites.token_plain_for_admin`:** links de convite guardados em texto no banco (e portanto nos backups). Expiram, mas vale saber.
- **Cookie `mary_visitante`** (modo "ver como visitante") sem `HttpOnly`: risco baixo, porque só tira permissões.
- **Winks SWF** carregam o Ruffle de `unpkg.com`: dependem de um terceiro, numa versão fixa (0.7.1).

---

## 6. Serviços que podem gerar custo

| Serviço | Custo | Como controlar |
|---|---|---|
| Oracle Cloud (VM, disco, rede, 20 GB Object Storage) | **R$ 0** dentro dos limites Always Free | Usar só formas "Always Free-eligible"; criar alerta de orçamento; não passar de 200 GB de disco nem de 20 GB no Object Storage |
| Domínio | ~R$ 40/ano (`.com.br` no Registro.br; DNS grátis lá) | Único custo fixo obrigatório |
| HTTPS (Let's Encrypt via Caddy) | grátis | renovação automática |
| GitHub (repositório privado + Actions) | grátis (o plano Free inclui minutos de Actions por mês; cada deploy usa ~2–4 min) | — |
| **API da Anthropic** (Nena, Nany, Nana, Mary, City) | **paga por uso** (tokens), com crédito pré-pago | Começa sem custo enquanto `ANTHROPIC_API_KEY` estiver vazia. Ao ativar: limite de gasto mensal no console da Anthropic + `ASSISTENTES_LIMITE_DIARIO` |
| GIPHY | grátis (chave de teste tem limite de chamadas por hora; para mais, pedir a chave de produção, também grátis) | — |
| Google Agenda (OAuth/Calendar API) | grátis no uso normal | — |
| E-mail | o site **não envia e-mail** hoje (convites são por link). Um e-mail no domínio seria opcional e à parte | — |
| YouTube, Spotify (embeds) e Ruffle (unpkg) | grátis | — |

---

## 7. Testes

Depois de todos os acréscimos, em 25/11/2026: `npm test` → **105 testes, 105 passando, 0 falhas**. Eram 99 no início; os novos vieram de outras sessões trabalhando em paralelo, e nenhum foi criado ou alterado por esta preparação.

## 8. Próximos passos sugeridos (fora do escopo desta preparação)
- Criar o repositório privado e fazer o primeiro envio (tutorial, etapa 5). Esta sessão **não** criou repositório nem fez commit.
- Decidir sobre as contas de teste e o `'unsafe-inline'` (seção 5).
- Ao ativar a IA, configurar o limite de gasto no console da Anthropic.
