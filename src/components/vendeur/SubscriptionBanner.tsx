import React, { useState } from 'react'
import { Crown, CheckCircle2, Zap, ShieldCheck, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export const SubscriptionBanner: React.FC = () => {
  const { sellerProfile, updateSellerSubscription } = useApp()
  const [showModal, setShowModal] = useState(false)

  const isMonthly = sellerProfile.subscriptionPlan === 'MENSUEL'
  const isWeekly = sellerProfile.subscriptionPlan === 'HEBDOMADAIRE'

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl chronicle-card p-6 sm:p-7 mb-6 border border-white/[0.09] shadow-2xl">
        {/* Subtle decorative aura */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 bg-gradient-to-br from-emerald-500/15 via-indigo-500/10 to-transparent rounded-full blur-3xl" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="relative group">
              <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-amber-400 via-amber-500 to-yellow-300 text-black shadow-lg shadow-amber-500/20">
                <Crown className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="absolute -inset-1 bg-amber-400 rounded-2xl blur-xs opacity-40 group-hover:opacity-70 transition duration-300 -z-10" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="font-extrabold text-base sm:text-lg chronicle-title-gradient">
                  Abonnement Professionnel Vendeur
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 shadow-xs">
                  {sellerProfile.subscriptionPlan === 'MENSUEL' ? 'Formule Mensuelle (4 000 FCFA)' : sellerProfile.subscriptionPlan === 'HEBDOMADAIRE' ? 'Formule Hebdomadaire (1 500 FCFA)' : 'Période d\'essai'}
                </span>
              </div>
              <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
                <strong className="text-white">0% de commission par transaction.</strong> Protection anti-ghosting intégrée (retenue 10% en cas d'injoignabilité client), archivage des preuves logistiques horodatées et accès aux coursiers.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right hidden lg:block">
              <span className="text-[11px] text-slate-400 block font-mono">Statut abonnement</span>
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5 justify-end">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <CheckCircle2 className="w-3.5 h-3.5" /> Actif jusqu'au {new Date(sellerProfile.subscriptionExpiresAt).toLocaleDateString('fr-FR')}
              </span>
            </div>

            <button
              onClick={() => setShowModal(true)}
              className="chronicle-shimmer-btn flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-bold border border-white/[0.12] transition-all whitespace-nowrap shadow-md"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Gérer / Changer d'Abonnement</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Choix d'Abonnement Chronicle Style */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-2xl bg-[#0c0f18] rounded-3xl shadow-2xl border border-white/[0.1] p-6 sm:p-8 overflow-hidden text-white">
            
            {/* Ambient light glow inside modal */}
            <div className="pointer-events-none absolute -top-20 -left-20 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl" />

            <div className="relative z-10 flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <Crown className="w-5 h-5 text-amber-400" />
                <h3 className="font-extrabold text-lg chronicle-title-gradient">Modèle Économique Vendeur (Mémoire §6)</h3>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="relative z-10 text-xs text-slate-400 my-4 leading-relaxed">
              La plateforme repose sur un modèle d'abonnement forfaitaire sans prélever de commission sur vos articles convenue sur WhatsApp :
            </p>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Formule Hebdomadaire */}
              <div className={`p-6 rounded-2xl border transition-all ${
                isWeekly 
                  ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/30' 
                  : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.16]'
              }`}>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Vendeur Occasionnel</div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-3xl font-black font-mono text-white">1 500</span>
                  <span className="text-xs font-semibold text-slate-400">FCFA / semaine</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                  Idéal pour tester la diminution des livraisons infructueuses ou pour les ventes ponctuelles.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Transactions illimitées
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Preuves GPS & Photos horodatées
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Arbitrage pénalité 10%
                  </li>
                </ul>
                <button
                  onClick={() => {
                    updateSellerSubscription('HEBDOMADAIRE')
                    setShowModal(false)
                  }}
                  className={`w-full mt-6 py-2.5 rounded-xl font-bold text-xs transition-all ${
                    isWeekly
                      ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/25'
                      : 'bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10'
                  }`}
                >
                  {isWeekly ? 'Formule Actuelle' : 'Choisir Hebdomadaire'}
                </button>
              </div>

              {/* Formule Mensuelle */}
              <div className={`relative p-6 rounded-2xl border transition-all ${
                isMonthly 
                  ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/40 shadow-xl shadow-emerald-500/10' 
                  : 'border-emerald-500/30 bg-emerald-500/[0.04] hover:border-emerald-500/50'
              }`}>
                <div className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 text-black text-[10px] font-black uppercase tracking-wider shadow-md shadow-emerald-500/30">
                  -33% Recommandé
                </div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Engagement Durable</div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-3xl font-black font-mono text-white">4 000</span>
                  <span className="text-xs font-semibold text-slate-400">FCFA / mois</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                  Équivalent à seulement 1 000 F/semaine. Amorti dès la première commande sécurisée sans ghosting.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Tout de la formule hebdomadaire
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Badge "Vendeur Vérifié Escrow"
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Flotte de coursiers illimitée
                  </li>
                </ul>
                <button
                  onClick={() => {
                    updateSellerSubscription('MENSUEL')
                    setShowModal(false)
                  }}
                  className="chronicle-shimmer-btn w-full mt-6 py-2.5 rounded-xl font-black text-xs bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black shadow-lg shadow-emerald-500/25 transition-all hover:scale-[1.02]"
                >
                  {isMonthly ? 'Formule Actuelle' : 'Choisir Mensuelle (4 000 F)'}
                </button>
              </div>

            </div>

            <div className="relative z-10 mt-6 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-[11px] text-slate-400 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Conformité réglementaire UEMOA : Passerelle Mobile Money intégrée (Wave, Orange Money, Moov).</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
