//! Regles metier des retraits Mobile Money Mali.
//!
//! Invariants :
//! - le solde disponible ne peut jamais devenir negatif ;
//! - un retrait bloque (`held`) avant tout appel a SasPay ;
//! - toute variation de solde produit une ligne de `ledger_entries` ;
//! - une seule transition terminale possible par retrait (`paid` ou `failed`).

use chrono::{Duration, Utc};
use hmac::{Hmac, Mac};
use serde_json::json;
use sha2::Sha256;
use sqlx::PgPool;
use uuid::Uuid;

use crate::{
    auth::token::constant_time_eq,
    domain::payout::*,
    error::ApiError,
    saspay::{PayoutCustomer, PayoutRecipient, PayoutRequest, PayoutState, SaspayClient},
};

type HmacSha256 = Hmac<Sha256>;

/// Codes SasPay qui traduisent un refus definitif : on rend les fonds au vendeur.
/// Les autres (timeout, 5xx, `ip_not_whitelisted`, `payout_not_enabled`) laissent
/// le retrait en `held` : il faut corriger la configuration puis reessayer.
const FINAL_FAILURE_CODES: [&str; 8] = [
    "insufficient_balance",
    "invalid_customer",
    "invalid_method",
    "invalid_country",
    "currency_country_mismatch",
    "no_route_available",
    "wallet_frozen",
    "validation_error",
];

const OTP_TTL_SECONDS: i64 = 300;
const OTP_MAX_ATTEMPTS: i32 = 5;

