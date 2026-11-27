"""Normalized domain contracts for environmental data.
Provider responses are mapped to these contracts and never leak raw payloads.
"""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.domain.environmental.enums import (
    AQICategory,
    Pollutant,
    QualityStatus,
)


class PollutantMeasurementDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    pollutant: Pollutant
    value: float | None = None
    unit: str
    averaging_period: str | None = None  # e.g., "24h", "8h", "1h", "instantaneous"
    quality_status: QualityStatus = QualityStatus.VALID
    sub_index: int | None = None


class StationObservationDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    station_id: str
    station_name: str
    city: str
    state: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    observed_at: datetime | None = None
    fetched_at: datetime
    reported_aqi: int | None = None
    reported_aqi_category: AQICategory | None = None
    dominant_pollutant: Pollutant | None = None
    measurements: list[PollutantMeasurementDomain] = Field(default_factory=list)
    quality_status: QualityStatus = QualityStatus.VALID
    attribution: str


class HourlyForecastPointDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    valid_at: datetime
    pollutant: Pollutant
    value: float | None = None
    unit: str = "µg/m³"
    quality_status: QualityStatus = QualityStatus.VALID


class CurrentWeatherDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    observed_at: datetime
    temperature_c: float | None = None
    relative_humidity_pct: float | None = None
    wind_speed_kmh: float | None = None
    wind_direction_deg: float | None = None
    precipitation_mm: float | None = None
    attribution: str


class HourlyWeatherPointDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    valid_at: datetime
    temperature_c: float | None = None
    relative_humidity_pct: float | None = None
    wind_speed_kmh: float | None = None
    wind_direction_deg: float | None = None
    precipitation_mm: float | None = None


class NearestStationDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    station_id: str
    station_name: str
    city: str
    approximate_distance_km: float
    distance_caveat: str = (
        "A monitoring station's reading is not necessarily the air quality inside your "
        "home or on your exact street."
    )
