use axum::{
    extract::{Path, State},
    Json,
};
use uuid::Uuid;

use crate::{
    auth::challenge,
    domain::courier::CourierFaceStatus,
    domain::face::{
        ChallengeResponse, EnrollRequest, EnrollResponse, FaceError, VerifyRequest,
        VerificationResult,
    },
    error::ApiError,
    state::AppState,
};

pub async fn challenge(
    State(state): State<AppState>,
    Path(courier_id): Path<Uuid>,
) -> Result<Json<ChallengeResponse>, ApiError> {
    ensure_courier_exists(&state, courier_id).await?;
    let response = challenge::create(&state.db, &state.config, courier_id).await?;
    Ok(Json(response))
}

pub async fn enroll(
    State(state): State<AppState>,
    Path(courier_id): Path<Uuid>,
    Json(payload): Json<EnrollRequest>,
) -> Result<Json<EnrollResponse>, ApiError> {
    challenge::consume(
        &state.db,
        &state.config,
        payload.challenge_id,
        &payload.nonce,
        &payload.signature,
    )
    .await?;

    ensure_courier_exists(&state, courier_id).await?;

    let embedding = state
        .face
        .enroll(&payload.image_base64)
        .map_err(map_face_error)?;

    let result = sqlx::query(
        "UPDATE couriers
         SET face_embedding = $1,
             face_model_version = $2,
             face_enrolled_at = now(),
             face_status = 'ENROLLED',
             updated_at = now()
         WHERE id = $3",
    )
    .bind(embedding)
    .bind(state.face.model_version().to_string())
    .bind(courier_id)
    .execute(&state.db)
    .await?;

    if result.rows_affected() == 0 {
        return Err(ApiError::not_found("Livreur introuvable"));
    }

    Ok(Json(EnrollResponse {
        courier_id,
        status: "ENROLLED".to_string(),
        model_version: state.face.model_version().to_string(),
        stubbed: true,
    }))
}

pub async fn verify(
    State(state): State<AppState>,
    Path(courier_id): Path<Uuid>,
    Json(payload): Json<VerifyRequest>,
) -> Result<Json<VerificationResult>, ApiError> {
    challenge::consume(
        &state.db,
        &state.config,
        payload.challenge_id,
        &payload.nonce,
        &payload.signature,
    )
    .await?;

    let reference: Option<Vec<u8>> = sqlx::query_scalar(
        "SELECT face_embedding FROM couriers
         WHERE id = $1
           AND face_status = 'ENROLLED'
           AND face_embedding IS NOT NULL",
    )
    .bind(courier_id)
    .fetch_optional(&state.db)
    .await?;

    let reference = reference.ok_or_else(|| {
        ApiError::bad_request("Aucun visage de reference enrole pour ce livreur")
    })?;

    let result = state
        .face
        .verify(courier_id, &payload.image_base64, &reference)
        .map_err(map_face_error)?;

    let reasons_json =
        serde_json::to_string(&result.reasons).unwrap_or_else(|_| "[]".to_string());

    sqlx::query(
        "INSERT INTO face_verification_events
         (courier_id, challenge_id, decision, score, reasons, stubbed)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6)",
    )
    .bind(courier_id)
    .bind(payload.challenge_id)
    .bind(result.decision.clone())
    .bind(result.score)
    .bind(reasons_json)
    .bind(result.stubbed)
    .execute(&state.db)
    .await?;

    Ok(Json(result))
}

pub async fn status(
    State(state): State<AppState>,
    Path(courier_id): Path<Uuid>,
) -> Result<Json<CourierFaceStatus>, ApiError> {
    let row: Option<(String, Option<String>, Option<chrono::DateTime<chrono::Utc>>)> =
        sqlx::query_as(
            "SELECT face_status, face_model_version, face_enrolled_at
             FROM couriers WHERE id = $1",
        )
        .bind(courier_id)
        .fetch_optional(&state.db)
        .await?;

    let (status, model_version, enrolled_at) =
        row.ok_or_else(|| ApiError::not_found("Livreur introuvable"))?;

    Ok(Json(CourierFaceStatus {
        courier_id,
        status,
        model_version,
        enrolled_at,
    }))
}

async fn ensure_courier_exists(state: &AppState, courier_id: Uuid) -> Result<(), ApiError> {
    let found: Option<Uuid> = sqlx::query_scalar("SELECT id FROM couriers WHERE id = $1")
        .bind(courier_id)
        .fetch_optional(&state.db)
        .await?;

    if found.is_none() {
        return Err(ApiError::not_found("Livreur introuvable"));
    }

    Ok(())
}

fn map_face_error(error: FaceError) -> ApiError {
    match error {
        FaceError::InvalidBase64(_) | FaceError::EmptyImage => {
            ApiError::bad_request("Image invalide")
        }
        FaceError::NoFace => ApiError::bad_request("Aucun visage detecte"),
        FaceError::MultipleFaces => ApiError::bad_request("Plusieurs visages detectes"),
        FaceError::ModelUnavailable => ApiError::internal("Module facial indisponible"),
    }
}