pub struct ConfirmedWithdrawal {
    pub status: String,
    pub saspay_payout_id: Option<String>,
    pub saspay_reference: Option<String>,
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/// Accepte `76123456`, `22376123456`, `+223 76 12 34 56`.
/// Retourne toujours les 8 chiffres locaux attendus par `recipient.msisdn`.
pub fn normalize_mali_phone(input: &str) -> Option<String> {
    let digits: String = input.chars().filter(|c| c.is_ascii_digit()).collect();
    let local = match digits.len() {
        8 => digits,
        11 if digits.starts_with("223") => digits[3..].to_string(),
        _ => return None,
    };
    let first = local.as_bytes()[0];
    if matches!(first, b'6' | b'7' | b'8' | b'9') {
        Some(local)
    } else {
        None
    }
}

pub fn international_phone(local: &str) -> String {
    format!("+223{local}")
}

fn hash_pin(secret: &str, phone: &str, pin: &str) -> String {
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).expect("HMAC cle quelconque");
    mac.update(b"neka:pin:");
    mac.update(phone.as_bytes());
    mac.update(b":");
    mac.update(pin.as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

fn hash_otp(secret: &str, withdrawal_id: Uuid, otp: &str) -> String {
    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).expect("HMAC cle quelconque");
    mac.update(b"neka:otp:");
    mac.update(withdrawal_id.as_bytes());
    mac.update(b":");
    mac.update(otp.as_bytes());
    hex::encode(mac.finalize().into_bytes())
}

/// OTP a 6 chiffres issu du CSPRNG de `uuid` (getrandom).
pub fn generate_otp() -> String {
    let value = Uuid::new_v4().as_u128() % 1_000_000;
    format!("{value:06}")
}

fn is_final_failure(error: &ApiError) -> bool {
    error
        .code_as_deref()
        .map(|code| FINAL_FAILURE_CODES.contains(&code))
        .unwrap_or(false)
}

// ---------------------------------------------------------------------------
// Comptes vendeurs
// ---------------------------------------------------------------------------

pub async fn register_seller(
    db: &PgPool,
    secret: &str,
    request: RegisterSellerRequest,
) -> Result<Uuid, ApiError> {
    let full_name = request.full_name.trim();
    if full_name.chars().count() < 2 || full_name.chars().count() > 120 {
        return Err(ApiError::bad_request("Nom complet invalide"));
    }

    let phone = normalize_mali_phone(&request.phone).ok_or_else(|| {
        ApiError::bad_request("Numero malien invalide : 8 chiffres, ex. 76123456")
    })?;

    if request.pin.len() < 4
        || request.pin.len() > 6
        || !request.pin.chars().all(|c| c.is_ascii_digit())
    {
        return Err(ApiError::bad_request(
            "Le code PIN doit contenir 4 a 6 chiffres",
        ));
    }

    let seller_id = Uuid::new_v4();
    let pin_hash = hash_pin(secret, &phone, &request.pin);

    let mut tx = db.begin().await?;

    let inserted = sqlx::query(
        "INSERT INTO sellers (id, phone, full_name, pin_hash)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (phone) DO NOTHING",
    )
    .bind(seller_id)
    .bind(&phone)
    .bind(full_name)
    .bind(&pin_hash)
    .execute(&mut *tx)
    .await?;

    if inserted.rows_affected() == 0 {
        return Err(ApiError::conflict("Ce numero est deja enregistre"));
    }

    sqlx::query("INSERT INTO wallets (seller_id) VALUES ($1)")
        .bind(seller_id)
        .execute(&mut *tx)
        .await?;

    tx.commit().await?;
    Ok(seller_id)
}

pub async fn login_seller(
    db: &PgPool,
    secret: &str,
    request: LoginSellerRequest,
) -> Result<Uuid, ApiError> {
    let phone = normalize_mali_phone(&request.phone)
        .ok_or_else(|| ApiError::unauthorized("Numero ou code incorrect"))?;

    let row: Option<(Uuid, String, bool)> =
        sqlx::query_as("SELECT id, pin_hash, is_active FROM sellers WHERE phone = $1")
            .bind(&phone)
            .fetch_optional(db)
            .await?;

    let (seller_id, stored_hash, is_active) =
        row.ok_or_else(|| ApiError::unauthorized("Numero ou code incorrect"))?;

    if !is_active {
        return Err(ApiError::unauthorized("Compte desactive"));
    }

    let candidate = hash_pin(secret, &phone, &request.pin);
    if !constant_time_eq(candidate.as_bytes(), stored_hash.as_bytes()) {
        return Err(ApiError::unauthorized("Numero ou code incorrect"));
    }

    Ok(seller_id)
}

pub async fn wallet_view(db: &PgPool, seller_id: Uuid) -> Result<WalletView, ApiError> {
    let row: Option<(i64, i64)> = sqlx::query_as(
        "SELECT available_xof, held_xof FROM wallets
         WHERE seller_id = $1 AND country = $2 AND currency = $3",
    )
    .bind(seller_id)
    .bind(COUNTRY)
    .bind(CURRENCY)
    .fetch_optional(db)
    .await?;

    let (available_xof, held_xof) =
        row.ok_or_else(|| ApiError::not_found("Portefeuille introuvable"))?;

    Ok(WalletView {
        seller_id,
        country: COUNTRY,
        currency: CURRENCY,
        available_xof,
        held_xof,
    })
}

// ---------------------------------------------------------------------------
// Creation d'un retrait (blocage des fonds)
// ---------------------------------------------------------------------------

pub async fn create_withdrawal(
    db: &PgPool,
    secret: &str,
    seller_id: Uuid,
    request: CreateWithdrawalRequest,
    request_ip: Option<String>,
) -> Result<(CreateWithdrawalResponse, String), ApiError> {
    if request.amount_xof < MIN_WITHDRAWAL_XOF || request.amount_xof > MAX_WITHDRAWAL_XOF {
        return Err(ApiError::unprocessable(format!(
            "Montant hors limites : {MIN_WITHDRAWAL_XOF} a {MAX_WITHDRAWAL_XOF} FCFA par retrait"
        )));
    }

    let method = request.method.trim().to_ascii_lowercase();
    if !MALI_METHODS.contains(&method.as_str()) {
        return Err(ApiError::unprocessable(
            "Reseau invalide : utilisez mobi_cash_ml, moov_ml ou orange_ml",
        ));
    }

    let msisdn = normalize_mali_phone(&request.msisdn).ok_or_else(|| {
        ApiError::bad_request("Numero beneficiaire invalide : 8 chiffres, ex. 76123456")
    })?;

    let withdrawal_id = Uuid::new_v4();
    let otp = generate_otp();
    let otp_hash = hash_otp(secret, withdrawal_id, &otp);
    let otp_expires_at = Utc::now() + Duration::seconds(OTP_TTL_SECONDS);

    let mut tx = db.begin().await?;

    // Plafond journalier : tout ce qui n'est pas echoue compte.
    let already_today: i64 = sqlx::query_scalar(
        "SELECT COALESCE(SUM(amount_xof), 0)::BIGINT FROM withdrawals
         WHERE seller_id = $1
           AND created_at >= date_trunc('day', now())
           AND status IN ('awaiting_otp', 'held', 'submitted', 'paid')",
    )
    .bind(seller_id)
    .fetch_one(&mut *tx)
    .await?;

    if already_today + request.amount_xof > DAILY_WITHDRAWAL_LIMIT_XOF {
        return Err(ApiError::unprocessable(format!(
            "Plafond journalier depasse ({} FCFA)",
            DAILY_WITHDRAWAL_LIMIT_XOF
        )));
    }

    // Verrou pessimiste : deux requetes concurrentes ne peuvent pas depenser le meme solde.
    let wallet: Option<(Uuid, i64)> = sqlx::query_as(
        "SELECT id, available_xof FROM wallets
         WHERE seller_id = $1 AND country = $2 AND currency = $3
         FOR UPDATE",
    )
    .bind(seller_id)
    .bind(COUNTRY)
    .bind(CURRENCY)
    .fetch_optional(&mut *tx)
    .await?;

    let (wallet_id, available_xof) =
        wallet.ok_or_else(|| ApiError::not_found("Portefeuille introuvable"))?;

    if available_xof < request.amount_xof {
        return Err(ApiError::unprocessable("Solde disponible insuffisant"));
    }

    sqlx::query(
        "UPDATE wallets
         SET available_xof = available_xof - $2,
             held_xof = held_xof + $2,
             version = version + 1,
             updated_at = now()
         WHERE id = $1",
    )
    .bind(wallet_id)
    .bind(request.amount_xof)
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO ledger_entries
            (wallet_id, delta_available_xof, delta_held_xof, reason, ref_type, ref_id, idempotency_key)
         VALUES ($1, $2, $3, 'withdrawal_hold', 'withdrawal', $4, $5)",
    )
    .bind(wallet_id)
    .bind(-request.amount_xof)
    .bind(request.amount_xof)
    .bind(withdrawal_id)
    .bind(format!("wdr:{withdrawal_id}:hold"))
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO withdrawals
            (id, seller_id, amount_xof, method, msisdn, status, otp_hash, otp_expires_at, request_ip)
         VALUES ($1, $2, $3, $4, $5, 'awaiting_otp', $6, $7, $8)",
    )
    .bind(withdrawal_id)
    .bind(seller_id)
    .bind(request.amount_xof)
    .bind(&method)
    .bind(&msisdn)
    .bind(&otp_hash)
    .bind(otp_expires_at)
    .bind(request_ip)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;

    let response = CreateWithdrawalResponse {
        withdrawal_id,
        status: "awaiting_otp".to_string(),
        amount_xof: request.amount_xof,
        fee_xof: 0,
        net_xof: request.amount_xof,
        method,
        msisdn,
        otp_expires_at,
        dev_otp: None,
    };

    Ok((response, otp))
}

