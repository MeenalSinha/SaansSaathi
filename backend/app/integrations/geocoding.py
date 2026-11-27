"""Open-Meteo Geocoding adapter. Provider payloads are normalised here and never leak to callers."""

from __future__ import annotations

import logging
from typing import Any

import httpx

from app.core.config import Settings
from app.core.exceptions import (
    RateLimitedError,
    UpstreamError,
    UpstreamTimeoutError,
)

logger = logging.getLogger("app.geocoding")


class RawCandidate:
    __slots__ = (
        "admin1", "admin2", "admin3", "country", "country_code", "feature_code",
        "latitude", "longitude", "name", "provider_id",
    )  # fmt: skip

    def __init__(self, item: dict[str, Any]) -> None:
        self.provider_id: int = int(item["id"])
        self.name: str = str(item["name"])
        self.latitude: float = float(item["latitude"])
        self.longitude: float = float(item["longitude"])
        self.feature_code: str | None = item.get("feature_code")
        self.admin1: str | None = item.get("admin1")
        self.admin2: str | None = item.get("admin2")
        self.admin3: str | None = item.get("admin3")
        self.country: str | None = item.get("country")
        self.country_code: str | None = item.get("country_code")


class GeocodingClient:
    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        self._settings = settings
        self._client = client

    async def search(self, query: str) -> list[RawCandidate]:
        s = self._settings
        params: dict[str, str | int] = {
            "name": query,
            "count": s.geocoding_result_limit,
            "language": s.geocoding_language,
            "format": "json",
        }
        if s.geocoding_country_code:
            params["countryCode"] = s.geocoding_country_code
        last_error: Exception = UpstreamError("The location service is unavailable.")
        for _ in range(s.provider_max_retries + 1):
            try:
                response = await self._client.get(
                    str(s.open_meteo_geocoding_base_url), params=params
                )
            except httpx.TimeoutException as exc:
                last_error = UpstreamTimeoutError("The location service did not respond in time.")
                last_error.__cause__ = exc
                continue
            except httpx.HTTPError as exc:
                last_error = UpstreamError("The location service is unreachable.")
                last_error.__cause__ = exc
                continue
            if response.status_code == 429:
                raise RateLimitedError("The location service is busy. Please try again shortly.")
            if response.status_code >= 500:
                last_error = UpstreamError("The location service returned an error.")
                continue
            if response.status_code >= 400:
                raise UpstreamError("The location service rejected the request.")
            return self._parse(response)
        logger.warning("geocoding failed", extra={"attempts": s.provider_max_retries + 1})
        raise last_error

    @staticmethod
    def _parse(response: httpx.Response) -> list[RawCandidate]:
        try:
            document = response.json()
            items = document.get("results") or []
            return [RawCandidate(item) for item in items]
        except (ValueError, KeyError, TypeError, AttributeError) as exc:
            raise UpstreamError("The location service returned an invalid response.") from exc
