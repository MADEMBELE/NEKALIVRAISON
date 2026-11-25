import React from 'react'
import { BookOpen, X } from 'lucide-react'

interface ResearchPaperModalProps {
  isOpen: boolean
  onClose: () => void
}

export const ResearchPaperModal: React.FC<ResearchPaperModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-4xl bg-[#0c101b] rounded-3xl shadow-2xl border border-white/10 overflow-hidden my-8 max-h-[90vh] flex flex-col">
        
        {/* En-tête */}
        <div className="flex items-center justify-between px-6 py-5 bg-[#0e1424] border-b border-white/8 text-white shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-white tracking-tight">Mémoire de Recherche & Étude de Conception SaaS</h3>
              <p className="text-xs text-slate-400">Sécurisation des Transactions et Livraisons par Tiers de Confiance Numérique (Escrow)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors border border-transparent hover:border-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corps avec les 7 sections du PDF */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-300 leading-relaxed scrollbar-thin scrollbar-thumb-white/10">
          
          {/* Section 1 */}
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/8 space-y-2.5">
            <h4 className="font-extrabold text-white text-base flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold flex items-center justify-center">1</span>
              Contexte et Problématique
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Dans le commerce informel et semi-structuré (WhatsApp, Facebook, Instagram, téléphone), l'absence d'un mécanisme de confiance neutralise les transactions et génère des pertes financières directes.
            </p>
            <ul className="text-xs space-y-2 list-disc pl-5 text-slate-400">
              <li><strong className="text-slate-200">L'abandon unilatéral par l'acheteur (« ghosting ») :</strong> Le client commande, le coursier arrive sur place, l'acheteur refuse de décrocher ou annule sans motif ➔ perte sèche de carburant et de temps.</li>
              <li><strong className="text-slate-200">La non-conformité ou fraude du vendeur :</strong> Encaissement préalable exigé puis expédition d'un article différent, sans recours rapide pour l'acheteur.</li>
            </ul>
          </div>

          {/* Section 2 */}
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/8 space-y-2.5">
            <h4 className="font-extrabold text-white text-base flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold flex items-center justify-center">2</span>
              Positionnement et Proposition de Valeur
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              La plateforme <strong className="text-slate-200">n'est pas une marketplace</strong> : aucun catalogue produit n'est hébergé. Le SaaS agit exclusivement comme un <strong className="text-emerald-400">tiers de confiance et un coffre-fort numérique temporaire (séquestre / escrow)</strong> sécurisant une vente externe convenue. Prise en charge des livreurs internes et indépendants.
            </p>
          </div>

          {/* Section 3 */}
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/8 space-y-3">
            <h4 className="font-extrabold text-white text-base flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold flex items-center justify-center">3</span>
              Architecture Financière de la Transaction
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
              <div className="p-3.5 bg-black/40 rounded-xl border border-white/6">
                <strong className="block text-white">Montant commande</strong>
                <span className="text-slate-400 text-[11px] mt-1 block">Prix principal marchandise ➔ reversé au vendeur.</span>
              </div>
              <div className="p-3.5 bg-black/40 rounded-xl border border-white/6">
                <strong className="block text-white">Frais de vente</strong>
                <span className="text-slate-400 text-[11px] mt-1 block">Emballage, préparation ➔ reversé au vendeur.</span>
              </div>
              <div className="p-3.5 bg-black/40 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.02]">
                <strong className="block text-emerald-400">Montant livraison</strong>
                <span className="text-slate-400 text-[11px] mt-1 block">Coût de la course ➔ versé directement au coursier.</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 pt-1">
              <strong className="text-slate-200">Total séquestré :</strong> Somme globale déposée par l'acheteur et bloquée jusqu'à validation finale de la remise par code OTP ou scan QR.
            </p>
          </div>

          {/* Section 4 */}
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/8 space-y-3">
            <h4 className="font-extrabold text-white text-base flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold flex items-center justify-center">4</span>
              Parcours Opérationnel et Modes de Liaison Livreur
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="p-3.5 bg-black/40 rounded-xl border border-white/6">
                <strong className="text-emerald-400 block font-bold">Cas A : Course via lien/code dédié</strong>
                <p className="text-slate-400 text-[11px] mt-1 leading-relaxed">Idéal pour démarrer sans friction. Le livreur clique sur son lien WhatsApp, enregistre son départ/arrivée avec preuves GPS/photo, puis le lien expire.</p>
              </div>
              <div className="p-3.5 bg-black/40 rounded-xl border border-white/6">
                <strong className="text-emerald-400 block font-bold">Cas B : Compte livreur régulier</strong>
                <p className="text-slate-400 text-[11px] mt-1 leading-relaxed">Rattachement par numéro de téléphone. Le coursier accède à son cockpit, consulte ses courses actives et l'historique de ses gains cumulés.</p>
              </div>
            </div>
          </div>

          {/* Section 5 */}
          <div className="p-5 rounded-2xl bg-amber-500/[0.03] border border-amber-500/20 space-y-3">
            <h4 className="font-extrabold text-amber-400 text-base flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-mono font-bold flex items-center justify-center">5</span>
              Règles de Gestion des Litiges & Arbitrage
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 bg-black/40 rounded-xl border border-amber-500/20">
                <span className="font-bold text-white">Annulation avant départ du livreur :</span> <span className="text-slate-400">Remboursement intégral (0% pénalité) à l'acheteur. Aucun frais logistique engagé.</span>
              </div>
              <div className="p-3 bg-black/40 rounded-xl border border-amber-500/20">
                <span className="font-bold text-amber-300">Annulation après départ ou client injoignable (Ghosting) :</span> <span className="text-slate-400">Si départ et arrivée prouvés (coordonnées GPS/photo) et tentatives d'appel journalisées ➔ <strong className="text-amber-300">Application de la pénalité de 10%</strong> à la charge du client au profit du vendeur et du coursier. Restitution du solde (90%).</span>
              </div>
              <div className="p-3 bg-black/40 rounded-xl border border-amber-500/20">
                <span className="font-bold text-white">Article non conforme à la réception :</span> <span className="text-slate-400">Refus exprimé avant communication de l'OTP, avec preuve photo ➔ Les fonds restent bloqués, retour colis sans libération immédiate au vendeur.</span>
              </div>
            </div>
          </div>

          {/* Section 6 */}
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/8 space-y-3">
            <h4 className="font-extrabold text-white text-base flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold flex items-center justify-center">6</span>
              Modèle Économique par Abonnement Vendeur
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="p-3.5 bg-black/40 rounded-xl border border-white/6">
                <strong className="block text-slate-300 font-bold">Formule Hebdomadaire</strong>
                <div className="text-base font-black text-white mt-1">1 500 FCFA / semaine</div>
                <span className="text-slate-400 text-[11px] mt-0.5 block">Pour vendeurs occasionnels ou phase de test.</span>
              </div>
              <div className="p-3.5 bg-emerald-500/[0.04] rounded-xl border border-emerald-500/30">
                <strong className="block text-emerald-400 font-bold">Formule Mensuelle (-33%)</strong>
                <div className="text-base font-black text-emerald-400 mt-1">4 000 FCFA / mois</div>
                <span className="text-slate-400 text-[11px] mt-0.5 block">Pour engagement durable et volume régulier.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Pied de modal */}
        <div className="p-5 bg-[#0a0d16] border-t border-white/8 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-colors border border-white/10 shadow-sm"
          >
            Fermer le Mémoire
          </button>
        </div>
      </div>
    </div>
  )
}