// ---------------------------------------------------------------------------
// Confirmation OTP + envoi du payout
// ---------------------------------------------------------------------------

struct WithdrawalRow {
    status: String,
    otp_hash: Option<String>,
    otp_expires_at: Option<chrono::DateTime<Utc>>,
    otp_attempts: i32,
    amount_xof: i64,
    method: String,
    msisdn: String,
    saspay_payout_id: Option<String>,
}

pub async fn confirm_withdrawal(
    db: &PgPool,
    saspay: &SaspayClient,
    secret: &str,
    seller_id: Uuid,
    withdrawal_id: Uuid,
    otp: &str,
    seller_name: &str,
    fee_charge_mode: &str,
) -> Result<ConfirmedWithdrawal, ApiError> {
    let (customer_first_name, customer_last_name) = split_name(seller_name);
    let mut tx = db.begin().await?;

    let row: Option<(String, Option<String>, Option<chrono::DateTime<Utc>>, i32, i64, String, String, Option<String>)> =
        sqlx::query_as(
            "SELECT status, otp_hash, otp_expires_at, otp_attempts, amount_xof,
                    method, msisdn, saspay_payout_id
             FROM withdrawals
             WHERE id = $1 AND seller_id = $2
             FOR UPDATE",
        )
        .bind(withdrawal_id)
        .bind(seller_id)
        .fetch_optional(&mut *tx)
        .await?;

    let Some((status, otp_hash, otp_expires_at, otp_attempts, amount_xof, method, msisdn, payout_id)) = row
    else {
        return Err(ApiError::not_found("Retrait introuvable"));
    };

    let current = WithdrawalRow {
        status,
        otp_hash,
        otp_expires_at,
        otp_attempts,
        amount_xof,
        method,
        msisdn,
        saspay_payout_id: payout_id,
    };

    match current.status.as_str() {
        "paid" => {
            tx.commit().await?;
            return Ok(ConfirmedWithdrawal {
                status: "paid".to_string(),
                saspay_payout_id: current.saspay_payout_id,
                saspay_reference: None,
            });
        }
        "failed" | "cancelled" => {
            return Err(ApiError::conflict("Ce retrait est deja termine"));
        }
        "submitted" => {
            tx.commit().await?;
            return Ok(ConfirmedWithdrawal {
                status: "submitted".to_string(),
                saspay_payout_id: current.saspay_payout_id,
                saspay_reference: None,
            });
        }
        "held" => {
            // OTP deja valide lors d'une tentative precedente (timeout SasPay, par exemple).
        }
        "awaiting_otp" => {
            if current.otp_attempts >= OTP_MAX_ATTEMPTS {
                return Err(ApiError::too_many_requests(
                    "Trop de tentatives OTP : demandez un nouveau retrait",
                ));
            }

            let expires_at = current
                .otp_expires_at
                .ok_or_else(|| ApiError::unprocessable("OTP absent"))?;
            if expires_at <= Utc::now() {
                return Err(ApiError::unprocessable("OTP expire, recommencez le retrait"));
            }

            let expected = current.otp_hash.clone().unwrap_or_default();
            let candidate = hash_otp(secret, withdrawal_id, otp.trim());
            if !constant_time_eq(candidate.as_bytes(), expected.as_bytes()) {
                sqlx::query(
                    "UPDATE withdrawals
                     SET otp_attempts = otp_attempts + 1, updated_at = now()
                     WHERE id = $1",
                )
                .bind(withdrawal_id)
                .execute(&mut *tx)
                .await?;
                tx.commit().await?;
                return Err(ApiError::unauthorized("Code OTP incorrect"));
            }

            // OTP a usage unique : on l'efface en passant le retrait en `held`.
            sqlx::query(
                "UPDATE withdrawals
                 SET status = 'held', otp_hash = NULL, updated_at = now()
                 WHERE id = $1",
            )
            .bind(withdrawal_id)
            .execute(&mut *tx)
            .await?;
        }
        other => {
            return Err(ApiError::conflict(format!(
                "Statut de retrait inattendu : {other}"
            )));
        }
    }

    tx.commit().await?;

    let request = PayoutRequest {
        amount: format!("{}.00", current.amount_xof),
        currency: CURRENCY.to_string(),
        country: COUNTRY.to_string(),
        description: format!("Retrait NEKALIVRAISON {}", withdrawal_id),
        method: current.method.clone(),
        customer: PayoutCustomer {
            first_name: customer_first_name,
            last_name: customer_last_name,
            phone: international_phone(&current.msisdn),
        },
        recipient: PayoutRecipient {
            msisdn: current.msisdn.clone(),
        },
        metadata: json!({
            "withdrawal_id": withdrawal_id,
            "seller_id": seller_id,
            "source": "nekalivraison"
        }),
        fee_charge_mode: fee_charge_mode.to_string(),
    };

    // La cle d'idempotence est le retrait lui-meme : un retry ne cree jamais un 2e virement.
    let idempotency_key = withdrawal_id.to_string();

    match saspay.initialize_payout(&request, &idempotency_key).await {
        Ok(init) => {
            sqlx::query(
                "UPDATE withdrawals
                 SET status = 'submitted', saspay_payout_id = $2, failure_code = NULL, updated_at = now()
                 WHERE id = $1",
            )
            .bind(withdrawal_id)
            .bind(&init.id)
            .execute(db)
            .await?;

            // Verification immediate : si la gateway a deja tranche, on solde tout de suite.
            match saspay.verify_payout(&init.id).await {
                Ok(state) => {
                    settle_from_state(db, &init.id, &state).await?;
                    let final_status = fetch_status(db, withdrawal_id).await?;
                    return Ok(ConfirmedWithdrawal {
                        status: final_status,
                        saspay_payout_id: Some(init.id),
                        saspay_reference: state.reference,
                    });
                }
                Err(_) => {
                    // PENDING : le webhook fera foi.
                }
            }

            Ok(ConfirmedWithdrawal {
                status: "submitted".to_string(),
                saspay_payout_id: Some(init.id),
                saspay_reference: None,
            })
        }
        Err(error) => {
            if error.code_as_deref() == Some("ip_not_whitelisted")
                || error.code_as_deref() == Some("payout_not_enabled")
            {
                tracing::error!(
                    code = ?error.code_as_deref(),
                    "SasPay payout non operationnel : corriger la configuration marchand"
                );
            }

            if is_final_failure(&error) {
                release_hold(db, withdrawal_id, current.amount_xof, error.code_as_deref()).await?;
            }

            Err(error)
        }
    }
}

