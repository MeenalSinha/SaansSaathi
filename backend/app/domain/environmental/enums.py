"""Environmental domain enumerations following Phase 0 specifications."""

from enum import StrEnum


class DataKind(StrEnum):
    OBSERVATION = "observation"
    FORECAST = "forecast"
    HISTORICAL_OBSERVATION = "historical_observation"
    DERIVED = "derived"


class QualityStatus(StrEnum):
    VALID = "valid"
    PARTIAL = "partial"
    STALE = "stale"
    SUSPECT = "suspect"
    INVALID = "invalid"
    UNAVAILABLE = "unavailable"


class Pollutant(StrEnum):
    PM2_5 = "pm2_5"
    PM10 = "pm10"
    NO2 = "no2"
    SO2 = "so2"
    CO = "co"
    O3 = "o3"
    NH3 = "nh3"
    PB = "pb"


class AQICategory(StrEnum):
    GOOD = "good"
    SATISFACTORY = "satisfactory"
    MODERATE = "moderate"
    POOR = "poor"
    VERY_POOR = "very_poor"
    SEVERE = "severe"


class AQISource(StrEnum):
    OFFICIAL_CPCB = "official_cpcb"
    CALCULATED_CPCB = "calculated_cpcb"
