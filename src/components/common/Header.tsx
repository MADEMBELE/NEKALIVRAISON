import React from 'react'
import { 
  ShieldCheck, 
  Store, 
  ShoppingBag, 
  Bike, 
  Scale, 
  RefreshCw, 
  Lock,
  BookOpen,
  LogOut,
  Layers
} from 'lucide-react'
import { useApp } from '../../context/AppContext'

interface HeaderProps {
  onOpenDoc: () => void
}

export const Header: React.FC<HeaderProps> = ({ onOpenDoc }) => {
  const { 
    currentRole, 
    setCurrentRole, 
    resetDemoData, 
    transactions,
    isStandaloneSeller,
    setIsStandaloneSeller,
    sellerProfile,
    sellerLogout,
    isSellerLoggedIn
  } = useApp()

  const blockedEscrowTotal = transactions
    .filter(t => t.status === 'FONDS_BLOQUES' || t.status === 'DEPART_ENREGISTRE' || t.status === 'ARRIVEE_SUR_PLACE' || t.status === 'EN_LITIGE')
    .reduce((sum, t) => sum + t.totalAmount, 0)

  return (
    <header className="sticky top-0 z-40 bg-[#0a0e1c]/75 backdrop-blur-xl border-b border-white/[0.12] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.45)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Slogan Chronicle Style */}
          <div className="flex items-center gap-3">
            <div className="relative group cursor-pointer">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 via-emerald-400 to-teal-300 flex items-center justify-center text-black font-black shadow-lg shadow-emerald-500/25 transition-transform duration-300 group-hover:scale-105">
                <ShieldCheck className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="absolute -inset-0.5 bg-emerald-500 rounded-xl blur-xs opacity-30 group-hover:opacity-60 transition duration-300 -z-10" />
            </div>

            <div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-extrabold text-base sm:text-xl tracking-tight text-white font-mono">
                  NEKA<span className="text-emerald-400">LIVRAISON</span>
                </span>
                <span className="hidden sm:inline-flex text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 shadow-xs">
                  {isStandaloneSeller ? 'Portail Vendeur' : 'Escrow Logistique'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block truncate max-w-sm">
                {isStandaloneSeller 
                  ? `${sellerProfile.storeName} • ${sellerProfile.name}`
                  : 'Tiers de confiance numérique à preuve horodatée'}
              </p>
            </div>
          </div>

          {/* Actions & Profil Vendeur / Séquestre */}
          <div className="flex items-center gap-2">
            
            {isStandaloneSeller ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-xs font-bold text-white tracking-wide">{sellerProfile.storeName}</span>
                  <span className="text-[11px] text-emerald-400 font-mono font-semibold">
                    {sellerProfile.walletBalance.toLocaleString()} FCFA
                  </span>
                </div>

                {isSellerLoggedIn && (
                  <button
                    onClick={sellerLogout}
                    className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 transition-all"
                    title="Se déconnecter"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Déconnexion</span>
                  </button>
                )}

                <button
                  onClick={() => setIsStandaloneSeller(false)}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-all"
                  title="Revenir au mode simulateur"
                >
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline">Simulateur Rôles</span>
                  <span className="sm:hidden text-[11px]">Simulateur</span>
                </button>
              </div>
            ) : (
              <>
                {/* Badge Séquestre Actif Luminous */}
                <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs shadow-inner">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-slate-400 font-medium">Séquestre :</span>
                  <span className="font-mono font-bold text-white">{blockedEscrowTotal.toLocaleString()} F</span>
                </div>

                <button
                  onClick={onOpenDoc}
                  className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-all"
                  title="Mémoire de recherche & Conception SaaS"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">Étude SaaS</span>
                </button>

                <button
                  onClick={resetDemoData}
                  className="p-1.5 sm:p-2 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-xl transition-all"
                  title="Réinitialiser les données démo"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>

                {/* Bouton Chronicle Standalone Vendeur */}
                <button
                  onClick={() => setIsStandaloneSeller(true)}
                  className="chronicle-shimmer-btn flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold text-black bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 shadow-lg shadow-emerald-500/20 hover:scale-[1.02] transition-all whitespace-nowrap"
                  title="Accéder uniquement à l'espace vendeur"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Portail Vendeur Seul</span>
                  <span className="sm:hidden text-[11px]">Vendeur</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Barre de navigation segmentée Chronicle Desktop */}
        {!isStandaloneSeller && (
          <div className="hidden md:flex py-2.5 overflow-x-auto border-t border-white/[0.06] items-center gap-2 no-scrollbar">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest pl-1 pr-2 whitespace-nowrap">
              Vue :
            </span>

            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/50 backdrop-blur-md border border-white/[0.1]">
              
              {/* 1. Vendeur */}
              <button
                onClick={() => setCurrentRole('VENDEUR')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  currentRole === 'VENDEUR'
                    ? 'bg-gradient-to-r from-white to-slate-200 text-slate-950 shadow-md shadow-white/10'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Store className={`w-3.5 h-3.5 ${currentRole === 'VENDEUR' ? 'text-emerald-700' : 'text-emerald-400'}`} />
                <span>1. Espace Vendeur</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${currentRole === 'VENDEUR' ? 'bg-black/10 text-slate-800' : 'bg-white/[0.06] text-slate-400'}`}>
                  Envoi & Abonn.
                </span>
              </button>

              {/* 2. Acheteur */}
              <button
                onClick={() => setCurrentRole('ACHETEUR')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  currentRole === 'ACHETEUR'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-black shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>2. Interface Acheteur</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${currentRole === 'ACHETEUR' ? 'bg-black/20 text-black font-extrabold' : 'bg-white/[0.06] text-slate-400'}`}>
                  Dépôt & OTP
                </span>
              </button>

              {/* 3. Livreur */}
              <button
                onClick={() => setCurrentRole('LIVREUR')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  currentRole === 'LIVREUR'
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-md shadow-amber-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Bike className="w-3.5 h-3.5" />
                <span>3. Vue Livreur</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${currentRole === 'LIVREUR' ? 'bg-black/20 text-black font-extrabold' : 'bg-white/[0.06] text-slate-400'}`}>
                  GPS & Scanner
                </span>
              </button>

              {/* 4. Arbitrage */}
              <button
                onClick={() => setCurrentRole('ADMIN')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  currentRole === 'ADMIN'
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>4. Arbitrage & Litiges</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-md ${currentRole === 'ADMIN' ? 'bg-black/20 text-white font-extrabold' : 'bg-white/[0.06] text-slate-400'}`}>
                  Pénalité 10%
                </span>
              </button>

            </div>
          </div>
        )}
      </div>
    </header>
  )
}
