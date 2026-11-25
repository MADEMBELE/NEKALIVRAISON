import React, { useState } from 'react'
import { X, ShieldAlert, Sparkles, Send } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import type { CourierMode } from '../../types'

interface CreateTransactionModalProps {
  isOpen: boolean
  onClose: () => void
}

export const CreateTransactionModal: React.FC<CreateTransactionModalProps> = ({ isOpen, onClose }) => {
  const { createTransaction, couriers } = useApp()

  const [itemTitle, setItemTitle] = useState('')
  const [itemDescription, setItemDescription] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [buyerAddress, setBuyerAddress] = useState('')
  
  const [itemAmount, setItemAmount] = useState<number>(35000)
  const [saleFee, setSaleFee] = useState<number>(1000)
  const [deliveryFee, setDeliveryFee] = useState<number>(2500)
  
  const [courierMode, setCourierMode] = useState<CourierMode>('CAS_A_LIEN_DIRECT')
  const [courierName, setCourierName] = useState('Livreur Coursier')
  const [courierPhone, setCourierPhone] = useState('+221 77 123 45 67')
  const [courierPayoutAccount, setCourierPayoutAccount] = useState('+221 77 123 45 67 (Wave)')

  if (!isOpen) return null

  const totalAmount = (Number(itemAmount) || 0) + (Number(saleFee) || 0) + (Number(deliveryFee) || 0)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!itemTitle || !buyerPhone || !buyerAddress) {
      alert('Veuillez remplir les informations obligatoires de la livraison.')
      return
    }

    createTransaction({
      itemTitle,
      itemDescription,
      buyerName: buyerName || 'Acheteur',
      buyerPhone,
      buyerAddress,
      itemAmount: Number(itemAmount),
      saleFee: Number(saleFee),
      deliveryFee: Number(deliveryFee),
      courierMode,
      courierName,
      courierPhone,
      courierPayoutAccount
    })

    onClose()
  }

  const handleSelectPredefinedCourier = (cId: string) => {
    const selected = couriers.find(c => c.id === cId)
    if (selected) {
      setCourierName(selected.name)
      setCourierPhone(selected.phone)
      setCourierPayoutAccount(selected.payoutNumber)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-[#0c0f18] text-white rounded-3xl shadow-2xl border border-white/[0.1] overflow-hidden my-4 sm:my-8 max-h-[92vh] flex flex-col">
        
        {/* Glow orb */}
        <div className="pointer-events-none absolute -top-20 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl" />
        
        {/* En-tête modal Chronicle */}
        <div className="relative z-10 flex items-center justify-between px-5 sm:px-6 py-4 sm:py-5 border-b border-white/[0.08] bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 sm:p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg chronicle-title-gradient">Créer un Dossier de Séquestre Escrow</h3>
              <p className="text-xs text-slate-400 hidden xs:block">Sécurisez votre vente convenue sur WhatsApp / Réseaux sociaux</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 p-5 sm:p-7 space-y-5 overflow-y-auto flex-1">
          
          {/* Section 1 : Marchandise */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">1. Marchandise Convenue</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nom ou référence de l'article *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Montre Apple Watch Ultra, Robe Soie M, Sneakers..."
                  value={itemTitle}
                  onChange={e => setItemTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Description / État (pour éviter toute contestation)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Neuf sous blister scellé avec chargeur inclus"
                  value={itemDescription}
                  onChange={e => setItemDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2 : Acheteur */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">2. Destinataire (Acheteur)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nom ou pseudo client
                </label>
                <input
                  type="text"
                  placeholder="Ex: Cheikh Ndiaye"
                  value={buyerName}
                  onChange={e => setBuyerName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Numéro WhatsApp / Téléphone *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Ex: +221 77 000 00 00"
                  value={buyerPhone}
                  onChange={e => setBuyerPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Adresse précise de livraison *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Almadies face pharmacie, ou Plateau rue Carnot"
                  value={buyerAddress}
                  onChange={e => setBuyerAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3 : Architecture Financière (3 Composantes du Mémoire) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                3. Architecture Financière (Mémoire §3)
              </h4>
              <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> 3 composantes transparentes
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Commande (FCFA)
                </label>
                <input
                  type="number"
                  min="500"
                  step="500"
                  required
                  value={itemAmount}
                  onChange={e => setItemAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 font-mono font-bold text-white text-xs focus:ring-1 focus:ring-emerald-500"
                />
                <span className="text-[10px] text-slate-500">Pour le vendeur</span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Frais de vente (FCFA)
                </label>
                <input
                  type="number"
                  min="0"
                  step="250"
                  value={saleFee}
                  onChange={e => setSaleFee(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 font-mono font-bold text-white text-xs focus:ring-1 focus:ring-emerald-500"
                />
                <span className="text-[10px] text-slate-500">Emballage & prép.</span>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Livraison (FCFA)
                </label>
                <input
                  type="number"
                  min="500"
                  step="500"
                  required
                  value={deliveryFee}
                  onChange={e => setDeliveryFee(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-black/40 border border-emerald-500/40 font-mono font-bold text-emerald-400 text-xs focus:ring-1 focus:ring-emerald-500"
                />
                <span className="text-[10px] text-emerald-400/80">Reversé au coursier</span>
              </div>
            </div>

            {/* Total Séquestré Chronicle */}
            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between">
              <div>
                <span className="text-xs text-white font-bold">Total séquestré par le système :</span>
                <p className="text-[11px] text-slate-400">Montant bloqué par l'acheteur jusqu'à la remise avec code OTP</p>
              </div>
              <div className="text-right">
                <span className="text-xl font-black font-mono text-emerald-400 tracking-tight">
                  {totalAmount.toLocaleString()} FCFA
                </span>
              </div>
            </div>
          </div>

          {/* Section 4 : Mode Coursier */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              4. Mode de Liaison du Livreur (Mémoire §4)
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCourierMode('CAS_A_LIEN_DIRECT')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  courierMode === 'CAS_A_LIEN_DIRECT'
                    ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/30'
                    : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.15]'
                }`}
              >
                <div className="font-bold text-xs text-white">Cas A : Lien dédié de course</div>
                <div className="text-[11px] text-slate-400 mt-1">Lien sécurisé expirable envoyé par WhatsApp. Idéal coursier ponctuel.</div>
              </button>

              <button
                type="button"
                onClick={() => setCourierMode('CAS_B_COMPTE_REGULIER')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  courierMode === 'CAS_B_COMPTE_REGULIER'
                    ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/30'
                    : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.15]'
                }`}
              >
                <div className="font-bold text-xs text-white">Cas B : Compte livreur régulier</div>
                <div className="text-[11px] text-slate-400 mt-1">Rattachement par numéro. Dashboard avec historique des gains.</div>
              </button>
            </div>

            {courierMode === 'CAS_B_COMPTE_REGULIER' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Choisir un coursier de votre flotte :
                </label>
                <select
                  onChange={e => handleSelectPredefinedCourier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs font-medium text-white focus:ring-1 focus:ring-emerald-500"
                >
                  {couriers.map(c => (
                    <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                      {c.name} ({c.phone}) - {c.payoutNumber}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nom du livreur / Société
                </label>
                <input
                  type="text"
                  value={courierName}
                  onChange={e => setCourierName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Compte Mobile Money de versement
                </label>
                <input
                  type="text"
                  value={courierPayoutAccount}
                  onChange={e => setCourierPayoutAccount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-emerald-500/30 text-xs font-mono font-semibold text-emerald-400"
                  placeholder="Ex: +221 70 888 12 34 (Wave)"
                />
              </div>
            </div>
          </div>

          {/* Boutons d'action */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-white/10 text-slate-300 font-semibold text-xs hover:bg-white/[0.06] transition-colors"
            >
              Annuler
            </button>

            <button
              type="submit"
              className="chronicle-shimmer-btn flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black font-extrabold text-xs shadow-lg shadow-emerald-500/25 hover:scale-[1.02] transition-all"
            >
              <Send className="w-4 h-4" />
              <span>Générer la Transaction & Liens de Séquestre</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
