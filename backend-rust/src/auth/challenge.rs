use chrono::{Duration, Utc};
use hmac::{Hmac, Mac};
use sha2::Sha256;
use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    config::Config,
    domain::face::ChallengeResponse,
    error::ApiError,
};

type HmacSha256 = Hmac<Sha256>;

pub fn sign(nonce: &str, secret: &str) -> String {
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
        .expect("HMAC accepte une cle de toute taille");
    mac.update(nonce.as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

pub fn verify_signature(nonce: &str, signature: &str, secret: &str) -> bool {
    let Ok(expected) = hex::decode(signature) else {
        return false;
    };

    let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
        .expect("HMAC accepte une cle de toute taille");
    mac.update(nonce.as_bytes());
    mac.verify_slice(&expected).is_ok()
}

pub async fn create(
    db: &PgPool,
    config: &Config,
    courier_id: Uuid,
) -> Result<ChallengeResponse, ApiError> {
    let challenge_id = Uuid::new_v4();
    // Skeleton : remplacer par un generateur CSPRNG dedie en production.
    let nonce = format!("{}-{}", Uuid::new_v4(), Uuid::new_v4());
    let signature = sign(&nonce, &config.challenge_secret);
    let expires_at = Utc::now() + Duration::seconds(config.challenge_ttl_seconds);

    sqlx::query(
        "INSERT INTO face_challenges (id, courier_id, nonce, signature, expires_at)
         VALUES ($1, $2, $3, $4, $5)",
    )
    .bind(challenge_id)
    .bind(courier_id)
    .bind(&nonce)
    .bind(&signature)
    .bind(expires_at)
    .execute(db)
    .await?;

    Ok(ChallengeResponse {
        challenge_id,
        nonce,
        signature,
        expires_at,
    })
}

pub async fn consume(
    db: &PgPool,
    config: &Config,
    challenge_id: Uuid,
    nonce: &str,
    signature: &str,
) -> Result<(), ApiError> {
    if !verify_signature(nonce, signature, &config.challenge_secret) {
        return Err(ApiError::unauthorized("Signature du challenge invalide"));
    }

    let result = sqlx::query(
        "UPDATE face_challenges
         SET used_at = now()
         WHERE id = $1
           AND nonce = $2
           AND used_at IS NULL
           AND expires_at > now()",
    )
    .bind(challenge_id)
    .bind(nonce)
    .execute(db)
    .await?;

    if result.rows_affected() == 0 {
        return Err(ApiError::bad_request(
            "Challenge invalide, expire ou deja utilise",
        ));
    }

    Ok(())
}
