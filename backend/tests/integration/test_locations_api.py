from collections.abc import Callable
from typing import Any

import httpx
import pytest
import respx
from app.core.config import Settings
from app.main import create_app

from tests.conftest import JWKS_URL

GEO = "https://geocoding-api.open-meteo.com/v1/search"


def provider_item(i: int, name: str, **kw: Any) -> dict[str, Any]:
    base = {
        "id": i,
        "name": name,
        "latitude": 28.5 + i / 100,
        "longitude": 77.3,
        "feature_code": "PPL",
        "country_code": "IN",
        "country": "India",
        "admin1": "Uttar Pradesh",
        "admin2": "Gautam Buddh Nagar",
    }
    return {**base, **kw}


@pytest.fixture
def auth(make_token: Callable[..., str]) -> dict[str, str]:
    return {"Authorization": f"Bearer {make_token()}"}


async def test_search_normalises_and_dedupes(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, auth: dict[str, str]
) -> None:
    route = mock_api.get(GEO).mock(
        return_value=httpx.Response(
            200,
            json={
                "results": [
                    provider_item(1, "Noida", feature_code="PPLA2", admin2="Gautam Buddh Nagar"),
                    provider_item(1, "Noida"),  # duplicate id
                    provider_item(
                        2, "Noida", latitude=28.51, longitude=77.3, feature_code="PPLA2"
                    ),  # same key
                    provider_item(3, "Sector 62"),
                    provider_item(
                        4, "Noida", admin1="Karnataka", admin2="Bengaluru", latitude=12.0
                    ),
                ]
            },
        )
    )
    r = await client.get("/api/v1/locations/search", params={"q": "  Noida  "}, headers=auth)
    assert r.status_code == 200
    data = r.json()["data"]
    assert data["query"] == "Noida"
    names = [(x["name"], x["admin1"]) for x in data["results"]]
    assert names == [
        ("Noida", "Uttar Pradesh"),
        ("Sector 62", "Uttar Pradesh"),
        ("Noida", "Karnataka"),
    ]
    first, second = data["results"][0]["suggested"], data["results"][1]["suggested"]
    assert first["city"] == "Noida" and first["locality"] is None
    assert second["city"] == "Gautam Buddh Nagar" and second["locality"] == "Sector 62"
    assert "Open-Meteo" in data["attribution"]
    sent = route.calls.last.request.url.params
    assert sent["countryCode"] == "IN" and sent["name"] == "Noida" and sent["count"] == "10"


async def test_empty_results(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, auth: dict[str, str]
) -> None:
    mock_api.get(GEO).mock(return_value=httpx.Response(200, json={"generationtime_ms": 0.4}))
    r = await client.get("/api/v1/locations/search", params={"q": "zzzzqq"}, headers=auth)
    assert r.status_code == 200 and r.json()["data"]["results"] == []


@pytest.mark.parametrize("q", ["", " a ", "x" * 150, "ab\x00cd"])
async def test_invalid_queries(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, auth: dict[str, str], q: str
) -> None:
    route = mock_api.get(GEO).mock(return_value=httpx.Response(200, json={}))
    r = await client.get("/api/v1/locations/search", params={"q": q}, headers=auth)
    assert r.status_code == 422 and not route.called


async def test_provider_timeout_is_504_after_retry(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, auth: dict[str, str]
) -> None:
    route = mock_api.get(GEO).mock(side_effect=httpx.ReadTimeout("slow"))
    r = await client.get("/api/v1/locations/search", params={"q": "Delhi"}, headers=auth)
    assert r.status_code == 504 and r.json()["error"]["code"] == "upstream_timeout"
    assert route.call_count == 2


@pytest.mark.parametrize(("status", "code"), [(500, 502), (429, 429)])
async def test_provider_errors(
    client: httpx.AsyncClient,
    mock_api: respx.MockRouter,
    auth: dict[str, str],
    status: int,
    code: int,
) -> None:
    mock_api.get(GEO).mock(return_value=httpx.Response(status))
    r = await client.get("/api/v1/locations/search", params={"q": "Delhi"}, headers=auth)
    assert r.status_code == code


async def test_provider_malformed_payload(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, auth: dict[str, str]
) -> None:
    mock_api.get(GEO).mock(return_value=httpx.Response(200, json={"results": [{"id": "x"}]}))
    r = await client.get("/api/v1/locations/search", params={"q": "Delhi"}, headers=auth)
    assert r.status_code == 502


async def test_provider_failure_leaks_no_internal_text(
    client: httpx.AsyncClient, mock_api: respx.MockRouter, auth: dict[str, str]
) -> None:
    mock_api.get(GEO).mock(side_effect=httpx.ConnectError("10.1.2.3 refused"))
    r = await client.get("/api/v1/locations/search", params={"q": "Delhi"}, headers=auth)
    assert r.status_code == 502 and "10.1.2.3" not in r.text


async def test_rate_limit(
    jwks_document: dict[str, Any], mock_api: respx.MockRouter, make_token: Callable[..., str]
) -> None:
    from tests.conftest import SUPABASE_URL, TEST_ORIGIN

    s = Settings(
        _env_file=None,
        app_env="test",
        cors_allowed_origins=[TEST_ORIGIN],
        supabase_url=SUPABASE_URL,
        supabase_anon_key="k",
        supabase_jwt_jwks_url=JWKS_URL,
        geocoding_rate_limit_per_minute=2,
    )
    mock_api.get(JWKS_URL).mock(return_value=httpx.Response(200, json=jwks_document))
    mock_api.get(GEO).mock(return_value=httpx.Response(200, json={"results": []}))
    app = create_app(s)
    headers = {"Authorization": f"Bearer {make_token()}"}
    async with app.router.lifespan_context(app):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://t"
        ) as c:
            codes = [
                (await c.get("/api/v1/locations/search?q=delhi", headers=headers)).status_code
                for _ in range(3)
            ]
    assert codes == [200, 200, 429]
