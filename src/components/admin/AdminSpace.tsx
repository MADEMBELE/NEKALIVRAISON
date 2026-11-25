import React, { useState } from 'react'
import { 
  Scale, 
  CheckCircle2, 
  XCircle, 
  MapPin, 
  PhoneCall,
  ShieldCheck
} from 'lucide-react'
import { useApp } from '../../context/AppContext'

export const AdminSpace: React.FC = () => {
  const { transactions, arbitrateDispute, sellerProfile } = useApp()

  const [selectedDisputeTrxId, setSelectedDisputeTrxId] = useState<string | null>(null)
  const [arbitrationNotes, setArbitrationNotes] = useState('')
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null)

  const disputeTransactions = transactions.filter(t => t.status === 'EN_LITIGE' || t.dispute)
  const activeDisputes = transactions.filter(t => t.status === 'EN_LITIGE')

  const selectedTrx = transactions.find(t => t.id === selectedDisputeTrxId) || disputeTransactions[0] || null

  const handleResolve = (decision: 'APPLY_10_PERCENT_PENALTY' | 'FULL_REFUND_BUYER' | 'RELEASE_TO_SELLER') => {
    if (!selectedTrx) return

    let defaultNote = ''
    if (decision === 'APPLY_10_PERCENT_PENALTY') {
      defaultNote = "Ghosting acheteur avéré : Preuves GPS de départ et d'arrivée validées, 4 tentatives d'appels sans réponse. Application de la retenue de 10% pour dédommagement vendeur et coursier. Solde de 90% restitué au client."
    } else if (decision === 'FULL_REFUND_BUYER') {
      defaultNote = "Remboursement intégral 100% accordé à l'acheteur. Non-conformité du colis confirmée avant remise du code OTP."
    } else {
      defaultNote = "Fonds libérés au profit du vendeur et du livreur après médiation réussie."
    }

    arbitrateDispute(selectedTrx.id, decision, arbitrationNotes || defaultNote)
    setActionSuccessMessage(`Décision d'arbitrage exécutée avec succès sur le dossier ${selectedTrx.code} !`)
    setTimeout(() => setActionSuccessMessage(null), 4000)
    setArbitrationNotes('')
  }

  const activeBlockedEscrow = transactions
    .filter(t => t.status === 'FONDS_BLOQUES' || t.status === 'DEPART_ENREGISTRE' || t.status === 'ARRIVEE_SUR_PLACE' || t.status === 'EN_LITIGE')
    .reduce((acc, t) => acc + t.totalAmount, 0)

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* En-tête Administration & Tribunal d'Arbitrage Chronicle */}
      <div className="chronicle-card rounded-3xl p-6 sm:p-7 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="pointer-events-none absolute -top-24 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
        
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/15">
            <Scale className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="font-extrabold text-lg sm:text-xl chronicle-title-gradient">
                Supervision & Tribunal d'Arbitrage
              </h2>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                Backoffice Tiers de Confiance
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
              Examen des preuves horodatées, journalisation des appels, application de la pénalité contractuelle de 10% en cas d'injoignabilité client (Mémoire §5).
            </p>
          </div>
        </div>

        <div className="relative z-10 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-right min-w-[180px]">
          <span className="text-[10px] uppercase font-bold text-slate-400 block font-mono">Litiges Ouverts</span>
          <span className="text-3xl font-black font-mono text-amber-400">{activeDisputes.length} dossiers</span>
        </div>
      </div>

      {actionSuccessMessage && (
        <div className="chronicle-card-emerald p-4 rounded-2xl text-xs font-bold flex items-center gap-2.5 text-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionSuccessMessage}</span>
        </div>
      )}

      {/* Cartes KPI Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="chronicle-card p-6 rounded-3xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Fonds en Séquestre</span>
          <div className="text-3xl font-black font-mono text-white mt-2">
            {activeBlockedEscrow.toLocaleString()} <span className="text-xs font-bold text-slate-400">FCFA</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-3 pt-2.5 border-t border-white/[0.06]">
            Dépôts immobilisés en attente de code OTP
          </p>
        </div>

        <div className="chronicle-card p-6 rounded-3xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Abonnements Professionnels</span>
          <div className="text-3xl font-black font-mono text-indigo-400 mt-2 flex items-center gap-2">
            <span>4 000 FCFA</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-500/30">
              Mensuel
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-3 pt-2.5 border-t border-white/[0.06]">
            Boutique : {sellerProfile.storeName} ({sellerProfile.phone})
          </p>
        </div>

        <div className="chronicle-card p-6 rounded-3xl">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Taux de Résolution Efficace</span>
          <div className="text-3xl font-black font-mono text-emerald-400 mt-2">98.4 %</div>
          <p className="text-[11px] text-slate-400 mt-3 pt-2.5 border-t border-white/[0.06]">
            Baisse drastique des faux départs et du ghosting
          </p>
        </div>
      </div>

      {/* Section principale : Examen des litiges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Liste des litiges */}
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
            Dossiers de Litiges & Incidents Signalés
          </h3>

          <div className="space-y-3">
            {disputeTransactions.length === 0 ? (
              <div className="chronicle-card p-8 rounded-3xl text-center text-xs text-slate-500">
                Aucun litige signalé. Toutes les livraisons s'effectuent normalement !
              </div>
            ) : (
              disputeTransactions.map(t => {
                const isSelected = selectedTrx?.id === t.id
                const isGhosting = t.dispute?.reason === 'GHOSTING_ACHETEUR'

                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedDisputeTrxId(t.id)}
                    className={`p-5 rounded-3xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-indigo-500/60 bg-indigo-500/[0.08] shadow-lg shadow-indigo-500/10'
                        : 'border-white/[0.08] bg-white/[0.02] hover:border-white/[0.16]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-white/[0.08] text-white">
                        {t.code}
                      </span>
                      <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        t.status === 'EN_LITIGE' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}>
                        {t.status === 'EN_LITIGE' ? 'En attente arbitrage' : 'Arbitré (Résolu)'}
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-white line-clamp-1">{t.itemTitle}</h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {t.dispute?.description || 'Signalement d\'injoignabilité client'}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-slate-300">Total : {t.totalAmount.toLocaleString()} F</span>
                      <span className="text-indigo-400 font-bold text-[11px]">
                        {isGhosting ? 'Cas : Ghosting Acheteur' : 'Cas : Non-conformité'}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Détails du dossier & Tribunal d'Arbitrage */}
        <div className="lg:col-span-7">
          {selectedTrx ? (
            <div className="chronicle-card rounded-3xl p-6 sm:p-7 space-y-5">
              
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                <div>
                  <span className="font-mono text-xs font-bold text-indigo-400">Dossier #{selectedTrx.code}</span>
                  <h3 className="font-extrabold text-lg text-white mt-0.5">{selectedTrx.itemTitle}</h3>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block font-mono">Sous séquestre</span>
                  <span className="text-2xl font-black font-mono text-emerald-400">{selectedTrx.totalAmount.toLocaleString()} FCFA</span>
                </div>
              </div>

              {/* Analyse des preuves requises selon le Mémoire (§5) */}
              <div className="space-y-3">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                  Vérification des Preuves Obligatoires (Mémoire §5)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Preuve Départ */}
                  <div className={`p-4 rounded-2xl border ${
                    selectedTrx.departureProof ? 'bg-emerald-500/[0.06] border-emerald-500/30' : 'bg-rose-500/[0.06] border-rose-500/30'
                  }`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" /> Preuve Départ Livreur
                      </span>
                      {selectedTrx.departureProof ? (
                        <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full">CONFORME</span>
                      ) : (
                        <span className="text-[10px] font-bold text-rose-300 bg-rose-500/20 px-2 py-0.5 rounded-full">MANQUANTE</span>
                      )}
                    </div>
                    {selectedTrx.departureProof ? (
                      <div className="text-[11px] text-slate-300 space-y-0.5">
                        <p>Horodatage : {new Date(selectedTrx.departureProof.timestamp).toLocaleString('fr-FR')}</p>
                        <p>Lieu : {selectedTrx.departureProof.addressText}</p>
                      </div>
                    ) : (
                      <p className="text-[11px] text-rose-400">Aucun départ n'a été enregistré.</p>
                    )}
                  </div>

                  {/* Preuve Arrivée */}
                  <div className={`p-4 rounded-2xl border ${
                    selectedTrx.arrivalProof ? 'bg-emerald-500/[0.06] border-emerald-500/30' : 'bg-rose-500/[0.06] border-rose-500/30'
                  }`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" /> Preuve Arrivée sur Place
                      </span>
                      {selectedTrx.arrivalProof ? (
                        <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full">CONFORME</span>
                      ) : (
                        <span className="text-[10px] font-bold text-rose-300 bg-rose-500/20 px-2 py-0.5 rounded-full">MANQUANTE</span>
                      )}
                    </div>
                    {selectedTrx.arrivalProof ? (
                      <div className="text-[11px] text-slate-300 space-y-1">
                        <p>Horodatage : {new Date(selectedTrx.arrivalProof.timestamp).toLocaleString('fr-FR')}</p>
                        <p>Lieu : {selectedTrx.arrivalProof.addressText}</p>
                        {selectedTrx.arrivalProof.geofenceMatch && (
                          <div className={`mt-1.5 p-2 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 ${
                            selectedTrx.arrivalProof.geofenceMatch.isCompliant
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                          }`}>
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>Geofencing : {selectedTrx.arrivalProof.geofenceMatch.message}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-rose-400">Arrivée non justifiée.</p>
                    )}
                  </div>
                </div>

                {/* Journalisation des appels client si ghosting */}
                {selectedTrx.dispute?.callLogs && selectedTrx.dispute.callLogs.length > 0 && (
                  <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] text-xs space-y-2">
                    <span className="font-bold text-white flex items-center gap-2">
                      <PhoneCall className="w-3.5 h-3.5 text-indigo-400" />
                      Journal des Appels (Tentatives sur place) :
                    </span>
                    <div className="space-y-1">
                      {selectedTrx.dispute.callLogs.map((log, idx) => (
                        <div key={idx} className="flex justify-between items-center text-[11px] text-slate-300 px-3 py-1.5 bg-black/40 rounded-xl border border-white/[0.06]">
                          <span>Appel à {log.timestamp} ({log.phoneNumber})</span>
                          <span className="font-bold text-rose-400">{log.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Règle contractuelle applicable */}
              <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-xs space-y-2">
                <span className="font-extrabold text-indigo-300 block">
                  Règle Contractuelle Applicable :
                </span>
                {selectedTrx.departureProof && selectedTrx.arrivalProof ? (
                  <p className="text-slate-200 leading-relaxed">
                    « <strong>Annulation après départ ou client injoignable sur place :</strong> Départ et arrivée prouvés (coordonnées Maps / photo) et tentatives d'appel journalisées ➔ <strong>Application de la pénalité de 10% ({Math.round(selectedTrx.totalAmount * 0.1).toLocaleString()} FCFA)</strong> à la charge du client au profit du vendeur et du coursier. Restitution du solde de 90% ({Math.round(selectedTrx.totalAmount * 0.9).toLocaleString()} FCFA) à l'acheteur. »
                  </p>
                ) : (
                  <p className="text-slate-400">
                    « <strong>Annulation avant départ du livreur :</strong> Aucun départ horodaté ➔ Remboursement intégral (0% de pénalité). »
                  </p>
                )}
              </div>

              {/* Panneau de décision de l'arbitre */}
              {selectedTrx.status === 'EN_LITIGE' ? (
                <div className="space-y-3 pt-3 border-t border-white/[0.08]">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                    Décision de l'Arbitre :
                  </h4>

                  <textarea
                    rows={2}
                    placeholder="Motivation de la décision..."
                    value={arbitrationNotes}
                    onChange={e => setArbitrationNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleResolve('APPLY_10_PERCENT_PENALTY')}
                      className="chronicle-shimmer-btn p-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-black font-extrabold text-xs shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
                    >
                      <Scale className="w-4 h-4" />
                      <span>Appliquer Pénalité 10% ({Math.round(selectedTrx.totalAmount * 0.1).toLocaleString()} F)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleResolve('FULL_REFUND_BUYER')}
                      className="p-3.5 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10 font-bold text-xs transition-all flex items-center justify-center gap-2"
                    >
                      <XCircle className="w-4 h-4 text-rose-400" />
                      <span>Rembourser l'Acheteur à 100%</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="chronicle-card-emerald p-4 rounded-2xl text-xs font-semibold text-emerald-300">
                  Dossier clôturé. Décision appliquée : {selectedTrx.dispute?.resolutionNote || 'Arbitré avec succès.'}
                </div>
              )}
            </div>
          ) : (
            <div className="chronicle-card rounded-3xl p-12 text-center text-slate-500 text-xs">
              Sélectionnez un litige pour afficher les preuves et procéder à l'arbitrage.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
