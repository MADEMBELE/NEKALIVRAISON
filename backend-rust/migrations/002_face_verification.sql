-- Challenges anti-rejeu et journal de verification faciale
CREATE TABLE IF NOT EXISTS face_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    courier_id UUID NOT NULL REFERENCES couriers(id) ON DELETE CASCADE,
    nonce TEXT NOT NULL UNIQUE,
    signature TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS face_verification_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    courier_id UUID NOT NULL REFERENCES couriers(id) ON DELETE CASCADE,
    challenge_id UUID NOT NULL REFERENCES face_challenges(id) ON DELETE CASCADE,
    decision TEXT NOT NULL,
    score DOUBLE PRECISION NOT NULL,
    reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
    stubbed BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_face_events_courier ON face_verification_events(courier_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_face_challenges_expiry ON face_challenges(expires_at);
