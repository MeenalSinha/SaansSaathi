from __future__ import annotations

import httpx

from app.core.config import Settings
from app.schemas.meta import HealthCheck, ReadyOut


async def check_readiness(settings: Settings, client: httpx.AsyncClient) -> tuple[ReadyOut, bool]:
    """Probe the dependencies required by the configured environment.

    Returns only coarse statuses; URLs, keys and upstream error text are never disclosed.
    """
    checks: dict[str, HealthCheck] = {}
    if not settings.supabase_configured:
        for name in ("jwks", "database"):
            checks[name] = HealthCheck(status="not_configured")
    else:
        checks["jwks"] = HealthCheck(status=await _probe_jwks(settings, client))
        checks["database"] = HealthCheck(status=await _probe_database(settings, client))
    ready = all(c.status == "ok" for c in checks.values())
    return ReadyOut(status="ready" if ready else "not_ready", checks=checks), ready


async def _probe_jwks(settings: Settings, client: httpx.AsyncClient) -> str:
    try:
        response = await client.get(str(settings.supabase_jwt_jwks_url))
        keys = response.json().get("keys") if response.is_success else None
    except (httpx.HTTPError, ValueError, AttributeError):
        return "unavailable"
    return "ok" if keys else "unavailable"


async def _probe_database(settings: Settings, client: httpx.AsyncClient) -> str:
    """Calls the migration-provided ``readiness_probe`` function, which proves that PostgREST,
    Postgres and the application migrations are all in place."""
    anon = settings.supabase_anon_key
    base = settings.rest_base_url
    if anon is None or base is None:
        return "not_configured"
    try:
        response = await client.post(
            f"{base}/rpc/readiness_probe",
            headers={"apikey": anon.get_secret_value()},
            json={},
        )
    except httpx.HTTPError:
        return "unavailable"
    return "ok" if response.is_success and response.json() is True else "unavailable"
