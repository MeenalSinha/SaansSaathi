import uuid
from collections.abc import Callable
from typing import Any

import httpx
import pytest
import respx
from app.core.config import Settings
from app.core.exceptions import AuthenticationError, NotConfiguredError, ServiceUnavailableError
from app.core.security import JwksCache, verify_access_token

from tests.conftest import JWKS_URL

pytestmark = pytest.mark.asyncio


@pytest.fixture
async def cache(mock_api: respx.MockRouter, jwks_document: dict[str, Any]) -> Any:
    mock_api.get(JWKS_URL).mock(return_value=httpx.Response(200, json=jwks_document))
    async with httpx.AsyncClient() as http:
        yield JwksCache(JWKS_URL, 600, http)


async def test_valid_token(
    settings: Settings, cache: JwksCache, make_token: Callable[..., str]
) -> None:
    sub = str(uuid.uuid4())
    user = await verify_access_token(make_token(sub), settings, cache)
    assert str(user.id) == sub and user.email == "person@example.test"
    assert "eyJ" not in repr(user)


@pytest.mark.parametrize(
    "kwargs",
    [
        {"exp_in": -10},
        {"iss": "https://evil.example/auth/v1"},
        {"aud": "anon"},
        {"role": "service_role"},
        {"drop": ("sub",)},
        {"drop": ("exp",)},
        {"sub": "not-a-uuid"},
        {"kid": "unknown"},
    ],
)
async def test_rejects_bad_claims(
    settings: Settings, cache: JwksCache, make_token: Callable[..., str], kwargs: dict[str, Any]
) -> None:
    with pytest.raises(AuthenticationError):
        await verify_access_token(make_token(**kwargs), settings, cache)


async def test_rejects_wrong_signature(
    settings: Settings, cache: JwksCache, make_token: Callable[..., str], other_key: Any
) -> None:
    with pytest.raises(AuthenticationError):
        await verify_access_token(make_token(key=other_key), settings, cache)


async def test_rejects_garbage_and_alg_none(settings: Settings, cache: JwksCache) -> None:
    for token in ("garbage", "a.b.c", ""):
        with pytest.raises(AuthenticationError):
            await verify_access_token(token, settings, cache)


async def test_rejects_hs256_confusion(settings: Settings, cache: JwksCache) -> None:
    import jwt

    forged = jwt.encode(
        {
            "sub": str(uuid.uuid4()),
            "aud": "authenticated",
            "exp": 9999999999,
            "iss": settings.jwt_issuer,
        },
        "x" * 40,
        algorithm="HS256",
        headers={"kid": "test-key-1"},
    )
    with pytest.raises(AuthenticationError):
        await verify_access_token(forged, settings, cache)


async def test_jwks_outage_is_503_not_401(
    settings: Settings, mock_api: respx.MockRouter, make_token: Callable[..., str]
) -> None:
    mock_api.get(JWKS_URL).mock(return_value=httpx.Response(500))
    async with httpx.AsyncClient() as http:
        with pytest.raises(ServiceUnavailableError):
            await verify_access_token(make_token(), settings, JwksCache(JWKS_URL, 600, http))


async def test_not_configured() -> None:
    async with httpx.AsyncClient() as http:
        with pytest.raises(NotConfiguredError):
            await verify_access_token(
                "x", Settings(_env_file=None), JwksCache("http://x", 600, http)
            )
