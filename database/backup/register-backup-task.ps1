param(
  [string]$TaskName = 'CasaEstudiantil-MySQLBackup',
  [string]$StartTime = '2:00AM'
)

$ErrorActionPreference = 'Stop'
$backupScript = Join-Path $PSScriptRoot 'backup.ps1'
$powerShell = Join-Path $PSHOME 'pwsh.exe'
if (-not (Test-Path -LiteralPath $powerShell)) {
  $powerShell = (Get-Command powershell.exe -ErrorAction Stop).Source
}
$action = New-ScheduledTaskAction `
  -Execute $powerShell `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$backupScript`""
$trigger = New-ScheduledTaskTrigger -Daily -At $StartTime
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable
$credentials = Get-Credential -Message 'Cuenta de servicio que puede leer .env y conectar a MySQL'
$password = $credentials.GetNetworkCredential().Password

try {
  Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -User $credentials.UserName `
    -Password $password `
    -Description 'Respaldo diario comprimido de la base MySQL de Casa Estudiantil San Martín' `
    -Force | Out-Null
} finally {
  $password = $null
  $credentials = $null
}

Write-Output "Tarea diaria registrada: $TaskName ($StartTime)"
