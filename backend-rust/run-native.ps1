# Lance l'API Rust NEKALIVRAISON nativement sur Windows.
# PostgreSQL doit tourner (docker compose up -d postgres), l'API non.
$ErrorActionPreference = "Stop"

$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"

if (-not $env:DATABASE_URL) {
    $env:DATABASE_URL = "postgres://postgres:postgres@localhost:5432/nekalivraison"
}
if (-not $env:CHALLENGE_SECRET) {
    $env:CHALLENGE_SECRET = "dev-secret-change-me"
}
if (-not $env:CHALLENGE_TTL_SECONDS) {
    $env:CHALLENGE_TTL_SECONDS = "120"
}
if (-not $env:FACE_MATCH_THRESHOLD) {
    $env:FACE_MATCH_THRESHOLD = "0.45"
}
if (-not $env:BIND_ADDR) {
    $env:BIND_ADDR = "0.0.0.0:8080"
}
if (-not $env:RUST_LOG) {
    $env:RUST_LOG = "info"
}

cargo run
