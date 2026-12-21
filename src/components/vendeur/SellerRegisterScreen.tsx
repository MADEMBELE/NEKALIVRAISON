import React, { useState } from 'react'
import { 
  ShieldCheck, 
  Store, 
  User, 
  Smartphone, 
  MapPin, 
  Crown, 
  KeyRound, 
  CheckCircle2, 
  ArrowRight,
  Sparkles
} from 'lucide-react'
import confetti from 'canvas-confetti'
import { useApp } from '../../context/useApp'

interface SellerRegisterScreenProps {
  onSwitchToLogin: () => void
  onSwitchToSimulator?: () => void
}

export const SellerRegisterScreen: React.FC<SellerRegisterScreenProps> = ({ 
  onSwitchToLogin,
  onSwitchToSimulator 
}) => {
  const { registerSeller } = useApp()

  const [name, setName] = useState('')
  const [storeName, setStoreName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('Dakar, Sénégal')
  const [plan, setPlan] = useState<'HEBDOMADAIRE' | 'MENSUEL'>('MENSUEL')
  const [pin, setPin] = useState('')
  const [loading, setLoading] = useState(false)

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !storeName || !phone || !pin) {
      alert('Veuillez remplir tous les champs obligatoires.')
      return
    }

    if (pin.length < 4) {
      alert('Le code PIN doit comporter au moins 4 chiffres.')
      return
    }

    setLoading(true)
    const ok = await registerSeller({
      name,
      storeName,
      phone,
      pin,
      subscriptionPlan: plan
    })
    setLoading(false)
    if (!ok) {
      alert("Inscription impossible. V?rifiez le num?ro (Mali, ex: 76123456) et le PIN, puis r?essayez.")
      return
    }
    confetti({
      particleCount: 130,
      spread: 80,
      origin: { y: 0.5 }
    })
  }

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#0c101d]/75 backdrop-blur-xl text-white rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] border border-white/[0.14] overflow-hidden my-6 relative">
        
        {/* Glow orb */}
        <div className="pointer-events-none absolute -top-20 -right-20 w-80 h-80 bg-emerald-500/15 rounded-full blur-3xl" />
        
        {/* En-tête Inscription Chronicle */}
        <div className="p-8 text-center relative z-10 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-black flex items-center justify-center mx-auto mb-3 shadow-lg shadow-emerald-500/25">
            <Store className="w-7 h-7 stroke-[2.5]" />
          </div>
          
          <h2 className="text-2xl font-black tracking-tight chronicle-title-gradient">
            Ouvrez votre Compte Boutique Escrow
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">
            Fini le ghosting et les faux clients sur WhatsApp. Sécurisez 100% de vos livraisons avec le tiers de confiance.
          </p>

          <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30">
              <CheckCircle2 className="w-3.5 h-3.5" /> 0% de commission par vente
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 text-[11px] font-semibold border border-indigo-500/30">
              <ShieldCheck className="w-3.5 h-3.5" /> Pénalité 10% anti-ghosting
            </span>
          </div>
        </div>

        {/* Formulaire d'inscription */}
        <form onSubmit={handleRegister} className="p-6 sm:p-8 space-y-5 relative z-10">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Nom boutique */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1 font-mono">
                Nom de la Boutique / Marque commerciale *
              </label>
              <div className="relative">
                <Store className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  placeholder="Ex: Dakar Chic & Mode, Teranga Shop, TechZone..."
                  value={storeName}
                  onChange={e => setStoreName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Nom responsable */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1 font-mono">
                Nom du gérant / Propriétaire *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  placeholder="Ex: Mariama Sow"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Téléphone WhatsApp */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1 font-mono">
                Numéro WhatsApp Boutique *
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  placeholder="Ex: +223 76 12 34 56"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Ville / Localisation */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1 font-mono">
                Ville / Quartier
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="Ex: Bamako, Sikasso, Kayes..."
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Code PIN */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1 font-mono">
                Code PIN Secret (4 chiffres) *
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  maxLength={6}
                  placeholder="Ex: 5678"
                  value={pin}
                  onChange={e => setPin(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs font-mono font-bold tracking-widest text-emerald-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Choix de la formule d'abonnement (Mémoire §6) */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
                Choix de la Formule Vendeur (Mémoire §6)
              </label>
              <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> 7 jours offerts inclus
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Hebdomadaire */}
              <div
                onClick={() => setPlan('HEBDOMADAIRE')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  plan === 'HEBDOMADAIRE'
                    ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/30'
                    : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.15]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Formule Hebdo</span>
                  <input
                    type="radio"
                    name="plan"
                    checked={plan === 'HEBDOMADAIRE'}
                    onChange={() => setPlan('HEBDOMADAIRE')}
                    className="accent-emerald-400"
                  />
                </div>
                <div className="text-lg font-black font-mono text-white mt-1">1 500 FCFA <span className="text-[11px] font-normal text-slate-400">/ sem</span></div>
                <p className="text-[11px] text-slate-400 mt-1">Idéal pour les ventes occasionnelles.</p>
              </div>

              {/* Mensuelle */}
              <div
                onClick={() => setPlan('MENSUEL')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all relative ${
                  plan === 'MENSUEL'
                    ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/40 shadow-lg shadow-emerald-500/10'
                    : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.15]'
                }`}
              >
                <div className="absolute -top-2.5 right-3 px-2 py-0.2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 text-black text-[9px] font-black uppercase">
                  -33% Recommandé
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Formule Mensuelle</span>
                  <input
                    type="radio"
                    name="plan"
                    checked={plan === 'MENSUEL'}
                    onChange={() => setPlan('MENSUEL')}
                    className="accent-emerald-400"
                  />
                </div>
                <div className="text-lg font-black font-mono text-emerald-400 mt-1">4 000 FCFA <span className="text-[11px] font-normal text-slate-400">/ mois</span></div>
                <p className="text-[11px] text-slate-400 mt-1">quivalent à 1 000 F/semaine.</p>
              </div>
            </div>
          </div>

          {/* Bouton de soumission */}
          <button
            type="submit"
            disabled={loading}
            className="chronicle-shimmer-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black font-black text-sm shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Crown className="w-4 h-4 stroke-[2.5]" />
                <span>Créer ma Boutique & Activer le Séquestre</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </>
            )}
          </button>

          {/* Liens de bascule */}
          <div className="text-center pt-2 space-y-2">
            <p className="text-xs text-slate-400">
              Vous avez déjà un compte vendeur ?{' '}
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-emerald-400 hover:text-emerald-300 font-bold underline"
              >
                Se connecter
              </button>
            </p>

            {onSwitchToSimulator && (
              <button
                type="button"
                onClick={onSwitchToSimulator}
                className="text-xs text-slate-500 hover:text-slate-300 underline block mx-auto"
              >
                 Revenir au mode simulateur multi-rôles
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}

