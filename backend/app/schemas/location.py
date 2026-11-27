from __future__ import annotations

from pydantic import BaseModel

from app.domain.vocab import PrecisionLevel


class SuggestedLocation(BaseModel):
    label: str
    locality: str | None
    city: str
    region: str | None
    country_code: str
    precision_level: PrecisionLevel = PrecisionLevel.LOCALITY


class LocationCandidate(BaseModel):
    provider_id: int
    name: str
    feature_code: str | None
    admin1: str | None
    admin2: str | None
    admin3: str | None
    country: str | None
    country_code: str | None
    latitude: float
    longitude: float
    description: str
    suggested: SuggestedLocation


class LocationSearchResult(BaseModel):
    query: str
    results: list[LocationCandidate]
    attribution: str
