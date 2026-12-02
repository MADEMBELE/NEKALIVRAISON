use std::sync::Arc;

use sqlx::PgPool;

use crate::{config::Config, services::face_verification::FaceVerificationService};

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub config: Arc<Config>,
    pub face: Arc<FaceVerificationService>,
}
