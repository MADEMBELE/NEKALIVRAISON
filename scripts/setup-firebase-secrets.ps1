<#
.SYNOPSIS
    Copie les secrets presents dans backend-rust/.env vers Firebase Secret Manager.
    Les valeurs ne sont jamais affichees dans la console.
#>
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $root 'backend-rust\.env'
if (-not (Test-Path $envPath)) {
    throw "Fichier introuvable : $envPath"
}

$values = @{}
foreach ($line in (Get-Content -LiteralPath $envPath)) {
    if ($line -match '^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$') {
        $values[$Matches[1]] = $Matches[2]
    }
}

$keys = @('SELLER_TOKEN_SECRET', 'SASPAY_PAYOUT_KEY', 'SASPAY_WEBHOOK_SECRET')
$tmp = Join-Path $env:TEMP ('neka-secret-' + [guid]::NewGuid().ToString('N') + '.txt')

try {
    foreach ($key in $keys) {
        if (-not $values.ContainsKey($key) -or [string]::IsNullOrWhiteSpace($values[$key])) {
            throw "Secret absent ou vide dans $envPath : $key"
        }
        [System.IO.File]::WriteAllText($tmp, $values[$key], (New-Object System.Text.UTF8Encoding($false)))
        Write-Host "Configuration du secret Firebase : $key"
        & firebase functions:secrets:set $key --data-file $tmp --force
        if ($LASTEXITCODE -ne 0) {
            throw "Echec de la configuration de $key"
        }
    }
}
finally {
    if (Test-Path -LiteralPath $tmp) {
        Remove-Item -LiteralPath $tmp -Force
    }
}

Write-Host 'Termine. Aucun secret ecrit dans le depot.'
