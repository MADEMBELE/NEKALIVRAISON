# NEKALIVRAISON 🛡️
### Sécurisation des Transactions et Livraisons par Tiers de Confiance Numérique (Escrow)

> Plateforme SaaS conçue selon les spécifications du **Mémoire de Recherche & Étude de Conception SaaS** pour éliminer le « ghosting » de l'acheteur et la non-conformité du vendeur dans le commerce informel et semi-structuré (WhatsApp, Facebook, Instagram, téléphone).

---

## 🌟 Proposition de Valeur Clé
* **Pas une marketplace :** Aucun catalogue produit n'est hébergé. Le système agit exclusivement comme un **coffre-fort numérique temporaire (séquestre / escrow)**.
* **Architecture Financière à 3 Composantes (§3 du Mémoire) :**
  1. **Montant de la commande :** Prix principal marchandise ➔ reversé au vendeur.
  2. **Frais de vente :** Emballage & préparation ➔ reversé au vendeur.
  3. **Montant de livraison :** Coût de la course ➔ versé directement au livreur.
  * **Total Séquestré :** Somme globale déposée par l'acheteur et bloquée jusqu'à la remise avec validation par code OTP.
* **Preuves Horodatées Logistiques (§4) :**
  - Enregistrement du départ du livreur (GPS Maps + Photo du colis).
  - Enregistrement de l'arrivée sur place (GPS Maps + Photo du lieu).
* **Code Secret OTP & QR Code Dynamique :** L'acheteur ne communique son code qu'après avoir inspecté le colis en main propre. La validation déclenche instantanément les virements (Mobile Money Wave / Orange Money).
* **Règles Anti-Ghosting & Arbitrage (§5) :**
  - Annulation avant départ : **0% pénalité (Remboursement 100%)**.
  - Client injoignable sur place après départ & arrivée prouvés : **Pénalité de 10% retenue à l'acheteur** au profit du vendeur et du coursier.
* **Modèle Économique Vendeur (§6) :**
  - **Formule Hebdomadaire :** 1 500 FCFA / semaine (pour test ou occasionnel).
  - **Formule Mensuelle :** 4 000 FCFA / mois (-33% recommandé).

---

## 🚀 Démarrage Rapide

Dans le terminal, naviguez dans le dossier du projet :

```bash
cd C:\Users\LENOVO\Desktop\NEKALIVRAISON
npm install
npm run dev
```

L'application sera accessible instantanément sur votre navigateur à l'adresse indiquée (ex: `http://localhost:5173`).

---

## 📱 Les 4 Espaces Intégrés (MVP)

1. **Espace Vendeur**
   - Dashboard financier (Solde disponible, séquestre actif, retraits Mobile Money Wave / Orange Money).
   - Formulaire de création de transaction escrow avec calcul automatique du total séquestré.
   - Générateur de liens de partage instantanés pour WhatsApp et SMS.
   - Gestion de l'abonnement forfaitaire (1 500 F/semaine ou 4 000 F/mois).

2. **Interface Acheteur (Webview Mobile & Desktop)**
   - Récapitulatif transparent de la transaction (Article, Frais, Course).
   - Dépôt sécurisé Mobile Money (Wave, Orange Money, Free Money).
   - Clé de sécurité : Code OTP à 4 chiffres et QR Code dynamique (avec masque de sécurité).
   - Suivi en temps réel de l'acheminement (départ et arrivée du coursier).
   - Signalement de litige / colis non conforme avant remise du code.

3. **Vue Livreur**
   - **Cas A :** Course dédiée accessible via lien unique sécurisé sans création de compte lourd.
   - **Cas B :** Profil coursier régulier avec tableau de bord et historique des gains cumulés.
   - Bouton de déclaration de départ avec capture GPS et photo du colis horodatée.
   - Bouton de déclaration d'arrivée avec géolocalisation.
   - Saisie du code OTP à 4 chiffres et confirmation instantanée du paiement.
   - Déclaration d'injoignabilité client (Ghosting) avec journalisation des tentatives d'appels.

4. **Administration & Arbitrage**
   - Supervision globale des flux financiers séquestrés et libérés.
   - Examen des preuves horodatées (coordonnées GPS Maps et photos).
   - Exécution de la décision d'arbitrage : **Application de la retenue de 10% pour ghosting** ou remboursement intégral en cas de non-conformité avérée.
   - Supervision des abonnements vendeurs.

---

## 🛠️ Stack Technique
- **Framework :** React 19 + TypeScript
- **Bundler :** Vite 8
- **Styles :** Tailwind CSS v4
- **Composants & Icônes :** Lucide React, QrCode React, Canvas Confetti
- **Persistance :** LocalStorage réactif avec données de démonstration prêtes à l'emploi
