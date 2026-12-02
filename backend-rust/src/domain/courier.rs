use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

#[derive(Debug, Serialize)]
pub struct CourierFaceStatus {
    pub courier_id: Uuid,
    pub status: String,
    pub model_version: Option<String>,
    pub enrolled_at: Option<DateTime<Utc>>,
}
