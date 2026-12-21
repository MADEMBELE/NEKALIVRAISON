import * as crypto from 'crypto';
import * as admin from 'firebase-admin';
import cors from 'cors';
import express from 'express';

export interface BackendRuntime {
  db: admin.firestore.Firestore;
  secret(name: 'SELLER_TOKEN_SECRET' | 'SASPAY_PAYOUT_KEY' | 'SASPAY_WEBHOOK_SECRET'): string;
  param(name: 'SASPAY_API_BASE_URL' | 'SASPAY_FEE_CHARGE_MODE' | 'SASPAY_DEV_MODE', fallback: string): string;
  basePath?: string;
}

// Expressapplication, partagee entre Cloud Functions et Vercel.
export function createApp(rt: BackendRuntime) {
  const db = rt.db;

const app = express();
app.use(cors({ origin: true }));
app.use('/v1/webhooks/saspay', express.raw({ type: '*/*' }));
app.use(express.json());

const COUNTRY = 'ML';
const CURRENCY = 'XOF';
const MALI_METHODS = new Set(['mobi_cash_ml', 'moov_ml', 'orange_ml']);
const MIN_WITHDRAWAL_XOF = 500;
const MAX_WITHDRAWAL_XOF = 200000;
const DAILY_WITHDRAWAL_LIMIT_XOF = 1000000;
const OTP_TTL_SECONDS = 300;
const OTP_MAX_ATTEMPTS = 5;
const FINAL_FAILURE_CODES = new Set([
  'insufficient_balance','invalid_customer','invalid_method','invalid_country',
  'currency_country_mismatch','no_route_available','wallet_frozen','validation_error'
]);

type AuthedRequest = express.Request & { sellerId?: string };

function sendError(res: express.Response, status: number, message: string, code?: string) {
  return res.status(status).json({ error: { message, code: code ?? null } });
}

function normalizeMaliPhone(input: string): string | null {
  const digits = String(input || '').replace(/\D/g, '');
  let local = '';
  if (digits.length === 8) local = digits;
  else if (digits.length === 11 && digits.startsWith('223')) local = digits.slice(3);
  else return null;
  return /^[6-9]/.test(local) ? local : null;
}
function internationalPhone(local: string) { return `+223${local}`; }
function normalizeNameParts(fullName: string): { first: string; last: string } {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  const first = parts[0] || 'Vendeur';
  const rest = parts.slice(1).join(' ');
  return { first, last: rest || first };
}
function hashPin(secret: string, phone: string, pin: string) {
  return crypto.createHmac('sha256', secret).update(`neka:pin:${phone}:${pin}`).digest('hex');
}
function hashOtp(secret: string, withdrawalId: string, otp: string) {
  return crypto.createHmac('sha256', secret).update(`neka:otp:${withdrawalId}:${otp}`).digest('hex');
}
function safeEq(a: string, b: string) {
  const aa = Buffer.from(a);
  const bb = Buffer.from(b);
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function generateOtp() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}
function issueToken(secret: string, sellerId: string, ttlSeconds = 12 * 60 * 60) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = Buffer.from(JSON.stringify({ sub: sellerId, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt: exp };
}
function verifyToken(secret: string, token: string): string | null {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (!safeEq(sig, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sub?: string; exp?: number };
    if (!data.sub || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data.sub;
  } catch { return null; }
}
function requireSeller(req: AuthedRequest, res: express.Response): string | null {
  const raw = req.header('authorization') || '';
  const token = raw.startsWith('Bearer ') ? raw.slice(7) : raw.startsWith('bearer ') ? raw.slice(7) : '';
  const sellerId = verifyToken(rt.secret('SELLER_TOKEN_SECRET'), token);
  if (!sellerId) { sendError(res, 401, "Jeton d'authentification manquant ou invalide"); return null; }
  req.sellerId = sellerId;
  return sellerId;
}
function nowTs() { return admin.firestore.FieldValue.serverTimestamp(); }

async function getWalletRef(sellerId: string) {
  return db.collection('wallets').doc(`${sellerId}_${COUNTRY}_${CURRENCY}`);
}

function payoutReady() {
  const dev = rt.param('SASPAY_DEV_MODE', 'true') === 'true' || rt.param('SASPAY_DEV_MODE', 'true') === '1';
  return dev || (!!rt.secret('SASPAY_PAYOUT_KEY') && !!rt.secret('SASPAY_WEBHOOK_SECRET'));
}
// --- Saspay client ---
async function saspayFetch(path: string, init: RequestInit) {
  const base = rt.param('SASPAY_API_BASE_URL', 'https://sandbox-api.saspay.me/api/v1').replace(/\/$/, '');
  const res = await fetch(`${base}${path}`, init);
  const body = await res.json().catch(() => ({} as any));
  return { res, body };
}

async function initializePayout(request: any, idempotencyKey: string) {
  if (rt.param('SASPAY_DEV_MODE', 'true') === 'true' || rt.param('SASPAY_DEV_MODE', 'true') === '1') {
    return { id: `dev-${crypto.randomUUID()}`, status: 'PENDING' };
  }
  if (!rt.secret('SASPAY_PAYOUT_KEY')) {
    const err: any = new Error('Cle payout SasPay non configuree (SASPAY_PAYOUT_KEY)');
    err.status = 503; err.code = 'saspay_not_configured'; throw err;
  }
  const { res, body } = await saspayFetch('/payouts/initialize/', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${rt.secret('SASPAY_PAYOUT_KEY')}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(request),
  });
  if (!res.ok) {
    const code = body?.error?.code || body?.code;
    const message = body?.error?.message || body?.message || 'Erreur SasPay';
    const err: any = new Error(`SasPay a refuse le payout (${res.status}): ${message}`);
    err.status = 502; err.code = code; throw err;
  }
  const data = (body && typeof body === 'object' && body.data != null) ? body.data : body;
  const id = data?.id;
  if (!id) { const err: any = new Error('Reponse SasPay incomplete : id de payout absent'); err.status = 502; throw err; }
  return { id: String(id), status: data?.status ?? null };
}

async function verifyPayout(payoutId: string) {
  if (rt.param('SASPAY_DEV_MODE', 'true') === 'true' || rt.param('SASPAY_DEV_MODE', 'true') === '1') {
    return { id: payoutId, status: 'SUCCESS', reference: `DEV-${payoutId}` };
  }
  if (!rt.secret('SASPAY_PAYOUT_KEY')) {
    const err: any = new Error('Cle payout SasPay non configuree (SASPAY_PAYOUT_KEY)');
    err.status = 503; throw err;
  }
  const { res, body } = await saspayFetch(`/payouts/${encodeURIComponent(payoutId)}/verify/`, {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${rt.secret('SASPAY_PAYOUT_KEY')}` },
  });
  if (!res.ok) {
    const code = body?.error?.code || body?.code;
    const message = body?.error?.message || body?.message || 'Erreur SasPay';
    const err: any = new Error(`Verification payout SasPay impossible (${res.status}): ${message}`);
    err.status = 502; err.code = code; throw err;
  }
  const data = body?.data ?? body;
  return { id: data?.id ?? payoutId, status: data?.status ?? 'PENDING', reference: data?.reference ?? null };
}

function normalizedStatus(status: any): 'SUCCESS' | 'FAILED' | 'PENDING' {
  const s = String(status || 'PENDING').toUpperCase();
  if (s === 'SUCCESS') return 'SUCCESS';
  if (s === 'FAILED' || s === 'CANCELLED') return 'FAILED';
  return 'PENDING';
}

function verifyWebhook(rawBody: Buffer, signature: string, timestamp: string) {
  const secret = rt.secret('SASPAY_WEBHOOK_SECRET');
  if (!secret || !signature || !timestamp) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Math.floor(Date.now() / 1000) - ts) > 300) return false;
  let sigBuf: Buffer;
  try { sigBuf = Buffer.from(signature.trim(), 'hex'); } catch { return false; }
  const mac = crypto.createHmac('sha256', secret).update(`${timestamp}.`).update(rawBody).digest();
  return sigBuf.length === mac.length && crypto.timingSafeEqual(sigBuf, mac);
}

function idempotencyKeyFor(withdrawalId: string, suffix: string) { return `wdr:${withdrawalId}:${suffix}`; }
// --- Routes ---

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'nekalivraison-backend-firebase', payout_ready: payoutReady() });
});

app.post('/v1/sellers/register', async (req, res) => {
  try {
    const fullName = String(req.body?.full_name || '').trim();
    if (fullName.length < 2 || fullName.length > 120) return sendError(res, 400, 'Nom complet invalide');
    const phone = normalizeMaliPhone(req.body?.phone);
    if (!phone) return sendError(res, 400, 'Numero malien invalide : 8 chiffres, ex. 76123456');
    const pin = String(req.body?.pin || '');
    if (pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) return sendError(res, 400, 'Le code PIN doit contenir 4 a 6 chiffres');

    const sellerId = db.collection('sellers').doc().id;
    const pinHash = hashPin(rt.secret('SELLER_TOKEN_SECRET'), phone, pin);
    const sellerRef = db.collection('sellers').doc(sellerId);
    const phoneRef = db.collection('seller_phones').doc(phone);
    const walletRef = await getWalletRef(sellerId);

    await db.runTransaction(async (tx) => {
      const phoneSnap = await tx.get(phoneRef);
      if (phoneSnap.exists) throw Object.assign(new Error('Ce numero est deja enregistre'), { status: 409 });
      tx.set(sellerRef, { id: sellerId, phone, fullName, pinHash, isActive: true, createdAt: nowTs(), updatedAt: nowTs() });
      tx.set(phoneRef, { sellerId, phone, createdAt: nowTs() });
      tx.set(walletRef, { sellerId, country: COUNTRY, currency: CURRENCY, availableXof: 0, heldXof: 0, version: 0, createdAt: nowTs(), updatedAt: nowTs() });
    });

    const { token, expiresAt } = issueToken(rt.secret('SELLER_TOKEN_SECRET'), sellerId);
    return res.json({ token, seller_id: sellerId, expires_at: expiresAt });
  } catch (e: any) {
    if (e?.status === 409) return sendError(res, 409, e.message);
    console.error('register error', e);
    return sendError(res, 500, 'Erreur interne');
  }
});

app.post('/v1/sellers/login', async (req, res) => {
  try {
    const phone = normalizeMaliPhone(req.body?.phone);
    if (!phone) return sendError(res, 401, 'Numero ou code incorrect');
    const pin = String(req.body?.pin || '');
    const phoneSnap = await db.collection('seller_phones').doc(phone).get();
    if (!phoneSnap.exists) return sendError(res, 401, 'Numero ou code incorrect');
    const sellerId = String(phoneSnap.data()?.sellerId || '');
    const sellerSnap = await db.collection('sellers').doc(sellerId).get();
    if (!sellerSnap.exists) return sendError(res, 401, 'Numero ou code incorrect');
    const seller = sellerSnap.data() as any;
    if (!seller.isActive) return sendError(res, 401, 'Compte desactive');
    const candidate = hashPin(rt.secret('SELLER_TOKEN_SECRET'), phone, pin);
    if (!safeEq(candidate, String(seller.pinHash || ''))) return sendError(res, 401, 'Numero ou code incorrect');
    const { token, expiresAt } = issueToken(rt.secret('SELLER_TOKEN_SECRET'), sellerId);
    return res.json({ token, seller_id: sellerId, expires_at: expiresAt });
  } catch (e) {
    console.error('login error', e);
    return sendError(res, 500, 'Erreur interne');
  }
});

app.get('/v1/sellers/wallet', async (req: AuthedRequest, res) => {
  try {
    const sellerId = requireSeller(req, res); if (!sellerId) return;
    const walletSnap = await (await getWalletRef(sellerId)).get();
    if (!walletSnap.exists) return sendError(res, 404, 'Portefeuille introuvable');
    const w = walletSnap.data() as any;
    return res.json({
      seller_id: sellerId, country: COUNTRY, currency: CURRENCY,
      available_xof: Number(w.availableXof || 0), held_xof: Number(w.heldXof || 0),
    });
  } catch (e) { console.error('wallet error', e); return sendError(res, 500, 'Erreur interne'); }
});
app.post('/v1/sellers/withdrawals', async (req: AuthedRequest, res) => {
  try {
    const sellerId = requireSeller(req, res); if (!sellerId) return;
    const dev = rt.param('SASPAY_DEV_MODE', 'true') === 'true' || rt.param('SASPAY_DEV_MODE', 'true') === '1';
    if (!dev) return sendError(res, 503, 'Passerelle SMS non configuree : activez SASPAY_DEV_MODE pour la demonstration');

    const amountXof = Number(req.body?.amount_xof);
    if (!Number.isInteger(amountXof) || amountXof < MIN_WITHDRAWAL_XOF || amountXof > MAX_WITHDRAWAL_XOF) {
      return sendError(res, 422, `Montant hors limites : ${MIN_WITHDRAWAL_XOF} a ${MAX_WITHDRAWAL_XOF} FCFA par retrait`);
    }
    const method = String(req.body?.method || '').trim().toLowerCase();
    if (!MALI_METHODS.has(method)) return sendError(res, 422, 'Reseau invalide : utilisez mobi_cash_ml, moov_ml ou orange_ml');
    const msisdn = normalizeMaliPhone(req.body?.msisdn);
    if (!msisdn) return sendError(res, 400, 'Numero beneficiaire invalide : 8 chiffres, ex. 76123456');

    const withdrawalId = db.collection('withdrawals').doc().id;
    const otp = generateOtp();
    const otpHash = hashOtp(rt.secret('SELLER_TOKEN_SECRET'), withdrawalId, otp);
    const otpExpiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || null;
    const walletRef = await getWalletRef(sellerId);
    const withdrawalRef = db.collection('withdrawals').doc(withdrawalId);

    await db.runTransaction(async (tx) => {
      const startOfDay = new Date(); startOfDay.setHours(0,0,0,0);
      const todayQ = db.collection('withdrawals')
        .where('sellerId', '==', sellerId)
        .where('createdAt', '>=', admin.firestore.Timestamp.fromDate(startOfDay))
        .where('status', 'in', ['awaiting_otp', 'held', 'submitted', 'paid']);
      const todaySnap = await tx.get(todayQ);
      let alreadyToday = 0;
      todaySnap.forEach((d) => { alreadyToday += Number(d.data().amountXof || 0); });
      if (alreadyToday + amountXof > DAILY_WITHDRAWAL_LIMIT_XOF) {
        throw Object.assign(new Error(`Plafond journalier depasse (${DAILY_WITHDRAWAL_LIMIT_XOF} FCFA)`), { status: 422 });
      }

      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists) throw Object.assign(new Error('Portefeuille introuvable'), { status: 404 });
      const w = walletSnap.data() as any;
      const available = Number(w.availableXof || 0);
      if (available < amountXof) throw Object.assign(new Error('Solde disponible insuffisant'), { status: 422 });

      tx.update(walletRef, { availableXof: available - amountXof, heldXof: Number(w.heldXof || 0) + amountXof, version: Number(w.version || 0) + 1, updatedAt: nowTs() });
      const ledgerRef = db.collection('ledger_entries').doc(idempotencyKeyFor(withdrawalId, 'hold'));
      tx.set(ledgerRef, { walletId: walletRef.id, sellerId, deltaAvailableXof: -amountXof, deltaHeldXof: amountXof, reason: 'withdrawal_hold', refType: 'withdrawal', refId: withdrawalId, createdAt: nowTs() });
      tx.set(withdrawalRef, {
        id: withdrawalId, sellerId, amountXof, feeXof: 0, netXof: amountXof, method, msisdn,
        status: 'awaiting_otp', otpHash, otpExpiresAt: admin.firestore.Timestamp.fromDate(otpExpiresAt),
        otpAttempts: 0, requestIp: ip, saspayPayoutId: null, saspayReference: null, failureCode: null,
        createdAt: nowTs(), updatedAt: nowTs(),
      });
    });

    console.info(`OTP retrait (mode demonstration) seller=${sellerId} otp=${otp}`);
    return res.json({
      withdrawal_id: withdrawalId, status: 'awaiting_otp', amount_xof: amountXof, fee_xof: 0,
      net_xof: amountXof, method, msisdn, otp_expires_at: otpExpiresAt.toISOString(), dev_otp: otp,
    });
  } catch (e: any) {
    if (e?.status) return sendError(res, e.status, e.message);
    console.error('create withdrawal error', e);
    return sendError(res, 500, 'Erreur interne');
  }
});

app.get('/v1/sellers/withdrawals', async (req: AuthedRequest, res) => {
  try {
    const sellerId = requireSeller(req, res); if (!sellerId) return;
    const snap = await db.collection('withdrawals').where('sellerId', '==', sellerId).orderBy('createdAt', 'desc').limit(50).get();
    const items = snap.docs.map((d) => {
      const w = d.data() as any;
      const toIso = (v: any) => v?.toDate ? v.toDate().toISOString() : v ?? null;
      return {
        id: d.id, amount_xof: w.amountXof, fee_xof: w.feeXof || 0, method: w.method, msisdn: w.msisdn,
        status: w.status, saspay_payout_id: w.saspayPayoutId ?? null, saspay_reference: w.saspayReference ?? null,
        failure_code: w.failureCode ?? null, created_at: toIso(w.createdAt), updated_at: toIso(w.updatedAt),
      };
    });
    return res.json(items);
  } catch (e) { console.error('list withdrawals error', e); return sendError(res, 500, 'Erreur interne'); }
});
async function settleFromPayoutState(payoutId: string, state: { status?: string; reference?: string | null }) {
  const norm = normalizedStatus(state.status);
  if (norm === 'PENDING') return;
  const q = await db.collection('withdrawals').where('saspayPayoutId', '==', payoutId).limit(1).get();
  if (q.empty) { console.warn(`webhook SasPay pour un payout inconnu: ${payoutId}`); return; }
  const withdrawalRef = q.docs[0].ref;
  const withdrawalId = withdrawalRef.id;
  await db.runTransaction(async (tx) => {
    const wSnap = await tx.get(withdrawalRef);
    if (!wSnap.exists) return;
    const w = wSnap.data() as any;
    if (w.status === 'paid' || w.status === 'failed') return;
    const walletRef = await getWalletRef(String(w.sellerId));
    const walletSnap = await tx.get(walletRef);
    if (!walletSnap.exists) throw new Error('Portefeuille vendeur introuvable');
    const wallet = walletSnap.data() as any;
    const amount = Number(w.amountXof || 0);
    const ledgerRef = db.collection('ledger_entries').doc(idempotencyKeyFor(withdrawalId, norm === 'SUCCESS' ? 'paid' : 'release'));
    const ledgerSnap = await tx.get(ledgerRef); // read before writes

    if (norm === 'SUCCESS') {
      tx.update(walletRef, { heldXof: Number(wallet.heldXof || 0) - amount, version: Number(wallet.version || 0) + 1, updatedAt: nowTs() });
      if (!ledgerSnap.exists) tx.set(ledgerRef, { walletId: walletRef.id, sellerId: w.sellerId, deltaAvailableXof: 0, deltaHeldXof: -amount, reason: 'withdrawal_paid', refType: 'withdrawal', refId: withdrawalId, createdAt: nowTs() });
      tx.update(withdrawalRef, { status: 'paid', saspayReference: state.reference ?? null, failureCode: null, updatedAt: nowTs() });
    } else {
      tx.update(walletRef, { availableXof: Number(wallet.availableXof || 0) + amount, heldXof: Number(wallet.heldXof || 0) - amount, version: Number(wallet.version || 0) + 1, updatedAt: nowTs() });
      if (!ledgerSnap.exists) tx.set(ledgerRef, { walletId: walletRef.id, sellerId: w.sellerId, deltaAvailableXof: amount, deltaHeldXof: -amount, reason: 'withdrawal_release', refType: 'withdrawal', refId: withdrawalId, createdAt: nowTs() });
      tx.update(withdrawalRef, { status: 'failed', failureCode: state.status ?? 'FAILED', updatedAt: nowTs() });
    }
  });
  console.info(`statut payout applique payout=${payoutId} status=${norm}`);
}
// Webhook SasPay (raw body requis pour signature)
app.post('/v1/webhooks/saspay', async (req, res) => {
  try {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body || '');
    const signature = String(req.header('x-webhook-signature') || '');
    const timestamp = String(req.header('x-webhook-timestamp') || '');
    if (!verifyWebhook(raw, signature, timestamp)) {
      console.warn('webhook SasPay rejete : signature ou horodatage invalide');
      return sendError(res, 401, 'Signature webhook invalide');
    }
    const event = String(req.header('x-webhook-event') || 'unknown');
    let payload: any = {};
    try { payload = JSON.parse(raw.toString('utf8')); } catch { return sendError(res, 400, 'Corps webhook JSON invalide'); }

    // anti-rejeu : signature comme id
    const eventRef = db.collection('saspay_webhook_events').doc(signature);
    const created = await db.runTransaction(async (tx) => {
      const snap = await tx.get(eventRef);
      if (snap.exists) return false;
      tx.set(eventRef, { signature, event, payload, createdAt: nowTs(), processedAt: null });
      return true;
    });
    if (!created) return res.status(200).send('ok');

    const payoutId = payload?.data?.id;
    if (typeof payoutId === 'string' && payoutId) {
      const known = await db.collection('withdrawals').where('saspayPayoutId', '==', payoutId).limit(1).get();
      if (!known.empty) {
        try {
          const truth = await verifyPayout(payoutId);
          await settleFromPayoutState(payoutId, truth);
        } catch (err: any) {
          console.error('verification payout impossible depuis le webhook', payoutId, err?.message || err);
        }
      }
    }

    await eventRef.update({ processedAt: nowTs() });
    return res.status(200).send('ok');
  } catch (e) {
    console.error('webhook error', e);
    return sendError(res, 500, 'Erreur interne');
  }
});

// Face endpoints (stub, Firestore) - conserves pour compat API
app.get('/v1/couriers/:id/face/challenge', async (req, res) => {
  try {
    const courierId = String(req.params.id);
    const nonce = crypto.randomBytes(16).toString('hex');
    const challengeId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 120000);
    await db.collection('face_challenges').doc(challengeId).set({ id: challengeId, courierId, nonce, expiresAt, used: false, createdAt: nowTs() });
    return res.json({ challenge_id: challengeId, nonce, expires_at: expiresAt.toISOString(), gesture_hint: 'Regardez la camera puis tournez legerement la tete' });
  } catch (e) {
    console.error('face challenge error', e);
    return sendError(res, 500, 'Erreur interne');
  }
});

async function consumeChallenge(challengeId: string, nonce: string) {
  const ref = db.collection('face_challenges').doc(challengeId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw Object.assign(new Error('Challenge invalide'), { status: 400 });
    const c = snap.data() as any;
    if (c.used) throw Object.assign(new Error('Challenge deja utilise'), { status: 400 });
    if (c.nonce !== nonce) throw Object.assign(new Error('Nonce invalide'), { status: 400 });
    const exp = c.expiresAt?.toDate ? c.expiresAt.toDate() : new Date(0);
    if (exp.getTime() < Date.now()) throw Object.assign(new Error('Challenge expire'), { status: 400 });
    tx.update(ref, { used: true, usedAt: nowTs() });
  });
}

app.post('/v1/couriers/:id/face/enroll', async (req, res) => {
  try {
    const courierId = String(req.params.id);
    const { challenge_id, nonce, image_base64 } = req.body || {};
    if (!challenge_id || !nonce || !image_base64) return sendError(res, 400, 'Payload invalide');
    await consumeChallenge(String(challenge_id), String(nonce));
    await db.collection('couriers').doc(courierId).set({
      id: courierId, faceStatus: 'ENROLLED', faceModelVersion: 'stub-face-only-v0', faceEnrolledAt: nowTs(), updatedAt: nowTs(),
      // NOTE: stub only. Do NOT store real biometric templates in cleartext in production.
      faceEmbeddingStub: String(image_base64).slice(0, 128),
    }, { merge: true });
    return res.json({ courier_id: courierId, status: 'ENROLLED', model_version: 'stub-face-only-v0', stubbed: true });
  } catch (e: any) { return sendError(res, e?.status || 500, e?.message || 'Erreur interne'); }
});

app.post('/v1/couriers/:id/face/verify', async (req, res) => {
  try {
    const courierId = String(req.params.id);
    const { challenge_id, nonce, image_base64 } = req.body || {};
    if (!challenge_id || !nonce || !image_base64) return sendError(res, 400, 'Payload invalide');
    await consumeChallenge(String(challenge_id), String(nonce));
    const courierSnap = await db.collection('couriers').doc(courierId).get();
    if (!courierSnap.exists || !(courierSnap.data() as any)?.faceEmbeddingStub) return sendError(res, 400, 'Aucun visage de reference enrole pour ce livreur');
    const ref = String((courierSnap.data() as any).faceEmbeddingStub || '');
    const probe = String(image_base64).slice(0, 128);
    const matched = probe === ref;
    const score = matched ? 0.95 : 0.87;
    const result = { courier_id: courierId, matched, score, decision: matched ? 'MATCH' : 'NO_MATCH', reasons: matched ? [] : ['Score inferieur au seuil'], verified_at: new Date().toISOString(), stubbed: true };
    await db.collection('face_verification_events').add({ courierId, challengeId: challenge_id, decision: result.decision, score, reasons: result.reasons, stubbed: true, createdAt: nowTs() });
    return res.json(result);
  } catch (e: any) { return sendError(res, e?.status || 500, e?.message || 'Erreur interne'); }
});

app.get('/v1/couriers/:id/face/status', async (req, res) => {
  try {
    const courierId = String(req.params.id);
    const snap = await db.collection('couriers').doc(courierId).get();
    if (!snap.exists) return sendError(res, 404, 'Livreur introuvable');
    const c = snap.data() as any;
    const enrolledAt = c.faceEnrolledAt?.toDate ? c.faceEnrolledAt.toDate().toISOString() : null;
    return res.json({ courier_id: courierId, status: c.faceStatus || 'NOT_ENROLLED', model_version: c.faceModelVersion ?? null, enrolled_at: enrolledAt });
  } catch (e) {
    console.error('face status error', e);
    return sendError(res, 500, 'Erreur interne');
  }
});

  if (rt.basePath) {
    const root = express();
    root.use(rt.basePath, app);
    return root;
  }
  return app;
}
