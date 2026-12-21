<#
.SYNOPSIS
    Importe les variables d'environnement du backend vers Vercel (production).
    Les valeurs ne sont jamais affichees dans la console.

.PARAMETER ServiceAccountJsonPath
    Chemin vers la cle JSON d'un compte de service Firebase (optionnel).
#>
param(
    [string]$ServiceAccountJsonPath
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $root 'backend-rust\.env'
if (-not (Test-Path -LiteralPath $envPath)) {
    throw "Fichier introuvable : $envPath"
}

$values = @{}
foreach ($line in (Get-Content -LiteralPath $envPath)) {
    if ($line -match '^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$') {
        $values[$Matches[1]] = $Matches[2]
    }
}

$keys = @(
    'SELLER_TOKEN_SECRET',
    'SASPAY_PAYOUT_KEY',
    'SASPAY_WEBHOOK_SECRET',
    'SASPAY_API_BASE_URL',
    'SASPAY_FEE_CHARGE_MODE',
    'SASPAY_DEV_MODE',
    'VITE_API_BASE_URL'
)

# Frontend et API sont servis par le meme projet Vercel : appels same-origin /api.
$values['VITE_API_BASE_URL'] = '/api'

$tmp = Join-Path $env:TEMP ('neka-vercel-env-' + [guid]::NewGuid().ToString('N') + '.txt')

function Set-VercelEnv([string]$name, [string]$value) {
    [System.IO.File]::WriteAllText($tmp, $value, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "Configuration de la variable Vercel : $name"
    $oldPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        Get-Content -LiteralPath $tmp -Raw | & npx --yes vercel@latest env add $name --environment production --force --yes 2>&1 | Out-Null
        $code = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $oldPreference
    }
    if ($code -ne 0) {
        throw "Echec de la configuration de $name"
    }
}

try {
    foreach ($key in $keys) {
        if (-not $values.ContainsKey($key) -or [string]::IsNullOrWhiteSpace($values[$key])) {
            if ($key -eq 'SELLER_TOKEN_SECRET') {
                throw "Variable absente ou vide dans $envPath : $key"
            }
            Write-Host "Variable vide dans $envPath : $key (ignoree ; mode dev SasPay)"
            continue
        }
        Set-VercelEnv $key $values[$key]
    }

    if ($ServiceAccountJsonPath) {
        if (-not (Test-Path -LiteralPath $ServiceAccountJsonPath)) {
            throw "Fichier de compte de service introuvable : $ServiceAccountJsonPath"
        }
        $json = [System.IO.File]::ReadAllText($ServiceAccountJsonPath)
        Set-VercelEnv 'FIREBASE_SERVICE_ACCOUNT' $json
    }
    else {
        Write-Host 'FIREBASE_SERVICE_ACCOUNT non fourni : a ajouter manuellement dans Vercel.'
    }
}
finally {
    if (Test-Path -LiteralPath $tmp) {
        Remove-Item -LiteralPath $tmp -Force
    }
}

Write-Host 'Termine. Aucun secret ecrit dans le depot.'
