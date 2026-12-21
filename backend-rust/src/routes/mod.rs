pub mod couriers;
pub mod health;
pub mod payouts;

use axum::{routing::get, routing::post, Router};

use crate::state::AppState;

pub fn api_router() -> Router<AppState> {
    Router::new()
        .route("/couriers/:id/face/challenge", get(couriers::challenge))
        .route("/couriers/:id/face/enroll", post(couriers::enroll))
        .route("/couriers/:id/face/verify", post(couriers::verify))
        .route("/couriers/:id/face/status", get(couriers::status))
        // Vendeur : authentification + portefeuille + retraits Mali
        .route("/sellers/register", post(payouts::register))
        .route("/sellers/login", post(payouts::login))
        .route("/sellers/wallet", get(payouts::wallet))
        .route(
            "/sellers/withdrawals",
            get(payouts::list_withdrawals).post(payouts::create_withdrawal),
        )
        .route(
            "/sellers/withdrawals/:id/confirm",
            post(payouts::confirm_withdrawal),
        )
        // Webhook SasPay (signe, jamais authentifie par jeton vendeur)
        .route("/webhooks/saspay", post(payouts::saspay_webhook))
}
