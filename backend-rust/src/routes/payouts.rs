use axum::{
    body::Bytes,
    extract::{Path, State},
    http::{header::AUTHORIZATION, HeaderMap, StatusCode},
    Json,
};
use serde_json::{json, Value};
use uuid::Uuid;

use crate::{
    auth::token,
    domain::payout::{
        AuthResponse, ConfirmWithdrawalRequest, CreateWithdrawalRequest, CreateWithdrawalResponse,
        LoginSellerRequest, RegisterSellerRequest, WalletView, WithdrawalView,
    },
    error::ApiError,
    services::payouts,
    state::AppState,
};

const SELLER_TOKEN_TTL_SECONDS: i64 = 12 * 60 * 60;

/// Extrait l'identite vendeur du jeton Bearer. Aucune identite n'est acceptee depuis le corps
/// de la requete : un client ne peut pas choisir pour qui il retire.
fn require_seller(state: &AppState, headers: &HeaderMap) -> Result<Uuid, ApiError> {
    let raw = headers
        .get(AUTHORIZATION)
        .and_then(|value| value.to_str().ok())
        .ok_or_else(|| ApiError::unauthorized("Jeton d'authentification manquant"))?;

    let token = raw
        .strip_prefix("Bearer ")
        .or_else(|| raw.strip_prefix("bearer "))
        .ok_or_else(|| ApiError::unauthorized("En-tete Authorization invalide"))?;

    token::verify(&state.config.seller_token_secret, token)
}

fn client_ip(headers: &HeaderMap) -> Option<String> {
    headers
        .get("x-forwarded-for")
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.split(',').next())
        .map(|value| value.trim().to_string())
        .or_else(|| {
            headers
                .get("x-real-ip")
                .and_then(|value| value.to_str().ok())
                .map(str::to_string)
        })
}

pub async fn register(
    State(state): State<AppState>,
    Json(request): Json<RegisterSellerRequest>,
) -> Result<Json<AuthResponse>, ApiError> {
    let seller_id = payouts::register_seller(&state.db, &state.config.challenge_secret, request).await?;
    let (token, expires_at) = token::issue(
        &state.config.seller_token_secret,
        seller_id,
        SELLER_TOKEN_TTL_SECONDS,
    );

    Ok(Json(AuthResponse {
        token,
        seller_id,
        expires_at,
    }))
}

pub async fn login(
    State(state): State<AppState>,
    Json(request): Json<LoginSellerRequest>,
) -> Result<Json<AuthResponse>, ApiError> {
    let seller_id = payouts::login_seller(&state.db, &state.config.challenge_secret, request).await?;
    let (token, expires_at) = token::issue(
        &state.config.seller_token_secret,
        seller_id,
        SELLER_TOKEN_TTL_SECONDS,
    );

    Ok(Json(AuthResponse {
        token,
        seller_id,
        expires_at,
    }))
}

pub async fn wallet(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<WalletView>, ApiError> {
    let seller_id = require_seller(&state, &headers)?;
    Ok(Json(payouts::wallet_view(&state.db, seller_id).await?))
}

pub async fn create_withdrawal(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(request): Json<CreateWithdrawalRequest>,
) -> Result<Json<CreateWithdrawalResponse>, ApiError> {
    let seller_id = require_seller(&state, &headers)?;

    if !state.saspay.dev_mode() {
        // Securite : sans passerelle SMS, l'OTP resterait dans les logs ou serait renvoye au client.
        return Err(ApiError::service_unavailable(
            "Passerelle SMS non configuree : activez SASPAY_DEV_MODE pour la demonstration",
        ));
    }

    let (mut response, otp) = payouts::create_withdrawal(
        &state.db,
        &state.config.challenge_secret,
        seller_id,
        request,
        client_ip(&headers),
    )
    .await?;

    // Mode demonstration uniquement : l'OTP est journalise et renvoye pour tester le parcours.
    tracing::info!(seller_id = %seller_id, otp = %otp, "OTP retrait (mode demonstration)");
    response.dev_otp = Some(otp);

    Ok(Json(response))
}

pub async fn confirm_withdrawal(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(withdrawal_id): Path<Uuid>,
    Json(request): Json<ConfirmWithdrawalRequest>,
) -> Result<Json<Value>, ApiError> {
    let seller_id = require_seller(&state, &headers)?;
    let seller_name = payouts::seller_display_name(&state.db, seller_id).await?;

    let outcome = payouts::confirm_withdrawal(
        &state.db,
        &state.saspay,
        &state.config.challenge_secret,
        seller_id,
        withdrawal_id,
        &request.otp,
        &seller_name,
        &state.config.saspay_fee_charge_mode,
    )
    .await?;

    Ok(Json(json!({
        "withdrawal_id": withdrawal_id,
        "status": outcome.status,
        "saspay_payout_id": outcome.saspay_payout_id,
        "saspay_reference": outcome.saspay_reference,
    })))
}

pub async fn list_withdrawals(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<WithdrawalView>>, ApiError> {
    let seller_id = require_seller(&state, &headers)?;
    Ok(Json(payouts::list_withdrawals(&state.db, seller_id).await?))
}

/// Webhook SasPay. Le corps brut est obligatoire pour la signature :
/// ne jamais remplacer `Bytes` par `Json<T>` ici.
pub async fn saspay_webhook(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> Result<StatusCode, ApiError> {
    let signature = headers
        .get("x-webhook-signature")
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default();
    let timestamp = headers
        .get("x-webhook-timestamp")
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default();

    if !state.saspay.verify_webhook(&body, signature, timestamp) {
        tracing::warn!("webhook SasPay rejete : signature ou horodatage invalide");
        return Err(ApiError::unauthorized("Signature webhook invalide"));
    }

    let event = headers
        .get("x-webhook-event")
        .and_then(|value| value.to_str().ok())
        .unwrap_or("unknown")
        .to_string();

    let payload: Value = serde_json::from_slice(&body)
        .map_err(|_| ApiError::bad_request("Corps webhook JSON invalide"))?;

    // Anti-rejeu : une signature donnee n'est traitee qu'une fois.
    let inserted: Option<Uuid> = sqlx::query_scalar(
        "INSERT INTO saspay_webhook_events (signature, event, payload)
         VALUES ($1, $2, $3)
         ON CONFLICT (signature) DO NOTHING
         RETURNING id",
    )
    .bind(signature)
    .bind(&event)
    .bind(payload.clone())
    .fetch_optional(&state.db)
    .await?;

    let Some(event_id) = inserted else {
        return Ok(StatusCode::OK);
    };

    // Le corps n'est jamais la source de verite : on revérifie chez SasPay.
    if let Some(payout_id) = payload
        .get("data")
        .and_then(|data| data.get("id"))
        .and_then(Value::as_str)
    {
        let known: Option<Uuid> =
            sqlx::query_scalar("SELECT id FROM withdrawals WHERE saspay_payout_id = $1")
                .bind(payout_id)
                .fetch_optional(&state.db)
                .await?;

        if known.is_some() {
            match state.saspay.verify_payout(payout_id).await {
                Ok(truth) => {
                    payouts::settle_from_state(&state.db, payout_id, &truth).await?;
                }
                Err(error) => {
                    tracing::error!(
                        payout_id = %payout_id,
                        error = %error.message,
                        "verification payout impossible depuis le webhook"
                    );
                }
            }
        }
    }

    sqlx::query("UPDATE saspay_webhook_events SET processed_at = now() WHERE id = $1")
        .bind(event_id)
        .execute(&state.db)
        .await?;

    Ok(StatusCode::OK)
}
