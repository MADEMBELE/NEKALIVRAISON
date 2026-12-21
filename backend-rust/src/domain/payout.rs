use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

pub const COUNTRY: &str = "ML";
pub const CURRENCY: &str = "XOF";

/// Reseaux Mobile Money maliens acceptes pour un retrait.
pub const MALI_METHODS: [&str; 3] = ["mobi_cash_ml", "moov_ml", "orange_ml"];

pub const MIN_WITHDRAWAL_XOF: i64 = 500;
pub const MAX_WITHDRAWAL_XOF: i64 = 200_000;
pub const DAILY_WITHDRAWAL_LIMIT_XOF: i64 = 1_000_000;

#[derive(Debug, Deserialize)]
pub struct RegisterSellerRequest {
    pub full_name: String,
    pub phone: String,
    pub pin: String,
}

#[derive(Debug, Deserialize)]
pub struct LoginSellerRequest {
    pub phone: String,
    pub pin: String,
}

#[derive(Debug, Serialize)]
pub struct AuthResponse {
    pub token: String,
    pub seller_id: Uuid,
    pub expires_at: i64,
}

#[derive(Debug, Serialize)]
pub struct WalletView {
    pub seller_id: Uuid,
    pub country: &'static str,
    pub currency: &'static str,
    pub available_xof: i64,
    pub held_xof: i64,
}

#[derive(Debug, Deserialize)]
pub struct CreateWithdrawalRequest {
    pub amount_xof: i64,
    pub method: String,
    pub msisdn: String,
}

#[derive(Debug, Serialize)]
pub struct CreateWithdrawalResponse {
    pub withdrawal_id: Uuid,
    pub status: String,
    pub amount_xof: i64,
    pub fee_xof: i64,
    pub net_xof: i64,
    pub method: String,
    pub msisdn: String,
    pub otp_expires_at: DateTime<Utc>,
    /// Uniquement en mode demonstration (SASPAY_DEV_MODE=true). Jamais en production.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dev_otp: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ConfirmWithdrawalRequest {
    pub otp: String,
}

#[derive(Debug, Serialize)]
pub struct WithdrawalView {
    pub id: Uuid,
    pub amount_xof: i64,
    pub fee_xof: i64,
    pub method: String,
    pub msisdn: String,
    pub status: String,
    pub saspay_payout_id: Option<String>,
    pub saspay_reference: Option<String>,
    pub failure_code: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}
