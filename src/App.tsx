import React, { useState } from 'react'
import { AppProvider } from './context/AppContext'
import { useApp } from './context/useApp'
import { Header } from './components/common/Header'
import { VendeurSpace } from './components/vendeur/VendeurSpace'
import { SellerLoginScreen } from './components/vendeur/SellerLoginScreen'
import { SellerRegisterScreen } from './components/vendeur/SellerRegisterScreen'
import { AcheteurSpace } from './components/acheteur/AcheteurSpace'
import { LivreurSpace } from './components/livreur/LivreurSpace'
import { AdminSpace } from './components/admin/AdminSpace'
import { ResearchPaperModal } from './components/common/ResearchPaperModal'
import { MobileNavDock } from './components/common/MobileNavDock'
import { ShieldCheck, Sparkles } from 'lucide-react'

const MainContent: React.FC = () => {
  const { currentRole, isStandaloneSeller, isSellerLoggedIn, setIsStandaloneSeller, isReadOnlyInspection, stopInspection, isAdminUnlocked, isPublicRoleLink } = useApp()
  const [isDocModalOpen, setIsDocModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'LOGIN' | 'REGISTER'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      if (params.get('action') === 'register' || params.get('auth') === 'register') {
        return 'REGISTER'
      }
    }
    return 'LOGIN'
  })

  React.useEffect(() => {
    const checkUrl = () => {
      const params = new URLSearchParams(window.location.search)
      if (params.get('action') === 'register' || params.get('auth') === 'register') {
        setAuthMode('REGISTER')
      } else if (params.get('action') === 'login' || params.get('auth') === 'login') {
        setAuthMode('LOGIN')
      }
    }
    window.addEventListener('popstate', checkUrl)
    return () => window.removeEventListener('popstate', checkUrl)
  }, [])

  return (
    <div className="min-h-screen bg-[#07090e] text-slate-100 flex flex-col font-sans selection:bg-emerald-400 selection:text-black relative overflow-x-hidden">
      
      {/* Background Image Layer - Illustration Clairement Visible */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* L'image d'arrière-plan avec ses vraies couleurs vives et ses fleurs */}
        <img
          src="/background.jpg"
          alt="Illustration florale artistique"
          className="w-full h-full object-cover object-bottom sm:object-center select-none"
        />
        {/* Voile très fin (15%) pour lier les couleurs sans masquer l'illustration */}
        <div className="absolute inset-0 bg-slate-950/15 pointer-events-none" />
      </div>

      {/* Chronicle HQ Ambient Luminous Mesh Orbs subtils */}
      <div className="pointer-events-none fixed -top-40 left-1/2 -translate-x-1/2 w-[850px] h-[400px] bg-gradient-to-b from-emerald-500/10 via-teal-500/05 to-transparent rounded-full blur-[140px] opacity-35 z-0" />
      <div className="pointer-events-none fixed top-1/3 -right-32 w-[600px] h-[500px] bg-indigo-500/08 rounded-full blur-[150px] opacity-30 z-0" />
      <div className="pointer-events-none fixed -bottom-32 -left-32 w-[600px] h-[450px] bg-amber-500/05 rounded-full blur-[140px] opacity-25 z-0" />

      {/* Barre d'en-tête Chronicle Glassmorphic */}
      <Header onOpenDoc={() => setIsDocModalOpen(true)} />

      {/* Contenu principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-8 pb-24 md:pb-8 relative z-10">
        {isReadOnlyInspection && (
          <div className="mb-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-amber-200">Mode vrification (lecture seule)</p>
              <p className="text-xs text-amber-100/80 mt-0.5">
                Vous consultez la vue {currentRole === 'ACHETEUR' ? 'acheteur' : 'livreur'} pour suivi. Aucune action n'est possible sur cette page.
              </p>
            </div>
            <button
              onClick={stopInspection}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-black transition-colors whitespace-nowrap"
            >
              Retour  l'espace vendeur
            </button>
          </div>
        )}
        {isStandaloneSeller && !isReadOnlyInspection ? (
          !isSellerLoggedIn ? (
            authMode === 'LOGIN' ? (
              <SellerLoginScreen 
                onSwitchToRegister={() => setAuthMode('REGISTER')}
                onSwitchToSimulator={() => setIsStandaloneSeller(false)} 
              />
            ) : (
              <SellerRegisterScreen
                onSwitchToLogin={() => setAuthMode('LOGIN')}
                onSwitchToSimulator={() => setIsStandaloneSeller(false)}
              />
            )
          ) : (
            <VendeurSpace />
          )
        ) : (
          <>
            {currentRole === 'VENDEUR' && <VendeurSpace />}
            {currentRole === 'ACHETEUR' && <AcheteurSpace />}
            {currentRole === 'LIVREUR' && <LivreurSpace />}
            {currentRole === 'ADMIN' && isAdminUnlocked && <AdminSpace />}{currentRole === 'ADMIN' && !isAdminUnlocked && <VendeurSpace />}
          </>
        )}
      </main>

      {!isPublicRoleLink && <MobileNavDock />}

      {/* Modal Mémoire de recherche & Conception SaaS */}
      <ResearchPaperModal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
      />

      {/* Pied de page Chronicle */}
      <footer className="relative z-10 border-t border-white/[0.07] bg-black/40 backdrop-blur-xl py-8 mt-12 mb-16 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-black font-black text-[10px] shadow-sm shadow-emerald-500/30">
              NL
            </div>
            <span className="font-extrabold text-white tracking-wide">NEKA<span className="text-emerald-400">LIVRAISON</span></span>
            <span className="text-slate-600"></span>
            <span className="text-slate-400">Tiers de Confiance Numérique & Séquestre Logistique</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Conformité Réglementaire UEMOA Mobile Money</span>
            </span>
            <span className="text-slate-600"></span>
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>Architecture à Preuve Horodatée</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  )
}





