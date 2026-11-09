# PadelHub production image: the built React app and the FastAPI API in one container (T17).
# The API serves the frontend (STATIC_DIR) and /api/v1 on one origin, so the refresh cookie stays first-party.
#
#   docker build -t padelhub .                      # VITE_DEMO_MODE=true by default (course demo)
#   docker build -t padelhub --build-arg VITE_DEMO_MODE=false .
#
# MongoDB and the HTTPS proxy run beside it: see deploy/compose.yaml.

# ---- 1. frontend build -----------------------------------------------------------------------------------
FROM node:22-bookworm-slim AS web
ARG VITE_DEMO_MODE=true
ENV VITE_DEMO_MODE=$VITE_DEMO_MODE \
    PNPM_HOME=/pnpm \
    CI=true
RUN corepack enable
WORKDIR /web
COPY frontend/package.json frontend/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY frontend/ ./
RUN pnpm build && node scripts/check-bundle.mjs

# ---- 2. API + static files -------------------------------------------------------------------------------
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PATH="/opt/venv/bin:$PATH" \
    ENV=production \
    STATIC_DIR=/app/static

COPY --from=ghcr.io/astral-sh/uv:0.11 /uv /usr/local/bin/uv

WORKDIR /app
COPY backend/pyproject.toml backend/uv.lock backend/.python-version ./
RUN uv sync --frozen --no-dev --no-install-project

COPY backend/app ./app
COPY --from=web /web/dist ./static
RUN find ./static -name '*.map' -delete

RUN useradd --create-home --uid 10001 appuser
USER appuser

EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=3).status == 200 else 1)"

CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*' --no-server-header"]
