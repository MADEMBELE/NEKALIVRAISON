import React, { useState } from 'react'
import { 
  Plus, 
  Wallet, 
  ArrowUpRight, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Copy, 
  Bike, 
  Check, 
  Eye, 
  MapPin, 
  ShieldCheck, 
  Search, 
  MessageCircle, 
  ExternalLink,
  Sparkles,
  X
} from 'lucide-react'
import { useApp } from '../../context/useApp'
import { SubscriptionBanner } from './SubscriptionBanner'
import { CreateTransactionModal } from './CreateTransactionModal'
import type { TransactionStatus } from '../../types'

export const VendeurSpace: React.FC = () => {
  const { 
    transactions, 
    sellerProfile, 
    withdrawSellerBalance, 
    confirmWithdrawalOtp,
    startInspection
  } = useApp()

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('TOUS')
  const [searchQuery, setSearchQuery] = useState('')
  const [withdrawModal, setWithdrawModal] = useState(false)
  const [withdrawAmount, setWithdrawAmount] = useState<number>(sellerProfile.walletBalance)
  const [withdrawMethod, setWithdrawMethod] = useState<'orange_ml' | 'moov_ml' | 'mobi_cash_ml'>('orange_ml')
  const [withdrawPhone, setWithdrawPhone] = useState(sellerProfile.phone)
  const [withdrawOtp, setWithdrawOtp] = useState('')
  const [pendingWithdrawalId, setPendingWithdrawalId] = useState<string | null>(null)
  const [withdrawBusy, setWithdrawBusy] = useState(false)
  const [withdrawMsg, setWithdrawMsg] = useState<string | null>(null)

  const handleCopyLink = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2500)
  }

  const handleExecuteWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (withdrawAmount <= 0) return
    setWithdrawBusy(true)
    setWithdrawMsg(null)
    const res = await withdrawSellerBalance(withdrawAmount, withdrawMethod, withdrawPhone)
    setWithdrawBusy(false)
    if (res.ok) {
      setPendingWithdrawalId(res.withdrawalId || null)
      if (res.devOtp) setWithdrawOtp(res.devOtp)
      setWithdrawMsg(res.message + (res.devOtp ? ` OTP d?mo: ${res.devOtp}` : ''))
    } else {
      setWithdrawMsg(res.message)
    }
  }

  const handleConfirmWithdrawalOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pendingWithdrawalId) return
    setWithdrawBusy(true)
    const res = await confirmWithdrawalOtp(pendingWithdrawalId, withdrawOtp)
    setWithdrawBusy(false)
    setWithdrawMsg(res.message)
    if (res.ok) {
      alert(res.message)
      setPendingWithdrawalId(null)
      setWithdrawOtp('')
      setWithdrawModal(false)
    }
  }

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = 
      t.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.itemTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.buyerPhone.includes(searchQuery) ||
      (t.buyerName && t.buyerName.toLowerCase().includes(searchQuery.toLowerCase()))

    if (!matchesSearch) return false

    if (filter === 'EN_ATTENTE') return t.status === 'INITIALISE'
    if (filter === 'ACTIF') return t.status === 'FONDS_BLOQUES' || t.status === 'DEPART_ENREGISTRE' || t.status === 'ARRIVEE_SUR_PLACE'
    if (filter === 'LIVRE') return t.status === 'LIVRE_ET_LIBERE'
    if (filter === 'LITIGE') return t.status === 'EN_LITIGE' || t.status === 'PENALITE_APPLIQUEE'
    return true
  })

  const getStatusBadge = (status: TransactionStatus) => {
    switch (status) {
      case 'INITIALISE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/25">
            <Clock className="w-3.5 h-3.5" /> En attente dépôt acheteur
          </span>
        )
      case 'FONDS_BLOQUES':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-300 border border-blue-500/25">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Fonds séquestrés (Prêt au départ)
          </span>
        )
      case 'DEPART_ENREGISTRE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-purple-500/10 text-purple-300 border border-purple-500/25">
            <Bike className="w-3.5 h-3.5 text-purple-400" /> En cours d'acheminement
          </span>
        )
      case 'ARRIVEE_SUR_PLACE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-400/40 animate-pulse">
            <MapPin className="w-3.5 h-3.5 text-amber-400" /> Livreur arrivé sur place
          </span>
        )
      case 'LIVRE_ET_LIBERE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Livré & Payé instantanément
          </span>
        )
      case 'EN_LITIGE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-300 border border-rose-500/25">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> Litige / Client injoignable
          </span>
        )
      case 'PENALITE_APPLIQUEE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-orange-500/10 text-orange-300 border border-orange-500/25">
            <ShieldCheck className="w-3.5 h-3.5 text-orange-400" /> Pénalité 10% créditée (Ghosting)
          </span>
        )
      case 'ANNULE_REMBOURSE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white/[0.05] text-slate-400 border border-white/10">
            Annulé & Remboursé 100%
          </span>
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      
      {/* Bannière Abonnement Vendeur Chronicle */}
      <SubscriptionBanner />

      {/* Cartes statistiques financières Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Solde Vendeur */}
        <div className="chronicle-card-emerald p-5 sm:p-6 rounded-3xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Solde Disponible</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-white tracking-tight">
            {sellerProfile.walletBalance.toLocaleString()} <span className="text-xs font-bold text-emerald-400">FCFA</span>
          </div>
          <div className="mt-4 flex items-center justify-between pt-3 border-t border-emerald-500/20">
            <span className="text-xs text-emerald-300 font-medium">Prêt pour virement Wave/OM</span>
            <button
              onClick={() => {
                setWithdrawAmount(sellerProfile.walletBalance)
                setWithdrawModal(true)
              }}
              disabled={sellerProfile.walletBalance <= 0}
              className="chronicle-shimmer-btn flex items-center gap-1 text-xs font-black text-black bg-emerald-400 hover:bg-emerald-300 px-3 py-1 rounded-lg transition-all disabled:opacity-40"
            >
              <span>Retirer</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Volume sous séquestre */}
        <div className="chronicle-card p-5 sm:p-6 rounded-3xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Séquestre En Cours</span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-white tracking-tight">
            {transactions
              .filter(t => t.status === 'FONDS_BLOQUES' || t.status === 'DEPART_ENREGISTRE' || t.status === 'ARRIVEE_SUR_PLACE')
              .reduce((s, t) => s + (t.itemAmount + t.saleFee), 0)
              .toLocaleString()} <span className="text-xs font-bold text-slate-500">FCFA</span>
          </div>
          <p className="text-xs text-slate-400 mt-4 pt-3 border-t border-white/[0.06]">
            En attente de remise OTP acheteur
          </p>
        </div>

        {/* Livraisons réussies */}
        <div className="chronicle-card p-5 sm:p-6 rounded-3xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Courses Sécurisées</span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-white tracking-tight">
            {sellerProfile.totalDeliveriesCompleted} <span className="text-sm font-bold text-slate-400">colis</span>
          </div>
          <p className="text-xs text-emerald-400 font-semibold mt-4 pt-3 border-t border-white/[0.06] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> 0% d'abandon après départ
          </p>
        </div>

        {/* Volume total protégé */}
        <div className="chronicle-card p-5 sm:p-6 rounded-3xl">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Volume Protégé</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black font-mono text-white tracking-tight">
            {sellerProfile.totalProtectedVolume.toLocaleString()} <span className="text-xs font-bold text-slate-500">FCFA</span>
          </div>
          <p className="text-xs text-slate-400 mt-4 pt-3 border-t border-white/[0.06]">
            Transactions conclues sans litige
          </p>
        </div>
      </div>

      {/* Barre de commande Chronicle : Recherche & Actions */}
      <div className="chronicle-card p-4 sm:p-5 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Recherche et filtres */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Rechercher par code (ex: NEKA-7821), produit, acheteur..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white/[0.04] border border-white/[0.09] text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto text-xs font-semibold p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            {['TOUS', 'EN_ATTENTE', 'ACTIF', 'LIVRE', 'LITIGE'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap text-xs font-bold ${
                  filter === f
                    ? 'bg-white text-black shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f === 'TOUS' ? 'Toutes' : f === 'EN_ATTENTE' ? ' payer' : f === 'ACTIF' ? 'En cours' : f === 'LIVRE' ? 'Livrées' : 'Litiges'}
              </button>
            ))}
          </div>
        </div>

        {/* Bouton création transaction */}
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="chronicle-shimmer-btn flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black font-extrabold text-xs shadow-lg shadow-emerald-500/20 hover:scale-[1.02] whitespace-nowrap transition-all"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Nouvelle Transaction Escrow</span>
        </button>
      </div>

      {/* Liste des transactions Chronicle Cards */}
      <div className="space-y-4">
        {filteredTransactions.length === 0 ? (
          <div className="chronicle-card rounded-3xl p-12 text-center">
            <Clock className="w-10 h-10 text-slate-500 mx-auto mb-3" />
            <h4 className="font-bold text-white text-sm">Aucune transaction trouvée</h4>
            <p className="text-xs text-slate-400 mt-1">Créez votre première transaction pour sécuriser une commande convenue sur WhatsApp.</p>
          </div>
        ) : (
          filteredTransactions.map(trx => {
            const isCopiedBuyer = copiedId === `buyer_${trx.id}`
            const isCopiedCourier = copiedId === `courier_${trx.id}`
            const waShareText = encodeURIComponent(
              `Bonjour ${trx.buyerName || ''} ! Votre commande "${trx.itemTitle}" est prête. Vos fonds sont sécurisés via l'Escrow NEKALIVRAISON. Cliquez ici pour bloquer le montant sur le séquestre : ${trx.buyerLink} . Vous ne donnerez votre code de déblocage au livreur qu'après inspection de votre colis !`
            )
            const waCourierText = encodeURIComponent(
              `Bonjour ${trx.courierName} ! Voici votre bon de livraison sécurisé NEKALIVRAISON pour la course "${trx.itemTitle}". Tarif course : ${trx.deliveryFee.toLocaleString()} FCFA. Cliquez pour déclarer votre départ et scanner le code du client : ${trx.courierDirectLink}`
            )

            return (
              <div 
                key={trx.id}
                className="chronicle-card rounded-3xl p-4 sm:p-6 transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
                  
                  {/* Article & Code */}
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-white/[0.08] text-white border border-white/10">
                        {trx.code}
                      </span>
                      {getStatusBadge(trx.status)}
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(trx.createdAt).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-base sm:text-lg text-white">
                      {trx.itemTitle}
                    </h3>
                    {trx.itemDescription && (
                      <p className="text-xs text-slate-400 leading-relaxed">{trx.itemDescription}</p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-slate-300 pt-1 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">Acheteur :</span>
                        <span className="font-bold text-white">{trx.buyerName || 'Client'}</span>
                        <span className="text-slate-400 font-mono">({trx.buyerPhone})</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate max-w-xs">{trx.buyerAddress}</span>
                      </div>
                    </div>
                  </div>

                  {/* Décomposition financière Bento Box Mobile Responsive */}
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col sm:flex-row lg:flex-col justify-between sm:items-center lg:items-end gap-3 w-full lg:w-auto lg:min-w-[260px]">
                    <div className="text-left sm:text-right w-full">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Total Séquestré</span>
                      <span className="text-2xl font-black font-mono text-emerald-400">
                        {trx.totalAmount.toLocaleString()} FCFA
                      </span>
                    </div>

                    <div className="text-xs text-slate-400 space-y-1 w-full pt-2.5 border-t border-white/[0.08]">
                      <div className="flex justify-between">
                        <span>Article :</span>
                        <span className="font-mono font-semibold text-white">{trx.itemAmount.toLocaleString()} F</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Frais vente :</span>
                        <span className="font-mono font-semibold text-white">{trx.saleFee.toLocaleString()} F</span>
                      </div>
                      <div className="flex justify-between text-emerald-300">
                        <span>Livraison :</span>
                        <span className="font-mono font-bold">{trx.deliveryFee.toLocaleString()} F</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Preuves d'engagement logistique si disponibles */}
                {(trx.departureProof || trx.arrivalProof) && (
                  <div className="my-3.5 p-3 rounded-2xl bg-white/[0.02] border border-white/[0.06] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {trx.departureProof && (
                      <div className="flex items-start gap-2.5">
                        <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <Bike className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-bold text-white">Preuve Départ Horodatée</span>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(trx.departureProof.timestamp).toLocaleTimeString('fr-FR')}  {trx.departureProof.addressText}
                          </p>
                        </div>
                      </div>
                    )}

                    {trx.arrivalProof && (
                      <div className="flex items-start gap-2.5">
                        <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-bold text-white">Preuve Arrivée sur Place</span>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(trx.arrivalProof.timestamp).toLocaleTimeString('fr-FR')}  {trx.arrivalProof.addressText}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Actions & Partage rapide */}
                <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  
                  {/* Liens de partage WhatsApp / Web */}
                  <div className="flex items-center gap-2 flex-wrap">
                    
                    {/* Lien Acheteur */}
                    <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs">
                      <span className="text-[11px] font-semibold text-slate-400 px-2">Acheteur :</span>
                      
                      <button
                        onClick={() => handleCopyLink(trx.buyerLink, `buyer_${trx.id}`)}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 font-semibold flex items-center gap-1 transition-all"
                        title="Copier le lien sécurisé acheteur"
                      >
                        {isCopiedBuyer ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{isCopiedBuyer ? 'Copié !' : 'Copier'}</span>
                      </button>

                      <a
                        href={trx.buyerLink}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-semibold flex items-center gap-1 transition-all"
                        title="Ouvrir le lien acheteur dans un nouvel onglet"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Ouvrir </span>
                      </a>

                      <a
                        href={`https://wa.me/${trx.buyerPhone.replace(/[^0-9]/g, '')}?text=${waShareText}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-black font-extrabold flex items-center gap-1 transition-all"
                        title="Partager sur WhatsApp"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span className="hidden sm:inline">WhatsApp</span>
                      </a>
                    </div>

                    {/* Lien Livreur Cas A */}
                    {trx.courierMode === 'CAS_A_LIEN_DIRECT' && (
                      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-amber-500/[0.06] border border-amber-500/20 text-xs">
                        <span className="text-[11px] font-semibold text-amber-300 px-2">Livreur :</span>
                        
                        <button
                          onClick={() => handleCopyLink(trx.courierDirectLink, `courier_${trx.id}`)}
                          className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-amber-200 font-semibold flex items-center gap-1"
                        >
                          {isCopiedCourier ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{isCopiedCourier ? 'Copié !' : 'Copier'}</span>
                        </button>

                        <a
                          href={trx.courierDirectLink}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-semibold flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Ouvrir </span>
                        </a>

                        <a
                          href={`https://wa.me/${trx.courierPhone.replace(/[^0-9]/g, '')}?text=${waCourierText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-extrabold flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Vrification lecture seule (vendeur) */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => startInspection('ACHETEUR', trx.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/[0.04] hover:bg-white/[0.09] text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 transition-all"
                      title="Voir le parcours/validation acheteur sans pouvoir interagir"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Vrifier ct acheteur (lecture seule)</span>
                    </button>

                    <button
                      onClick={() => startInspection('LIVREUR', trx.id)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/[0.04] hover:bg-white/[0.09] text-amber-400 border border-amber-500/30 flex items-center gap-1.5 transition-all"
                      title="Voir le parcours livreur sans pouvoir interagir"
                    >
                      <Bike className="w-3.5 h-3.5" />
                      <span>Vrifier parcours livreur (lecture seule)</span>
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Modal Création Transaction */}
      <CreateTransactionModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      {/* Modal Retrait Mobile Money Chronicle */}
      {withdrawModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#0c0f18] text-white rounded-3xl shadow-2xl border border-white/[0.1] p-6 sm:p-7 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div>
                <h3 className="font-extrabold text-base chronicle-title-gradient">Retrait Instantan? des Gains</h3>
                <p className="text-xs text-slate-400">Mobile Money Mali (SasPay) ? OTP requis pour confirmer.</p>
              </div>
              <button onClick={() => { setWithdrawModal(false); setPendingWithdrawalId(null); setWithdrawMsg(null); }} className="p-1 rounded-lg text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={pendingWithdrawalId ? handleConfirmWithdrawalOtp : handleExecuteWithdrawal} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">R?seau Mobile Money (Mali)</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    ['orange_ml','Orange Money'],
                    ['moov_ml','Moov Money'],
                    ['mobi_cash_ml','MobiCash'],
                  ] as const).map(([val,label]) => (
                    <button key={val} type="button" disabled={!!pendingWithdrawalId} onClick={() => setWithdrawMethod(val)}
                      className={`py-2.5 px-2 rounded-xl border text-[11px] font-bold transition-all ${withdrawMethod===val ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40' : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'} ${pendingWithdrawalId ? 'opacity-60' : ''}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Num?ro Mobile Money (Mali)</label>
                <input type="text" value={withdrawPhone} onChange={e => setWithdrawPhone(e.target.value)} disabled={!!pendingWithdrawalId}
                  placeholder="76 12 34 56" className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-500 disabled:opacity-60" />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Montant ? retirer (Max: {sellerProfile.walletBalance.toLocaleString()} FCFA)</label>
                <input type="number" max={sellerProfile.walletBalance} min={500} value={withdrawAmount} onChange={e => setWithdrawAmount(Number(e.target.value))} disabled={!!pendingWithdrawalId}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm font-mono font-bold text-emerald-400 focus:outline-none focus:border-emerald-500 disabled:opacity-60" />
              </div>

              {pendingWithdrawalId && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Code OTP (6 chiffres)</label>
                  <input type="text" value={withdrawOtp} onChange={e => setWithdrawOtp(e.target.value)} maxLength={6}
                    placeholder="123456" className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-emerald-500/40 text-sm font-mono font-bold text-emerald-300 focus:outline-none focus:border-emerald-500" />
                  <p className="text-[10px] text-slate-500 mt-1">En mode d?mo, l'OTP est affich? apr?s la demande.</p>
                </div>
              )}

              {withdrawMsg && <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">{withdrawMsg}</p>}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
                <button type="button" onClick={() => { setWithdrawModal(false); setPendingWithdrawalId(null); setWithdrawMsg(null); }} className="px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-slate-400 hover:text-white">Annuler</button>
                <button type="submit" disabled={withdrawBusy} className="chronicle-shimmer-btn px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black text-xs font-black shadow-md shadow-emerald-500/25 disabled:opacity-60">
                  {withdrawBusy ? 'Traitement...' : pendingWithdrawalId ? 'Confirmer OTP' : 'Demander le retrait (OTP)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
