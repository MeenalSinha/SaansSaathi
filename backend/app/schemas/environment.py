"""Pydantic schemas for Environmental Intelligence APIs (Phases 4 & 5)."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PollutantCard(BaseModel):
    model_config = ConfigDict(frozen=True)

    key: str
    display_name: str
    value: float | None = None
    unit: str
    averaging_period: str | None = None
    data_kind: str = "observation"  # "observation" | "forecast"
    source: str
    observed_at: datetime | None = None
    quality_status: str = "valid"  # "valid" | "partial" | "stale" | "suspect" | "unavailable"
    sub_index: int | None = None
    category: str | None = None


class WeatherSummary(BaseModel):
    model_config = ConfigDict(frozen=True)

    temperature_c: float | None = None
    relative_humidity_pct: float | None = None
    wind_speed_kmh: float | None = None
    wind_direction_deg: float | None = None
    precipitation_mm: float | None = None
    observed_at: datetime | None = None
    attribution: str = "Weather data by Open-Meteo.com."


class HourlyForecastPoint(BaseModel):
    model_config = ConfigDict(frozen=True)

    valid_at: datetime
    pm2_5: float | None = None
    pm10: float | None = None
    no2: float | None = None
    so2: float | None = None
    co: float | None = None
    o3: float | None = None


class StationInfo(BaseModel):
    model_config = ConfigDict(frozen=True)

    station_id: str
    station_name: str
    city: str
    approximate_distance_km: float | None = None
    distance_caveat: str = (
        "A monitoring station's reading is not necessarily the air quality inside your "
        "home or on your exact street."
    )
    last_observed_at: datetime | None = None


class AQISummary(BaseModel):
    model_config = ConfigDict(frozen=True)

    aqi: int | None = None
    category: str | None = None
    category_key: str | None = None
    dominant_pollutant: str | None = None
    dominant_pollutant_display: str | None = None
    source_type: str = "unavailable"  # "official_reported" | "calculated_cpcb" | "unavailable"
    methodology_version: str = "CPCB National AQI 2014/2026"
    is_insufficient_data: bool = False
    insufficient_reason: str | None = None


class DataFreshness(BaseModel):
    model_config = ConfigDict(frozen=True)

    observation_fetched_at: datetime | None = None
    observation_age_minutes: int | None = None
    is_observation_stale: bool = False
    forecast_fetched_at: datetime | None = None
    is_forecast_stale: bool = False
    status_label: str = "Live data"


class EnvironmentalSummaryResponse(BaseModel):
    model_config = ConfigDict(frozen=True)

    locality: str | None = None
    city: str
    region: str | None = None
    country_code: str = "IN"
    latitude_rounded: float | None = None
    longitude_rounded: float | None = None
    aqi: AQISummary
    station: StationInfo | None = None
    pollutants: list[PollutantCard] = Field(default_factory=list)
    weather: WeatherSummary | None = None
    hourly_forecast: list[HourlyForecastPoint] = Field(default_factory=list)
    freshness: DataFreshness
    attributions: list[str] = Field(default_factory=list)


class CoverageInfo(BaseModel):
    model_config = ConfigDict(frozen=True)

    city: str
    has_nearby_station: bool
    nearest_station_id: str | None = None
    nearest_station_name: str | None = None
    approximate_distance_km: float | None = None
    forecast_available: bool = True
    weather_available: bool = True
