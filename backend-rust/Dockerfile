FROM rust:1-bookworm AS builder

WORKDIR /app

COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY migrations ./migrations

RUN cargo build --release --locked

FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /app/target/release/nekalivraison-backend /usr/local/bin/nekalivraison-backend

ENV RUST_LOG=info
EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=5s --retries=6 \
    CMD curl -fsS http://127.0.0.1:8080/health || exit 1

CMD ["nekalivraison-backend"]
