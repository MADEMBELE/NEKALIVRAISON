-- NEKALIVRAISON : socle backend
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS couriers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    payout_number TEXT NOT NULL,
    face_embedding BYTEA,
    face_model_version TEXT,
    face_enrolled_at TIMESTAMPTZ,
    face_status TEXT NOT NULL DEFAULT 'NOT_ENROLLED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_couriers_face_status ON couriers(face_status);
