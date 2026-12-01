# Site MA RY no Railway

O Railway constrói o site pelo `Dockerfile` (configurado em `railway.json`) a cada envio para a branch `main` do GitHub.
O banco SQLite e os uploads ficam num **Volume** montado em `/data` (sem ele, tudo some a cada publicação).

## O que já está pronto no código

- `railway.json`: build pelo Dockerfile, 1 réplica, verificação de saúde em `/saude`, reinício automático se cair.
- `/saude`: responde `{"ok":true}` sem login e confere se o banco abre.
- Porta: o site lê `PORT` (o Railway define sozinho).
- Primeira administradora: com `ADMIN_EMAIL` definida e o banco vazio, o site cria a conta e escreve no log
  (Deployments › View logs) a linha `PRIMEIRO ACESSO: ... /convite/...`. Abra o link e crie a senha. Vale 7 dias, uso único.
  Se o banco já tiver administradora, não faz nada.
- GitHub Actions (`.github/workflows/deploy.yml`): só roda testes e build. Quem publica é o Railway.

## Configuração no Railway (uma vez)

1. New Project › Deploy from GitHub repo › escolher o repositório do site.
2. No serviço: **Add Volume**, caminho de montagem (Mount path) `/data`.
3. Settings › Networking › **Generate Domain** (gera `algo.up.railway.app`). Domínio próprio: Custom Domain, e criar o CNAME que o Railway mostrar.
4. Settings › Source › ligar **Wait for CI** (só publica se os testes do GitHub passarem).
5. Variables:

| Variável | Valor | Obrigatória |
|---|---|---|
| `RAILWAY_RUN_UID` | `0` (o volume do Railway pertence ao root; sem isso o site não consegue gravar em `/data`) | sim |
| `DATA_DIR` | `/data` (já vem no Dockerfile; repetir não faz mal) | sim |
| `NODE_ENV` | `production` | sim |
| `TRUST_PROXY` | `1` (IP real do visitante para os limites de login e das agentes) | sim |
| `BASE_URL` | `https://SEU-DOMINIO` (sem barra no fim) | sim |
| `SESSION_SALT` | texto aleatório longo (ex.: `${{secret(64)}}` no Railway) | sim |
| `INTEGRACOES_CHAVE` | não precisa: sem ela o site gera `/data/.chave-integracoes` no volume (entra nos backups) | não |
| `ADMIN_EMAIL` | e-mail da administração | no primeiro deploy |
| `TZ` | `America/Sao_Paulo` | recomendado |
| `ANTHROPIC_API_KEY` | chave da Anthropic (agentes Nena/Nany/Nana/Mary e IA da City). Gera custo por uso | opcional |
| `GIPHY_KEY` | GIFs nos recados | opcional |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google Agenda. Retorno: `https://SEU-DOMINIO/google/retorno` | opcional |
| `ASAAS_API_KEY` / `ASAAS_AMBIENTE` / `ASAAS_WEBHOOK_TOKEN` | cobrança (boleto/Pix). `ASAAS_AMBIENTE=producao` só quando for valer | opcional |

Ajustes com padrão (só mude se quiser): `ASSISTENTES_LIMITE_DIARIO=400`, `ATENDIMENTO_RETENCAO_DIAS=180`, `LIXEIRA_DIAS=30`, `REUNIAO_MINUTOS=60`.

## Backup

O `deploy/backup.sh` é da Oracle (usa `docker compose` na VM) e **não** roda no Railway. No Railway:

1. **Backups do volume (principal):** no serviço, aba do Volume › **Backups** › ligar agendamento **Daily** (e Weekly).
   Restaurar é pelo mesmo lugar (Restore). Isso cobre banco, uploads e `.chave-integracoes`.
2. **Cópia consistente do banco sob demanda** (antes de mudança grande), pelo terminal com a CLI do Railway:

   ```
   railway ssh -- node --disable-warning=ExperimentalWarning scripts/backup-db.js /data/backups/manual/ma-ry-AAAAMMDD.db
   ```

   A cópia fica dentro do volume (e entra nos backups do volume).

## Publicações e banco

- Com Volume, o Railway para a versão antiga antes de ligar a nova: o site fica alguns segundos fora do ar a cada publicação. Normal.
- Não aumente réplicas: SQLite + volume só funciona com 1.
- As migrações do banco rodam sozinhas ao ligar (e fazem cópia em `/data/backups/` antes).
