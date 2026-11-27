"""Test fixtures. Everything here is test-only: locally generated signing keys and HTTP mocks.
None of it is importable from application code."""

from __future__ import annotations

import json
import time
import uuid
from collections.abc import AsyncIterator, Callable
from typing import Any

import httpx
import jwt
import pytest
import respx
from app.core.config import Settings
from app.main import create_app
from cryptography.hazmat.primitives.asymmetric import ec
from jwt.algorithms import ECAlgorithm

SUPABASE_URL = "https://project.test.invalid"
JWKS_URL = f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json"
ISSUER = f"{SUPABASE_URL}/auth/v1"
KID = "test-key-1"
TEST_ORIGIN = "http://localhost:3000"


@pytest.fixture(scope="session")
def signing_key() -> ec.EllipticCurvePrivateKey:
    return ec.generate_private_key(ec.SECP256R1())


@pytest.fixture(scope="session")
def other_key() -> ec.EllipticCurvePrivateKey:
    return ec.generate_private_key(ec.SECP256R1())


@pytest.fixture(scope="session")
def jwks_document(signing_key: ec.EllipticCurvePrivateKey) -> dict[str, Any]:
    jwk = json.loads(ECAlgorithm.to_jwk(signing_key.public_key()))
    jwk.update({"kid": KID, "alg": "ES256", "use": "sig"})
    return {"keys": [jwk]}


@pytest.fixture
def settings() -> Settings:
    return Settings(
        _env_file=None,
        app_env="test",
        cors_allowed_origins=[TEST_ORIGIN],
        supabase_url=SUPABASE_URL,
        supabase_anon_key="anon-test-key",
        supabase_jwt_jwks_url=JWKS_URL,
        supabase_service_role_key=None,
        provider_max_retries=1,
        geocoding_rate_limit_per_minute=100,
    )


@pytest.fixture
def make_token(signing_key: ec.EllipticCurvePrivateKey) -> Callable[..., str]:
    def _make(
        sub: str | None = None,
        *,
        key: ec.EllipticCurvePrivateKey | None = None,
        exp_in: int = 3600,
        iss: str = ISSUER,
        aud: str = "authenticated",
        role: str = "authenticated",
        kid: str = KID,
        alg: str = "ES256",
        extra: dict[str, Any] | None = None,
        drop: tuple[str, ...] = (),
    ) -> str:
        now = int(time.time())
        claims: dict[str, Any] = {
            "sub": sub or str(uuid.uuid4()),
            "email": "person@example.test",
            "iss": iss,
            "aud": aud,
            "role": role,
            "iat": now,
            "exp": now + exp_in,
        }
        claims.update(extra or {})
        for name in drop:
            claims.pop(name, None)
        return jwt.encode(claims, key or signing_key, algorithm=alg, headers={"kid": kid})

    return _make


@pytest.fixture
async def mock_api() -> AsyncIterator[respx.MockRouter]:
    with respx.mock(assert_all_called=False) as router:
        yield router


@pytest.fixture
async def client(
    settings: Settings, jwks_document: dict[str, Any], mock_api: respx.MockRouter
) -> AsyncIterator[httpx.AsyncClient]:
    mock_api.get(JWKS_URL).mock(return_value=httpx.Response(200, json=jwks_document))
    app = create_app(settings)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://api.test") as c:
            yield c
