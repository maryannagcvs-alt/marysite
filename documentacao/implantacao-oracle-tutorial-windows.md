# Tutorial: colocando o site MA RY no ar na Oracle Cloud (grátis), a partir do Windows

Este tutorial é para quem nunca administrou um servidor. Siga na ordem e não pule etapas. Cada comando vem num bloco cinza: copie e cole.

- **No Windows**, os comandos são digitados no **PowerShell**. Abra o menu Iniciar, digite "PowerShell" e abra.
- **No servidor**, os comandos são digitados na mesma janela, depois que você se conectar a ele (etapa 4). Você vai saber que está no servidor quando a linha começar com `ubuntu@ma-ry:~$`.
- Onde aparecer `SEU-IP`, `SEU-DOMINIO` ou `SEU-USUARIO-GITHUB`, troque pelo seu valor.

Por que cada coisa foi escolhida e o que foi verificado está em [implantacao-oracle-relatorio.md](implantacao-oracle-relatorio.md).

**Tempo estimado:** 2 a 3 horas na primeira vez. A maior parte é espera: criar a conta e propagar o domínio.

---

## Etapa 0. O que você precisa ter

- Um cartão de crédito, que a Oracle pede para confirmar a identidade. Dentro dos limites grátis, **nada é cobrado**.
- Um domínio (ex.: `marydosaas.com.br`). Se ainda não tem, registre em https://registro.br (~R$ 40/ano).
- Uma conta no GitHub (grátis): https://github.com
- **Git para Windows**: https://git-scm.com/download/win (instale com as opções padrão).
- O Node 22 que você já usa para rodar o site.

---

## Etapa 1. Criar a conta na Oracle Cloud

1. Acesse https://www.oracle.com/br/cloud/free/ e clique em **Comece gratuitamente**.
2. Preencha os dados. Em **Home Region**, escolha **Brazil East (São Paulo)** ou **Brazil Southeast (Vinhedo)**.
   ⚠️ **A região não pode ser trocada depois**, e os recursos grátis só existem nela.
3. Confirme o e-mail, crie a senha e informe o cartão. Pode aparecer uma cobrança de verificação, que é estornada.
4. Ative a **verificação em duas etapas** quando for oferecida. Essa conta controla o seu site.

### 1.1 (Recomendado) Passar para "Pay As You Go" e criar um alerta de gasto

Em contas só grátis, a Oracle pode **desligar e recuperar uma VM ociosa**, e um site pequeno quase sempre parece ocioso. Na conta Pay As You Go isso não acontece, e o que é "Always Free" continua grátis.

1. No painel da Oracle: menu ☰ → **Billing & Cost Management** → **Upgrade and Manage Payment** → **Upgrade to Pay As You Go**.
2. Logo depois: ☰ → **Billing & Cost Management** → **Budgets** → **Create Budget**.
   Nome `alerta-ma-ry`, valor **5** (na moeda da conta), alerta em **1%** do valor real, com o seu e-mail.
   Assim, se qualquer coisa começar a cobrar, você recebe e-mail na hora.
3. Regra de ouro: crie **somente** recursos que mostrem a etiqueta **"Always Free-eligible"**.

---

## Etapa 2. Criar a chave SSH no Windows

A chave SSH substitui a senha para entrar no servidor. São dois arquivos: um **privado**, que nunca sai do seu computador, e um **público** (`.pub`), que vai para a Oracle.

No PowerShell:

```powershell
ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\oracle-ma-ry" -C "ma-ry-servidor"
```

Ele pede uma *passphrase*, uma senha da própria chave. Recomendado: crie uma e guarde no seu gerenciador de senhas. Depois mostre a chave pública e copie a linha inteira:

```powershell
Get-Content "$env:USERPROFILE\.ssh\oracle-ma-ry.pub"
```

---

## Etapa 3. Criar a máquina virtual (VM)

1. ☰ → **Compute** → **Instances** → **Create instance**.
2. **Name:** `ma-ry`.
3. **Image and shape** → **Edit**:
   - **Image:** **Change image** → **Ubuntu** → **Canonical Ubuntu 24.04** (pode ser 22.04).
   - **Shape:** **Change shape** → **Ampere** → **VM.Standard.A1.Flex** → **1 OCPU** e **6 GB** de memória. Deve aparecer "Always Free-eligible".
     (O grátis atual vai até 2 OCPUs e 12 GB somando todas as VMs Ampere; 1/6 sobra para o site.)
