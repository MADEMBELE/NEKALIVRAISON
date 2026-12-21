-- NEKALIVRAISON : retraits Mobile Money Mali via SasPay
-- Perimetre volontairement limite : pays ML, devise XOF (franc CFA entier).
-- Aucune conversion multi-pays, aucun wallet intermediaire.

CREATE TABLE IF NOT EXISTS sellers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone TEXT NOT NULL UNIQUE,                 -- 8 chiffres locaux (ex: 76123456)
    full_name TEXT NOT NULL,
    pin_hash TEXT NOT NULL,                     -- HMAC-SHA256(secret, "pin:{phone}:{pin}")
    country CHAR(2) NOT NULL DEFAULT 'ML',
    currency CHAR(3) NOT NULL DEFAULT 'XOF',
    kyc_status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (kyc_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un seul wallet par vendeur (Mali / XOF). Le solde n'est jamais ecrit par le client.
CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES sellers(id),
    country CHAR(2) NOT NULL DEFAULT 'ML',
    currency CHAR(3) NOT NULL DEFAULT 'XOF',
    available_xof BIGINT NOT NULL DEFAULT 0 CHECK (available_xof >= 0),
    held_xof BIGINT NOT NULL DEFAULT 0 CHECK (held_xof >= 0),
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (seller_id, country, currency)
);

-- Journal immuable : toute variation de solde laisse une ligne. Pas d'UPDATE/DELETE.
CREATE TABLE IF NOT EXISTS ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES wallets(id),
    delta_available_xof BIGINT NOT NULL DEFAULT 0,
    delta_held_xof BIGINT NOT NULL DEFAULT 0,
    reason TEXT NOT NULL CHECK (reason IN (
        'escrow_release',      -- fonds sequestre liberes au vendeur
        'withdrawal_hold',     -- retrait demande : available -> held
        'withdrawal_paid',     -- payout confirme : held -> sortie
        'withdrawal_release',  -- payout echoue : held -> available
        'refund',
        'adjustment'
    )),
    ref_type TEXT,
    ref_id UUID,
    idempotency_key TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (delta_available_xof <> 0 OR delta_held_xof <> 0)
);

CREATE INDEX IF NOT EXISTS idx_ledger_wallet_created
    ON ledger_entries (wallet_id, created_at DESC);

CREATE TABLE IF NOT EXISTS withdrawals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES sellers(id),
    amount_xof BIGINT NOT NULL CHECK (amount_xof > 0),
    fee_xof BIGINT NOT NULL DEFAULT 0 CHECK (fee_xof >= 0),
    method TEXT NOT NULL,                       -- mobi_cash_ml | moov_ml | orange_ml
    msisdn TEXT NOT NULL,                       -- 8 chiffres locaux
    status TEXT NOT NULL DEFAULT 'awaiting_otp' CHECK (status IN (
        'awaiting_otp',  -- cree, OTP envoye, aucun mouvement de solde
        'held',          -- OTP valide, fonds bloques, appel SasPay pas encore abouti
        'submitted',     -- payout accepte par SasPay, en attente de confirmation
        'paid',          -- confirme par webhook + verify
        'failed',        -- echoue definitivement, fonds rendus
        'cancelled'
    )),
    otp_hash TEXT,
    otp_expires_at TIMESTAMPTZ,
    otp_attempts INT NOT NULL DEFAULT 0,
    request_ip TEXT,
    saspay_payout_id TEXT UNIQUE,
    saspay_reference TEXT,
    failure_code TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_withdrawals_seller_created
    ON withdrawals (seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status
    ON withdrawals (status);

-- Anti-rejeu des webhooks : une signature = un evenement, une seule fois.
CREATE TABLE IF NOT EXISTS saspay_webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    signature TEXT NOT NULL UNIQUE,
    event TEXT NOT NULL,
    payload JSONB NOT NULL,
    processed_at TIMESTAMPTZ,
    received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
