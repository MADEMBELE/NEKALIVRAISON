//! Client SasPay — perimetre Mali uniquement (ML / XOF).
//!
//! Documentation de reference : https://docs.saspay.me
//! - Live      : https://api.saspay.me/api/v1
//! - Sandbox   : https://sandbox-api.saspay.me/api/v1
//! - Payout    : POST /payouts/initialize/  (IP serveur whitelistee obligatoire)
//! - Verification: GET /payouts/{id}/verify/
//! - Webhook   : HMAC-SHA256 hex de "{timestamp}.{corps brut}"

use std::time::Duration;

use chrono::Utc;
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::Sha256;
use uuid::Uuid;

use crate::{config::Config, error::ApiError};

type HmacSha256 = Hmac<Sha256>;

#[derive(Clone)]
pub struct SaspayClient {
    http: reqwest::Client,
    base_url: String,
    payout_key: String,
    webhook_secret: String,
    dev_mode: bool,
}

#[derive(Debug, Serialize)]
pub struct PayoutCustomer {
    pub first_name: String,
    pub last_name: String,
    pub phone: String,
}

#[derive(Debug, Serialize)]
pub struct PayoutRecipient {
    pub msisdn: String,
}

#[derive(Debug, Serialize)]
pub struct PayoutRequest {
    pub amount: String,
    pub currency: String,
    pub country: String,
    pub description: String,
    pub method: String,
    pub customer: PayoutCustomer,
    pub recipient: PayoutRecipient,
    pub metadata: Value,
    pub fee_charge_mode: String,
}

#[derive(Debug, Clone)]
#[allow(dead_code)]
pub struct PayoutInit {
    pub id: String,
    pub status: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[allow(dead_code)]
pub struct PayoutState {
    #[serde(default)]
    pub id: Option<String>,
    #[serde(default)]
    pub status: Option<String>,
    #[serde(default)]
    pub reference: Option<String>,
    #[serde(default)]
    pub requested_amount: Option<String>,
    #[serde(default)]
    pub net_amount: Option<String>,
}

impl PayoutState {
    /// `SUCCESS` | `FAILED` | `PENDING` normalise en majuscules.
    pub fn normalized_status(&self) -> &str {
        match self.status.as_deref().unwrap_or("PENDING").to_ascii_uppercase().as_str() {
            "SUCCESS" => "SUCCESS",
            "FAILED" => "FAILED",
            "CANCELLED" => "FAILED",
            _ => "PENDING",
        }
    }
}

impl SaspayClient {
    pub fn new(config: &Config) -> Self {
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(20))
            .build()
            .unwrap_or_else(|_| reqwest::Client::new());

        Self {
            http,
            base_url: config.saspay_base_url.trim_end_matches('/').to_string(),
            payout_key: config.saspay_payout_key.clone(),
            webhook_secret: config.saspay_webhook_secret.clone(),
            dev_mode: config.saspay_dev_mode,
        }
    }

    pub fn dev_mode(&self) -> bool {
        self.dev_mode
    }

    pub async fn initialize_payout(
        &self,
        request: &PayoutRequest,
        idempotency_key: &str,
    ) -> Result<PayoutInit, ApiError> {
        if self.dev_mode {
            return Ok(PayoutInit {
                id: format!("dev-{}", Uuid::new_v4()),
                status: Some("PENDING".to_string()),
            });
        }

        if self.payout_key.is_empty() {
            return Err(ApiError::service_unavailable(
                "Cle payout SasPay non configuree (SASPAY_PAYOUT_KEY)",
            ));
        }

        let url = format!("{}/payouts/initialize/", self.base_url);
        let response = self
            .http
            .post(url)
            .bearer_auth(&self.payout_key)
            .header("Idempotency-Key", idempotency_key)
            .json(request)
            .send()
            .await
            .map_err(|error| {
                // Un timeout n'est PAS une preuve d'echec : la cle d'idempotence permet de rejouer.
                ApiError::bad_gateway(format!(
                    "SasPay injoignable ({error}). Reessayez : la meme cle d'idempotence evite un double virement."
                ))
            })?;

        let status = response.status();
        let body: Value = response.json().await.unwrap_or_else(|_| json!({}));

        if !status.is_success() {
            let (code, message) = extract_error(&body);
            let mut error = ApiError::bad_gateway(format!(
                "SasPay a refuse le payout ({}): {}",
                status.as_u16(),
                message
            ));
            if let Some(code) = code {
                error = error.with_code(code);
            }
            return Err(error);
        }

        let data = unwrap_data(body);
        let id = data
            .get("id")
            .and_then(Value::as_str)
            .ok_or_else(|| ApiError::bad_gateway("Reponse SasPay incomplete : id de payout absent"))?
            .to_string();

        Ok(PayoutInit {
            id,
            status: data
                .get("status")
                .and_then(Value::as_str)
                .map(str::to_string),
        })
    }