4. **Networking:** deixe **Create new virtual cloud network** e **Create new public subnet**. Marque **Assign a public IPv4 address**.
5. **Add SSH keys:** escolha **Paste public keys** e cole a linha copiada na etapa 2.
6. **Boot volume:** deixe o padrão (50 GB).
7. Clique **Create**. Em 1 a 3 minutos o estado fica **Running**.
8. Na página da instância, copie o **Public IP address**. Esse é o `SEU-IP`.

> **"Out of capacity for shape VM.Standard.A1.Flex"?** É comum. Tente outro *Availability Domain* (AD-1, AD-2…) na mesma tela, ou tente de novo em outro horário. Na conta Pay As You Go (etapa 1.1) isso acontece bem menos.

### 3.1 Abrir as portas 80 e 443 na Oracle

1. Na página da instância, clique no nome da **Subnet** → em **Security Lists**, clique em **Default Security List…**.
2. **Add Ingress Rules** e crie três regras (todas com **Source CIDR** `0.0.0.0/0`):
   - IP Protocol **TCP**, Destination Port Range **80**
   - IP Protocol **TCP**, Destination Port Range **443**
   - IP Protocol **UDP**, Destination Port Range **443**
3. **Não** abra a porta 3000. A porta 22 (SSH) já vem aberta.

> Existe um segundo firewall *dentro* da VM. Ele é liberado automaticamente pelo script da etapa 7.

---

## Etapa 4. Conectar no servidor a partir do Windows

Para não digitar o caminho da chave toda vez, crie um atalho no arquivo de configuração do SSH. **Troque `SEU-IP`** antes de colar:

```powershell
Add-Content -Path "$env:USERPROFILE\.ssh\config" -Value "`nHost ma-ry`n  HostName SEU-IP`n  User ubuntu`n  IdentityFile ~/.ssh/oracle-ma-ry`n"
```

Agora, para entrar no servidor:

```powershell
ssh ma-ry
```

Na primeira vez ele pergunta *"Are you sure you want to continue connecting?"*. Digite `yes` e Enter. Você está dentro do servidor quando a linha começa com `ubuntu@ma-ry`.

Para sair do servidor, digite `exit`.

---

## Etapa 5. Colocar o código no GitHub (repositório privado)

### 5.1 Criar o repositório
1. Em https://github.com/new: **Repository name** `ma-ry-site`, marque **Private** e **não** marque nenhuma opção de README/.gitignore.
2. Clique **Create repository**.

### 5.2 Enviar o código (no Windows)
No PowerShell, entre na pasta do projeto (troque o caminho pelo da sua pasta `ma-ry-site`):

```powershell
cd "C:\caminho\para\ma-ry-site"
```

```powershell
git init -b main
```

```powershell
git add .
```

**Confira antes de enviar.** Este comando lista o que seria enviado. Não pode aparecer `data-dev`, `.env.dev`, `.db` nem `CONTAS-DE-TESTE`:

```powershell
git status --short | Select-String -Pattern "data-dev|\.env\.dev|\.env$|\.db$|CONTAS|LINK-SENHA|chave-integracoes|giphy-config"
```

(O arquivo `deploy/producao.env.exemplo` pode e deve ir: é só um modelo, sem chaves.)

Se o comando acima **não mostrar nada**, está seguro. Se mostrar algo, pare e peça ajuda antes de continuar.

```powershell
git commit -m "Site MA RY: primeira versão no GitHub"
```

```powershell
git remote add origin https://github.com/SEU-USUARIO-GITHUB/ma-ry-site.git
```

```powershell
git push -u origin main
```

O Windows abre uma janela de login do GitHub na primeira vez.

---

## Etapa 6. Dar ao servidor acesso de leitura ao repositório

Entre no servidor (`ssh ma-ry`) e crie uma chave só para ler o GitHub:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N "" -C "ma-ry-servidor-leitura"
cat ~/.ssh/github_deploy.pub
```

Copie a linha que aparecer. No GitHub, abra o repositório → **Settings** → **Deploy keys** → **Add deploy key**. Título `servidor-oracle`, cole a chave e **não** marque "Allow write access". Clique **Add key**.

