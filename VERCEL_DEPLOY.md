# Backend Firebase → Vercel

## Architecture retenue

- **Frontend + Backend** : un seul projet Vercel (Vite `dist` + Function Node.js `api/[...path].ts` servant l’app Express partagée `functions/src/app.ts`).
- **Base** : Firestore du projet Firebase `nekalivraison` (plan Spark suffisant), accès via compte de service Admin SDK.
- Firebase Hosting reste configuré en secours (`firebase.json`), mais n’est plus la cible principale.
- Les `firestore.rules` restent en `deny` : seul le backend (serveur) accède à Firestore.

Le code est factorisé :
- `functions/src/app.ts` : toute la logique Express (partagée).
- `functions/src/index.ts` : wrapper Cloud Functions (conservé, non déployé).
- `api/[...path].ts` : wrapper Vercel.

## URLs

Le backend est monté sous `/api` sur Vercel :

- `GET  https://<projet>.vercel.app/api/health`
- `POST https://<projet>.vercel.app/api/v1/sellers/register`
- `POST https://<projet>.vercel.app/api/v1/sellers/login`
- `GET  https://<projet>.vercel.app/api/v1/sellers/wallet`
- `GET/POST .../api/v1/sellers/withdrawals`
- `POST .../api/v1/sellers/withdrawals/:id/confirm`
- `POST .../api/v1/webhooks/saspay`
- `GET/POST .../api/v1/couriers/:id/face/*`

Le frontend utilise `VITE_API_BASE_URL=/api` (même origine, `src/utils/api.ts`
ajoute ensuite `/v1/...`). En local, la variable reste absente et le proxy Vite
redirige `/v1` vers `vercel dev`.

## Variables d’environnement Vercel (production)

| Variable | Source |
|---|---|
| `SELLER_TOKEN_SECRET` | `backend-rust/.env` |
| `SASPAY_PAYOUT_KEY` | `backend-rust/.env` |
| `SASPAY_WEBHOOK_SECRET` | `backend-rust/.env` |
| `SASPAY_API_BASE_URL` | `backend-rust/.env` (défaut sandbox SasPay) |
| `SASPAY_FEE_CHARGE_MODE` | `backend-rust/.env` (`DEDUCTED`) |
| `SASPAY_DEV_MODE` | `backend-rust/.env` (`true` pour la démo) |
| `FIREBASE_SERVICE_ACCOUNT` | JSON d’un compte de service Firebase (à créer dans la console) |
| `VITE_API_BASE_URL` | `/api` (ajouté automatiquement par le script) |

Commande groupée (valeurs jamais affichées) :

```powershell
.\scripts\setup-vercel-env.ps1 -ServiceAccountJsonPath 'C:\chemin\service-account.json'
```

Sans le chemin du compte de service, le script configure les 6 premières variables
et te rappelle d’ajouter `FIREBASE_SERVICE_ACCOUNT` manuellement.

Obtenir la clé : Firebase Console → Projet `nekalivraison` → Paramètres du projet →
Comptes de service → Générer une nouvelle clé privée. Ne jamais committer le JSON.

## Déploiement

1. Login Vercel (le CLI n’est pas installé ici, `npx` le télécharge) :

   ```powershell
   npx --yes vercel@latest login
   npx --yes vercel@latest link
   ```

2. Configurer les variables (ci-dessus).

3. Déployer :

   ```powershell
   npx --yes vercel@latest deploy --prod
   ```

4. L’import Vercel déploie en une seule fois le frontend Vite et l’API (`api/**`).
   Le cas échéant, déployer aussi les règles Firestore depuis la machine locale :

   ```powershell
   firebase deploy --only firestore:rules,firestore:indexes
   ```

## Développement local

```powershell
npx --yes vercel@latest dev
npm run dev
```

`vercel dev` sert le backend sur `http://127.0.0.1:3000/api` ; le proxy Vite
redirige `/v1` et `/health` vers cette URL. Les secrets locaux peuvent être mis dans
`.env.local` (ignoré par Git) avec les mêmes clés.

## Vérifications déjà faites

- `npm --prefix functions run build` ✅
- `npm run typecheck:api` ✅
- `npm run build` ✅
- `npx oxlint src` ✅

## À noter

- Vercel Hobby : 300 s max par fonction, 4,5 Mo de body — suffisant ici. Vérifier les
  conditions d’usage si le projet est commercial (un plan Pro peut être requis).
- Le webhook SasPay vérifie la signature brute : `express.raw` est bien enregistré
  avant `express.json` dans l’app partagée.
- `backend-rust/` et `neka-postgres` restent comme référence locale.
