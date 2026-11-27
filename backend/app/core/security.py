"""Supabase JWT verification against the project's JWKS.

Signatures are always verified; payloads are never trusted on decode alone. The user identity
used anywhere in the application is the ``sub`` claim of a verified token.
"""

from __future__ import annotations

import asyncio
import logging
import time
from dataclasses import dataclass, field
from typing import Any
from uuid import UUID

import httpx
import jwt
from jwt import PyJWK

from app.core.config import Settings
from app.core.exceptions import AuthenticationError, NotConfiguredError, ServiceUnavailableError

logger = logging.getLogger("app.security")

_MIN_REFRESH_INTERVAL = 30.0


@dataclass(frozen=True)
class AuthenticatedUser:
    id: UUID
    email: str | None
    access_token: str = field(repr=False)


class JwksCache:
    def __init__(self, url: str, ttl_seconds: int, client: httpx.AsyncClient) -> None:
        self._url = url
        self._ttl = ttl_seconds
        self._client = client
        self._keys: dict[str, PyJWK] = {}
        self._fetched_at = 0.0
        self._lock = asyncio.Lock()

    async def _refresh(self) -> None:
        try:
            response = await self._client.get(self._url)
            response.raise_for_status()
            document = response.json()
            keys = {
                item["kid"]: PyJWK.from_dict(item)
                for item in document.get("keys", [])
                if "kid" in item
            }
        except (httpx.HTTPError, ValueError, KeyError, jwt.PyJWTError) as exc:
            logger.warning("jwks refresh failed", extra={"error_type": type(exc).__name__})
            raise ServiceUnavailableError(
                "Authentication keys are temporarily unavailable."
            ) from exc
        self._keys = keys
        self._fetched_at = time.monotonic()

    async def get_key(self, kid: str) -> PyJWK:
        age = time.monotonic() - self._fetched_at
        if kid in self._keys and age < self._ttl:
            return self._keys[kid]
        async with self._lock:
            age = time.monotonic() - self._fetched_at
            stale = kid not in self._keys or age >= self._ttl
            # An unknown kid may mean key rotation, but never refetch more than once per interval.
            if stale and (age >= _MIN_REFRESH_INTERVAL or not self._keys):
                await self._refresh()
        key = self._keys.get(kid)
        if key is None:
            raise AuthenticationError("Invalid or expired token.")
        return key


async def verify_access_token(token: str, settings: Settings, jwks: JwksCache) -> AuthenticatedUser:
    if not settings.supabase_configured or settings.jwt_issuer is None:
        raise NotConfiguredError("Authentication is not configured on the server.")
    invalid = AuthenticationError("Invalid or expired token.")
    try:
        header = jwt.get_unverified_header(token)
    except jwt.PyJWTError as exc:
        raise invalid from exc
    algorithm = header.get("alg")
    kid = header.get("kid")
    if algorithm not in settings.supabase_jwt_algorithms or not isinstance(kid, str):
        raise invalid
    key = await jwks.get_key(kid)
    try:
        claims: dict[str, Any] = jwt.decode(
            token,
            key.key,
            algorithms=[algorithm],
            audience=settings.supabase_jwt_audience,
            issuer=settings.jwt_issuer,
            options={"require": ["exp", "sub", "iss", "aud"]},
        )
        user_id = UUID(str(claims["sub"]))
    except (jwt.PyJWTError, ValueError) as exc:
        raise invalid from exc
    if claims.get("role") != "authenticated":
        raise invalid
    email = claims.get("email")
    return AuthenticatedUser(
        id=user_id, email=email if isinstance(email, str) else None, access_token=token
    )
