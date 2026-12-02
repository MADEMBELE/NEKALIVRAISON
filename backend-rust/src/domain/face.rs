use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Serialize)]
pub struct ChallengeResponse {
    pub challenge_id: Uuid,
    pub nonce: String,
    pub signature: String,
    pub expires_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct EnrollRequest {
    pub challenge_id: Uuid,
    pub nonce: String,
    pub signature: String,
    pub image_base64: String,
}

#[derive(Debug, Serialize)]
pub struct EnrollResponse {
    pub courier_id: Uuid,
    pub status: String,
    pub model_version: String,
    pub stubbed: bool,
}

#[derive(Debug, Deserialize)]
pub struct VerifyRequest {
    pub challenge_id: Uuid,
    pub nonce: String,
    pub signature: String,
    pub image_base64: String,
}

#[derive(Debug, Serialize)]
pub struct VerificationResult {
    pub courier_id: Uuid,
    pub matched: bool,
    pub score: f64,
    pub decision: String,
    pub reasons: Vec<String>,
    pub verified_at: DateTime<Utc>,
    pub stubbed: bool,
}

#[derive(Debug)]
pub enum FaceError {
    InvalidBase64(String),
    EmptyImage,
    NoFace,
    MultipleFaces,
    ModelUnavailable,
}

impl std::fmt::Display for FaceError {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            FaceError::InvalidBase64(detail) => write!(formatter, "base64 invalide: {detail}"),
            FaceError::EmptyImage => write!(formatter, "image vide"),
            FaceError::NoFace => write!(formatter, "aucun visage detecte"),
            FaceError::MultipleFaces => write!(formatter, "plusieurs visages detectes"),
            FaceError::ModelUnavailable => write!(formatter, "modele facial indisponible"),
        }
    }
}

impl std::error::Error for FaceError {}

impl From<base64::DecodeError> for FaceError {
    fn from(error: base64::DecodeError) -> Self {
        FaceError::InvalidBase64(error.to_string())
    }
}
