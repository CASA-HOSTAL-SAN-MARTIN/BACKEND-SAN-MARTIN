$ErrorActionPreference = 'Stop'

$repositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$environmentFile = Join-Path $repositoryRoot '.env'

if (Test-Path -LiteralPath $environmentFile) {
  foreach ($line in Get-Content -LiteralPath $environmentFile) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
      $name = $Matches[1]
      $value = $Matches[2].Trim()
      if ($value.Length -ge 2 -and $value.StartsWith('"') -and $value.EndsWith('"')) {
        $value = $value.Substring(1, $value.Length - 2)
      } elseif ($value.Length -ge 2 -and $value.StartsWith("'") -and $value.EndsWith("'")) {
        $value = $value.Substring(1, $value.Length - 2)
      }

      if ([string]::IsNullOrEmpty([Environment]::GetEnvironmentVariable($name, 'Process'))) {
        [Environment]::SetEnvironmentVariable($name, $value, 'Process')
      }
    }
  }
}

foreach ($name in @('DB_HOST', 'DB_PORT', 'DB_USER', 'DB_NAME')) {
  if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))) {
    throw "Falta la variable $name en el entorno o en el archivo .env"
  }
}

$backupDirectory = if ([string]::IsNullOrWhiteSpace($env:BACKUP_DIR)) {
  Join-Path $env:USERPROFILE 'casa-estudiantil-backups'
} else {
  $env:BACKUP_DIR
}
$backupDirectory = [System.IO.Path]::GetFullPath($backupDirectory)
$repositoryPath = $repositoryRoot.TrimEnd('\')
$repositoryPrefix = $repositoryPath + '\'
if (
  $backupDirectory.Equals($repositoryPath, [StringComparison]::OrdinalIgnoreCase) -or
  $backupDirectory.StartsWith($repositoryPrefix, [StringComparison]::OrdinalIgnoreCase)
) {
  throw 'BACKUP_DIR debe estar fuera del repositorio para evitar versionar datos sensibles'
}

New-Item -ItemType Directory -Path $backupDirectory -Force | Out-Null
$mysqldump = Get-Command mysqldump -ErrorAction Stop
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$sqlPath = Join-Path $backupDirectory "casa-estudiantil-$timestamp.sql"
$archivePath = "$sqlPath.zip"
$previousMysqlPassword = $env:MYSQL_PWD

try {
  $env:MYSQL_PWD = $env:DB_PASSWORD
  $arguments = @(
    '--single-transaction',
    '--routines',
    '--triggers',
    '--events',
    '--hex-blob',
    "--host=$env:DB_HOST",
    "--port=$env:DB_PORT",
    "--user=$env:DB_USER",
    "--result-file=$sqlPath",
    $env:DB_NAME
  )

  & $mysqldump.Source @arguments
  if ($LASTEXITCODE -ne 0) {
    throw "mysqldump terminó con código $LASTEXITCODE"
  }

  Compress-Archive -LiteralPath $sqlPath -DestinationPath $archivePath -CompressionLevel Optimal
  Write-Output "Respaldo creado: $archivePath"
} finally {
  if (Test-Path -LiteralPath $sqlPath) {
    Remove-Item -LiteralPath $sqlPath -Force
  }
  $env:MYSQL_PWD = $previousMysqlPassword
}
