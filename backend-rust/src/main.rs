mod auth;
mod config;
mod db;
mod domain;
mod error;
mod routes;
mod saspay;
mod services;
mod state;

use std::sync::Arc;

use axum::Router;
use sqlx::postgres::PgPoolOptions;
use tower_http::cors::{Any, CorsLayer};
use tracing::info;

use crate::{config::Config, routes::api_router, state::AppState};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "info".into()),
        )
        .init();

    let config = Arc::new(Config::from_env()?);

    let db = PgPoolOptions::new()
        .max_connections(5)
        .connect(&config.database_url)
        .await?;

    db::run_migrations(&db).await?;

    let face = Arc::new(services::face_verification::FaceVerificationService::new(
        config.face_match_threshold,
    ));

    let saspay = Arc::new(saspay::SaspayClient::new(&config));

    if !config.payout_ready() {
        tracing::warn!(
            "SasPay non configure : renseignez SASPAY_PAYOUT_KEY et SASPAY_WEBHOOK_SECRET (ou SASPAY_DEV_MODE=true)"
        );
    }

    let state = AppState {
        db,
        config: Arc::clone(&config),
        face,
        saspay,
    };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/health", axum::routing::get(routes::health::health))
        .nest("/v1", api_router())
        .layer(cors)
        .with_state(state);

    let listener = tokio::net::TcpListener::bind(&config.bind_addr).await?;
    info!(
        "NEKALIVRAISON backend demarre sur {}",
        listener.local_addr()?
    );

    axum::serve(listener, app).await?;

    Ok(())
}
