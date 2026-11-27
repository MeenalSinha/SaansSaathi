"""Thin PostgREST client. Every call carries the *end user's* JWT so Postgres Row Level Security
is evaluated for that user. The service-role key is never used here."""

from __future__ import annotations

import logging
from typing import Any

import httpx

from app.core.config import Settings
from app.core.exceptions import (
    AppError,
    AuthenticationError,
    AuthorizationError,
    ConflictError,
    NotConfiguredError,
    NotFoundError,
    ServiceUnavailableError,
    ValidationFailedError,
)

logger = logging.getLogger("app.supabase")


class SupabaseRest:
    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        self._settings = settings
        self._client = client

    def _headers(self, token: str, prefer: str | None) -> dict[str, str]:
        anon = self._settings.supabase_anon_key
        if anon is None:
            raise NotConfiguredError("The database is not configured on the server.")
        headers = {
            "apikey": anon.get_secret_value(),
            "Authorization": f"Bearer {token}",
            "Accept": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    async def request(
        self,
        method: str,
        path: str,
        token: str,
        *,
        params: dict[str, str] | None = None,
        json: Any = None,
        prefer: str | None = None,
    ) -> Any:
        base = self._settings.rest_base_url
        if base is None:
            raise NotConfiguredError("The database is not configured on the server.")
        try:
            response = await self._client.request(
                method,
                f"{base}/{path.lstrip('/')}",
                params=params,
                json=json,
                headers=self._headers(token, prefer),
            )
        except httpx.TimeoutException as exc:
            raise ServiceUnavailableError("The database did not respond in time.") from exc
        except httpx.HTTPError as exc:
            raise ServiceUnavailableError("The database is unreachable.") from exc
        return self._handle(response)

    @staticmethod
    def _handle(response: httpx.Response) -> Any:
        if response.is_success:
            if response.status_code == 204 or not response.content:
                return None
            return response.json()
        status = response.status_code
        try:
            body = response.json()
        except ValueError:
            body = {}
        code = str(body.get("code", "")) if isinstance(body, dict) else ""
        logger.warning("postgrest error", extra={"status": status, "pg_code": code})
        mapped: AppError
        if status == 401:
            mapped = AuthenticationError("Your session is no longer valid.")
        elif status == 403 or code in {"42501", "PT403"}:
            mapped = AuthorizationError()
        elif status == 404 or code == "PT404":
            mapped = NotFoundError()
        elif status == 409 or code.startswith("23") or code == "PT409":
            mapped = ConflictError("The data conflicts with an existing record.")
        elif status in {400, 422} and code.startswith(("22", "23")):
            mapped = ValidationFailedError("The data violates a database rule.")
        elif status >= 500:
            mapped = ServiceUnavailableError("The database returned an error.")
        else:
            mapped = ServiceUnavailableError("The database request could not be completed.")
        raise mapped
