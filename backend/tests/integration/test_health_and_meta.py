from typing import Any

import httpx
import respx
from app.core.config import Settings
from app.main import create_app

from tests.conftest import JWKS_URL, SUPABASE_URL

PROBE = f"{SUPABASE_URL}/rest/v1/rpc/readiness_probe"


async def test_live(client: httpx.AsyncClient) -> None:
    r = await client.get("/api/v1/health/live")
    assert r.status_code == 200
    body = r.json()
    assert body["data"]["status"] == "ok" and body["meta"]["request_id"]
    assert r.headers["x-request-id"] == body["meta"]["request_id"]
    assert r.headers["x-content-type-options"] == "nosniff"


async def test_request_id_is_propagated_when_safe_and_replaced_when_not(
    client: httpx.AsyncClient,
) -> None:
    ok = await client.get("/api/v1/health/live", headers={"X-Request-ID": "trace-abc-12345"})
    assert ok.headers["x-request-id"] == "trace-abc-12345"
    bad = await client.get("/api/v1/health/live", headers={"X-Request-ID": "bad id\twith space"})
    assert bad.headers["x-request-id"] != "bad id\twith space"


async def test_ready_ok(client: httpx.AsyncClient, mock_api: respx.MockRouter) -> None:
    mock_api.post(PROBE).mock(return_value=httpx.Response(200, json=True))
    r = await client.get("/api/v1/health/ready")
    assert r.status_code == 200
    assert r.json()["data"]["checks"] == {"jwks": {"status": "ok"}, "database": {"status": "ok"}}


async def test_ready_reports_database_down_and_leaks_nothing(
    client: httpx.AsyncClient, mock_api: respx.MockRouter
) -> None:
    mock_api.post(PROBE).mock(side_effect=httpx.ConnectError("secret-host:5432 refused"))
    r = await client.get("/api/v1/health/ready")
    assert r.status_code == 503
    assert r.json()["data"]["checks"]["database"]["status"] == "unavailable"
    text = r.text
    assert "secret-host" not in text and "anon-test-key" not in text and SUPABASE_URL not in text


async def test_ready_reports_missing_migration(
    client: httpx.AsyncClient, mock_api: respx.MockRouter
) -> None:
    mock_api.post(PROBE).mock(return_value=httpx.Response(404, json={"code": "PGRST202"}))
    r = await client.get("/api/v1/health/ready")
    assert r.status_code == 503


async def test_ready_when_supabase_not_configured() -> None:
    app = create_app(Settings(_env_file=None, app_env="development"))
    async with app.router.lifespan_context(app):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://t"
        ) as c:
            r = await c.get("/api/v1/health/ready")
            assert r.status_code == 503
            assert r.json()["data"]["status"] == "not_ready"
            assert r.json()["data"]["checks"]["jwks"]["status"] == "not_configured"
            live = await c.get("/api/v1/health/live")
            assert live.status_code == 200
            me = await c.get("/api/v1/me", headers={"Authorization": "Bearer abc"})
            assert me.status_code == 503 and me.json()["error"]["code"] == "not_configured"


async def test_ready_jwks_down(client: httpx.AsyncClient, mock_api: respx.MockRouter) -> None:
    mock_api.get(JWKS_URL).mock(return_value=httpx.Response(502))
    mock_api.post(PROBE).mock(return_value=httpx.Response(200, json=True))
    r = await client.get("/api/v1/health/ready")
    assert r.status_code == 503 and r.json()["data"]["checks"]["jwks"]["status"] == "unavailable"


async def test_options_come_from_configuration(
    client: httpx.AsyncClient, settings: Settings
) -> None:
    r = await client.get("/api/v1/meta/options")
    data: dict[str, Any] = r.json()["data"]
    assert data["currency"] == settings.default_currency
    assert data["max_household_size"] == settings.max_household_size
    assert "car" in data["private_vehicle_modes"] and "hi" in data["supported_languages"]


async def test_cors_allows_configured_origin_only(client: httpx.AsyncClient) -> None:
    ok = await client.options(
        "/api/v1/me",
        headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "GET"},
    )
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:3000"
    bad = await client.options(
        "/api/v1/me",
        headers={"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"},
    )
    assert "access-control-allow-origin" not in bad.headers


async def test_openapi_and_docs_available(client: httpx.AsyncClient) -> None:
    assert (await client.get("/api/v1/openapi.json")).status_code == 200
    assert (await client.get("/api/v1/docs")).status_code == 200


async def test_unknown_route_uses_error_envelope(client: httpx.AsyncClient) -> None:
    r = await client.get("/api/v1/nope")
    assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"
