export type TransactionStatus =
  | 'INITIALISE'         // Vendeur a créé la transaction, en attente du dépôt acheteur
  | 'FONDS_BLOQUES'      // Acheteur a déposé les fonds, séquestre actif
  | 'DEPART_ENREGISTRE'  // Livreur a enregistré son départ avec preuve horodatée/GPS
  | 'ARRIVEE_SUR_PLACE'  // Livreur est arrivé sur place avec preuve horodatée/GPS
  | 'LIVRE_ET_LIBERE'    // OTP/QR validé, fonds distribués instantanément
  | 'EN_LITIGE'          // Litige signalé (non-conformité, acheteur injoignable/ghosting)
  | 'ANNULE_REMBOURSE'   // Annulation avant départ (100% remboursé) ou après arbitrage
  | 'PENALITE_APPLIQUEE' // Arbitrage 10% appliqué pour ghosting avéré

export type CourierMode = 'CAS_A_LIEN_DIRECT' | 'CAS_B_COMPTE_REGULIER'

export interface GeoProof {
  timestamp: string
  latitude?: number
  longitude?: number
  accuracyMeters?: number
  addressText: string
  photoUrl?: string
  notes?: string
  isOfflineCached?: boolean
  geofenceMatch?: {
    distanceMeters: number
    isCompliant: boolean
    message: string
  }
}

export interface CallLog {
  timestamp: string
  phoneNumber: string
  durationSeconds: number
  status: 'NON_REPONDU' | 'OCCUPE' | 'REPONDU'
}

export interface DisputeInfo {
  id: string
  reason: 'GHOSTING_ACHETEUR' | 'NON_CONFORMITE' | 'RETARD_EXCESSIF' | 'AUTRE'
  description: string
  declaredBy: 'VENDEUR' | 'ACHETEUR' | 'LIVREUR'
  createdAt: string
  photoProofUrl?: string
  callLogs?: CallLog[]
  status: 'OUVERT' | 'EN_EXAMEN' | 'RESOLU'
  resolutionNote?: string
  penaltyPercentApplied?: number
}

export interface EscrowTransaction {
  id: string
  code: string // ex: "NEKA-8942"
  itemTitle: string
  itemDescription?: string
  
  // Acteurs
  sellerId: string
  sellerName: string
  sellerPhone: string
  
  buyerPhone: string
  buyerName?: string
  buyerAddress: string
  
  courierMode: CourierMode
  courierId?: string
  courierName?: string
  courierPhone: string
  courierPayoutAccount: string // Numéro Mobile Money pour versement direct
  
  // Décomposition financière (en FCFA)
  itemAmount: number     // Montant commande marchandise -> vendeur
  saleFee: number        // Frais de vente/emballage -> vendeur
  deliveryFee: number    // Montant de la course -> livreur
  totalAmount: number    // Somme séquestrée = itemAmount + saleFee + deliveryFee
  
  // Sécurité et déblocage
  securityOtp: string    // Code secret 4 chiffres généré pour l'acheteur
  qrSecret: string       // Code du QR de déblocage
  
  status: TransactionStatus
  createdAt: string
  paidAt?: string
  deliveredAt?: string
  
  // Preuves d'engagement logistique
  departureProof?: GeoProof
  arrivalProof?: GeoProof
  
  // Litige éventuel
  dispute?: DisputeInfo
  
  // Liens sécurisés générés
  buyerLink: string
  courierDirectLink: string
}

export interface SellerProfile {
  id: string
  name: string
  storeName: string
  phone: string
  subscriptionPlan: 'AUCUN' | 'HEBDOMADAIRE' | 'MENSUEL'
  subscriptionStatus: 'ACTIF' | 'EXPIRE' | 'ESSAI_GRATUIT'
  subscriptionExpiresAt: string
  trialTransactionsRemaining: number
  walletBalance: number // Gains libérés disponibles pour retrait
  totalProtectedVolume: number
  totalDeliveriesCompleted: number
}

export interface CourierProfile {
  id: string
  name: string
  phone: string
  payoutNumber: string
  totalEarned: number
  activeRidesCount: number
  completedRidesCount: number
}
