# syntax=docker/dockerfile:1
# -----------------------------------------------------------------------------
# SaansSaathi Backend Production Dockerfile (Google Cloud Run / OCI compliant)
# Multi-stage build, unprivileged user execution, healthcheck verified
# -----------------------------------------------------------------------------

# Stage 1: Build virtual environment with pinned dependencies
FROM python:3.12-slim AS builder

WORKDIR /build

RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc python3-dev && \
    rm -rf /var/lib/apt/lists/*

COPY pyproject.toml README.md ./
RUN python -m venv /opt/venv && \
    /opt/venv/bin/pip install --no-cache-dir --upgrade pip setuptools wheel && \
    /opt/venv/bin/pip install --no-cache-dir .

# Stage 2: Minimal runtime image
FROM python:3.12-slim AS runner

# Security hardening: create non-root user
RUN groupadd --gid 10001 saans && \
    useradd --uid 10001 --gid 10001 --create-home --shell /bin/false saans

WORKDIR /app

# Copy virtual environment and app code
COPY --from=builder --chown=saans:saans /opt/venv /opt/venv
COPY --chown=saans:saans app ./app

ENV PATH="/opt/venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8000 \
    APP_ENV=production

USER saans:saans

EXPOSE 8000

# Built-in lightweight health check using standard library urllib
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python3 -c 'import urllib.request; urllib.request.urlopen("http://127.0.0.1:" + str(__import__("os").environ.get("PORT", 8000)) + "/api/v1/health/ready", timeout=4)' || exit 1

# Launch using uvicorn factory
CMD ["sh", "-c", "uvicorn app.main:build_app --factory --host 0.0.0.0 --port ${PORT:-8000} --workers 2 --access-log"]