De volta no servidor, diga ao SSH para usar essa chave com o GitHub e baixe o código:

```bash
printf 'Host github.com\n  IdentityFile ~/.ssh/github_deploy\n  IdentitiesOnly yes\n' >> ~/.ssh/config
chmod 600 ~/.ssh/config
ssh-keyscan -t ed25519 github.com >> ~/.ssh/known_hosts
sudo mkdir -p /srv/ma-ry && sudo chown ubuntu:ubuntu /srv/ma-ry
git clone git@github.com:SEU-USUARIO-GITHUB/ma-ry-site.git /srv/ma-ry/app
```

---

## Etapa 7. Preparar o servidor (Docker, firewall, pastas, backup diário)

Ainda no servidor:

```bash
sudo bash /srv/ma-ry/app/deploy/instalar-servidor.sh
```

Leva de 3 a 10 minutos. No fim aparece **"Pronto."**. Saia e entre de novo, para o seu usuário poder usar o Docker:

```bash
exit
```

```powershell
ssh ma-ry
```

Confira se o Docker está funcionando:

```bash
docker run --rm hello-world
```

Deve aparecer "Hello from Docker!".

---

## Etapa 8. Apontar o domínio para o servidor

No **Registro.br** (ou onde o domínio foi comprado): domínio → **DNS** → **Editar zona** (no Registro.br, use "Modo avançado"). Crie:

| Tipo | Nome | Valor |
|---|---|---|
| A | *(vazio ou @)* | `SEU-IP` |
| A | `www` | `SEU-IP` |

Salve. A propagação leva de minutos a algumas horas. Para conferir no Windows:

```powershell
Resolve-DnsName SEU-DOMINIO -Type A
```

Quando aparecer o `SEU-IP`, está pronto. Pode seguir para a etapa 9 enquanto espera.

---

## Etapa 9. Preencher as variáveis de produção

No servidor:

```bash
nano /srv/ma-ry/producao.env
```

Preencha pelo menos:

```
DOMINIO=SEU-DOMINIO
BASE_URL=https://SEU-DOMINIO
EMAIL_CERTIFICADO=seu-email@exemplo.com
```

- `SESSION_SALT` já foi preenchido sozinho na etapa 7. Não mexa.
- `GIPHY_KEY`: copie o valor do seu `.env.dev` (no Windows, abra com o Bloco de Notas).
- `ANTHROPIC_API_KEY`: deixe vazia até ter crédito. Quando tiver, cole aqui e reinicie (etapa 14).
- Google Agenda: cole `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`, se você usa. No Google Cloud Console, acrescente `https://SEU-DOMINIO/google/retorno` aos URIs de redirecionamento autorizados.

Para salvar no `nano`: **Ctrl+O**, Enter. Para sair: **Ctrl+X**.

---

## Etapa 10. Levar os dados e subir o site

### 10.1 No Windows: empacotar os dados (banco, fotos, músicas, winks, arquivos)

Pare o servidor de desenvolvimento, se estiver rodando. O script funciona mesmo com ele ligado, mas parado é mais garantido. Na pasta `ma-ry-site`:

```powershell
powershell -ExecutionPolicy Bypass -File deploy\windows\preparar-dados.ps1
```

No fim ele mostra algo como `Pronto: C:\Users\...\ma-ry-backups\ma-ry-20261125-1512.tar.gz (163 MB)`.
O script **não altera** a pasta `data-dev`; ele só lê.

### 10.2 Enviar o pacote para o servidor

Troque o nome do arquivo pelo que apareceu no passo anterior:

```powershell
scp "$env:USERPROFILE\ma-ry-backups\ma-ry-20261125-1512.tar.gz" ma-ry:~/
```

### 10.3 No servidor: colocar os dados no lugar e ligar o site

```bash
cd /srv/ma-ry/app
sudo bash deploy/restaurar.sh ~/ma-ry-20261125-1512.tar.gz
```

Na primeira vez, o Docker constrói a imagem (3 a 8 minutos) e liga o site e o Caddy. O Caddy pede o certificado HTTPS sozinho; por isso o domínio precisa já estar apontado (etapa 8).

Confira:

```bash
docker compose ps
```

Os dois serviços (`site` e `caddy`) devem estar **Up**. O `site` fica **(healthy)** depois de cerca de 1 minuto.

