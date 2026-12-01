# Leva os dados deste computador (banco, fotos, músicas, sons, winks, chave das integrações) para o site no Railway.
# Precisa da variável IMPORTAR_TOKEN definida no Railway com o MESMO texto que está em
#   %USERPROFILE%\ma-ry-backups\token-importacao.txt
# Uso (PowerShell, dentro da pasta ma-ry-site):
#   powershell -ExecutionPolicy Bypass -File deploy\windows\enviar-dados-railway.ps1 -Site https://SEU-SITE.up.railway.app
# O que acontece: empacota com o preparar-dados.ps1, envia em partes de 40 MB, o site confere o pacote,
# guarda os dados que já estavam lá (nada é apagado) e reinicia com os seus dados.
param(
  [Parameter(Mandatory = $true)][string]$Site,
  [string]$Dados = "data-dev"
)
$ErrorActionPreference = "Stop"
$raiz = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $raiz
$Site = $Site.TrimEnd("/")
$tokenArquivo = Join-Path $env:USERPROFILE "ma-ry-backups\token-importacao.txt"
if (-not (Test-Path $tokenArquivo)) { throw "Não achei $tokenArquivo" }
$token = (Get-Content $tokenArquivo -Raw).Trim()

& (Join-Path $PSScriptRoot "preparar-dados.ps1") -Dados $Dados
$pacote = Get-ChildItem (Join-Path $env:USERPROFILE "ma-ry-backups") -Filter "ma-ry-*.tar.gz" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not $pacote) { throw "O pacote não foi gerado." }

$tamParte = 40MB
$bytes = [System.IO.File]::ReadAllBytes($pacote.FullName)
$total = [math]::Ceiling($bytes.Length / $tamParte)
Write-Host ""
Write-Host "Enviando $($pacote.Name) ($([math]::Round($bytes.Length / 1MB, 1)) MB) em $total parte(s)..."
$tmp = Join-Path $env:TEMP "ma-ry-parte.bin"
for ($i = 0; $i -lt $total; $i++) {
  $ini = $i * $tamParte
  $len = [math]::Min($tamParte, $bytes.Length - $ini)
  $parte = New-Object byte[] $len
  [Array]::Copy($bytes, $ini, $parte, 0, $len)
  [System.IO.File]::WriteAllBytes($tmp, $parte)
  $n = $i + 1
  $tentativa = 0
  while ($true) {
    $tentativa++
    $resp = curl.exe -s -S --fail-with-body -X PUT -H "Authorization: Bearer $token" -H "Content-Type: application/octet-stream" --data-binary "@$tmp" "$Site/importar-dados?parte=$n&total=$total"
    if ($LASTEXITCODE -eq 0) { break }
    if ($tentativa -ge 3) { Remove-Item $tmp -Force; throw "A parte $n falhou: $resp" }
    Write-Host "  parte $n falhou, tentando de novo..."
    Start-Sleep -Seconds 5
  }
  Write-Host "  parte $n de $total enviada"
}
Remove-Item $tmp -Force
Write-Host ""
Write-Host $resp
Write-Host ""
Write-Host "Pronto. Em 1 ou 2 minutos o site volta com os seus dados. Entre com o mesmo e-mail e senha que você usa no computador."
