use anyhow::{anyhow, Result};

#[derive(Clone, Debug)]
pub struct Config {
    pub database_url: String,
    pub challenge_secret: String,
    /// Secret dedie aux jetons de session vendeur (fallback : challenge_secret).
    pub seller_token_secret: String,
    pub challenge_ttl_seconds: i64,
    pub face_match_threshold: f64,
    pub bind_addr: String,
    /// SasPay : Mali uniquement (ML / XOF).
    pub saspay_base_url: String,
    pub saspay_payout_key: String,
    pub saspay_webhook_secret: String,
    /// ADD_ON (frais a la charge de l'emetteur) ou DEDUCTED (deduits du montant).
    pub saspay_fee_charge_mode: String,
    /// Mode demonstration : aucun appel reel a SasPay, OTP renvoye dans la reponse.
    /// Doit rester FALSE en production.
    pub saspay_dev_mode: bool,
}

impl Config {
    pub fn from_env() -> Result<Self> {
        let database_url =
            std::env::var("DATABASE_URL").map_err(|_| anyhow!("DATABASE_URL est requis"))?;

        let challenge_secret = std::env::var("CHALLENGE_SECRET")
            .or_else(|_| std::env::var("JWT_SECRET"))
            .unwrap_or_else(|_| "dev-secret-change-me".to_string());

        let seller_token_secret = std::env::var("SELLER_TOKEN_SECRET")
            .unwrap_or_else(|_| challenge_secret.clone());

        let challenge_ttl_seconds = std::env::var("CHALLENGE_TTL_SECONDS")
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(120);

        let face_match_threshold = std::env::var("FACE_MATCH_THRESHOLD")
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(0.45);

        let bind_addr = std::env::var("BIND_ADDR")
            .unwrap_or_else(|_| "0.0.0.0:8080".to_string());

        let saspay_dev_mode = std::env::var("SASPAY_DEV_MODE")
            .map(|value| value.eq_ignore_ascii_case("true") || value == "1")
            .unwrap_or(false);

        let saspay_base_url = std::env::var("SASPAY_API_BASE_URL")
            .unwrap_or_else(|_| "https://sandbox-api.saspay.me/api/v1".to_string());

        let saspay_payout_key = std::env::var("SASPAY_PAYOUT_KEY").unwrap_or_default();
        let saspay_webhook_secret =
            std::env::var("SASPAY_WEBHOOK_SECRET").unwrap_or_default();

        let saspay_fee_charge_mode = match std::env::var("SASPAY_FEE_CHARGE_MODE")
            .unwrap_or_else(|_| "DEDUCTED".to_string())
            .to_ascii_uppercase()
            .as_str()
        {
            "ADD_ON" => "ADD_ON".to_string(),
            _ => "DEDUCTED".to_string(),
        };

        Ok(Self {
            database_url,
            challenge_secret,
            seller_token_secret,
            challenge_ttl_seconds,
            face_match_threshold,
            bind_addr,
            saspay_base_url,
            saspay_payout_key,
            saspay_webhook_secret,
            saspay_fee_charge_mode,
            saspay_dev_mode,
        })
    }

    /// Une configuration payout est exploitable si le mode demo est actif ou si
    /// la cle payout et le secret webhook sont renseignes.
    pub fn payout_ready(&self) -> bool {
        self.saspay_dev_mode
            || (!self.saspay_payout_key.is_empty() && !self.saspay_webhook_secret.is_empty())
    }
}
