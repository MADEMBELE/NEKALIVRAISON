# Test end-to-end des endpoints face-only du backend NEKALIVRAISON.
# Usage : .\test-face-api.ps1 [-BaseUrl http://127.0.0.1:8080] [-CourierId <uuid>]
param(
    [string]$BaseUrl = "http://127.0.0.1:8080",
    [string]$CourierId = "11111111-1111-4111-8111-111111111111"
)

$ErrorActionPreference = "Stop"

# Image factice mais non vide : le stub accepte n'importe quels octets valides.
$imageBase64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("face-only-test-image"))

function New-Challenge {
    Invoke-RestMethod -Method Get -Uri "$BaseUrl/v1/couriers/$CourierId/face/challenge"
}

Write-Host "1) Healthcheck..."
Invoke-RestMethod -Method Get -Uri "$BaseUrl/health" | ConvertTo-Json -Compress

Write-Host "`n2) Challenge d'enrolement..."
$challenge = New-Challenge
$challenge | ConvertTo-Json -Compress

Write-Host "`n3) Enrolement du visage..."
$enrollBody = @{
    challenge_id = $challenge.challenge_id
    nonce        = $challenge.nonce
    signature    = $challenge.signature
    image_base64 = $imageBase64
} | ConvertTo-Json
$enroll = Invoke-RestMethod -Method Post -Uri "$BaseUrl/v1/couriers/$CourierId/face/enroll" -ContentType "application/json" -Body $enrollBody
$enroll | ConvertTo-Json -Compress

Write-Host "`n4) Challenge de verification..."
$challenge2 = New-Challenge

Write-Host "`n5) Verification du visage..."
$verifyBody = @{
    challenge_id = $challenge2.challenge_id
    nonce        = $challenge2.nonce
    signature    = $challenge2.signature
    image_base64 = $imageBase64
} | ConvertTo-Json
$verify = Invoke-RestMethod -Method Post -Uri "$BaseUrl/v1/couriers/$CourierId/face/verify" -ContentType "application/json" -Body $verifyBody
$verify | ConvertTo-Json -Compress

Write-Host "`n6) Statut facial..."
Invoke-RestMethod -Method Get -Uri "$BaseUrl/v1/couriers/$CourierId/face/status" | ConvertTo-Json -Compress

Write-Host "`nOK : challenge -> enroll -> verify -> status."
