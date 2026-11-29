# Brainiac Arcade — SQLite Backup Script (14-day retention)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$DbFile = Join-Path $Root "brainiac.db"
$BackupDir = Join-Path $Root "backups"

if (-not (Test-Path $DbFile)) {
  Write-Host "[Brainiac] No brainiac.db found at $DbFile; skipping backup."
  exit 0
}

if (-not (Test-Path $BackupDir)) {
  New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$Dest = Join-Path $BackupDir "brainiac-$Stamp.db"
Copy-Item -Path $DbFile -Destination $Dest -Force
Write-Host "[Brainiac] Backup created: $Dest"

# Prune backups older than 14 days
$Cutoff = (Get-Date).AddDays(-14)
Get-ChildItem -Path $BackupDir -Filter "brainiac-*.db" |
  Where-Object { $_.LastWriteTime -lt $Cutoff } |
  Remove-Item -Force
