import React, { useState } from 'react'
import { 
  ShieldCheck, 
  Lock, 
  CheckCircle2, 
  AlertTriangle, 
  MapPin, 
  QrCode, 
  KeyRound, 
  Eye, 
  EyeOff, 
  HelpCircle, 
  Copy, 
  Check, 
  RotateCcw, 
  ArrowRight,
  X,
  FileText,
  Printer,
  Download
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import confetti from 'canvas-confetti'
import { useApp } from '../../context/useApp'
import type { DisputeInfo } from '../../types'

export const AcheteurSpace: React.FC = () => {
  const { 
    transactions, 
    activeTransactionId, 
    setActiveTransactionId, 
    depositEscrowFunds, 
    resetTransactionToPendingDeposit, 
    cancelBeforeDeparture, 
    openBuyerDispute,
    isReadOnlyInspection
  } = useApp()

  const [isOtpRevealed, setIsOtpRevealed] = useState(false)
  const [depositModalOpen, setDepositModalOpen] = useState(false)
  const [selectedPaymentProvider, setSelectedPaymentProvider] = useState<'Wave' | 'Orange Money' | 'Free Money'>('Wave')
  const [buyerPhoneNumber, setBuyerPhoneNumber] = useState('+221 78 456 78 90')
  const [isDepositing, setIsDepositing] = useState(false)
  const [webhookSimulationStep, setWebhookSimulationStep] = useState<'IDLE' | 'SENDING_PUSH' | 'WEBHOOK_RECEIVED'>('IDLE')
  const [webhookReference, setWebhookReference] = useState('TX-00000000')

  // Attestation de séquestre
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false)
  
  // Litige
  const [disputeModalOpen, setDisputeModalOpen] = useState(false)
  const [disputeReason, setDisputeReason] = useState<DisputeInfo['reason']>('NON_CONFORMITE')
  const [disputeDescription, setDisputeDescription] = useState('')
  const [disputePhotoUrl, setDisputePhotoUrl] = useState('')
  const [copiedOtp, setCopiedOtp] = useState(false)

  const currentTrx = transactions.find(t => t.id === activeTransactionId) || transactions[0]

  if (!currentTrx) {
    return (
      <div className="chronicle-card rounded-3xl p-8 text-center border border-white/10">
        <p className="text-slate-400 text-sm">Aucune transaction sélectionnée.</p>
      </div>
    )
  }

  const handleExecuteDeposit = () => {
    setIsDepositing(true)
    setWebhookSimulationStep('SENDING_PUSH')
    const ref = `${selectedPaymentProvider.toUpperCase().replace(/\s+/g, '_')}_${Date.now().toString().slice(-8)}`
    setWebhookReference(ref)

    setTimeout(() => {
      setWebhookSimulationStep('WEBHOOK_RECEIVED')
      setTimeout(() => {
        depositEscrowFunds(currentTrx.id, selectedPaymentProvider)
        setIsDepositing(false)
        setDepositModalOpen(false)
        setWebhookSimulationStep('IDLE')
        confetti({
          particleCount: 110,
          spread: 80,
          origin: { y: 0.6 }
        })
      }, 1000)
    }, 1200)
  }

  const handleCopyOtp = () => {
    navigator.clipboard.writeText(currentTrx.securityOtp)
    setCopiedOtp(true)
    setTimeout(() => setCopiedOtp(false), 2000)
  }

  const handleOpenDispute = (e: React.FormEvent) => {
    e.preventDefault()
    openBuyerDispute(
      currentTrx.id, 
      disputeReason, 
      disputeDescription || "L'article reçu ne correspond pas à la commande convenue sur WhatsApp.",
      disputePhotoUrl || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=500'
    )
    setDisputeModalOpen(false)
  }

  const isDepositPending = currentTrx.status === 'INITIALISE'
  const isEnRoute = currentTrx.status === 'DEPART_ENREGISTRE'
  const isArrived = currentTrx.status === 'ARRIVEE_SUR_PLACE'
  const isDelivered = currentTrx.status === 'LIVRE_ET_LIBERE'

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Sélecteur de commande Chronicle */}
      <div className="chronicle-card p-4 rounded-3xl flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="font-bold text-slate-400">Commande sous séquestre :</span>
          <select
            value={currentTrx.id}
            onChange={e => setActiveTransactionId(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-white/10 font-bold text-white bg-black/40 text-xs focus:ring-1 focus:ring-emerald-500"
          >
            {transactions.map(t => (
              <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                {t.code} : {t.itemTitle.slice(0, 32)}... [{t.status === 'INITIALISE' ? '  payer' : ' Déposé'}]
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          {!isDepositPending && !isReadOnlyInspection && (
            <button
              onClick={() => resetTransactionToPendingDeposit(currentTrx.id)}
              className="text-xs font-semibold text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] px-3 py-1.5 rounded-xl border border-white/10 flex items-center gap-1.5 transition-all"
              title="Réinitialise cette commande au statut 'En attente de dépôt' pour retester le paiement"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
              <span>Tester à nouveau le dépôt</span>
            </button>
          )}
        </div>
      </div>

      {/* BANNIRE DPT CLIENT (Chronicle Luminous Action) */}
      {isDepositPending ? (
        <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-amber-500/20 via-amber-600/10 to-amber-500/20 border border-amber-500/40 shadow-2xl backdrop-blur-xl">
          <div className="pointer-events-none absolute -top-20 -left-20 w-80 h-80 bg-amber-500/20 rounded-full blur-3xl" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-black text-[10px] uppercase tracking-wider border border-amber-400/30">
                  tape 1 Obligatoire
                </span>
                <span className="font-mono text-xs text-amber-200">En attente de votre dépôt séquestre</span>
              </div>
              <h3 className="text-2xl font-black chronicle-title-gradient">
                Effectuez votre dépôt sécurisé de {currentTrx.totalAmount.toLocaleString()} FCFA
              </h3>
              <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                Vos fonds sont immobilisés dans un coffre-fort numérique neutre. Le vendeur et le livreur ne perçoivent rien tant que vous n'avez pas validé l'inspection du colis avec votre code secret OTP.
              </p>
            </div>

            <button
              onClick={() => { if (isReadOnlyInspection) return; setDepositModalOpen(true); }}
              disabled={isReadOnlyInspection}
              title={isReadOnlyInspection ? 'Mode vrification : action dsactive' : undefined}
              className="chronicle-shimmer-btn px-6 py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-black font-black text-sm shadow-xl shadow-amber-500/25 hover:scale-[1.03] transition-all flex items-center justify-center gap-2 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              <Lock className="w-4 h-4 stroke-[2.5]" />
              <span>Déposer {currentTrx.totalAmount.toLocaleString()} FCFA</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      ) : (
        <div className="chronicle-card-emerald p-4 sm:p-5 rounded-3xl flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-white text-sm block">
                Dépôt de {currentTrx.totalAmount.toLocaleString()} FCFA confirmé et sécurisé sous séquestre !
              </span>
              <p className="text-emerald-300 text-xs mt-0.5">
                Les fonds sont verrouillés. Votre code secret OTP ci-dessous débloquera le paiement lors de la livraison.
              </p>
            </div>
          </div>

          <button
            onClick={() => resetTransactionToPendingDeposit(currentTrx.id)}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline whitespace-nowrap hidden sm:block"
          >
            Re-tester le dépôt
          </button>
        </div>
      )}

      {/* Bannière de Réassurance Tiers de Confiance Chronicle */}
      <div className="chronicle-card rounded-3xl p-6 sm:p-7 relative overflow-hidden">
        <div className="pointer-events-none absolute -bottom-20 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl" />
        
        <div className="relative z-10 flex items-start gap-4">
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="font-extrabold text-base sm:text-lg chronicle-title-gradient">Séquestre Sécurisé NEKALIVRAISON</h2>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Garanti 100% sans risque
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Vos fonds sont mis en séquestre dans un coffre-fort numérique. Le vendeur et le livreur ne sont payés que lorsque vous communiquez votre code secret OTP après inspection physique du colis.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Colonne Gauche : Détails & Décomposition financière */}
        <div className="md:col-span-7 space-y-6">
          
          {/* Fiche Commande */}
          <div className="chronicle-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-white/[0.08] text-white border border-white/10">
                {currentTrx.code}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                Vendeur : <strong className="text-white">{currentTrx.sellerName}</strong>
              </span>
            </div>

            <div>
              <h3 className="text-lg font-black text-white">{currentTrx.itemTitle}</h3>
              {currentTrx.itemDescription && (
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{currentTrx.itemDescription}</p>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-xs space-y-1">
              <div className="flex items-center gap-1.5 text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span className="font-medium">Lieu de livraison convenu :</span>
              </div>
              <p className="font-bold text-white pl-5">{currentTrx.buyerAddress}</p>
            </div>

            {/* Architecture Financière détaillée (Mémoire §3) */}
            <div className="space-y-2 pt-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                Décomposition Transparente du Montant
              </h4>

              <div className="bg-white/[0.02] rounded-2xl p-4 border border-white/[0.06] space-y-2 text-xs">
                <div className="flex justify-between items-center text-slate-300">
                  <span>1. Marchandise (convenu sur WhatsApp)</span>
                  <span className="font-mono font-bold text-white">{currentTrx.itemAmount.toLocaleString()} FCFA</span>
                </div>

                <div className="flex justify-between items-center text-slate-300">
                  <span>2. Frais annexes (emballage & préparation)</span>
                  <span className="font-mono font-bold text-white">{currentTrx.saleFee.toLocaleString()} FCFA</span>
                </div>

                <div className="flex justify-between items-center text-emerald-300">
                  <span>3. Montant de la course (reversé au livreur)</span>
                  <span className="font-mono font-bold">{currentTrx.deliveryFee.toLocaleString()} FCFA</span>
                </div>

                <div className="pt-3 border-t border-white/[0.08] flex justify-between items-center text-sm font-extrabold text-white">
                  <span>Total à bloquer en séquestre</span>
                  <span className="text-xl font-mono text-emerald-400 font-black">
                    {currentTrx.totalAmount.toLocaleString()} FCFA
                  </span>
                </div>
              </div>
            </div>

            {/* Bouton Dépôt si non payé */}
            {isDepositPending && (
              <div className="pt-2">
                <button
                  onClick={() => { if (isReadOnlyInspection) return; setDepositModalOpen(true); }}
                  disabled={isReadOnlyInspection}
                  title={isReadOnlyInspection ? 'Mode vrification : action dsactive' : undefined}
                  className="chronicle-shimmer-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black font-black text-sm shadow-lg shadow-emerald-500/25 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  <Lock className="w-4 h-4 stroke-[2.5]" />
                  <span>Bloquer les fonds en Séquestre ({currentTrx.totalAmount.toLocaleString()} FCFA)</span>
                </button>
              </div>
            )}
          </div>

          {/* Règles de litiges & Annulation (§5 du mémoire) */}
          <div className="chronicle-card rounded-3xl p-6 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-emerald-400" /> Vos Garanties en Cas d'Imprévu
            </h4>

            <div className="text-xs text-slate-400 space-y-2 leading-relaxed">
              <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                <strong className="text-white block mb-0.5">Annulation avant le départ du livreur :</strong>
                <span>Remboursement intégral immédiat à 100% (0% de pénalité). Aucun frais engagé.</span>
              </div>

              <div className="p-3 rounded-2xl bg-white/[0.02] border border-white/[0.06]">
                <strong className="text-white block mb-0.5">Article non-conforme lors de la remise :</strong>
                <span>Refusez le colis SANS communiquer le code OTP. Prenez une photo et signalez le litige. Vos fonds restent protégés.</span>
              </div>
            </div>

            {/* Boutons d'annulation / litige */}
            <div className="flex items-center gap-3 pt-2">
              {currentTrx.status === 'FONDS_BLOQUES' && !isReadOnlyInspection && (
                <button
                  onClick={() => cancelBeforeDeparture(currentTrx.id)}
                  className="px-4 py-2 rounded-xl border border-white/10 hover:bg-white/[0.06] text-slate-300 font-semibold text-xs transition-colors"
                >
                  Annuler la commande (Remboursement 100%)
                </button>
              )}

              {(isEnRoute || isArrived) && !isReadOnlyInspection && (
                <button
                  onClick={() => setDisputeModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-all"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>Signaler un Problème / Article Non-Conforme</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Colonne Droite : Code OTP Secret, QR Code & Traçabilité */}
        <div className="md:col-span-5 space-y-6">
          
          {/* Carte Clé de Sécurité OTP / QR Code */}
          {!isDepositPending && !isDelivered && (
            <div className="chronicle-card-emerald rounded-3xl p-6 relative overflow-hidden text-center space-y-4">
              <div className="absolute top-0 right-0 bg-emerald-500/20 text-emerald-300 border-b border-l border-emerald-500/30 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-bl-xl">
                Protection Active
              </div>

              <div className="space-y-1 pt-2">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 mx-auto flex items-center justify-center mb-2 shadow-lg shadow-emerald-500/15">
                  <KeyRound className="w-6 h-6" />
                </div>
                <h4 className="font-extrabold text-white text-base chronicle-title-gradient">
                  Votre Code Secret de Déblocage (OTP)
                </h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Présentez ce code ou faites scanner votre QR code au livreur <strong className="text-white">uniquement après avoir inspecté le colis</strong>.
                </p>
              </div>

              {/* Affichage OTP avec masque */}
              <div className="p-4 rounded-2xl bg-black/60 border border-white/10 text-center relative shadow-inner">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1 font-mono">
                  Code Secret à 4 Chiffres
                </span>

                <div className="flex items-center justify-center gap-3">
                  <span className="font-mono text-4xl font-black tracking-widest text-emerald-400">
                    {isOtpRevealed ? currentTrx.securityOtp : ''}
                  </span>
                  
                  <button
                    onClick={() => setIsOtpRevealed(!isOtpRevealed)}
                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 transition-colors"
                    title={isOtpRevealed ? "Masquer" : "Afficher"}
                  >
                    {isOtpRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {isOtpRevealed && (
                  <button
                    onClick={handleCopyOtp}
                    className="mt-2 text-[11px] font-semibold text-slate-400 hover:text-white flex items-center gap-1 mx-auto"
                  >
                    {copiedOtp ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedOtp ? 'Copié' : 'Copier le code'}</span>
                  </button>
                )}
              </div>

              {/* QR Code dynamique sur socle frosted */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-center flex flex-col items-center">
                <div className="p-3 bg-white rounded-2xl shadow-xl inline-block">
                  <QRCodeSVG 
                    value={currentTrx.qrSecret} 
                    size={135}
                    level="H"
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-300 mt-2.5 flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5 text-emerald-400" /> Scanner pour validation instantanée
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs text-left flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-snug">
                  <strong>Avertissement :</strong> La communication du code déclenche le transfert irrévocable des fonds au vendeur et au coursier.
                </p>
              </div>

              {/* Bouton Attestation de Séquestre */}
              <button
                type="button"
                onClick={() => setIsCertificateModalOpen(true)}
                className="w-full py-2.5 px-4 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Consulter / Imprimer l'Attestation de Séquestre</span>
              </button>
            </div>
          )}

          {/* Transaction livree */}
          {isDelivered && (
            <div className="chronicle-card-emerald rounded-3xl p-6 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-extrabold text-white text-lg">Transaction Validée & Terminée !</h4>
              <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                Vous avez validé la réception de votre colis. Les fonds ont été débloqués instantanément pour le vendeur et le livreur. Merci d'avoir utilisé NEKALIVRAISON !
              </p>
            </div>
          )}

          {/* Traçabilité en Temps Réel Chronicle */}
          <div className="chronicle-card rounded-3xl p-6 space-y-4">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
              Traçabilité en Temps Réel
            </h4>

            <div className="space-y-4 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/[0.08]">
              
              {/* tape 1 : Dépôt */}
              <div className="flex items-start gap-3 relative">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  !isDepositPending ? 'bg-emerald-500 text-black ring-4 ring-emerald-500/20' : 'bg-white/10 text-slate-400'
                }`}>
                  {!isDepositPending ? <CheckCircle2 className="w-4 h-4" /> : '1'}
                </div>
                <div>
                  <h5 className="font-bold text-xs text-white">Dépôt dans le Coffre-Fort</h5>
                  <p className="text-[11px] text-slate-400">
                    {!isDepositPending ? `Fonds sécurisés le ${new Date(currentTrx.paidAt || '').toLocaleTimeString('fr-FR')}` : 'En attente de votre dépôt'}
                  </p>
                </div>
              </div>

              {/* tape 2 : Départ */}
              <div className="flex items-start gap-3 relative">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  currentTrx.departureProof ? 'bg-emerald-500 text-black ring-4 ring-emerald-500/20' : 'bg-white/10 text-slate-400'
                }`}>
                  {currentTrx.departureProof ? <CheckCircle2 className="w-4 h-4" /> : '2'}
                </div>
                <div>
                  <h5 className="font-bold text-xs text-white">Départ du Livreur Horodaté</h5>
                  {currentTrx.departureProof ? (
                    <div className="text-[11px] text-slate-400 space-y-1">
                      <p>Validé à {new Date(currentTrx.departureProof.timestamp).toLocaleTimeString('fr-FR')}  {currentTrx.departureProof.addressText}</p>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">Le coursier n'a pas encore déclaré son départ</p>
                  )}
                </div>
              </div>

              {/* tape 3 : Arrivée */}
              <div className="flex items-start gap-3 relative">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  currentTrx.arrivalProof ? 'bg-emerald-500 text-black ring-4 ring-emerald-500/20' : 'bg-white/10 text-slate-400'
                }`}>
                  {currentTrx.arrivalProof ? <CheckCircle2 className="w-4 h-4" /> : '3'}
                </div>
                <div>
                  <h5 className="font-bold text-xs text-white">Arrivée à Destination</h5>
                  {currentTrx.arrivalProof ? (
                    <div className="text-[11px] text-slate-400 space-y-1">
                      <p className="text-amber-300 font-semibold">Le livreur est arrivé à {new Date(currentTrx.arrivalProof.timestamp).toLocaleTimeString('fr-FR')}</p>
                      <p>{currentTrx.arrivalProof.addressText}</p>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">En attente de confirmation d'arrivée sur les lieux</p>
                  )}
                </div>
              </div>

              {/* tape 4 : Déblocage */}
              <div className="flex items-start gap-3 relative">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  isDelivered ? 'bg-emerald-500 text-black ring-4 ring-emerald-500/20' : 'bg-white/10 text-slate-400'
                }`}>
                  {isDelivered ? <CheckCircle2 className="w-4 h-4" /> : '4'}
                </div>
                <div>
                  <h5 className="font-bold text-xs text-white">Contrôle Physique & Validation OTP</h5>
                  <p className="text-[11px] text-slate-400">
                    {isDelivered ? 'Livraison réceptionnée avec succès' : ' effectuer en présence du coursier'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Dépôt Mobile Money Chronicle */}
      {depositModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#0c0f18] text-white rounded-3xl shadow-2xl border border-white/[0.1] p-6 sm:p-7 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                  <Lock className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-base chronicle-title-gradient">Dépôt Sécurisé en Séquestre</h3>
              </div>
              <button
                onClick={() => setDepositModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-5 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-center">
              <span className="text-xs text-slate-400 block font-mono">Montant total à bloquer</span>
              <span className="text-3xl font-black font-mono text-emerald-400">{currentTrx.totalAmount.toLocaleString()} FCFA</span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Choisissez votre moyen de paiement Mobile Money :
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPaymentProvider('Wave')}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      selectedPaymentProvider === 'Wave'
                        ? 'border-blue-500 bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/40 font-bold'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="block text-base"></span>
                    <span className="text-xs">Wave</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPaymentProvider('Orange Money')}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      selectedPaymentProvider === 'Orange Money'
                        ? 'border-orange-500 bg-orange-500/20 text-orange-300 ring-1 ring-orange-500/40 font-bold'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="block text-base"></span>
                    <span className="text-xs">Orange Money</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPaymentProvider('Free Money')}
                    className={`p-3 rounded-2xl border text-center transition-all ${
                      selectedPaymentProvider === 'Free Money'
                        ? 'border-teal-500 bg-teal-500/20 text-teal-300 ring-1 ring-teal-500/40 font-bold'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className="block text-base"></span>
                    <span className="text-xs">Free Money</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Numéro de téléphone payeur
                </label>
                <input
                  type="tel"
                  value={buyerPhoneNumber}
                  onChange={e => setBuyerPhoneNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-300 text-xs border border-emerald-500/20 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <p>
                  Paiement sécurisé par le tiers de confiance. Vos fonds ne quitteront le séquestre qu'à votre validation par OTP.
                </p>
              </div>

              {isDepositing && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-emerald-300">
                    <div className="w-3.5 h-3.5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                    <span>
                      {webhookSimulationStep === 'SENDING_PUSH'
                        ? `Demande Push USSD envoyée vers ${buyerPhoneNumber}...`
                        : `Webhook ${selectedPaymentProvider} confirmé (Réf: ${webhookReference})`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">Immobilisation des {currentTrx.totalAmount.toLocaleString()} FCFA sur le compte séquestre.</p>
                </div>
              )}

              <button
                type="button"
                onClick={handleExecuteDeposit}
                disabled={isDepositing}
                className="chronicle-shimmer-btn w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black font-black text-sm shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2"
              >
                {isDepositing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    <span>Traitement Webhook Mobile Money...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 stroke-[2.5]" />
                    <span>Confirmer le dépôt ({currentTrx.totalAmount.toLocaleString()} FCFA)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Litige Acheteur Chronicle */}
      {disputeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-[#0c0f18] text-white rounded-3xl shadow-2xl border border-white/[0.1] p-6 sm:p-7 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2 text-rose-400">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-extrabold text-base chronicle-title-gradient">Signaler une non-conformité</h3>
              </div>
              <button
                onClick={() => setDisputeModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOpenDispute} className="space-y-4 my-4">
              <div className="p-3 rounded-xl bg-amber-500/10 text-amber-200 border border-amber-500/30 text-xs">
                <strong>Important :</strong> Ne communiquez PAS votre code OTP. Les fonds resteront bloqués sous séquestre le temps de la médiation.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Motif du refus
                </label>
                <select
                  value={disputeReason}
                  onChange={e => setDisputeReason(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-rose-500"
                >
                  <option value="NON_CONFORMITE" className="bg-slate-900">Article différent ou défectueux (non-conforme)</option>
                  <option value="RETARD_EXCESSIF" className="bg-slate-900">Retard excessif injustifié</option>
                  <option value="AUTRE" className="bg-slate-900">Autre incident</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Description de la non-conformité
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Expliquez précisément en quoi le colis ne correspond pas à ce qui a été convenu..."
                  value={disputeDescription}
                  onChange={e => setDisputeDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Preuve photographique du colis refusé (URL ou fichier)
                </label>
                <input
                  type="text"
                  placeholder="Lien photo ou capture"
                  value={disputePhotoUrl}
                  onChange={e => setDisputePhotoUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setDisputeModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/25"
                >
                  Déclarer le Litige & Bloquer les Fonds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Attestation Officielle de Séquestre */}
      {isCertificateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-2xl bg-[#0c101d] text-white rounded-3xl shadow-2xl border border-white/15 p-6 sm:p-8 my-8 overflow-hidden">
            {/* Boutons d'action en-tête */}
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-white">Attestation de Séquestre Logistique</h3>
                  <p className="text-[11px] text-slate-400">Récépissé officiel de consignation numérique UEMOA</p>
                </div>
              </div>
              <button
                onClick={() => setIsCertificateModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Corps de l'attestation imprimable */}
            <div className="my-6 p-6 rounded-2xl bg-white/[0.03] border border-white/10 space-y-5 text-xs text-slate-300 leading-relaxed">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-4 border-b border-white/10">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Dossier de Séquestre</span>
                  <div className="text-xl font-black text-white font-mono">{currentTrx.code}</div>
                </div>
                <div className="sm:text-right">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">mis le</span>
                  <div className="font-mono text-slate-300">{new Date(currentTrx.paidAt || currentTrx.createdAt).toLocaleString('fr-FR')}</div>
                </div>
              </div>

              {/* Mentions parties */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-black/40 border border-white/6">
                  <strong className="block text-white">Acheteur (Consignataire)</strong>
                  <span className="text-slate-400">{currentTrx.buyerName || 'Client'}</span>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{currentTrx.buyerPhone}</p>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/6">
                  <strong className="block text-white">Vendeur Bénéficiaire</strong>
                  <span className="text-slate-400">{currentTrx.sellerName}</span>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{currentTrx.sellerPhone}</p>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-white/6">
                  <strong className="block text-emerald-400">Opérateur Coursier</strong>
                  <span className="text-slate-300">{currentTrx.courierName}</span>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{currentTrx.courierPhone}</p>
                </div>
              </div>

              {/* Tableau comptable certifié */}
              <div className="p-4 rounded-xl bg-black/50 border border-white/8 space-y-2">
                <div className="flex justify-between pb-2 border-b border-white/6 font-bold text-white">
                  <span>Désignation</span>
                  <span>Montant (FCFA)</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>1. Marchandise ({currentTrx.itemTitle})</span>
                  <span className="font-mono">{currentTrx.itemAmount.toLocaleString()} F</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>2. Frais annexes & emballage</span>
                  <span className="font-mono">{currentTrx.saleFee.toLocaleString()} F</span>
                </div>
                <div className="flex justify-between text-emerald-400 font-semibold">
                  <span>3. Course de livraison garantie</span>
                  <span className="font-mono">{currentTrx.deliveryFee.toLocaleString()} F</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-white/10 font-black text-white text-sm">
                  <span>Total Consigné sous Séquestre</span>
                  <span className="font-mono text-emerald-400">{currentTrx.totalAmount.toLocaleString()} FCFA</span>
                </div>
              </div>

              {/* Sceau de conformité */}
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row items-center justify-between text-[11px] gap-2">
                <div className="flex items-center gap-2 text-emerald-300">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>Conforme aux règles de séquestre logistique et d'indemnisation anti-ghosting 10%.</span>
                </div>
                <span className="font-mono font-bold text-slate-400">Réf: {webhookReference}</span>
              </div>
            </div>

            {/* Actions modal */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/10 transition-colors"
              >
                <Printer className="w-4 h-4 text-emerald-400" />
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>Imprimer / Sauvegarder PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setIsCertificateModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-extrabold text-xs transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}








