# NEKALIVRAISON Backend Rust

Squelette du backend Rust pour NEKALIVRAISON.

Le module de verification d'identite du livreur est **face-only** : la decision
d'identite utilise uniquement le visage detecte et aligne. Le decor, les
vetements, l'adresse, le GPS ou la photo du colis ne participent jamais au
matching.

> Etat actuel : **stub**. Le pipeline de detection/embedding est materialise
> par `FaceVerificationService` avec des interfaces claires, mais le vrai
> modele ONNX (SCRFD + ArcFace) n'est pas encore branche.

## Demarrage (Docker)

L'API Rust et PostgreSQL tournent tous les deux dans Docker. Aucun Rust ni
Cargo n'est necessaire sur la machine hote.

```powershell
cd C:\Users\LENOVO\Desktop\NEKALIVRAISON\backend-rust

# Construit l'image Rust et demarre PostgreSQL + l'API
docker compose up -d --build

# Verifier l'etat
docker compose ps
Invoke-RestMethod http://127.0.0.1:8081/health
```

L'API est exposee sur `http://127.0.0.1:8081` (le port 8080 de l'hote peut
etre occupe ; le conteneur ecoute toujours sur 8080 en interne). Les
migrations SQL sont appliquees automatiquement au demarrage. Pour voir les
logs :

```powershell
docker compose logs -f api
```

Optionnel : charger un livreur de test, puis lancer le test de bout en bout.

```powershell
Get-Content scripts\seed_dev_courier.sql | docker compose exec -T postgres psql -U postgres -d nekalivraison
.\test-face-api.ps1 -BaseUrl http://127.0.0.1:8081
```

### Alternative : API native (si Rust est installe)

```powershell
docker compose up -d postgres
.\run-native.ps1
```

Le script `run-native.ps1` positionne `DATABASE_URL`, `CHALLENGE_SECRET` et les
autres variables, puis execute `cargo run`. Pour un lancement manuel :

```powershell
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
$env:DATABASE_URL = "postgres://postgres:postgres@localhost:5433/nekalivraison"
$env:CHALLENGE_SECRET = "change-me"
cargo run
```

> Le port hote **5433** est utilise car un PostgreSQL natif Windows occupe deja
> `5432`. Le conteneur Docker reste expose sur `5433`.

Le serveur ecoute sur `127.0.0.1:8787` via `run-native.ps1` (`BIND_ADDR`
pour changer ; `8080` est deja occupe par `AgentService.exe` sur cette machine).

## Variables d'environnement

| Variable | Defaut | Role |
|---|---|---|
| `DATABASE_URL` | requis | Connexion PostgreSQL |
| `CHALLENGE_SECRET` | `JWT_SECRET` ou `dev-secret-change-me` | Cle HMAC des challenges |
| `CHALLENGE_TTL_SECONDS` | `120` | Duree de vie d'un challenge |
| `FACE_MATCH_THRESHOLD` | `0.45` | Seuil de similarite cosinus |
| `BIND_ADDR` | `0.0.0.0:8080` | Adresse d'ecoute |
| `RUST_LOG` | `info` | Niveau de log |

## Endpoints

| Methode | Route | Description |
|---|---|---|
| GET | `/health` | Healthcheck |
| GET | `/v1/couriers/:id/face/challenge` | Cree un challenge anti-rejeu signe |
| POST | `/v1/couriers/:id/face/enroll` | Enrole le visage de reference du livreur |
| POST | `/v1/couriers/:id/face/verify` | Verifie un selfie contre le visage de reference |
| GET | `/v1/couriers/:id/face/status` | Etat de l'enrolement facial |

Exemple de verification :

```json
{
  "challenge_id": "9f1c...",
  "nonce": "uuid-uuid",
  "signature": "hex-hmac",
  "image_base64": "...selfie JPEG en base64..."
}
```

Reponse :

```json
{
  "courier_id": "...",
  "matched": true,
  "score": 0.87,
  "decision": "MATCH",
  "reasons": [],
  "verified_at": "2026-12-02T10:15:00Z",
  "stubbed": true
}
```

## Regle face-only

Dans `src/services/face_verification.rs`, `extract_face_crop` est le point
ou le visage doit etre detecte, aligne et recadre. Le code actuel renvoie
l'image telle quelle avec un TODO explicite : **ne jamais envoyer la scene
complete a l'extracteur d'embedding**. La prochaine etape consiste a brancher
SCRFD/RetinaFace pour la detection et ArcFace pour l'embedding 512 dimensions.

## Securite

> Les endpoints de ce squelette sont ouverts. Ajouter JWT/RBAC et un controle
> d'acces par livreur avant tout deploiement.

- Challenge HMAC-SHA256 avec expiration et usage unique (anti-rejeu).
- Embedding stocke en `BYTEA`, a chiffrer avec AES-GCM avant production.
- Evenements de verification journalises dans `face_verification_events`.
- Consentement, duree de conservation et droit a la suppression a prevoir.

## Integration frontend

Le frontend React peut appeler `/v1/couriers/:id/face/verify` avant
`recordDeparture` et `recordArrival` dans `LivreurSpace.tsx`. Le code OTP/QR
reste obligatoire pour la liberation finale des fonds.
