# Cria (ou refaz) o atalho do app na area de trabalho e no menu Iniciar, com o icone e o nome da premiacao.
# Usado pelo install-app.bat e pelo servidor local (quando o icone da premiacao muda no painel).
#   -Nome "Nome da premiacao"   -Icone caminho\do\icone.ico   -Remover (apaga os atalhos)
param([string]$Nome = '', [string]$Icone = '', [switch]$Remover, [string[]]$Pastas = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs')))
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dir = Join-Path $root 'app'
$list = Join-Path $dir 'atalhos.txt'
$nameFile = Join-Path $dir 'nome.txt'
$folderFile = Join-Path $dir 'pastas.txt'
New-Item -ItemType Directory -Force $dir | Out-Null

# apaga os atalhos feitos antes (o nome pode ter mudado)
if (Test-Path $list) { Get-Content $list -Encoding UTF8 | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | ForEach-Object { Remove-Item -LiteralPath $_ -Force } }
if ($Remover) { Remove-Item -LiteralPath $list, (Join-Path $dir 'pastas.txt') -Force -ErrorAction SilentlyContinue; Write-Host '  Shortcuts removed.'; exit 0 }

# as pastas da instalacao valem para as proximas vezes (o servidor refaz o atalho no mesmo lugar)
if (-not $PSBoundParameters.ContainsKey('Pastas') -and (Test-Path $folderFile)) { $Pastas = @(Get-Content $folderFile -Encoding UTF8 | Where-Object { $_ }) }
if (-not $Remover) { Set-Content -LiteralPath $folderFile -Value $Pastas -Encoding UTF8 }
if (-not $Nome) { if (Test-Path $nameFile) { $Nome = (Get-Content $nameFile -Encoding UTF8 -Raw).Trim() } }
if (-not $Nome) { $Nome = 'Nauan Awards' }
$Nome = ($Nome -replace '[<>:"/\\|?*]', '').Trim()
Set-Content -LiteralPath $nameFile -Value $Nome -Encoding UTF8

if (-not $Icone) { $Icone = Get-ChildItem -LiteralPath $dir -Filter 'icone-*.ico' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1 -ExpandProperty FullName }
if (-not $Icone) { $Icone = Join-Path $root 'assets\icone\icone-app.ico' }

$shell = New-Object -ComObject WScript.Shell
$made = @()
foreach ($d in $Pastas) {
  $p = Join-Path $d ($Nome + '.lnk')
  $s = $shell.CreateShortcut($p)
  $s.TargetPath = Join-Path $env:WINDIR 'System32\wscript.exe'
  $s.Arguments = '"' + (Join-Path $root 'scripts\abrir-app.vbs') + '"'
  $s.WorkingDirectory = $root
  $s.IconLocation = "$Icone,0"
  $s.Description = $Nome
  $s.Save()
  $made += $p
}
Set-Content -LiteralPath $list -Value $made -Encoding UTF8
Write-Host "  Shortcut '$Nome' created on the desktop and in the Start menu."
