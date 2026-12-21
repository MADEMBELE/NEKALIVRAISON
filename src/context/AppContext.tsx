import React, { useState, useEffect } from 'react'
import { AppContext } from './appContextStore'
import { buildBuyerUrl, buildCourierUrl } from '../utils/links'
import { apiFetch } from '../utils/api'
import type { 
  EscrowTransaction, 
  SellerProfile, 
  CourierProfile, 
  GeoProof,
  DisputeInfo,
  CourierMode
} from '../types'
import { verifyGeofence } from '../utils/geo'

const STORAGE_KEY = 'nekalivraison_state_v2'

const initialSeller: SellerProfile = {
  id: 'sell_01',
  name: 'Aminata Diallo',
  storeName: 'Ami Chic Boutique',
  phone: '+221 77 654 32 10',
  subscriptionPlan: 'MENSUEL',
  subscriptionStatus: 'ACTIF',
  subscriptionExpiresAt: '2026-12-24T00:00:00Z',
  trialTransactionsRemaining: 0,
  walletBalance: 245000,
  totalProtectedVolume: 1850000,
  totalDeliveriesCompleted: 38,
}

const initialCouriers: CourierProfile[] = [
  {
    id: 'cour_01',
    name: 'Moussa Konat? (Express Dakar)',
    phone: '+221 70 888 12 34',
    payoutNumber: '+221 70 888 12 34 (Wave)',
    totalEarned: 96000,
    activeRidesCount: 2,
    completedRidesCount: 42,
  },
  {
    id: 'cour_02',
    name: 'Ibrahima Sarr (Ind?pendant)',
    phone: '+221 76 543 90 12',
    payoutNumber: '+221 76 543 90 12 (Orange Money)',
    totalEarned: 48500,
    activeRidesCount: 1,
    completedRidesCount: 19,
  }
]

