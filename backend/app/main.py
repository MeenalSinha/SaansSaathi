"""Application factory."""

from __future__ import annotations

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.core.security import JwksCache
from app.middleware.request_context import RequestContextMiddleware
from app.services.decision_engine import DecisionEngine
from app.services.environmental_cache import EnvironmentalCache
from app.services.locations import SlidingWindowLimiter

API_PREFIX = "/api/v1"
logger = logging.getLogger("app")


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    configure_logging(settings.app_log_level)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        client = httpx.AsyncClient(timeout=settings.provider_timeout_seconds)
        app.state.http_client = client
        app.state.jwks = (
            JwksCache(str(settings.supabase_jwt_jwks_url), settings.jwks_cache_ttl_seconds, client)
            if settings.supabase_jwt_jwks_url
            else None
        )
        if not settings.supabase_configured:
            logger.warning("supabase is not configured; authenticated endpoints will return 503")
        try:
            yield
        finally:
            await client.aclose()

    app = FastAPI(
        title=settings.app_name,
        version="0.3.0",
        description="SaansSaathi backend: household profiles, location search and health checks.",
        docs_url=f"{API_PREFIX}/docs",
        redoc_url=None,
        openapi_url=f"{API_PREFIX}/openapi.json",
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.http_client = None
    app.state.jwks = None
    app.state.geocoding_limiter = SlidingWindowLimiter(settings.geocoding_rate_limit_per_minute)
    app.state.environmental_cache = EnvironmentalCache()
    app.state.decision_engine = DecisionEngine()

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_allowed_origins,
        allow_origin_regex=r"^https://.*\.onrender\.com$",
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
        expose_headers=["X-Request-ID"],
        max_age=600,
    )
    app.add_middleware(RequestContextMiddleware)
    register_exception_handlers(app)
    app.include_router(api_router, prefix=API_PREFIX)
    return app


def build_app() -> FastAPI:
    return create_app()