async fn fetch_status(db: &PgPool, withdrawal_id: Uuid) -> Result<String, ApiError> {
    let status: String = sqlx::query_scalar("SELECT status FROM withdrawals WHERE id = $1")
        .bind(withdrawal_id)
        .fetch_one(db)
        .await?;
    Ok(status)
}

async fn release_hold(
    db: &PgPool,
    withdrawal_id: Uuid,
    amount_xof: i64,
    failure_code: Option<&str>,
) -> Result<(), ApiError> {
    let mut tx = db.begin().await?;

    let row: Option<(Uuid, String)> = sqlx::query_as(
        "SELECT seller_id, status FROM withdrawals WHERE id = $1 FOR UPDATE",
    )
    .bind(withdrawal_id)
    .fetch_optional(&mut *tx)
    .await?;

    let Some((seller_id, status)) = row else {
        return Ok(());
    };

    // Garde-fou : ne jamais recrediter un retrait deja solde.
    if status != "held" {
        return Ok(());
    }

    let wallet: Option<(Uuid,)> = sqlx::query_as(
        "SELECT id FROM wallets WHERE seller_id = $1 AND country = $2 AND currency = $3 FOR UPDATE",
    )
    .bind(seller_id)
    .bind(COUNTRY)
    .bind(CURRENCY)
    .fetch_optional(&mut *tx)
    .await?;

    let Some((wallet_id,)) = wallet else {
        return Ok(());
    };

    sqlx::query(
        "UPDATE wallets
         SET available_xof = available_xof + $2,
             held_xof = held_xof - $2,
             version = version + 1,
             updated_at = now()
         WHERE id = $1",
    )
    .bind(wallet_id)
    .bind(amount_xof)
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        "INSERT INTO ledger_entries
            (wallet_id, delta_available_xof, delta_held_xof, reason, ref_type, ref_id, idempotency_key)
         VALUES ($1, $2, $3, 'withdrawal_release', 'withdrawal', $4, $5)
         ON CONFLICT (idempotency_key) DO NOTHING",
    )
    .bind(wallet_id)
    .bind(amount_xof)
    .bind(-amount_xof)
    .bind(withdrawal_id)
    .bind(format!("wdr:{withdrawal_id}:release"))
    .execute(&mut *tx)
    .await?;

    sqlx::query(
        "UPDATE withdrawals
         SET status = 'failed', failure_code = $2, updated_at = now()
         WHERE id = $1",
    )
    .bind(withdrawal_id)
    .bind(failure_code)
    .execute(&mut *tx)
    .await?;

    tx.commit().await?;
    tracing::warn!(%withdrawal_id, ?failure_code, "retrait echoue : fonds rendus au vendeur");
    Ok(())
}

