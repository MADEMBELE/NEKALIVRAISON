import React, { useState } from 'react'
import { ShieldCheck, Lock, Smartphone, ArrowRight, Store, KeyRound, Sparkles } from 'lucide-react'
import { useApp } from '../../context/useApp'

interface SellerLoginScreenProps {
  onSwitchToRegister?: () => void
  onSwitchToSimulator?: () => void
}

export const SellerLoginScreen: React.FC<SellerLoginScreenProps> = ({ 
  onSwitchToRegister, 
  onSwitchToSimulator 
}) => {
  const { sellerLogin, sellerProfile, sellerAuthError } = useApp()

  const [phone, setPhone] = useState('+223 76 12 34 56')
  const [pin, setPin] = useState('1234')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const ok = await sellerLogin(phone, pin)
    setLoading(false)
    if (!ok) {
      setError(sellerAuthError || 'Identifiants incorrects. Veuillez r?essayer.')
    }
  }

  const handleQuickDemoLogin = async () => {
    setPhone('+223 76 12 34 56')
    setPin('1234')
    await sellerLogin('+223 76 12 34 56', '1234')
  }

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0c101d]/75 backdrop-blur-xl rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] border border-white/[0.14] overflow-hidden text-white relative">
        
        {/* Glow orb */}
        <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 bg-emerald-500/15 rounded-full blur-3xl" />

        {/* En-tête Chronicle */}
        <div className="p-8 text-center relative z-10 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-black flex items-center justify-center mx-auto mb-3 shadow-lg shadow-emerald-500/25">
            <Store className="w-7 h-7 stroke-[2.5]" />
          </div>
          
          <h2 className="text-xl font-extrabold tracking-tight chronicle-title-gradient">
            Espace Professionnel Vendeur
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Connectez-vous à votre boutique pour sécuriser vos livraisons avec le tiers de confiance.
          </p>

          <div className="mt-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Protection Anti-Ghosting & Séquestre</span>
          </div>
        </div>

        {/* Formulaire de connexion */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5 relative z-10">
          
          {error && (
            <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-300 text-xs font-semibold border border-rose-500/20">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5 font-mono">
              Numéro de Téléphone / WhatsApp
            </label>
            <div className="relative">
              <Smartphone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="tel"
                required
                placeholder="+223 76 12 34 56"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-sm font-semibold text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
                Code PIN Secret
              </label>
              <span className="text-[11px] text-slate-500 font-mono">Par défaut : 1234</span>
            </div>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                maxLength={8}
                placeholder=""
                value={pin}
                onChange={e => setPin(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-sm font-mono font-bold tracking-widest text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="chronicle-shimmer-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black font-black text-sm shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Lock className="w-4 h-4 stroke-[2.5]" />
                <span>Se Connecter à ma Boutique</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </>
            )}
          </button>

          {/* Raccourci Démo Vendeur */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleQuickDemoLogin}
              className="w-full py-2.5 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-emerald-400 text-xs font-bold border border-emerald-500/30 transition-all flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Connexion en 1 clic : {sellerProfile.storeName} ({sellerProfile.name})</span>
            </button>
          </div>

          {/* Créer un compte boutique */}
          {onSwitchToRegister && (
            <div className="pt-2 text-center border-t border-white/[0.08]">
              <p className="text-xs text-slate-400 mb-2">Vous n'avez pas encore de compte vendeur ?</p>
              <button
                type="button"
                onClick={onSwitchToRegister}
                className="w-full py-2.5 px-4 rounded-xl border border-white/10 text-white hover:bg-white/[0.06] text-xs font-bold transition-all"
              >
                Créer un Compte Boutique Vendeur
              </button>
            </div>
          )}

          <div className="text-center pt-1">
            {onSwitchToSimulator && (
              <button
                type="button"
                onClick={onSwitchToSimulator}
                className="text-xs text-slate-500 hover:text-slate-300 underline font-medium"
              >
                 Revenir au mode simulateur multi-rôles
              </button>
            )}
          </div>
        </form>

        <div className="bg-white/[0.02] p-4 border-t border-white/[0.06] text-[11px] text-slate-400 text-center space-y-1">
          <p className="font-semibold text-slate-300">Abonnement forfaitaire sans commission sur vos ventes.</p>
          <p>1 500 F / semaine ou 4 000 F / mois  Conformité UEMOA Mobile Money</p>
        </div>
      </div>
    </div>
  )
}