    pub async fn verify_payout(&self, payout_id: &str) -> Result<PayoutState, ApiError> {
        if self.dev_mode {
            return Ok(PayoutState {
                id: Some(payout_id.to_string()),
                status: Some("SUCCESS".to_string()),
                reference: Some(format!("DEV-{payout_id}")),
                requested_amount: None,
                net_amount: None,
            });
        }

        if self.payout_key.is_empty() {
            return Err(ApiError::service_unavailable(
                "Cle payout SasPay non configuree (SASPAY_PAYOUT_KEY)",
            ));
        }

        let url = format!("{}/payouts/{}/verify/", self.base_url, payout_id);
        let response = self
            .http
            .get(url)
            .bearer_auth(&self.payout_key)
            .send()
            .await
            .map_err(|error| ApiError::bad_gateway(format!("SasPay injoignable ({error})")))?;

        let status = response.status();
        let body: Value = response.json().await.unwrap_or_else(|_| json!({}));

        if !status.is_success() {
            let (code, message) = extract_error(&body);
            let mut error = ApiError::bad_gateway(format!(
                "Verification payout SasPay impossible ({}): {}",
                status.as_u16(),
                message
            ));
            if let Some(code) = code {
                error = error.with_code(code);
            }
            return Err(error);
        }

        let data = unwrap_data(body);
        Ok(serde_json::from_value(data).unwrap_or(PayoutState {
            id: Some(payout_id.to_string()),
            status: Some("PENDING".to_string()),
            reference: None,
            requested_amount: None,
            net_amount: None,
        }))
    }

    /// Verifie `X-Webhook-Signature` (HMAC-SHA256 hex de `{ts}.{raw}`)
    /// et `X-Webhook-Timestamp` (tolerance 5 minutes).
    pub fn verify_webhook(&self, raw_body: &[u8], signature: &str, timestamp: &str) -> bool {
        if self.webhook_secret.is_empty() || signature.is_empty() || timestamp.is_empty() {
            return false;
        }

        let Ok(ts) = timestamp.parse::<i64>() else {
            return false;
        };
        if (Utc::now().timestamp() - ts).abs() > 300 {
            return false;
        }

        let Ok(signature_bytes) = hex::decode(signature.trim()) else {
            return false;
        };

        let mut mac = HmacSha256::new_from_slice(self.webhook_secret.as_bytes())
            .expect("HMAC cle quelconque");
        mac.update(timestamp.as_bytes());
        mac.update(b".");
        mac.update(raw_body);
        mac.verify_slice(&signature_bytes).is_ok()
    }
}

fn unwrap_data(body: Value) -> Value {
    if body.get("success").and_then(Value::as_bool) == Some(false) {
        return body;
    }
    match body.get("data") {
        Some(data) if !data.is_null() => data.clone(),
        _ => body,
    }
}

fn extract_error(body: &Value) -> (Option<String>, String) {
    match body.get("error") {
        Some(Value::Object(map)) => {
            let code = map.get("code").and_then(Value::as_str).map(str::to_string);
            let message = map
                .get("message")
                .and_then(Value::as_str)
                .map(str::to_string)
                .unwrap_or_else(|| serde_json::to_string(map).unwrap_or_default());
            (code, message)
        }
        Some(Value::String(message)) => (None, message.clone()),
        _ => {
            let code = body.get("code").and_then(Value::as_str).map(str::to_string);
            let message = body
                .get("message")
                .and_then(Value::as_str)
                .unwrap_or("Erreur SasPay")
                .to_string();
            (code, message)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_client(secret: &str) -> SaspayClient {
        SaspayClient {
            http: reqwest::Client::new(),
            base_url: "https://sandbox-api.saspay.me/api/v1".to_string(),
            payout_key: "sk_test_x".to_string(),
            webhook_secret: secret.to_string(),
            dev_mode: false,
        }
    }

    fn signed(secret: &str, timestamp: i64, body: &str) -> String {
        let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).unwrap();
        mac.update(timestamp.to_string().as_bytes());
        mac.update(b".");
        mac.update(body.as_bytes());
        hex::encode(mac.finalize().into_bytes())
    }

    #[test]
    fn webhook_signature_acceptee() {
        let client = test_client("whsec_test");
        let body = br#"{"event":"transaction.success","data":{"id":"abc"}}"#;
        let ts = Utc::now().timestamp();
        let signature = signed("whsec_test", ts, std::str::from_utf8(body).unwrap());

        assert!(client.verify_webhook(body, &signature, &ts.to_string()));
    }

    #[test]
    fn webhook_corps_altere_rejete() {
        let client = test_client("whsec_test");
        let ts = Utc::now().timestamp();
        let signature = signed("whsec_test", ts, r#"{"data":{"id":"abc"}}"#);

        assert!(!client.verify_webhook(br#"{"data":{"id":"xyz"}}"#, &signature, &ts.to_string()));
    }

    #[test]
    fn webhook_horodatage_expire_rejete() {
        let client = test_client("whsec_test");
        let body = br#"{"event":"transaction.success"}"#;
        let old = Utc::now().timestamp() - 600;
        let signature = signed("whsec_test", old, std::str::from_utf8(body).unwrap());

        assert!(!client.verify_webhook(body, &signature, &old.to_string()));
    }

    #[test]
    fn webhook_secret_vide_rejete() {
        let client = test_client("");
        let ts = Utc::now().timestamp();
        let signature = signed("", ts, "{}");

        assert!(!client.verify_webhook(b"{}", &signature, &ts.to_string()));
    }
}
