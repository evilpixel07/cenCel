# Brainiac Arcade — Register Windows Task Scheduler Autostart
$ErrorActionPreference = "Stop"
$ScriptPath = Join-Path $PSScriptRoot "start-kiosk.ps1"

$Action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$ScriptPath`""
$Trigger = New-ScheduledTaskTrigger -AtLogOn
$Settings = New-ScheduledTaskSettingsSet -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries

Register-ScheduledTask -TaskName "BrainiacArcadeKiosk" -Action $Action -Trigger $Trigger -Settings $Settings -Force
Write-Host "[Brainiac] Registered Task Scheduler autostart 'BrainiacArcadeKiosk'."
