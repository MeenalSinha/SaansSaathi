from __future__ import annotations

import time
from collections import defaultdict, deque
from uuid import UUID

from app.core.config import Settings
from app.core.exceptions import RateLimitedError, ValidationFailedError
from app.integrations.geocoding import GeocodingClient, RawCandidate
from app.schemas.location import LocationCandidate, LocationSearchResult, SuggestedLocation

_CITY_FEATURE_CODES = {"PPLC", "PPLA", "PPLA2", "PPLA3", "PPLG"}
MAX_QUERY_LENGTH = 100
MIN_PRINTABLE_ASCII = 32
ATTRIBUTION = "Location search by Open-Meteo.com (geocoding data from GeoNames)."


class SlidingWindowLimiter:
    """In-process per-user limiter. Single-instance only; see docs for the production caveat."""

    def __init__(self, limit: int, window_seconds: float = 60.0) -> None:
        self._limit = limit
        self._window = window_seconds
        self._hits: dict[UUID, deque[float]] = defaultdict(deque)

    def check(self, key: UUID) -> None:
        now = time.monotonic()
        hits = self._hits[key]
        while hits and now - hits[0] > self._window:
            hits.popleft()
        if len(hits) >= self._limit:
            raise RateLimitedError()
        hits.append(now)


def _description(c: RawCandidate) -> str:
    parts = [c.name, c.admin3, c.admin2, c.admin1, c.country]
    seen: list[str] = []
    for part in parts:
        if part and part not in seen:
            seen.append(part)
    return ", ".join(seen)


def _suggest(c: RawCandidate) -> SuggestedLocation:
    if c.feature_code in _CITY_FEATURE_CODES:
        city, locality = c.name, None
    else:
        city = c.admin2 or c.admin3 or c.name
        locality = c.name if c.name != city else None
    return SuggestedLocation(
        label=c.name,
        locality=locality,
        city=city,
        region=c.admin1,
        country_code=(c.country_code or "").upper() or "IN",
    )


def _dedupe(items: list[RawCandidate]) -> list[RawCandidate]:
    seen_ids: set[int] = set()
    seen_keys: set[tuple[str, str | None, str | None, float, float]] = set()
    unique: list[RawCandidate] = []
    for c in items:
        key = (c.name.lower(), c.admin1, c.admin2, round(c.latitude, 2), round(c.longitude, 2))
        if c.provider_id in seen_ids or key in seen_keys:
            continue
        seen_ids.add(c.provider_id)
        seen_keys.add(key)
        unique.append(c)
    return unique


class LocationService:
    def __init__(
        self, client: GeocodingClient, settings: Settings, limiter: SlidingWindowLimiter
    ) -> None:
        self._client = client
        self._settings = settings
        self._limiter = limiter

    async def search(self, user_id: UUID, raw_query: str) -> LocationSearchResult:
        query = " ".join(raw_query.split())
        if len(query) < self._settings.geocoding_min_query_length:
            raise ValidationFailedError(
                f"Enter at least {self._settings.geocoding_min_query_length} characters."
            )
        if len(query) > MAX_QUERY_LENGTH or any(ord(ch) < MIN_PRINTABLE_ASCII for ch in query):
            raise ValidationFailedError("The search text is not valid.")
        self._limiter.check(user_id)
        raw = _dedupe(await self._client.search(query))
        results = [
            LocationCandidate(
                provider_id=c.provider_id,
                name=c.name,
                feature_code=c.feature_code,
                admin1=c.admin1,
                admin2=c.admin2,
                admin3=c.admin3,
                country=c.country,
                country_code=c.country_code,
                latitude=c.latitude,
                longitude=c.longitude,
                description=_description(c),
                suggested=_suggest(c),
            )
            for c in raw
        ]
        return LocationSearchResult(query=query, results=results, attribution=ATTRIBUTION)
