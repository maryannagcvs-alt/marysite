# Empacota os dados do computador (banco + uploads + chave das integrações) para levar ao servidor.
# Não altera nada na pasta de dados: o banco é copiado com "VACUUM INTO" (cópia consistente).
# Uso (PowerShell, dentro da pasta ma-ry-site):
#   powershell -ExecutionPolicy Bypass -File deploy\windows\preparar-dados.ps1
#   powershell -ExecutionPolicy Bypass -File deploy\windows\preparar-dados.ps1 -Dados data-dev
# Resultado: %USERPROFILE%\ma-ry-backups\ma-ry-AAAAMMDD-HHMM.tar.gz (fora do projeto, nunca vai para o GitHub)
param([string]$Dados = "data-dev")
$ErrorActionPreference = "Stop"

$raiz = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $raiz
$pastaDados = Resolve-Path $Dados
if (-not (Test-Path (Join-Path $pastaDados "ma-ry.db"))) { throw "Não achei ma-ry.db em $pastaDados" }

$stamp = Get-Date -Format "yyyyMMdd-HHmm"
$nome = "ma-ry-$stamp"
$tmp = Join-Path $env:TEMP "ma-ry-pacote-$stamp"
$saidaPasta = Join-Path $env:USERPROFILE "ma-ry-backups"
New-Item -ItemType Directory -Force $tmp, $saidaPasta | Out-Null

Write-Host "1/3 Copiando o banco com segurança..."
$env:DATA_DIR = $pastaDados
node --disable-warning=ExperimentalWarning scripts/backup-db.js (Join-Path $tmp "$nome.db")
if ($LASTEXITCODE -ne 0) { throw "A cópia do banco falhou." }

Write-Host "2/3 Empacotando uploads e chave das integrações..."
$saida = Join-Path $saidaPasta "$nome.tar.gz"
# tar.exe já vem no Windows 10/11. Ficam de fora: banco "vivo", backups antigos e arquivos de teste.
tar -czf $saida `
  --exclude "./ma-ry.db" --exclude "./ma-ry.db-wal" --exclude "./ma-ry.db-shm" `
  --exclude "./backups" --exclude "./CONTAS-DE-TESTE.txt" --exclude "./LINK-SENHA-*" `
  -C $pastaDados . -C $tmp "$nome.db"
if ($LASTEXITCODE -ne 0) { throw "O empacotamento falhou." }
Remove-Item -Recurse -Force $tmp

Write-Host "3/3 Conferindo o pacote..."
tar -tzf $saida | Out-Null
if ($LASTEXITCODE -ne 0) { throw "O pacote não abriu." }
$mb = [math]::Round((Get-Item $saida).Length / 1MB, 1)
Write-Host ""
Write-Host "Pronto: $saida ($mb MB)"
Write-Host "Próximo passo (tutorial, etapa 9): enviar com scp para o servidor."
