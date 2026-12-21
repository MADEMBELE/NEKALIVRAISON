use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use chrono::{Duration, Utc};
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use uuid::Uuid;

use crate::error::ApiError;

type HmacSha256 = Hmac<Sha256>;

#[derive(Debug, Serialize, Deserialize)]
struct Claims {
    sub: Uuid,
    exp: i64,
}

/// Jeton opaque signe HMAC-SHA256 : `v1.<payload_b64url>.<signature_hex>`.
/// Pas de JWT bibliotheque : meme primitive que le challenge facial existant.
pub fn issue(secret: &str, seller_id: Uuid, ttl_seconds: i64) -> (String, i64) {
    let exp = (Utc::now() + Duration::seconds(ttl_seconds)).timestamp();
    let claims = Claims {
        sub: seller_id,
        exp,
    };
    let payload = URL_SAFE_NO_PAD.encode(serde_json::to_vec(&claims).expect("claims serialisables"));

    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).expect("HMAC cle quelconque");
    mac.update(format!("v1.{payload}").as_bytes());
    let signature = hex::encode(mac.finalize().into_bytes());

    (format!("v1.{payload}.{signature}"), exp)
}

pub fn verify(secret: &str, token: &str) -> Result<Uuid, ApiError> {
    let mut parts = token.split('.');
    let (Some("v1"), Some(payload), Some(signature), None) =
        (parts.next(), parts.next(), parts.next(), parts.next())
    else {
        return Err(ApiError::unauthorized("Jeton invalide"));
    };

    let Ok(signature_bytes) = hex::decode(signature) else {
        return Err(ApiError::unauthorized("Jeton invalide"));
    };

    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).expect("HMAC cle quelconque");
    mac.update(format!("v1.{payload}").as_bytes());
    if mac.verify_slice(&signature_bytes).is_err() {
        return Err(ApiError::unauthorized("Jeton invalide"));
    }

    let Ok(raw) = URL_SAFE_NO_PAD.decode(payload) else {
        return Err(ApiError::unauthorized("Jeton invalide"));
    };
    let Ok(claims) = serde_json::from_slice::<Claims>(&raw) else {
        return Err(ApiError::unauthorized("Jeton invalide"));
    };

    if claims.exp <= Utc::now().timestamp() {
        return Err(ApiError::unauthorized("Session expiree, reconnectez-vous"));
    }

    Ok(claims.sub)
}

/// Comparaison en temps constant (evite les fuites par timing).
pub fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    a.iter().zip(b.iter()).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn jeton_valide_roundtrip() {
        let id = Uuid::new_v4();
        let (token, _) = issue("secret-test", id, 3600);
        assert_eq!(verify("secret-test", &token).unwrap(), id);
    }

    #[test]
    fn jeton_avec_mauvais_secret_rejete() {
        let (token, _) = issue("secret-test", Uuid::new_v4(), 3600);
        assert!(verify("autre-secret", &token).is_err());
    }

    #[test]
    fn jeton_expire_rejete() {
        let (token, _) = issue("secret-test", Uuid::new_v4(), -10);
        assert!(verify("secret-test", &token).is_err());
    }

    #[test]
    fn jeton_altere_rejete() {
        let (token, _) = issue("secret-test", Uuid::new_v4(), 3600);
        let mut altere = token.clone();
        altere.push('a');
        assert!(verify("secret-test", &altere).is_err());
    }
}
