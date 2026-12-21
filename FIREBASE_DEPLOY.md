# Migration Firebase — état et déploiement

> **Mise à jour :** le backend a été déplacé vers Vercel pour éviter l’upgrade Blaze.
> Voir `VERCEL_DEPLOY.md`. Ce document décrit l’alternative Cloud Functions,
> conservée dans `functions/` et non déployée.

## Ce qui est branché

- `src/utils/api.ts` : client HTTP (`apiFetch`) vers `/v1/**` (URL relative).
- `vite.config.ts` : proxy dev `/v1` et `/health` vers l'émulateur Functions
  (`http://127.0.0.1:5001/nekalivraison/europe-west1/api`).
- `firebase.json` : rewrites Hosting `/health` et `/v1/**` vers la fonction `api`
  (région `europe-west1`), SPA fallback, config Firestore rules/indexes.
- `src/context/AppContext.tsx` : connexion/inscription vendeur, solde et retraits
  Mobile Money (OTP) passent par l'API Firebase.
- `src/components/vendeur/*` : écrans login/register/retrait adaptés à l'API.

Les autres flux (transactions, séquestre, litiges, arbitrage, vues acheteur/livreur)
restent en état démo local : le backend Firebase n'expose pour l'instant que les
endpoints vendeur/retraits/SasPay/face.

## Blocage actuel : plan Firebase

Le projet `nekalivraison` est sur le plan **Spark (gratuit)**. Les Cloud Functions
v2 et Secret Manager exigent le plan **Blaze (pay-as-you-go)**.

👉 Upgrade : https://console.firebase.google.com/project/nekalivraison/usage/details

Tant que l'upgrade n'est pas fait, `firebase functions:secrets:set` et
`firebase deploy --only functions,...` échouent avec une erreur de facturation.

## Déploiement (après upgrade Blaze)

1. Configurer les 3 secrets depuis `backend-rust/.env` (valeurs jamais affichées) :

   ```powershell
   .\scripts\setup-firebase-secrets.ps1
   ```

   Équivalent manuel :

   ```powershell
   firebase functions:secrets:set SELLER_TOKEN_SECRET
   firebase functions:secrets:set SASPAY_PAYOUT_KEY
   firebase functions:secrets:set SASPAY_WEBHOOK_SECRET
   ```

2. Paramètres (définis dans `functions/src/index.ts`) :

   | Paramètre | Valeur par défaut | Rôle |
   |---|---|---|
   | `SASPAY_API_BASE_URL` | `https://sandbox-api.saspay.me/api/v1` | URL API SasPay |
   | `SASPAY_FEE_CHARGE_MODE` | `DEDUCTED` | mode de frais |
   | `SASPAY_DEV_MODE` | `true` | OTP/payout simulés (démo) |

   Pour passer en réel : mettre `SASPAY_DEV_MODE` à `false` dans le code, puis
   redéployer. Les secrets, eux, ne sont jamais committés.

3. Déployer :

   ```powershell
   npm --prefix functions run build
   npm run build
   firebase deploy --only functions,firestore:rules,firestore:indexes,hosting
   ```

4. Vérifier : `GET https://<hosting>/health` doit répondre
   `{"status":"ok","service":"nekalivraison-backend-firebase",...}`.

## Test local (émulateurs)

Java est nécessaire pour l'émulateur Firestore.

1. Créer `functions/.secret.local` (ignoré par Git) avec les 3 lignes :

   ```
   SELLER_TOKEN_SECRET=...
   SASPAY_PAYOUT_KEY=...
   SASPAY_WEBHOOK_SECRET=...
   ```

2. Lancer les émulateurs :

   ```powershell
   firebase emulators:start --only functions,firestore
   ```

3. Dans un autre terminal :

   ```powershell
   npm run dev
   ```

## Historique du backend local

`backend-rust/` et le conteneur Docker `neka-postgres` sont conservés comme
référence. Ils ne sont plus nécessaires au backend Firebase.
