# Baixa para este computador o backup mais recente do servidor (uma cópia a mais, fora da nuvem).
# Uso (PowerShell):
#   powershell -ExecutionPolicy Bypass -File deploy\windows\baixar-backup.ps1 -Ip 123.45.67.89
# Chave SSH padrão: %USERPROFILE%\.ssh\oracle-ma-ry (a mesma do tutorial)
param(
  [Parameter(Mandatory = $true)][string]$Ip,
  [string]$Usuario = "ubuntu",
  [string]$Chave = (Join-Path $env:USERPROFILE ".ssh\oracle-ma-ry")
)
$ErrorActionPreference = "Stop"
$destino = Join-Path $env:USERPROFILE "ma-ry-backups"
New-Item -ItemType Directory -Force $destino | Out-Null

# o backup fica com permissão só do root; copia o mais novo para a pasta do usuário e baixa
$remoto = ssh -i $Chave "$Usuario@$Ip" 'f=$(sudo ls -1t /srv/ma-ry/backups/ma-ry-*.tar.gz | head -n1); [ -n "$f" ] || exit 1; sudo install -m 600 -o $(id -u) "$f" ~/; basename "$f"'
if ($LASTEXITCODE -ne 0 -or -not $remoto) { throw "Não achei backup no servidor." }
scp -i $Chave "${Usuario}@${Ip}:~/$remoto" $destino
if ($LASTEXITCODE -ne 0) { throw "O download falhou." }
ssh -i $Chave "$Usuario@$Ip" "rm -f ~/$remoto"
Write-Host "Backup salvo em $(Join-Path $destino $remoto)"