// ---------------------------------------------------------------------------
// Application d'un statut SasPay (webhook ou verification)
// ---------------------------------------------------------------------------

pub async fn settle_from_state(
    db: &PgPool,
    payout_id: &str,
    state: &PayoutState,
) -> Result<(), ApiError> {
    let status = state.normalized_status();
    if status == "PENDING" {
        return Ok(());
    }

    let mut tx = db.begin().await?;

    // Verrou sur le retrait : deux webhooks concurrents ne peuvent pas solder deux fois.
    let row: Option<(Uuid, Uuid, i64, String)> = sqlx::query_as(
        "SELECT id, seller_id, amount_xof, status
         FROM withdrawals WHERE saspay_payout_id = $1
         FOR UPDATE",
    )
    .bind(payout_id)
    .fetch_optional(&mut *tx)
    .await?;

    let Some((withdrawal_id, seller_id, amount_xof, current_status)) = row else {
        tracing::warn!(%payout_id, "webhook SasPay pour un payout inconnu");
        return Ok(());
    };

    if current_status == "paid" || current_status == "failed" {
        return Ok(());
    }

    let wallet: Option<(Uuid,)> = sqlx::query_as(
        "SELECT id FROM wallets WHERE seller_id = $1 AND country = $2 AND currency = $3 FOR UPDATE",
    )
    .bind(seller_id)
    .bind(COUNTRY)
    .bind(CURRENCY)
    .fetch_optional(&mut *tx)
    .await?;

    let Some((wallet_id,)) = wallet else {
        return Err(ApiError::internal("Portefeuille vendeur introuvable"));
    };

    if status == "SUCCESS" {
        sqlx::query(
            "UPDATE wallets SET held_xof = held_xof - $2, version = version + 1, updated_at = now()
             WHERE id = $1",
        )
        .bind(wallet_id)
        .bind(amount_xof)
        .execute(&mut *tx)
        .await?;

        sqlx::query(
            "INSERT INTO ledger_entries
                (wallet_id, delta_available_xof, delta_held_xof, reason, ref_type, ref_id, idempotency_key)
             VALUES ($1, 0, $2, 'withdrawal_paid', 'withdrawal', $3, $4)
             ON CONFLICT (idempotency_key) DO NOTHING",
        )
        .bind(wallet_id)
        .bind(-amount_xof)
        .bind(withdrawal_id)
        .bind(format!("wdr:{withdrawal_id}:paid"))
        .execute(&mut *tx)
        .await?;

        sqlx::query(
            "UPDATE withdrawals
             SET status = 'paid', saspay_reference = $2, failure_code = NULL, updated_at = now()
             WHERE id = $1",
        )
        .bind(withdrawal_id)
        .bind(state.reference.clone())
        .execute(&mut *tx)
        .await?;
    } else {
        // FAILED : rendre les fonds au vendeur.
        sqlx::query(
            "UPDATE wallets
             SET available_xof = available_xof + $2, held_xof = held_xof - $2,
                 version = version + 1, updated_at = now()
             WHERE id = $1",
        )
        .bind(wallet_id)
        .bind(amount_xof)
        .execute(&mut *tx)
        .await?;

        sqlx::query(
            "INSERT INTO ledger_entries
                (wallet_id, delta_available_xof, delta_held_xof, reason, ref_type, ref_id, idempotency_key)
             VALUES ($1, $2, $3, 'withdrawal_release', 'withdrawal', $4, $5)
             ON CONFLICT (idempotency_key) DO NOTHING",
        )
        .bind(wallet_id)
        .bind(amount_xof)
        .bind(-amount_xof)
        .bind(withdrawal_id)
        .bind(format!("wdr:{withdrawal_id}:release"))
        .execute(&mut *tx)
        .await?;

        sqlx::query(
            "UPDATE withdrawals SET status = 'failed', failure_code = $2, updated_at = now() WHERE id = $1",
        )
        .bind(withdrawal_id)
        .bind(state.status.clone())
        .execute(&mut *tx)
        .await?;
    }

    tx.commit().await?;
    tracing::info!(%payout_id, %withdrawal_id, status, "statut payout applique");
    Ok(())
}