```bash
docker compose logs --tail 50 site
docker compose logs --tail 50 caddy
```

No log do Caddy deve aparecer `certificate obtained successfully`.

Abra **https://SEU-DOMINIO** no navegador. 🎉

Depois de conferir o site, apague o pacote enviado:

```bash
rm ~/ma-ry-*.tar.gz
```

> **Sem dados para levar (instalação do zero)?** Em vez da etapa 10.1 a 10.3, use os comandos abaixo e abra o link de convite que aparecer:
> ```bash
> cd /srv/ma-ry/app && docker compose up -d --build
> docker compose exec site npm run criar-admin -- seu-email@exemplo.com --convite
> ```

### 10.4 Conferências depois da subida
- Entre na Área do Cliente com a sua conta de administradora.
- Veja as fotos, as músicas do Mary Player, os winks e um arquivo de cliente.
- As **contas de teste** (ex.: `cliente1@teste.local`) vieram junto com os dados. Decida se desativa pela Central.

---

## Etapa 11. Backups

### 11.1 Backup na própria VM (já está ligado)
Ele roda todo dia às 03:15 e guarda 14 dias em `/srv/ma-ry/backups`. Para fazer um agora e conferir:

```bash
sudo bash /srv/ma-ry/app/deploy/backup.sh
sudo ls -lh /srv/ma-ry/backups
```

Histórico das execuções: `sudo tail -n 30 /var/log/ma-ry-backup.log`

### 11.2 Cópias fora da VM, criptografadas, em dois provedores

Se a VM sumir, o backup dentro dela some junto. E se a conta grátis da Oracle for suspensa, uma cópia guardada na própria Oracle some junto também. Por isso a cópia externa vai para **dois lugares**:

- **Object Storage da Oracle** (grátis até 20 GB);
- **Cloudflare R2** (faixa grátis de 10 GB, sem cobrança para baixar os arquivos). Alternativa: **Backblaze B2**, que também tem 10 GB grátis (veja o quadro no fim do passo 11.2.2). Confira a página de preços do provedor antes de ativar, porque essas faixas podem mudar.

O pacote de backup tem dados de clientes e a chave que abre os tokens do Google. Por isso ele sai do servidor **criptografado** pelo próprio rclone (recurso *crypt*): quem abrir o bucket, inclusive o provedor, só vê arquivos com nomes embaralhados e conteúdo ilegível. Só abre com a senha que você vai criar no passo 11.2.3.

Leva uns 30 minutos. A ordem é: criar o bucket na Oracle, criar o bucket no R2, criar a senha da criptografia, ligar tudo no servidor e testar uma restauração.

#### 11.2.1 Bucket na Oracle

1. ☰ → **Storage** → **Buckets** → **Create Bucket**. Nome `ma-ry-backups`, tipo **Standard**, mantenha **Private**.
2. Anote o **Namespace**: ☰ → **Governance & Administration** → **Tenancy details** → *Object storage namespace*.
3. Anote o **identificador da região**: São Paulo = `sa-saopaulo-1`, Vinhedo = `sa-vinhedo-1`.
4. Crie a chave de acesso: clique no seu perfil (canto superior direito) → **User settings** (ou *My profile*) → **Customer secret keys** → **Generate secret key**. Nome `backup-ma-ry`.
   **Copie a chave secreta na hora** (ela só aparece uma vez). Depois copie também o **Access key** da lista.

#### 11.2.2 Bucket no Cloudflare R2

