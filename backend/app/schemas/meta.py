from __future__ import annotations

from pydantic import BaseModel


class OptionsOut(BaseModel):
    commute_modes: list[str]
    private_vehicle_modes: list[str]
    vehicle_types: list[str]
    fuel_types: list[str]
    other_activities: list[str]
    distance_units: list[str]
    temperature_units: list[str]
    supported_languages: list[str]
    default_language: str
    default_timezone: str
    currency: str
    max_household_size: int
    max_monthly_budget: int
    max_commute_distance_km: float
    max_trips_per_week: int
    coordinate_decimals: int
    geocoding_min_query_length: int


class HealthCheck(BaseModel):
    status: str


class LiveOut(BaseModel):
    status: str
    service: str
    environment: str


class ReadyOut(BaseModel):
    status: str
    checks: dict[str, HealthCheck]


class MeOut(BaseModel):
    id: str
    email: str | None
