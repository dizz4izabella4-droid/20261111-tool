# 読み上げ録音（サーバー版）を Windows で起動する。PowerShell に次の1行を貼って Enter：
#   powershell -ExecutionPolicy Bypass -c "irm https://dizz4izabella4-droid.github.io/20261111-tool/hokago-eigo/addons/text-to-voice/server-kit/install-windows.ps1 | iex"
# uv（Python を用意する道具）を入れ、ファイルを %USERPROFILE%\text-to-voice-server に入れて、Python 3.12 で start.py を動かす。
$ErrorActionPreference = 'Stop'
$base = if ($env:TTV_BASE) { $env:TTV_BASE } else { 'https://dizz4izabella4-droid.github.io/20261111-tool/hokago-eigo/addons/text-to-voice' }
$dir = Join-Path $env:USERPROFILE 'text-to-voice-server'
$uv = (Get-Command uv -ErrorAction SilentlyContinue).Source
if (-not $uv) { $uv = Join-Path $env:USERPROFILE '.local\bin\uv.exe' }
if (-not (Test-Path $uv)) {
  Write-Host "`n【準備】uv（Python を用意する道具）を入れています…"
  $env:UV_NO_MODIFY_PATH = '1'
  irm https://github.com/astral-sh/uv/releases/latest/download/uv-installer.ps1 | iex
}
Write-Host "`n【準備】読み上げ録音のファイルを $dir に入れています…"
$tmp = Join-Path $env:TEMP ('ttv-' + [guid]::NewGuid())
New-Item -ItemType Directory $tmp | Out-Null
Invoke-WebRequest "$base/text-to-voice-server.zip" -OutFile (Join-Path $tmp 'kit.zip') -UseBasicParsing
Expand-Archive -Force (Join-Path $tmp 'kit.zip') $tmp
New-Item -ItemType Directory -Force $dir | Out-Null
Copy-Item -Recurse -Force (Join-Path $tmp 'text-to-voice-server\*') $dir
Remove-Item -Recurse -Force $tmp
Set-Location $dir
& $uv run --no-project --python 3.12 python start.py
