use anyhow::{anyhow, Result};

#[derive(Clone, Debug)]
pub struct Config {
    pub database_url: String,
    pub challenge_secret: String,
    pub challenge_ttl_seconds: i64,
    pub face_match_threshold: f64,
    pub bind_addr: String,
}

impl Config {
    pub fn from_env() -> Result<Self> {
        let database_url =
            std::env::var("DATABASE_URL").map_err(|_| anyhow!("DATABASE_URL est requis"))?;

        let challenge_secret = std::env::var("CHALLENGE_SECRET")
            .or_else(|_| std::env::var("JWT_SECRET"))
            .unwrap_or_else(|_| "dev-secret-change-me".to_string());

        let challenge_ttl_seconds = std::env::var("CHALLENGE_TTL_SECONDS")
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(120);

        let face_match_threshold = std::env::var("FACE_MATCH_THRESHOLD")
            .ok()
            .and_then(|value| value.parse().ok())
            .unwrap_or(0.45);

        let bind_addr = std::env::var("BIND_ADDR")
            .unwrap_or_else(|_| "0.0.0.0:8080".to_string());

        Ok(Self {
            database_url,
            challenge_secret,
            challenge_ttl_seconds,
            face_match_threshold,
            bind_addr,
        })
    }
}