const getInitialTransactions = (): EscrowTransaction[] => [
  {
    id: 'trx_00',
    code: 'NEKA-5501',
    itemTitle: 'Enceinte Bluetooth JBL Charge 5 (Exemple Dépôt en Attente)',
    itemDescription: 'Neuve originale, étanche IP67 avec autonomie 20h. Vente conclue sur WhatsApp.',
    sellerId: 'sell_01',
    sellerName: 'Aminata Diallo',
    sellerPhone: '+221 77 654 32 10',
    buyerPhone: '+221 77 987 65 43',
    buyerName: 'Moussa Diop',
    buyerAddress: 'Sacr?-C?ur 3, Villa 105, Dakar',
    courierMode: 'CAS_A_LIEN_DIRECT',
    courierName: 'Ibrahima Sarr',
    courierPhone: '+221 76 543 90 12',
    courierPayoutAccount: '+221 76 543 90 12',
    itemAmount: 45000,
    saleFee: 1000,
    deliveryFee: 2000,
    totalAmount: 48000,
    securityOtp: '5812',
    qrSecret: 'NEKA_SEC_5812_MOUSSA',
    status: 'INITIALISE', // En attente de dépôt de l'acheteur !
    createdAt: '2026-11-24T17:00:00Z',
    buyerLink: buildBuyerUrl('NEKA-5501'),
    courierDirectLink: buildCourierUrl('NEKA-5501')
  },
  {
    id: 'trx_01',
    code: 'NEKA-7821',
    itemTitle: 'Smartphone Samsung Galaxy A54 128Go',
    itemDescription: 'Neuf scellé sous garantie constructeur avec facture.',
    sellerId: 'sell_01',
    sellerName: 'Aminata Diallo',
    sellerPhone: '+221 77 654 32 10',
    buyerPhone: '+221 78 456 78 90',
    buyerName: 'Cheikh Ndiaye',
    buyerAddress: 'Plateau, Rue Carnot x Victor Hugo, Dakar',
    courierMode: 'CAS_B_COMPTE_REGULIER',
    courierId: 'cour_01',
    courierName: 'Moussa Konaté',
    courierPhone: '+221 70 888 12 34',
    courierPayoutAccount: '+221 70 888 12 34',
    itemAmount: 130000,
    saleFee: 2000,
    deliveryFee: 3000,
    totalAmount: 135000,
    securityOtp: '4829',
    qrSecret: 'NEKA_SEC_4829_CHEIKH',
    status: 'FONDS_BLOQUES',
    createdAt: '2026-11-24T14:30:00Z',
    paidAt: '2026-11-24T14:45:00Z',
    buyerLink: buildBuyerUrl('NEKA-7821'),
    courierDirectLink: buildCourierUrl('NEKA-7821')
  },
  {
    id: 'trx_02',
    code: 'NEKA-9410',
    itemTitle: 'Robe de soirée en Soie Émeraude (Taille M)',
    itemDescription: 'Création artisanale avec broderies dorées.',
    sellerId: 'sell_01',
    sellerName: 'Aminata Diallo',
    sellerPhone: '+221 77 654 32 10',
    buyerPhone: '+221 77 333 44 55',
    buyerName: 'Fatou Binetou',
    buyerAddress: 'Almadies, En face de l\'ambassade, Dakar',
    courierMode: 'CAS_A_LIEN_DIRECT',
    courierName: 'Ibrahima Sarr',
    courierPhone: '+221 76 543 90 12',
    courierPayoutAccount: '+221 76 543 90 12',
    itemAmount: 45000,
    saleFee: 1500,
    deliveryFee: 2500,
    totalAmount: 49000,
    securityOtp: '7153',
    qrSecret: 'NEKA_SEC_7153_FATOU',
    status: 'DEPART_ENREGISTRE',
    createdAt: '2026-11-24T15:00:00Z',
    paidAt: '2026-11-24T15:15:00Z',
    departureProof: {
      timestamp: '2026-11-24T15:35:10Z',
      latitude: 14.6937,
      longitude: -17.4441,
      addressText: 'Départ Atelier Ami Chic, Colobane',
      photoUrl: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=500&auto=format&fit=crop&q=80',
      notes: 'Colis soigneusement emballé dans sac étanche scellé.'
    },
    buyerLink: buildBuyerUrl('NEKA-9410'),
    courierDirectLink: buildCourierUrl('NEKA-9410')
  },
  {
    id: 'trx_03',
    code: 'NEKA-4102',
    itemTitle: 'Montre connectée Smart Pro V2',
    itemDescription: 'Bracelet noir, suivi santé & GPS.',
    sellerId: 'sell_01',
    sellerName: 'Aminata Diallo',
    sellerPhone: '+221 77 654 32 10',
    buyerPhone: '+221 78 999 11 22',
    buyerName: 'Babacar Kane',
    buyerAddress: 'Mermoz Pyrotechnie, Villa 42B, Dakar',
    courierMode: 'CAS_B_COMPTE_REGULIER',
    courierId: 'cour_01',
    courierName: 'Moussa Konaté',
    courierPhone: '+221 70 888 12 34',
    courierPayoutAccount: '+221 70 888 12 34',
    itemAmount: 38000,
    saleFee: 1000,
    deliveryFee: 2000,
    totalAmount: 41000,
    securityOtp: '6204',
    qrSecret: 'NEKA_SEC_6204_BABACAR',
    status: 'ARRIVEE_SUR_PLACE',
    createdAt: '2026-11-24T16:00:00Z',
    paidAt: '2026-11-24T16:10:00Z',
    departureProof: {
      timestamp: '2026-11-24T16:20:00Z',
      latitude: 14.6937,
      longitude: -17.4441,
      addressText: 'Colobane Boutique Ami Chic',
      photoUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=80',
      notes: 'Départ confirmé à 16h20.'
    },
    arrivalProof: {
      timestamp: '2026-11-24T16:52:14Z',
      latitude: 14.7128,
      longitude: -17.4682,
      addressText: 'Devant la Villa 42B Mermoz Pyrotechnie',
      photoUrl: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=500&auto=format&fit=crop&q=80',
      notes: 'Livreur sur place. Appel client en attente du code OTP.'
    },
    buyerLink: buildBuyerUrl('NEKA-4102'),
    courierDirectLink: buildCourierUrl('NEKA-4102')
  },
  {
    id: 'trx_04',
    code: 'NEKA-2219',
    itemTitle: 'Pack Écouteurs Sans Fil Pro ANC',
    itemDescription: 'Avec boîtier de recharge induction.',
    sellerId: 'sell_01',
    sellerName: 'Aminata Diallo',
    sellerPhone: '+221 77 654 32 10',
    buyerPhone: '+221 76 111 22 33',
    buyerName: 'Mamadou Ba (Ghosting suspecté)',
    buyerAddress: 'Yoff Tonghor, Rue de la Plage, Dakar',
    courierMode: 'CAS_B_COMPTE_REGULIER',
    courierId: 'cour_01',
    courierName: 'Moussa Konaté',
    courierPhone: '+221 70 888 12 34',
    courierPayoutAccount: '+221 70 888 12 34',
    itemAmount: 25000,
    saleFee: 1000,
    deliveryFee: 2500,
    totalAmount: 28500,
    securityOtp: '3391',
    qrSecret: 'NEKA_SEC_3391_MAMADOU',
    status: 'EN_LITIGE',
    createdAt: '2026-11-24T12:00:00Z',
    paidAt: '2026-11-24T12:15:00Z',
    departureProof: {
      timestamp: '2026-11-24T12:30:00Z',
      latitude: 14.6937,
      longitude: -17.4441,
      addressText: 'Départ Colobane',
      photoUrl: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500&auto=format&fit=crop&q=80',
      notes: 'Départ validé.'
    },
    arrivalProof: {
      timestamp: '2026-11-24T13:12:00Z',
      latitude: 14.7550,
      longitude: -17.4700,
      addressText: 'Yoff Tonghor sur le lieu convenu',
      photoUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=500&auto=format&fit=crop&q=80',
      notes: 'Arrivé sur place à 13h12. Attente de 35 minutes.'
    },
    dispute: {
      id: 'disp_01',
      reason: 'GHOSTING_ACHETEUR',
      description: 'Livreur sur place depuis 35 min. Client injoignable après 4 appels successifs et messages WhatsApp lus non répondus. Perte de carburant et temps.',
      declaredBy: 'LIVREUR',
      createdAt: '2026-11-24T13:47:00Z',
      callLogs: [
        { timestamp: '13:15:20', phoneNumber: '+221 76 111 22 33', durationSeconds: 0, status: 'NON_REPONDU' },
        { timestamp: '13:22:45', phoneNumber: '+221 76 111 22 33', durationSeconds: 0, status: 'OCCUPE' },
        { timestamp: '13:30:10', phoneNumber: '+221 76 111 22 33', durationSeconds: 0, status: 'NON_REPONDU' },
        { timestamp: '13:45:00', phoneNumber: '+221 76 111 22 33', durationSeconds: 0, status: 'NON_REPONDU' }
      ],
      status: 'OUVERT'
    },
    buyerLink: buildBuyerUrl('NEKA-2219'),
    courierDirectLink: buildCourierUrl('NEKA-2219')
  },
  {
    id: 'trx_05',
    code: 'NEKA-6304',
    itemTitle: 'Sneakers Running Edition Limitée (Pointure 43)',
    itemDescription: 'Authentiques avec boîte d\'origine.',
    sellerId: 'sell_01',
    sellerName: 'Aminata Diallo',
    sellerPhone: '+221 77 654 32 10',
    buyerPhone: '+221 77 555 66 77',
    buyerName: 'Aïssatou Sow',
    buyerAddress: 'Point E, Résidence les Baobabs, Dakar',
    courierMode: 'CAS_B_COMPTE_REGULIER',
    courierId: 'cour_01',
    courierName: 'Moussa Konaté',
    courierPhone: '+221 70 888 12 34',
    courierPayoutAccount: '+221 70 888 12 34',
    itemAmount: 52000,
    saleFee: 2000,
    deliveryFee: 3000,
    totalAmount: 57000,
    securityOtp: '8914',
    qrSecret: 'NEKA_SEC_8914_AISSATOU',
    status: 'LIVRE_ET_LIBERE',
    createdAt: '2026-11-23T10:00:00Z',
    paidAt: '2026-11-23T10:20:00Z',
    deliveredAt: '2026-11-23T12:05:00Z',
    buyerLink: buildBuyerUrl('NEKA-6304'),
    courierDirectLink: buildCourierUrl('NEKA-6304')
  }
]

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useState<EscrowTransaction[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (parsed.transactions && parsed.transactions.length > 0) {
          // Remap links to current origin
          return parsed.transactions.map((t: EscrowTransaction) => ({
            ...t,
            buyerLink: buildBuyerUrl(t.code),
            courierDirectLink: buildCourierUrl(t.code)
          }))
        }
      } catch (e) {
        console.error('Failed to parse saved state', e)
      }
    }
    return getInitialTransactions()
  })

  const [activeTransactionId, setActiveTransactionIdState] = useState<string | null>('trx_00')
  const [currentRole, setCurrentRoleState] = useState<'VENDEUR' | 'ACHETEUR' | 'LIVREUR' | 'ADMIN'>('VENDEUR')
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(false)
  const [inspectionMode, setInspectionMode] = useState<{ active: boolean; role: 'ACHETEUR' | 'LIVREUR' | null; returnRole: 'VENDEUR' | 'ACHETEUR' | 'LIVREUR' | 'ADMIN' }>({ active: false, role: null, returnRole: 'VENDEUR' })
  const [isPublicRoleLink, setIsPublicRoleLink] = useState<boolean>(false)
  
  const [isStandaloneSeller, setIsStandaloneSellerState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      return params.get('portal') === 'vendeur' || params.get('mode') === 'vendeur'
    }
    return false
  })

  const [isSellerLoggedIn, setIsSellerLoggedIn] = useState<boolean>(() => !!localStorage.getItem('neka_seller_token'))
  const [sellerToken, setSellerToken] = useState<string | null>(() => localStorage.getItem('neka_seller_token'))
  const [sellerAuthError, setSellerAuthError] = useState<string | null>(null)
  
  // Gestion Hors-Ligne & File d'attente de Synchronisation Réseau
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true
  })
  const [offlineQueue, setOfflineQueue] = useState<Array<{ trxId: string; type: 'DEPART' | 'ARRIVEE'; proof: GeoProof }>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('nekalivraison_offline_queue')
        return saved ? JSON.parse(saved) : []
      } catch {
        return []
      }
    }
    return []
  })
  const [lastSyncNotification, setLastSyncNotification] = useState<string | null>(null)

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      if (offlineQueue.length > 0) {
        setLastSyncNotification(`Connexion rétablie : ${offlineQueue.length} preuve(s) synchronisée(s) avec succès !`)
        setOfflineQueue([])
        try {
          localStorage.removeItem('nekalivraison_offline_queue')
        } catch {
          // ignore
        }
        setTimeout(() => setLastSyncNotification(null), 5000)
      }
    }

    const handleOffline = () => {
      setIsOnline(false)
      setLastSyncNotification("Mode hors-ligne activé. Les preuves seront enregistrées localement.")
      setTimeout(() => setLastSyncNotification(null), 4000)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [offlineQueue])

  const unlockAdmin = (pin: string): boolean => {
    if (pin.trim() === '9999') {
      setIsAdminUnlocked(true)
      return true
    }
    return false
  }

  const lockAdmin = () => {
    setIsAdminUnlocked(false)
    if (currentRole === 'ADMIN') {
      setCurrentRoleState('VENDEUR')
      window.history.pushState(null, '', `${window.location.pathname}?view=vendeur`)
    }
  }

  const startInspection = (role: 'ACHETEUR' | 'LIVREUR', transactionId?: string) => {
    if (transactionId) setActiveTransactionIdState(transactionId)
    setInspectionMode({ active: true, role, returnRole: currentRole })
    setCurrentRoleState(role)
    const active = transactions.find(t => t.id === (transactionId || activeTransactionId))
    const code = active?.code || transactions[0]?.code || 'NEKA-7821'
    window.history.pushState(null, '', `${window.location.pathname}?view=${role.toLowerCase()}&code=${code}&inspect=1`)
  }

  const stopInspection = () => {
    const back = inspectionMode.returnRole || 'VENDEUR'
    setInspectionMode({ active: false, role: null, returnRole: 'VENDEUR' })
    const targetRole = back === 'ADMIN' && !isAdminUnlocked ? 'VENDEUR' : back
    setCurrentRoleState(targetRole)
    const active = transactions.find(t => t.id === activeTransactionId)
    const code = active?.code || transactions[0]?.code || 'NEKA-7821'
    window.history.pushState(null, '', `${window.location.pathname}?view=${targetRole.toLowerCase()}&code=${code}`)
  }

  const syncOfflineQueue = () => {
    if (offlineQueue.length === 0) return
    setLastSyncNotification(`Synchronisation manuelle : ${offlineQueue.length} preuve(s) validée(s) et scellée(s) sur le serveur.`)
    setOfflineQueue([])
    try {
      localStorage.removeItem('nekalivraison_offline_queue')
    } catch {
      // ignore
    }
    setTimeout(() => setLastSyncNotification(null), 5000)
  }

  const setIsStandaloneSeller = (val: boolean) => {
    setIsStandaloneSellerState(val)
    if (val) {
      setCurrentRoleState('VENDEUR')
      window.history.pushState(null, '', `${window.location.pathname}?portal=vendeur`)
    } else {
      window.history.pushState(null, '', window.location.pathname)
    }
  }

  const refreshWallet = async (tokenOverride?: string | null, sellerIdOverride?: string | null) => {
    const token = tokenOverride ?? sellerToken
    if (!token) return
    try {
      const w = await apiFetch<{ available_xof: number; held_xof: number; seller_id: string }>('/v1/sellers/wallet', { token })
      setSellerProfile(p => ({ ...p, id: sellerIdOverride ?? w.seller_id ?? p.id, walletBalance: Number(w.available_xof || 0) }))
    } catch (e) {
      // keep local value on transient failure
      console.warn('refreshWallet failed', e)
    }
  }

  const mapWithdrawMethod = (method: string) => {
    const m = method.toLowerCase()
    if (m.includes('orange')) return 'orange_ml'
    if (m.includes('moov')) return 'moov_ml'
    return 'mobi_cash_ml' // Wave/other fallback mapped for Mali demo
  }

  const withdrawSellerBalance = async (amount: number, method: string, msisdn: string): Promise<{ ok: boolean; message: string; devOtp?: string; withdrawalId?: string }> => {
    if (!sellerToken) return { ok: false, message: 'Session vendeur expir?e. Reconnectez-vous.' }
    try {
      const res = await apiFetch<any>('/v1/sellers/withdrawals', {
        method: 'POST',
        token: sellerToken,
        body: JSON.stringify({ amount_xof: Math.round(amount), method: mapWithdrawMethod(method), msisdn }),
      })
      await refreshWallet()
      return { ok: true, message: 'OTP envoy? (mode d?mo affich? si activ?).', devOtp: res.dev_otp, withdrawalId: res.withdrawal_id }
    } catch (e: any) {
      return { ok: false, message: e?.message || 'Retrait impossible' }
    }
  }

  const confirmWithdrawalOtp = async (withdrawalId: string, otp: string): Promise<{ ok: boolean; message: string }> => {
    if (!sellerToken) return { ok: false, message: 'Session vendeur expir?e. Reconnectez-vous.' }
    try {
      const res = await apiFetch<any>(`/v1/sellers/withdrawals/${encodeURIComponent(withdrawalId)}/confirm`, {
        method: 'POST',
        token: sellerToken,
        body: JSON.stringify({ otp }),
      })
      await refreshWallet()
      return { ok: true, message: `Retrait ${res.status || 'trait?'}${res.saspay_reference ? ' (r?f ' + res.saspay_reference + ')' : ''}.` }
    } catch (e: any) {
      return { ok: false, message: e?.message || 'Confirmation impossible' }
    }
  }
  const sellerLogin = async (phone: string, pin: string): Promise<boolean> => {
    setSellerAuthError(null)
    try {
      const res = await apiFetch<{ token: string; seller_id: string; expires_at: number }>('/v1/sellers/login', {
        method: 'POST',
        body: JSON.stringify({ phone, pin }),
      })
      localStorage.setItem('neka_seller_token', res.token)
      localStorage.setItem('neka_seller_id', res.seller_id)
      setSellerToken(res.token)
      setIsSellerLoggedIn(true)
      setSellerProfile(p => ({ ...p, id: res.seller_id, phone }))
      await refreshWallet(res.token, res.seller_id)
      return true
    } catch (e: any) {
      setSellerAuthError(e?.message || 'Connexion impossible')
      return false
    }
  }

  const sellerLogout = () => {
    localStorage.removeItem('neka_seller_token')
    localStorage.removeItem('neka_seller_id')
    setSellerToken(null)
    setIsSellerLoggedIn(false)
  }

  const registerSeller = async (data: {
    name: string
    storeName: string
    phone: string
    pin: string
    subscriptionPlan: 'HEBDOMADAIRE' | 'MENSUEL' | 'AUCUN'
  }): Promise<boolean> => {
    setSellerAuthError(null)
    try {
      const res = await apiFetch<{ token: string; seller_id: string; expires_at: number }>('/v1/sellers/register', {
        method: 'POST',
        body: JSON.stringify({ full_name: data.name, phone: data.phone, pin: data.pin }),
      })
      const durationDays = data.subscriptionPlan === 'HEBDOMADAIRE' ? 7 : 30
      const expires = new Date()
      expires.setDate(expires.getDate() + durationDays)
      localStorage.setItem('neka_seller_token', res.token)
      localStorage.setItem('neka_seller_id', res.seller_id)
      setSellerToken(res.token)
      setIsSellerLoggedIn(true)
      setSellerProfile({
        id: res.seller_id,
        name: data.name,
        storeName: data.storeName,
        phone: data.phone,
        subscriptionPlan: data.subscriptionPlan === 'AUCUN' ? 'HEBDOMADAIRE' : data.subscriptionPlan,
        subscriptionStatus: 'ACTIF',
        subscriptionExpiresAt: expires.toISOString(),
        trialTransactionsRemaining: 3,
        walletBalance: 0,
        totalProtectedVolume: 0,
        totalDeliveriesCompleted: 0
      })
      await refreshWallet(res.token, res.seller_id)
      return true
    } catch (e: any) {
      setSellerAuthError(e?.message || 'Inscription impossible')
      return false
    }
  }

  // Synchronisation avec l'URL (ex: ?view=acheteur&code=NEKA-7821)
  useEffect(() => {
    const handleUrlChange = () => {
      const params = new URLSearchParams(window.location.search)
      const portalParam = params.get('portal') || params.get('mode')
      if (portalParam === 'vendeur') {
        setIsStandaloneSellerState(true)
        setCurrentRoleState('VENDEUR')
      }

      const viewParam = params.get('view') || params.get('role')
      const codeParam = params.get('code')
      const inspectParam = params.get('inspect')

      const isPublic = !!(viewParam || codeParam) && !portalParam && inspectParam !== '1'
      setIsPublicRoleLink(isPublic)
      if (isPublic) {
        setIsStandaloneSellerState(false)
        setInspectionMode({ active: false, role: null, returnRole: 'VENDEUR' })
      }

      if (codeParam) {
        const found = transactions.find(t => t.code.toUpperCase() === codeParam.toUpperCase() || t.id === codeParam)
        if (found) {
          setActiveTransactionIdState(found.id)
        }
      }

      if (viewParam) {
        const v = viewParam.toUpperCase()
        if (v === 'ACHETEUR' || v === 'PAY') {
          setCurrentRoleState('ACHETEUR')
          if (!isPublic && inspectParam === '1') setInspectionMode({ active: true, role: 'ACHETEUR', returnRole: 'VENDEUR' })
        }
        else if (v === 'LIVREUR' || v === 'COURSE') {
          setCurrentRoleState('LIVREUR')
          if (!isPublic && inspectParam === '1') setInspectionMode({ active: true, role: 'LIVREUR', returnRole: 'VENDEUR' })
        }
        else if (v === 'ADMIN') {
          setCurrentRoleState((!isPublic && isAdminUnlocked) ? 'ADMIN' : 'VENDEUR')
        }
        else if (v === 'VENDEUR') {
          setCurrentRoleState('VENDEUR')
          if (!isPublic) setInspectionMode({ active: false, role: null, returnRole: 'VENDEUR' })
        }
      }
    }

    handleUrlChange()
    window.addEventListener('popstate', handleUrlChange)
    return () => window.removeEventListener('popstate', handleUrlChange)
  }, [transactions, isAdminUnlocked])

  const setCurrentRole = (role: 'VENDEUR' | 'ACHETEUR' | 'LIVREUR' | 'ADMIN') => {
    if (isPublicRoleLink) return
    if (role === 'ADMIN' && !isAdminUnlocked) {
      setCurrentRoleState('VENDEUR')
      const active = transactions.find(t => t.id === activeTransactionId)
      const code = active?.code || transactions[0]?.code || 'NEKA-7821'
      window.history.pushState(null, '', `${window.location.pathname}?view=vendeur&code=${code}`)
      return
    }
    setInspectionMode({ active: false, role: null, returnRole: 'VENDEUR' })
    setCurrentRoleState(role)
    const active = transactions.find(t => t.id === activeTransactionId)
    const code = active?.code || transactions[0]?.code || 'NEKA-7821'
    window.history.pushState(null, '', `${window.location.pathname}?view=${role.toLowerCase()}&code=${code}`)
  }

  const setActiveTransactionId = (id: string | null) => {
    setActiveTransactionIdState(id)
    if (id) {
      const active = transactions.find(t => t.id === id)
      if (active) {
        const newUrl = `${window.location.pathname}?view=${currentRole.toLowerCase()}&code=${active.code}`
        window.history.pushState(null, '', newUrl)
      }
    }
  }

  const [sellerProfile, setSellerProfile] = useState<SellerProfile>(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (parsed.sellerProfile) return parsed.sellerProfile
      } catch {
        // Ignore corrupted localStorage state and fall back to defaults.
      }
    }
    return initialSeller
  })

  const [couriers] = useState<CourierProfile[]>(initialCouriers)
  const activeCourier = couriers[0]

  useEffect(() => {
    if (sellerToken) { void refreshWallet(sellerToken) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sellerToken])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      transactions,
      sellerProfile,
    }))
  }, [transactions, sellerProfile])

  const createTransaction = (data: {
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
  }): EscrowTransaction => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000).toString()
    const code = `NEKA-${randomDigits}`
    const id = `trx_${Date.now()}`
    const securityOtp = Math.floor(1000 + Math.random() * 9000).toString()

    const newTrx: EscrowTransaction = {
      id,
      code,
      itemTitle: data.itemTitle,
      itemDescription: data.itemDescription,
      sellerId: sellerProfile.id,
      sellerName: sellerProfile.name,
      sellerPhone: sellerProfile.phone,
      buyerPhone: data.buyerPhone,
      buyerName: data.buyerName || 'Client Acheteur',
      buyerAddress: data.buyerAddress,
      courierMode: data.courierMode,
      courierName: data.courierName || 'Livreur Partenaire',
      courierPhone: data.courierPhone,
      courierPayoutAccount: data.courierPayoutAccount,
      itemAmount: data.itemAmount,
      saleFee: data.saleFee,
      deliveryFee: data.deliveryFee,
      totalAmount: data.itemAmount + data.saleFee + data.deliveryFee,
      securityOtp,
      qrSecret: `NEKA_SEC_${securityOtp}_${code}`,
      status: 'INITIALISE',
      createdAt: new Date().toISOString(),
      buyerLink: buildBuyerUrl(code),
      courierDirectLink: buildCourierUrl(code)
    }

    setTransactions(prev => [newTrx, ...prev])
    setActiveTransactionId(id)

    if (sellerProfile.subscriptionStatus === 'ESSAI_GRATUIT' && sellerProfile.trialTransactionsRemaining > 0) {
      setSellerProfile(p => ({
        ...p,
        trialTransactionsRemaining: p.trialTransactionsRemaining - 1
      }))
    }

    return newTrx
  }

  const updateSellerSubscription = (plan: 'HEBDOMADAIRE' | 'MENSUEL') => {
    const durationDays = plan === 'HEBDOMADAIRE' ? 7 : 30
    const expires = new Date()
    expires.setDate(expires.getDate() + durationDays)

    setSellerProfile(p => ({
      ...p,
      subscriptionPlan: plan,
      subscriptionStatus: 'ACTIF',
      subscriptionExpiresAt: expires.toISOString()
    }))
  }


  const depositEscrowFunds = (transactionId: string, _paymentMethod: string) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        return {
          ...t,
          status: 'FONDS_BLOQUES',
          paidAt: new Date().toISOString()
        }
      }
      return t
    }))
  }

  const resetTransactionToPendingDeposit = (transactionId: string) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        return {
          ...t,
          status: 'INITIALISE',
          paidAt: undefined,
          deliveredAt: undefined,
          departureProof: undefined,
          arrivalProof: undefined,
          dispute: undefined
        }
      }
      return t
    }))
  }

  const recordDeparture = (transactionId: string, proof: GeoProof) => {
    if (proof.isOfflineCached || !isOnline) {
      setOfflineQueue(q => {
        const updated = [...q, { trxId: transactionId, type: 'DEPART' as const, proof }]
        try {
          localStorage.setItem('nekalivraison_offline_queue', JSON.stringify(updated))
        } catch {
          // ignore
        }
        return updated
      })
      setLastSyncNotification("Preuve de départ stockée localement (Mode Hors-Ligne).")
      setTimeout(() => setLastSyncNotification(null), 4000)
    }

    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        return {
          ...t,
          status: 'DEPART_ENREGISTRE',
          departureProof: proof
        }
      }
      return t
    }))
  }

  const recordArrival = (transactionId: string, proof: GeoProof) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        let enhancedProof = { ...proof }
        if (proof.latitude && proof.longitude) {
          enhancedProof.geofenceMatch = verifyGeofence(proof.latitude, proof.longitude, t.buyerAddress)
        }

        if (proof.isOfflineCached || !isOnline) {
          setOfflineQueue(q => {
            const updated = [...q, { trxId: transactionId, type: 'ARRIVEE' as const, proof: enhancedProof }]
            try {
              localStorage.setItem('nekalivraison_offline_queue', JSON.stringify(updated))
            } catch {
              // ignore
            }
            return updated
          })
          setLastSyncNotification("Preuve d'arrivée stockée localement avec Geofencing horodaté.")
          setTimeout(() => setLastSyncNotification(null), 4000)
        }

        return {
          ...t,
          status: 'ARRIVEE_SUR_PLACE',
          arrivalProof: enhancedProof
        }
      }
      return t
    }))
  }

  const validateDeliveryOtp = (transactionId: string, otpCode: string): { success: boolean; message: string } => {
    const target = transactions.find(t => t.id === transactionId)
    if (!target) return { success: false, message: 'Transaction introuvable.' }
    
    if (target.securityOtp.trim() !== otpCode.trim()) {
      return { success: false, message: 'Code OTP incorrect. Veuillez demander le code exact à l\'acheteur.' }
    }

    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        return {
          ...t,
          status: 'LIVRE_ET_LIBERE',
          deliveredAt: new Date().toISOString()
        }
      }
      return t
    }))

    const sellerPayout = target.itemAmount + target.saleFee
    setSellerProfile(p => ({
      ...p,
      walletBalance: p.walletBalance + sellerPayout,
      totalProtectedVolume: p.totalProtectedVolume + target.totalAmount,
      totalDeliveriesCompleted: p.totalDeliveriesCompleted + 1
    }))

    return { 
      success: true, 
      message: `Remise validée avec succès ! ${sellerPayout.toLocaleString()} FCFA crédités au vendeur et ${target.deliveryFee.toLocaleString()} FCFA versés au livreur.`
    }
  }

  const openBuyerDispute = (
    transactionId: string, 
    reason: DisputeInfo['reason'], 
    description: string, 
    photoProofUrl?: string
  ) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        return {
          ...t,
          status: 'EN_LITIGE',
          dispute: {
            id: `disp_${Date.now()}`,
            reason,
            description,
            declaredBy: 'ACHETEUR',
            createdAt: new Date().toISOString(),
            photoProofUrl,
            status: 'OUVERT'
          }
        }
      }
      return t
    }))
  }

  const cancelBeforeDeparture = (transactionId: string) => {
    const target = transactions.find(t => t.id === transactionId)
    if (!target) return
    if (target.status === 'DEPART_ENREGISTRE' || target.status === 'ARRIVEE_SUR_PLACE') {
      alert("Impossible d'annuler sans pénalité : le livreur a déjà enregistré son départ !")
      return
    }

    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        return {
          ...t,
          status: 'ANNULE_REMBOURSE'
        }
      }
      return t
    }))
  }

  const reportCustomerUnreachable = (transactionId: string, notes: string) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        const dummyLogs = [
          { timestamp: '10 min ago', phoneNumber: t.buyerPhone, durationSeconds: 0, status: 'NON_REPONDU' as const },
          { timestamp: '6 min ago', phoneNumber: t.buyerPhone, durationSeconds: 0, status: 'OCCUPE' as const },
          { timestamp: '2 min ago', phoneNumber: t.buyerPhone, durationSeconds: 0, status: 'NON_REPONDU' as const },
        ]

        return {
          ...t,
          status: 'EN_LITIGE',
          dispute: {
            id: `disp_${Date.now()}`,
            reason: 'GHOSTING_ACHETEUR',
            description: notes || "Client injoignable sur place après arrivée prouvée et tentatives d'appels répétées.",
            declaredBy: 'LIVREUR',
            createdAt: new Date().toISOString(),
            callLogs: dummyLogs,
            status: 'OUVERT'
          }
        }
      }
      return t
    }))
  }

  const arbitrateDispute = (
    transactionId: string, 
    decision: 'APPLY_10_PERCENT_PENALTY' | 'FULL_REFUND_BUYER' | 'RELEASE_TO_SELLER',
    notes: string
  ) => {
    setTransactions(prev => prev.map(t => {
      if (t.id === transactionId) {
        let newStatus: EscrowTransaction['status'] = t.status

        if (decision === 'APPLY_10_PERCENT_PENALTY') {
          newStatus = 'PENALITE_APPLIQUEE'
          const penaltyAmount = Math.round(t.totalAmount * 0.10)
          setSellerProfile(p => ({
            ...p,
            walletBalance: p.walletBalance + Math.round(penaltyAmount * 0.6)
          }))
        } else if (decision === 'FULL_REFUND_BUYER') {
          newStatus = 'ANNULE_REMBOURSE'
        } else if (decision === 'RELEASE_TO_SELLER') {
          newStatus = 'LIVRE_ET_LIBERE'
          setSellerProfile(p => ({
            ...p,
            walletBalance: p.walletBalance + (t.itemAmount + t.saleFee),
            totalDeliveriesCompleted: p.totalDeliveriesCompleted + 1
          }))
        }

        return {
          ...t,
          status: newStatus,
          dispute: t.dispute ? {
            ...t.dispute,
            status: 'RESOLU',
            resolutionNote: notes,
            penaltyPercentApplied: decision === 'APPLY_10_PERCENT_PENALTY' ? 10 : 0
          } : undefined
        }
      }
      return t
    }))
  }

  const resetDemoData = () => {
    if (isPublicRoleLink) return
    const fresh = getInitialTransactions()
    setTransactions(fresh)
    setSellerProfile(initialSeller)
    setActiveTransactionIdState('trx_03')
    setIsAdminUnlocked(false)
    setInspectionMode({ active: false, role: null, returnRole: 'VENDEUR' })
    setCurrentRoleState('VENDEUR')
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem('nekalivraison_state_v1')
  }

  return (
    <AppContext.Provider
      value={{
        transactions,
        activeTransactionId,
        currentRole,
        isAdminUnlocked,
        unlockAdmin,
        lockAdmin,
        isReadOnlyInspection: inspectionMode.active,
        isPublicRoleLink,
        startInspection,
        stopInspection,
        sellerProfile,
        couriers,
        activeCourier,
        isStandaloneSeller,
        setIsStandaloneSeller,
        isSellerLoggedIn,
        sellerLogin,
        sellerAuthError,
        sellerLogout,
        registerSeller,
        setCurrentRole,
        setActiveTransactionId,
        createTransaction,
        updateSellerSubscription,
        withdrawSellerBalance,
        confirmWithdrawalOtp,
        refreshWallet,
        depositEscrowFunds,
        resetTransactionToPendingDeposit,
        openBuyerDispute,
        cancelBeforeDeparture,
        recordDeparture,
        recordArrival,
        validateDeliveryOtp,
        reportCustomerUnreachable,
        arbitrateDispute,
        isOnline,
        offlineQueueCount: offlineQueue.length,
        syncOfflineQueue,
        lastSyncNotification,
        resetDemoData
      }}
    >
      {children}
    </AppContext.Provider>
  )
}















