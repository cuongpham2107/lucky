# syntax=docker/dockerfile:1

# ---- Frontend assets (Vite) ----
FROM node:24-slim AS assets
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
COPY public ./public
RUN npm run build

# ---- Rust release binary ----
FROM rust:1-slim-trixie AS server
WORKDIR /app
COPY Cargo.toml Cargo.lock build.rs ./
COPY .cargo ./.cargo
COPY src ./src
COPY database ./database
COPY resources/views ./resources/views
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/app/target \
    cargo build --release --locked \
    && cp target/release/asgl-lucky-draw /usr/local/bin/asgl-lucky-draw

# ---- Runtime ----
FROM debian:trixie-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl tini \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --create-home --home-dir /app app
WORKDIR /app
COPY --from=server /usr/local/bin/asgl-lucky-draw /usr/local/bin/asgl-lucky-draw
COPY --from=assets /app/public ./public
COPY resources/views ./resources/views
COPY deploy/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN mkdir -p storage/app storage/logs && chown -R app:app /app && chmod +x /usr/local/bin/entrypoint.sh

USER app
ENV APP_ENV=production \
    APP_DEBUG=false \
    SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8000 \
    APP_BASE_PATH=/app
EXPOSE 8000
VOLUME ["/app/storage"]
HEALTHCHECK --interval=30s --timeout=3s --start-period=20s CMD curl -fsS http://127.0.0.1:8000/up || exit 1
ENTRYPOINT ["tini", "--", "entrypoint.sh"]