1. Entre em [dash.cloudflare.com](https://dash.cloudflare.com) (crie a conta se ainda não tiver; a mesma conta do domínio serve).
2. No menu da esquerda, **R2 Object Storage**. Na primeira vez a Cloudflare pede para ativar o R2 e cadastrar um cartão. Dentro da faixa grátis não há cobrança.
3. **Create bucket**. Nome `ma-ry-backups`, localização **Automatic**, classe **Standard**. Crie.
4. Volte para a página do R2 e procure **Manage API tokens** (ou *API* → *Manage API Tokens*) → **Create API token** (o tipo *User API token* ou *Account API token*, tanto faz).
   - Nome: `backup-ma-ry`
   - Permissão: **Object Read & Write**
   - Buckets: **Apply to specific buckets only** → `ma-ry-backups`
   - Crie e **copie na hora** o **Access Key ID**, o **Secret Access Key** e o endereço **S3** que aparece embaixo (algo como `https://1a2b3c....r2.cloudflarestorage.com`). A chave secreta só aparece uma vez.

> **Prefere Backblaze B2?** Crie a conta em backblaze.com → **B2 Cloud Storage** → **Buckets** → **Create a Bucket** (`ma-ry-backups-SEUNOME`, porque o nome precisa ser único no mundo, **Private**). Depois **Application Keys** → **Add a New Application Key**, com acesso só a esse bucket e permissão *Read and Write*. Copie o **keyID** e a **applicationKey**. No passo 11.2.4, troque o bloco `[r2]` por:
>
> ```
> [b2]
> type = b2
> account = COLE-O-KEYID
> key = COLE-A-APPLICATIONKEY
> ```
>
> e, em todo o resto do tutorial, troque `r2:ma-ry-backups` por `b2:ma-ry-backups-SEUNOME` e `cripto-r2` por `cripto-b2`.

#### 11.2.3 Criar a senha da criptografia (e guardar no lugar certo)

São **duas** senhas: a senha principal e o "sal" (uma segunda senha que deixa a criptografia mais forte). As duas são necessárias para abrir os backups.

**Atenção: se você perder essas duas senhas, os backups criptografados não abrem nunca mais.** Nem a Oracle, nem a Cloudflare, nem ninguém consegue recuperar.

1. Gere as duas no servidor (ou invente duas frases longas, com pelo menos 30 caracteres cada):

   ```bash
   openssl rand -base64 30
   openssl rand -base64 30
   ```

   A primeira linha é a **senha**, a segunda é o **sal**.

2. Guarde as duas **antes** de continuar, em dois lugares:
   - **No seu gerenciador de senhas** (Bitwarden, 1Password, o do Google ou o da Apple). Crie um item chamado `MA RY – senha do backup` com as duas senhas e uma observação: "rclone crypt, nomes de arquivo criptografados (standard), usada nos remotos cripto-oracle e cripto-r2".
   - **Uma cópia em papel**, guardada em casa junto com outros documentos importantes. Ela serve para o dia em que você perder o acesso ao gerenciador.

3. Onde **não** guardar: no GitHub, no código do site, em conversa de WhatsApp ou e-mail, ou só no próprio servidor. O servidor também guarda as senhas (no `rclone.conf`, de forma embaralhada, não criptografada), mas se ele sumir, a sua cópia é a única que sobra.

#### 11.2.4 Ligar tudo no servidor

1. Confira se o rclone está instalado. Se o comando abaixo der erro, instale com `sudo apt-get install -y rclone`:

   ```bash
   rclone version
   ```

2. Crie o arquivo de configuração com os dois provedores. Troque os valores em maiúsculas:

   ```bash
   sudo tee /srv/ma-ry/rclone.conf > /dev/null <<'EOF'
   [oracle]
   type = s3
   provider = Other
   access_key_id = COLE-O-ACCESS-KEY-DA-ORACLE
   secret_access_key = COLE-A-SECRET-KEY-DA-ORACLE
   endpoint = https://SEU-NAMESPACE.compat.objectstorage.SUA-REGIAO.oraclecloud.com
   region = SUA-REGIAO
   force_path_style = true
   no_check_bucket = true

   [r2]
   type = s3
   provider = Cloudflare
   access_key_id = COLE-O-ACCESS-KEY-ID-DO-R2
   secret_access_key = COLE-O-SECRET-ACCESS-KEY-DO-R2
   endpoint = https://COLE-O-ENDERECO-S3-DO-R2.r2.cloudflarestorage.com
   acl = private
   no_check_bucket = true
   EOF
   sudo chmod 600 /srv/ma-ry/rclone.conf
   ```

3. Crie as duas "camadas" de criptografia, uma em cima de cada provedor. Os comandos pedem a senha e o sal; cole os dois do passo 11.2.3 (o que você digita não aparece na tela, é normal):

   ```bash
   read -rsp "Senha do backup: " SENHA; echo
   read -rsp "Sal do backup: " SAL; echo
   sudo rclone --config /srv/ma-ry/rclone.conf config create cripto-oracle crypt remote oracle:ma-ry-backups/cripto password "$SENHA" password2 "$SAL"
   sudo rclone --config /srv/ma-ry/rclone.conf config create cripto-r2 crypt remote r2:ma-ry-backups password "$SENHA" password2 "$SAL"
   unset SENHA SAL
   sudo chmod 600 /srv/ma-ry/rclone.conf
   ```

   As duas camadas usam a mesma senha. Assim você guarda um par só, e ele abre as cópias dos dois provedores.

4. Diga ao backup diário para mandar para os dois destinos criptografados (com as aspas, porque são dois nomes):

   ```bash
   echo 'REMOTO="cripto-oracle: cripto-r2:"' | sudo tee /srv/ma-ry/backup.conf
   ```

   O `backup.sh` envia para um destino de cada vez. Se um falhar (por exemplo, a Cloudflare fora do ar), o outro continua e o log mostra `AVISO: falhou o envio para ...`. Em cada provedor ficam 30 dias de backups (~5 GB com os dados de hoje, dentro das duas faixas grátis).

#### 11.2.5 Testar o envio

```bash
sudo bash /srv/ma-ry/app/deploy/backup.sh
```

No fim devem aparecer as duas linhas `enviado para cripto-oracle:` e `enviado para cripto-r2:`. Agora compare o que você vê com e sem a senha:

```bash
# com a senha: aparece o nome de verdade, ma-ry-AAAAMMDD-HHMM.tar.gz
sudo rclone --config /srv/ma-ry/rclone.conf ls cripto-oracle:
sudo rclone --config /srv/ma-ry/rclone.conf ls cripto-r2:

# sem a senha (o que o provedor vê): um nome embaralhado, tipo me4f59se39unnc7f...
sudo rclone --config /srv/ma-ry/rclone.conf ls oracle:ma-ry-backups/cripto
sudo rclone --config /srv/ma-ry/rclone.conf ls r2:ma-ry-backups
```

Por fim, confira se a cópia remota é idêntica à da VM (deve terminar com `0 differences found`):

```bash
sudo rclone --config /srv/ma-ry/rclone.conf cryptcheck /srv/ma-ry/backups cripto-r2: --include 'ma-ry-*.tar.gz' --max-age 1d
```

**Já tinha configurado a cópia sem criptografia antes?** Os backups antigos continuam legíveis na raiz do bucket da Oracle. Depois que o teste acima funcionar, veja quais são e apague:

```bash
sudo rclone --config /srv/ma-ry/rclone.conf ls oracle:ma-ry-backups --max-depth 1
sudo rclone --config /srv/ma-ry/rclone.conf delete oracle:ma-ry-backups --max-depth 1 --include 'ma-ry-*.tar.gz'
```

#### 11.2.6 Testar uma restauração a partir da cópia criptografada (faça agora, e depois uma vez por mês)

Backup que nunca foi restaurado é só esperança. O teste mais importante é este: **abrir a cópia do R2 a partir do seu Windows**, sem usar o servidor. É exatamente o que você faria se a VM ou a conta da Oracle sumissem. Ele não mexe no site no ar.

1. No Windows, abra o PowerShell e instale o rclone:

   ```powershell
   winget install Rclone.Rclone
   ```

   Feche e abra o PowerShell de novo.

2. Crie a mesma configuração no Windows. Troque os três valores do R2 (estão no seu gerenciador de senhas ou no `/srv/ma-ry/rclone.conf`). A senha e o sal vêm do item `MA RY – senha do backup`. **Não copie do servidor:** o teste é justamente provar que a sua cópia guardada funciona.

   ```powershell
   rclone config create r2 s3 provider Cloudflare access_key_id COLE-O-ACCESS-KEY-ID-DO-R2 secret_access_key COLE-O-SECRET-ACCESS-KEY-DO-R2 endpoint https://COLE-O-ENDERECO-S3-DO-R2.r2.cloudflarestorage.com acl private no_check_bucket true
   $SENHA = Read-Host "Senha do backup"
   $SAL = Read-Host "Sal do backup"
   rclone config create cripto-r2 crypt remote r2:ma-ry-backups password $SENHA password2 $SAL
   Remove-Variable SENHA, SAL
   ```

3. Liste os backups:

   ```powershell
   rclone ls cripto-r2:
   ```

   Tem que aparecer `ma-ry-AAAAMMDD-HHMM.tar.gz` com o nome normal. **Se a lista vier vazia, a senha ou o sal estão errados** (o rclone não avisa, só não consegue ler nada). Confira o que você guardou, porque é exatamente essa cópia que te salvaria num desastre.

4. Baixe o mais recente e confira se ele abre. Troque o nome pelo que apareceu na lista:

   ```powershell
   mkdir $HOME\teste-restauracao
   rclone copy cripto-r2:ma-ry-AAAAMMDD-HHMM.tar.gz $HOME\teste-restauracao
   tar -tzf $HOME\teste-restauracao\ma-ry-AAAAMMDD-HHMM.tar.gz | Select-Object -First 15
   ```

   Na lista devem aparecer `ma-ry-AAAAMMDD-HHMM.db`, a pasta `uploads/` e `.chave-integracoes`. Se apareceram, o backup criptografado está bom.

5. Apague a pasta do teste, porque ela tem dados de clientes sem criptografia:

   ```powershell
   Remove-Item -Recurse -Force $HOME\teste-restauracao
   ```

Para testar a cópia da Oracle pelo servidor (mais rápido, também sem mexer no site):

```bash
mkdir -p /tmp/teste-restauracao
sudo rclone --config /srv/ma-ry/rclone.conf copy cripto-oracle:ma-ry-AAAAMMDD-HHMM.tar.gz /tmp/teste-restauracao
tar -tzf /tmp/teste-restauracao/ma-ry-AAAAMMDD-HHMM.tar.gz | head -n 15
sudo rm -rf /tmp/teste-restauracao
```

**Se o teste do Windows funcionou, deixe a configuração lá.** Ela é o seu plano B: se o servidor sumir, você já tem como baixar os backups.

### 11.3 Terceira cópia no seu computador (sugestão: semanal)

No Windows, na pasta `ma-ry-site`:

```powershell
powershell -ExecutionPolicy Bypass -File deploy\windows\baixar-backup.ps1 -Ip SEU-IP
```

O arquivo vai para `C:\Users\SEU-USUARIO\ma-ry-backups`. Ele contém dados de clientes: guarde com cuidado.

### 11.4 Restaurar um backup

```bash
sudo bash /srv/ma-ry/app/deploy/restaurar.sh /srv/ma-ry/backups/ma-ry-AAAAMMDD-HHMM.tar.gz
```

Nada é apagado: os dados que estavam no ar vão para `/srv/ma-ry/dados/antes-da-restauracao-<data>/`.
Para restaurar um backup que está fora da VM, baixe-o primeiro de um dos dois provedores (o rclone já desfaz a criptografia):

```bash
sudo rclone --config /srv/ma-ry/rclone.conf ls cripto-oracle:
sudo rclone --config /srv/ma-ry/rclone.conf copy cripto-oracle:ma-ry-AAAAMMDD-HHMM.tar.gz /srv/ma-ry/backups/
# se a Oracle estiver fora do ar, use cripto-r2: no lugar de cripto-oracle:
```

**Servidor novo, do zero?** Refaça as Etapas 3 a 10 e, antes de subir os dados, repita o 11.2.4 com as mesmas chaves e a mesma senha e sal do seu gerenciador de senhas. Aí baixe o pacote com o comando acima e rode o `restaurar.sh`.

---

## Etapa 12. Atualização automática pelo GitHub (opcional, recomendada)

Depois de configurar, todo `git push` roda os testes no GitHub. Se passarem, o servidor se atualiza sozinho (com backup antes).

### 12.1 Chave só para o GitHub entrar no servidor (no Windows)

```powershell
ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\github-actions-ma-ry" -C "github-actions"
```

Quando pedir a *passphrase*, aperte **Enter duas vezes** (sem senha: o GitHub precisa usar sozinho). Autorize essa chave no servidor:

```powershell
Get-Content "$env:USERPROFILE\.ssh\github-actions-ma-ry.pub" | ssh ma-ry "cat >> ~/.ssh/authorized_keys"
```

### 12.2 Cadastrar os segredos no GitHub
No repositório → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Crie os quatro:

| Nome | Valor |
|---|---|
| `SERVIDOR_IP` | `SEU-IP` |
| `SERVIDOR_USUARIO` | `ubuntu` |
| `SERVIDOR_CHAVE` | conteúdo da chave **privada**. Copie com o comando abaixo e cole com Ctrl+V |
| `SERVIDOR_HOSTKEY` | a linha mostrada pelo `ssh-keyscan` abaixo |

```powershell
Get-Content "$env:USERPROFILE\.ssh\github-actions-ma-ry" -Raw | Set-Clipboard
```

```powershell
ssh-keyscan -t ed25519 SEU-IP
```

(No `ssh-keyscan`, copie a linha que começa com o IP, sem as linhas que começam com `#`.)

Depois de cadastrar, apague a cópia da área de transferência copiando qualquer outro texto.

### 12.3 Testar
No GitHub → aba **Actions** → **Testar e publicar** → **Run workflow**. Os dois passos (`testes` e `publicar`) devem ficar verdes ✔.

> **Prefere sem GitHub Actions?** No servidor, `sudo nano /etc/cron.d/ma-ry-backup` e tire o `#` do começo da linha do `atualizar.sh`. O servidor passa a buscar a versão nova todo dia às 04:30.

---

## Etapa 13. Rotina para atualizar o site

1. Altere e teste no seu computador como sempre: `npm test`.
2. Envie:

```powershell
git add .
```

```powershell
git commit -m "descreva a mudança"
```

```powershell
git push
```

3. Em ~5 minutos o site está atualizado. Acompanhe na aba **Actions** do GitHub.

Atualizar à mão, se precisar:

```powershell
ssh ma-ry "bash /srv/ma-ry/app/deploy/atualizar.sh"
```

---

## Etapa 14. Comandos do dia a dia (no servidor, dentro de `/srv/ma-ry/app`)

| Para… | Comando |
|---|---|
| ver se está tudo no ar | `docker compose ps` |
| ver os últimos erros do site | `docker compose logs --tail 100 site` |
| reiniciar o site (ex.: depois de mudar `producao.env`) | `docker compose up -d --force-recreate site` |
| reiniciar tudo | `docker compose restart` |
| espaço em disco | `df -h /` |
| reiniciar a VM inteira | `sudo reboot` (o site volta sozinho em ~1 min) |
| atualizações do Ubuntu | já são automáticas; de vez em quando, `sudo apt update && sudo apt upgrade -y` e depois `sudo reboot` |

---

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| O navegador não abre o site (tempo esgotado) | Confira as 3 regras da etapa 3.1. No servidor: `sudo iptables -L INPUT -n --line-numbers` deve mostrar ACCEPT para 80 e 443 **antes** da linha REJECT. Se não mostrar, rode de novo a etapa 7 |
| Erro de certificado / Caddy reclamando no log | O domínio ainda não aponta para o IP (etapa 8). Espere a propagação e rode `docker compose restart caddy` |
| `permission denied` ao usar `docker` | Saia (`exit`) e entre de novo no SSH depois da etapa 7 |
| `site` aparece *unhealthy* ou reiniciando | `docker compose logs --tail 100 site`. Normalmente é variável faltando ou dados com dono errado: `sudo chown -R 1000:1000 /srv/ma-ry/dados` e `docker compose up -d` |
| Login some / "Origem não permitida" | Confira se `BASE_URL` usa `https://` e o mesmo domínio que você digita no navegador (com ou sem www: o site manda o www para o domínio principal) |
| GitHub Actions falha no passo "publicar" | Confira os 4 segredos. `SERVIDOR_HOSTKEY` precisa ser a linha do `ssh-keyscan` do IP atual |
| A VM sumiu ou foi parada pela Oracle | Veja a etapa 1.1 (Pay As You Go). Crie outra VM (etapas 3 a 9) e restaure o último backup da cópia externa, da Oracle ou do Cloudflare R2 (etapa 11.4) |

---

## Resumo de custos

- **Oracle (VM, disco, rede, Object Storage até 20 GB):** R$ 0, desde que você use só itens "Always Free-eligible".
- **Cloudflare R2 (segunda cópia do backup):** grátis até 10 GB; o backup usa cerca de 5 GB.
- **Domínio:** ~R$ 40/ano.
- **HTTPS, GitHub privado, GIPHY, Google Agenda:** grátis.
- **IA (Anthropic):** paga por uso, só depois que você colocar a `ANTHROPIC_API_KEY`. Defina um limite de gasto mensal no console da Anthropic antes de ativar.
