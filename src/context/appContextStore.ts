import { createContext } from 'react'
import type { 
  EscrowTransaction, 
  SellerProfile, 
  CourierProfile, 
  GeoProof,
  DisputeInfo,
  CourierMode
} from '../types'

export interface AppContextType {
  transactions: EscrowTransaction[]
  activeTransactionId: string | null
  currentRole: 'VENDEUR' | 'ACHETEUR' | 'LIVREUR' | 'ADMIN'
  isAdminUnlocked: boolean
  unlockAdmin: (pin: string) => boolean
  lockAdmin: () => void
  isReadOnlyInspection: boolean
  isPublicRoleLink: boolean
  startInspection: (role: 'ACHETEUR' | 'LIVREUR', transactionId?: string) => void
  stopInspection: () => void
  sellerProfile: SellerProfile
  couriers: CourierProfile[]
  activeCourier: CourierProfile

  isStandaloneSeller: boolean
  setIsStandaloneSeller: (val: boolean) => void
  isSellerLoggedIn: boolean
  sellerLogin: (phone: string, pin: string) => Promise<boolean>
  sellerAuthError: string | null
  sellerLogout: () => void
  registerSeller: (data: {
    name: string
    storeName: string
    phone: string
    pin: string
    subscriptionPlan: 'HEBDOMADAIRE' | 'MENSUEL' | 'AUCUN'
  }) => Promise<boolean>

  setCurrentRole: (role: 'VENDEUR' | 'ACHETEUR' | 'LIVREUR' | 'ADMIN') => void
  setActiveTransactionId: (id: string | null) => void

  createTransaction: (data: {
    itemTitle: string
    itemDescription?: string
    buyerPhone: string
    buyerName?: string
    buyerAddress: string
    itemAmount: number
    saleFee: number
    deliveryFee: number
    courierMode: CourierMode
    courierName?: string
    courierPhone: string
    courierPayoutAccount: string
  }) => EscrowTransaction

  updateSellerSubscription: (plan: 'HEBDOMADAIRE' | 'MENSUEL') => void
  withdrawSellerBalance: (amount: number, method: string, msisdn: string) => Promise<{ ok: boolean; message: string; devOtp?: string; withdrawalId?: string }>
  confirmWithdrawalOtp: (withdrawalId: string, otp: string) => Promise<{ ok: boolean; message: string }>
  refreshWallet: () => Promise<void>

  depositEscrowFunds: (transactionId: string, paymentMethod: string) => void
  resetTransactionToPendingDeposit: (transactionId: string) => void
  openBuyerDispute: (transactionId: string, reason: DisputeInfo['reason'], description: string, photoProofUrl?: string) => void
  cancelBeforeDeparture: (transactionId: string) => void

  recordDeparture: (transactionId: string, proof: GeoProof) => void
  recordArrival: (transactionId: string, proof: GeoProof) => void
  validateDeliveryOtp: (transactionId: string, otpCode: string) => { success: boolean; message: string }
  reportCustomerUnreachable: (transactionId: string, notes: string) => void

  arbitrateDispute: (
    transactionId: string,
    decision: 'APPLY_10_PERCENT_PENALTY' | 'FULL_REFUND_BUYER' | 'RELEASE_TO_SELLER',
    notes: string
  ) => void

  isOnline: boolean
  offlineQueueCount: number
  syncOfflineQueue: () => void
  lastSyncNotification: string | null

  resetDemoData: () => void
}

export const AppContext = createContext<AppContextType | undefined>(undefined)

