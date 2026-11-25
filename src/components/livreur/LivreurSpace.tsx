import React, { useState } from 'react'
import { 
  Bike, 
  MapPin, 
  Camera, 
  CheckCircle2, 
  AlertTriangle, 
  PhoneCall, 
  KeyRound, 
  Navigation, 
  WifiOff, 
  Wifi, 
  Check,
  X
} from 'lucide-react'
import confetti from 'canvas-confetti'
import { useApp } from '../../context/AppContext'
import type { GeoProof } from '../../types'

export const LivreurSpace: React.FC = () => {
  const { 
    transactions, 
    activeTransactionId, 
    setActiveTransactionId, 
    recordDeparture, 
    recordArrival, 
    validateDeliveryOtp,
    reportCustomerUnreachable,
    activeCourier
  } = useApp()

  const [activeTabMode, setActiveTabMode] = useState<'CAS_A' | 'CAS_B'>('CAS_A')
  const [otpInput, setOtpInput] = useState('')
  const [verificationError, setVerificationError] = useState<string | null>(null)

  // Simulation GPS / Camera modal
  const [proofType, setProofType] = useState<'DEPART' | 'ARRIVEE' | null>(null)
  const [proofLocation, setProofLocation] = useState('Dakar Plateau, Rue Carnot')
  const [proofPhotoUrl] = useState('https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=500')
  const [proofNotes, setProofNotes] = useState('')
  const [isOfflineMode, setIsOfflineMode] = useState(false)

  // Ghosting modal
  const [ghostingModal, setGhostingModal] = useState(false)
  const [ghostingNotes, setGhostingNotes] = useState("Client injoignable après 4 appels et 30 min d'attente sur place.")

  const currentTrx = transactions.find(t => t.id === activeTransactionId) || transactions[0]

  if (!currentTrx) {
    return (
      <div className="chronicle-card rounded-3xl p-8 text-center border border-white/10">
        <p className="text-slate-400 text-sm">Aucune course assignée.</p>
      </div>
    )
  }

  const handleCaptureDeparture = (e: React.FormEvent) => {
    e.preventDefault()
    const proof: GeoProof = {
      timestamp: new Date().toISOString(),
      latitude: 14.6937,
      longitude: -17.4441,
      addressText: proofLocation || 'Point de départ magasin / entrepôt',
      photoUrl: proofPhotoUrl,
      notes: proofNotes || 'Colis chargé, départ en cours.',
      isOfflineCached: isOfflineMode
    }
    recordDeparture(currentTrx.id, proof)
    setProofType(null)
  }

  const handleCaptureArrival = (e: React.FormEvent) => {
    e.preventDefault()
    const proof: GeoProof = {
      timestamp: new Date().toISOString(),
      latitude: 14.7128,
      longitude: -17.4682,
      addressText: proofLocation || 'Adresse client ' + currentTrx.buyerAddress,
      photoUrl: proofPhotoUrl || 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=500',
      notes: proofNotes || 'Arrivé sur place devant le domicile client.',
      isOfflineCached: isOfflineMode
    }
    recordArrival(currentTrx.id, proof)
    setProofType(null)
  }

  const handleValidateOtp = (e: React.FormEvent) => {
    e.preventDefault()
    setVerificationError(null)

    const result = validateDeliveryOtp(currentTrx.id, otpInput)
    if (result.success) {
      setOtpInput('')
      confetti({
        particleCount: 110,
        spread: 80,
        origin: { y: 0.6 }
      })
    } else {
      setVerificationError(result.message)
    }
  }

  const handleQuickFillOtp = () => {
    setOtpInput(currentTrx.securityOtp)
  }

  const handleReportGhosting = (e: React.FormEvent) => {
    e.preventDefault()
    reportCustomerUnreachable(currentTrx.id, ghostingNotes)
    setGhostingModal(false)
  }

  const isDepositPending = currentTrx.status === 'INITIALISE'
  const isDepartureDone = !!currentTrx.departureProof
  const isArrivalDone = !!currentTrx.arrivalProof
  const isDelivered = currentTrx.status === 'LIVRE_ET_LIBERE'
  const isDisputed = currentTrx.status === 'EN_LITIGE'

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* Switcher Mode Livreur (Cas A vs Cas B) */}
      <div className="chronicle-card p-4 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono">Mode :</span>
          <div className="flex bg-white/[0.04] p-1 rounded-2xl border border-white/[0.08]">
            <button
              onClick={() => setActiveTabMode('CAS_A')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTabMode === 'CAS_A'
                  ? 'bg-amber-400 text-black shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Cas A : Course Dédiée (Lien Unique)
            </button>
            <button
              onClick={() => setActiveTabMode('CAS_B')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTabMode === 'CAS_B'
                  ? 'bg-amber-400 text-black shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Cas B : Compte Coursier Flotte
            </button>
          </div>
        </div>

        {/* Sélecteur de course pour test */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium">Mission :</span>
          <select
            value={currentTrx.id}
            onChange={e => setActiveTransactionId(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-white/10 font-bold text-white bg-black/40 text-xs focus:ring-1 focus:ring-amber-400"
          >
            {transactions.map(t => (
              <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                {t.code} ({t.deliveryFee.toLocaleString()} F de course)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bannière Mission & Rémunération Chronicle */}
      <div className="chronicle-card rounded-3xl p-6 sm:p-7 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="pointer-events-none absolute -top-24 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl" />
        
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-400 shadow-lg shadow-amber-500/15">
            <Bike className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-white/[0.08] text-amber-300 border border-white/10">
                {currentTrx.code}
              </span>
              <h3 className="font-extrabold text-lg chronicle-title-gradient">Mission de Livraison Sécurisée</h3>
            </div>
            <p className="text-xs text-slate-300">
              Client : <strong className="text-white">{currentTrx.buyerName}</strong> • <span className="font-mono text-slate-400">{currentTrx.buyerPhone}</span>
            </p>
          </div>
        </div>

        {/* Versement garanti pour le livreur */}
        <div className="relative z-10 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-left sm:text-right min-w-[200px]">
          <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Votre Gain de Course</span>
          <span className="text-3xl font-black font-mono text-amber-400">
            {currentTrx.deliveryFee.toLocaleString()} <span className="text-xs font-bold text-slate-400">FCFA</span>
          </span>
          <span className="text-[10px] text-amber-300/80 block mt-0.5 truncate">Versé sur {currentTrx.courierPayoutAccount}</span>
        </div>
      </div>

      {/* Mode Cas B : Statistiques Livreur */}
      {activeTabMode === 'CAS_B' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="chronicle-card p-5 rounded-3xl">
            <span className="text-[11px] text-slate-400 font-bold uppercase font-mono">Courses Terminées</span>
            <div className="text-2xl font-black font-mono text-white mt-1">{activeCourier.completedRidesCount} courses</div>
          </div>
          <div className="chronicle-card-emerald p-5 rounded-3xl">
            <span className="text-[11px] text-emerald-400 font-bold uppercase font-mono">Gains Débloqués</span>
            <div className="text-2xl font-black font-mono text-emerald-300 mt-1">{activeCourier.totalEarned.toLocaleString()} FCFA</div>
          </div>
          <div className="chronicle-card p-5 rounded-3xl">
            <span className="text-[11px] text-slate-400 font-bold uppercase font-mono">Compte Réception</span>
            <div className="text-xs font-mono font-bold text-white mt-2 truncate">{activeCourier.payoutNumber}</div>
          </div>
        </div>
      )}

      {/* Fiche mission principale */}
      <div className="chronicle-card rounded-3xl overflow-hidden space-y-6">
        
        {/* En-tête détails livraison */}
        <div className="p-6 sm:p-7 border-b border-white/[0.08] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase font-mono">Marchandise à livrer :</span>
              <h3 className="text-base font-extrabold text-white mt-0.5">{currentTrx.itemTitle}</h3>
            </div>
            
            <a
              href={`tel:${currentTrx.buyerPhone}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-bold transition-all shadow-xs"
            >
              <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
              <span>Appeler le client ({currentTrx.buyerPhone})</span>
            </a>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-rose-400 font-bold">
              <MapPin className="w-4 h-4 shrink-0" />
              <span>Adresse de destination client :</span>
            </div>
            <p className="pl-5 text-white text-sm font-semibold">{currentTrx.buyerAddress}</p>
          </div>
        </div>

        {/* Parcours Opérationnel des Preuves (Mémoire §4) */}
        <div className="p-6 sm:p-7 space-y-6">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
            Chaîne des Événements & Preuves Horodatées (Mémoire §4)
          </h4>

          {/* Étape 1 : Enregistrement du départ */}
          <div className="p-5 rounded-2xl border border-white/[0.08] bg-white/[0.02] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                isDepartureDone ? 'bg-emerald-500 text-black' : 'bg-white/10 text-slate-400'
              }`}>
                {isDepartureDone ? <Check className="w-4 h-4 stroke-[3]" /> : '1'}
              </div>
              <div className="space-y-0.5">
                <h5 className="text-sm font-bold text-white">1. Déclarer le Départ avec Preuve Horodatée</h5>
                <p className="text-xs text-slate-400">
                  Marque le début officiel de votre engagement logistique (GPS Maps + Photo du colis).
                </p>
                {isDepartureDone && (
                  <div className="text-xs text-emerald-400 font-semibold mt-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Départ validé le {new Date(currentTrx.departureProof?.timestamp || '').toLocaleTimeString('fr-FR')}</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              {!isDepartureDone ? (
                <button
                  type="button"
                  onClick={() => {
                    setProofType('DEPART')
                    setProofLocation('Boutique Ami Chic, Colobane')
                  }}
                  disabled={isDepositPending}
                  className="chronicle-shimmer-btn w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white text-black font-extrabold text-xs shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                >
                  <Camera className="w-4 h-4 text-emerald-600" />
                  <span>Enregistrer le Départ (GPS + Photo)</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-emerald-300 bg-emerald-500/15 px-3 py-1.5 rounded-xl border border-emerald-500/30">
                  Départ Enregistré ✓
                </span>
              )}
            </div>
          </div>

          {/* Étape 2 : Enregistrement de l'arrivée sur place */}
          <div className="p-5 rounded-2xl border border-white/[0.08] bg-white/[0.02] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                isArrivalDone ? 'bg-emerald-500 text-black' : 'bg-white/10 text-slate-400'
              }`}>
                {isArrivalDone ? <Check className="w-4 h-4 stroke-[3]" /> : '2'}
              </div>
              <div className="space-y-0.5">
                <h5 className="text-sm font-bold text-white">2. Déclarer l'Arrivée à Destination</h5>
                <p className="text-xs text-slate-400">
                  Prouve votre présence sur les lieux. Indispensable pour la règle des 10% d'indemnisation.
                </p>
                {isArrivalDone && (
                  <div className="text-xs text-amber-300 font-semibold mt-1 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Arrivée confirmée le {new Date(currentTrx.arrivalProof?.timestamp || '').toLocaleTimeString('fr-FR')}</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              {!isArrivalDone ? (
                <button
                  type="button"
                  onClick={() => {
                    setProofType('ARRIVEE')
                    setProofLocation(currentTrx.buyerAddress)
                  }}
                  disabled={!isDepartureDone}
                  className="chronicle-shimmer-btn w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-black font-extrabold text-xs shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                >
                  <MapPin className="w-4 h-4" />
                  <span>Déclarer l'Arrivée sur Place (GPS)</span>
                </button>
              ) : (
                <span className="text-xs font-bold text-amber-300 bg-amber-500/15 px-3 py-1.5 rounded-xl border border-amber-500/30">
                  Arrivée Confirmée ✓
                </span>
              )}
            </div>
          </div>

          {/* Étape 3 : Validation de la remise par Code OTP ou Scan QR */}
          <div className="chronicle-card-emerald p-6 rounded-3xl space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-full bg-emerald-400 text-black flex items-center justify-center text-xs font-black shrink-0">
                3
              </div>
              <div>
                <h5 className="text-sm font-extrabold text-white">3. Remise du Colis & Déblocage des Fonds</h5>
                <p className="text-xs text-slate-300 mt-0.5">
                  Demandez à l'acheteur son code secret OTP à 4 chiffres (ou scannez son QR code). La saisie déclenche instantanément votre paiement de course.
                </p>
              </div>
            </div>

            {!isDelivered ? (
              <form onSubmit={handleValidateOtp} className="space-y-3 pt-2">
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="relative flex-1 w-full">
                    <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="Code OTP à 4 chiffres (ex: 4829)"
                      value={otpInput}
                      onChange={e => setOtpInput(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-black/60 border border-white/10 text-center font-mono text-xl font-black tracking-widest text-emerald-400 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="chronicle-shimmer-btn w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black font-black text-sm shadow-lg shadow-emerald-500/25 transition-all whitespace-nowrap"
                  >
                    Valider la Remise & Débloquer {currentTrx.deliveryFee.toLocaleString()} F
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                  <span>Code secret client : <span className="font-mono text-white">{currentTrx.securityOtp}</span></span>
                  <button
                    type="button"
                    onClick={handleQuickFillOtp}
                    className="text-emerald-400 hover:text-emerald-300 underline font-semibold"
                  >
                    [Simuler la communication du code par l'acheteur]
                  </button>
                </div>

                {verificationError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 text-rose-300 text-xs font-semibold border border-rose-500/20 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{verificationError}</span>
                  </div>
                )}
              </form>
            ) : (
              <div className="p-4 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <h6 className="font-bold text-sm text-white">Course Validée et Paiement Effectué !</h6>
                  <p className="text-xs text-emerald-300 mt-0.5">
                    Les <strong>{currentTrx.deliveryFee.toLocaleString()} FCFA</strong> ont été transférés instantanément sur votre compte Mobile Money.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Bouton d'urgence Ghosting */}
          {isArrivalDone && !isDelivered && !isDisputed && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="font-bold text-xs text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  L'acheteur ne répond pas à vos appels ?
                </span>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Vos preuves de départ et d'arrivée sont enregistrées. Déclarez l'injoignabilité pour faire valoir la pénalité de 10% d'indemnisation.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setGhostingModal(true)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs shadow-md transition-all whitespace-nowrap"
              >
                Signaler Client Injoignable (Ghosting)
              </button>
            </div>
          )}

          {isDisputed && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs">
              <strong>Dossier en arbitrage :</strong> Signalement transmis aux arbitres NEKALIVRAISON avec l'historique des appels et des preuves GPS.
            </div>
          )}
        </div>
      </div>

      {/* Modal Capture de Preuve GPS & Photo Chronicle */}
      {proofType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#0c0f18] text-white rounded-3xl shadow-2xl border border-white/[0.1] p-6 sm:p-7 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2 text-emerald-400">
                <Navigation className="w-5 h-5" />
                <h3 className="font-extrabold text-base chronicle-title-gradient">
                  Preuve Horodatée : {proofType === 'DEPART' ? 'Départ Course' : 'Arrivée sur Place'}
                </h3>
              </div>
              <button
                onClick={() => setProofType(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={proofType === 'DEPART' ? handleCaptureDeparture : handleCaptureArrival} className="space-y-4 my-4">
              
              {/* Coordonnées GPS */}
              <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-xs space-y-2">
                <div className="flex justify-between items-center text-slate-400">
                  <span className="font-bold text-white flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" /> Coordonnées GPS Maps
                  </span>
                  <span className="text-[10px] text-emerald-400 font-mono">14.6937° N, -17.4441° W</span>
                </div>
                <input
                  type="text"
                  value={proofLocation}
                  onChange={e => setProofLocation(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Photo du colis / du lieu */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Photo horodatée {proofType === 'DEPART' ? 'du colis au départ' : 'du lieu d\'arrivée'}
                </label>
                <div className="relative rounded-2xl overflow-hidden border border-white/10 h-36 bg-black/40">
                  <img
                    src={proofPhotoUrl}
                    alt="Preuve"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-black/80 text-emerald-400 text-[10px] font-mono border border-emerald-500/30">
                    {new Date().toLocaleTimeString('fr-FR')} • Horodatage certifié
                  </div>
                </div>
              </div>

              {/* Note ou observation */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Note d'observation (optionnel)
                </label>
                <input
                  type="text"
                  value={proofNotes}
                  onChange={e => setProofNotes(e.target.value)}
                  placeholder="Ex: Colis scellé, client prévenu par téléphone"
                  className="w-full px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Mode Hors-ligne / Faible réseau */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  {isOfflineMode ? <WifiOff className="w-4 h-4 text-amber-400" /> : <Wifi className="w-4 h-4 text-emerald-400" />}
                  <span>Mode zone faible réseau (Mémoire §5)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOfflineMode(!isOfflineMode)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                    isOfflineMode ? 'bg-amber-400 text-black' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {isOfflineMode ? 'Stockage Local' : 'Synchro Directe'}
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setProofType(null)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="chronicle-shimmer-btn px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 text-black text-xs font-black shadow-md shadow-emerald-500/25"
                >
                  Certifier & Enregistrer la Preuve
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ghosting Acheteur Chronicle */}
      {ghostingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-md bg-[#0c0f18] text-white rounded-3xl shadow-2xl border border-white/[0.1] p-6 sm:p-7 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2 text-amber-400">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-extrabold text-base chronicle-title-gradient">Signalement d'Injoignabilité Client</h3>
              </div>
              <button
                onClick={() => setGhostingModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReportGhosting} className="space-y-4 my-4">
              <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-200 text-xs border border-amber-500/25">
                Vos preuves de <strong>départ ({new Date(currentTrx.departureProof?.timestamp || '').toLocaleTimeString('fr-FR')})</strong> et d'<strong>arrivée ({new Date(currentTrx.arrivalProof?.timestamp || '').toLocaleTimeString('fr-FR')})</strong> seront transmises à la médiation pour application de la retenue de 10% d'indemnisation.
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Observations / Journal des appels
                </label>
                <textarea
                  rows={3}
                  value={ghostingNotes}
                  onChange={e => setGhostingNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setGhostingModal(false)}
                  className="px-4 py-2 rounded-xl border border-white/10 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black shadow-md shadow-amber-500/25"
                >
                  Transmettre au Service Arbitrage
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