pub async fn list_withdrawals(
    db: &PgPool,
    seller_id: Uuid,
) -> Result<Vec<WithdrawalView>, ApiError> {
    let rows: Vec<(
        Uuid,
        i64,
        i64,
        String,
        String,
        String,
        Option<String>,
        Option<String>,
        Option<String>,
        chrono::DateTime<Utc>,
        chrono::DateTime<Utc>,
    )> = sqlx::query_as(
        "SELECT id, amount_xof, fee_xof, method, msisdn, status,
                saspay_payout_id, saspay_reference, failure_code, created_at, updated_at
         FROM withdrawals WHERE seller_id = $1 ORDER BY created_at DESC LIMIT 50",
    )
    .bind(seller_id)
    .fetch_all(db)
    .await?;

    Ok(rows
        .into_iter()
        .map(
            |(
                id,
                amount_xof,
                fee_xof,
                method,
                msisdn,
                status,
                saspay_payout_id,
                saspay_reference,
                failure_code,
                created_at,
                updated_at,
            )| WithdrawalView {
                id,
                amount_xof,
                fee_xof,
                method,
                msisdn,
                status,
                saspay_payout_id,
                saspay_reference,
                failure_code,
                created_at,
                updated_at,
            },
        )
        .collect())
}

pub async fn seller_display_name(db: &PgPool, seller_id: Uuid) -> Result<String, ApiError> {
    let name: Option<String> = sqlx::query_scalar("SELECT full_name FROM sellers WHERE id = $1")
        .bind(seller_id)
        .fetch_optional(db)
        .await?;
    Ok(name.unwrap_or_else(|| "Vendeur NEKALIVRAISON".to_string()))
}

