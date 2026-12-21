import React from 'react'
import { Store, ShoppingBag, Bike, Scale } from 'lucide-react'
import { useApp } from '../../context/useApp'

export const MobileNavDock: React.FC = () => {
  const { currentRole, setCurrentRole, isStandaloneSeller, isReadOnlyInspection, isAdminUnlocked } = useApp()

  if (isStandaloneSeller || isReadOnlyInspection) return null

  const items = [
    {
      role: 'VENDEUR' as const,
      label: 'Vendeur',
      icon: Store,
      activeColor: 'text-emerald-400',
      activeBg: 'bg-emerald-500/15 border-emerald-500/30'
    },
    {
      role: 'ACHETEUR' as const,
      label: 'Acheteur',
      icon: ShoppingBag,
      activeColor: 'text-teal-300',
      activeBg: 'bg-teal-500/15 border-teal-500/30'
    },
    {
      role: 'LIVREUR' as const,
      label: 'Livreur',
      icon: Bike,
      activeColor: 'text-amber-400',
      activeBg: 'bg-amber-500/15 border-amber-500/30'
    },
    ...(isAdminUnlocked ? [{
      role: 'ADMIN' as const,
      label: 'Arbitrage',
      icon: Scale,
      activeColor: 'text-indigo-400',
      activeBg: 'bg-indigo-500/15 border-indigo-500/30'
    }] : [])
  ]

  return (
    <nav 
      aria-label="Navigation mobile rôles"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#0a0e1c]/90 backdrop-blur-2xl border-t border-white/12 shadow-[0_-10px_30px_rgba(0,0,0,0.6)] px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
    >
      <div className={`grid gap-1 max-w-md mx-auto ${isAdminUnlocked ? 'grid-cols-4' : 'grid-cols-3'}` }>
        {items.map(item => {
          const isActive = currentRole === item.role
          const Icon = item.icon

          return (
            <button
              key={item.role}
              onClick={() => setCurrentRole(item.role)}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all duration-200 min-h-[52px] select-none ${
                isActive 
                  ? `${item.activeBg} border shadow-xs` 
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? item.activeColor : 'text-slate-400'}`} />
                {isActive && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                )}
              </div>
              <span className={`text-[10px] font-bold mt-1 tracking-tight ${isActive ? 'text-white' : 'text-slate-400'}`}>
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}






