# Brainiac Arcade — Kiosk Startup Script
param(
  [int]$Port = 4173,
  [string]$BindHost = "127.0.0.1"
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

if (-not (Test-Path "dist\index.html")) {
  Write-Host "[Brainiac] Building production bundle..."
  npm run build
}

$env:NODE_ENV = "production"
$env:PORT = "$Port"
$env:HOST = "$BindHost"

Write-Host "[Brainiac] Starting Fastify server on http://${BindHost}:${Port}..."
$server = Start-Process -FilePath "npx" -ArgumentList "tsx", "server/index.ts" -PassThru -WindowStyle Hidden

$healthUrl = "http://${BindHost}:${Port}/api/health"
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  try {
    $res = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 2
    if ($res.ok -eq $true) {
      $ready = $true
      break
    }
  } catch {
    Start-Sleep -Milliseconds 300
  }
}

if (-not $ready) {
  Write-Error "[Brainiac] Server failed to respond on $healthUrl"
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  exit 1
}

$kioskUrl = "http://${BindHost}:${Port}/#/s00-boot"
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
$chrome = "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe"

if (Test-Path $edge) {
  Start-Process $edge "--kiosk `"$kioskUrl`" --edge-kiosk-type=fullscreen --no-first-run --disable-pinch"
} elseif (Test-Path $chrome) {
  Start-Process $chrome "--kiosk --start-fullscreen --no-first-run --disable-pinch `"$kioskUrl`""
} else {
  Start-Process $kioskUrl
}

Write-Host "[Brainiac] Kiosk launched (Server PID: $($server.Id))."