/// `customer.first_name` / `customer.last_name` sont attendus par SasPay.
pub fn split_name(full_name: &str) -> (String, String) {
    let mut parts = full_name.split_whitespace();
    let first = parts.next().unwrap_or("Vendeur").to_string();
    let rest = parts.collect::<Vec<_>>().join(" ");
    let last = if rest.is_empty() {
        first.clone()
    } else {
        rest
    };
    (first, last)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalise_les_numeros_maliens() {
        assert_eq!(normalize_mali_phone("76123456").as_deref(), Some("76123456"));
        assert_eq!(normalize_mali_phone("+223 76 12 34 56").as_deref(), Some("76123456"));
        assert_eq!(normalize_mali_phone("22376123456").as_deref(), Some("76123456"));
        assert_eq!(normalize_mali_phone("70123456").as_deref(), Some("70123456"));
    }

    #[test]
    fn rejette_les_numeros_invalides() {
        assert!(normalize_mali_phone("12345678").is_none()); // prefixe non mobile
        assert!(normalize_mali_phone("7612345").is_none()); // trop court
        assert!(normalize_mali_phone("+221771234567").is_none()); // Senegal
        assert!(normalize_mali_phone("").is_none());
    }

    #[test]
    fn otp_a_six_chiffres() {
        for _ in 0..200 {
            let otp = generate_otp();
            assert_eq!(otp.len(), 6);
            assert!(otp.chars().all(|c| c.is_ascii_digit()));
        }
    }

    #[test]
    fn hash_otp_est_deterministe_et_lie_au_retrait() {
        let id = Uuid::new_v4();
        let a = hash_otp("secret", id, "123456");
        let b = hash_otp("secret", id, "123456");
        let autre = hash_otp("secret", Uuid::new_v4(), "123456");
        assert_eq!(a, b);
        assert_ne!(a, autre);
    }

    #[test]
    fn seuls_les_reseaux_maliens_sont_acceptes() {
        assert!(MALI_METHODS.contains(&"orange_ml"));
        assert!(MALI_METHODS.contains(&"moov_ml"));
        assert!(MALI_METHODS.contains(&"mobi_cash_ml"));
        assert!(!MALI_METHODS.contains(&"wave_sn"));
    }
}
