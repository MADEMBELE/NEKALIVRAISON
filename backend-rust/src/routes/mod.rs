pub mod couriers;
pub mod health;

use axum::{routing::get, routing::post, Router};

use crate::state::AppState;

pub fn api_router() -> Router<AppState> {
    Router::new()
        .route(
            "/couriers/:id/face/challenge",
            get(couriers::challenge),
        )
        .route("/couriers/:id/face/enroll", post(couriers::enroll))
        .route("/couriers/:id/face/verify", post(couriers::verify))
        .route("/couriers/:id/face/status", get(couriers::status))
}
