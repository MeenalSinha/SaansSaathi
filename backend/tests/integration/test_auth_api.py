from collections.abc import Callable

import httpx
import pytest

PROTECTED = [
    ("GET", "/api/v1/me"),
    ("GET", "/api/v1/households"),
    ("GET", "/api/v1/locations/search?q=noida"),
    ("GET", "/api/v1/households/6f1c7a0e-0000-4000-8000-000000000001"),
    ("DELETE", "/api/v1/households/6f1c7a0e-0000-4000-8000-000000000001"),
]


@pytest.mark.parametrize(("method", "path"), PROTECTED)
async def test_missing_token_rejected(client: httpx.AsyncClient, method: str, path: str) -> None:
    r = await client.request(method, path)
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "unauthenticated"
    assert r.headers["www-authenticate"] == "Bearer"


@pytest.mark.parametrize(("method", "path"), PROTECTED)
async def test_invalid_token_rejected(client: httpx.AsyncClient, method: str, path: str) -> None:
    r = await client.request(method, path, headers={"Authorization": "Bearer not.a.jwt"})
    assert r.status_code == 401


async def test_expired_token_rejected(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    r = await client.get("/api/v1/me", headers={"Authorization": f"Bearer {make_token(exp_in=-5)}"})
    assert r.status_code == 401 and "expired" in r.json()["error"]["message"].lower()


async def test_wrong_scheme_rejected(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    r = await client.get("/api/v1/me", headers={"Authorization": f"Basic {make_token()}"})
    assert r.status_code == 401


async def test_me_returns_identity_from_token_only(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    sub = "6f1c7a0e-1111-4222-8333-444444444444"
    r = await client.get(
        "/api/v1/me",
        headers={"Authorization": f"Bearer {make_token(sub)}", "X-User-Id": "someone-else"},
    )
    assert r.status_code == 200 and r.json()["data"]["id"] == sub


async def test_account_delete_disabled_without_service_key(
    client: httpx.AsyncClient, make_token: Callable[..., str]
) -> None:
    r = await client.post(
        "/api/v1/account/delete",
        json={"confirm": True},
        headers={"Authorization": f"Bearer {make_token()}"},
    )
    assert r.status_code == 503 and r.json()["error"]["code"] == "not_configured"
    bad = await client.post(
        "/api/v1/account/delete",
        json={"confirm": False},
        headers={"Authorization": f"Bearer {make_token()}"},
    )
    assert bad.status_code == 422
