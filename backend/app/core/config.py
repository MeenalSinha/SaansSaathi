"""Centralised, validated configuration.

All environment-dependent values are read here and nowhere else. Optional integrations
that are not configured stay ``None``; nothing is silently replaced by a fictional value.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Annotated, Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import AnyHttpUrl, Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

AppEnv = Literal["development", "test", "staging", "production"]

_DEFAULT_GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"


def _split_csv(value: object) -> object:
    if isinstance(value, str):
        return [item.strip() for item in value.split(",") if item.strip()]
    return value


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "SaansSaathi API"
    app_env: AppEnv = "development"
    app_host: str = "127.0.0.1"
    app_port: int = Field(default=8000, ge=1, le=65535)
    app_log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"
    cors_allowed_origins: Annotated[list[str], NoDecode] = Field(default_factory=list)

    supabase_url: AnyHttpUrl | None = None
    supabase_anon_key: SecretStr | None = None
    supabase_service_role_key: SecretStr | None = None
    supabase_jwt_jwks_url: AnyHttpUrl | None = None
    supabase_jwt_issuer: str | None = None
    supabase_jwt_audience: str = "authenticated"
    supabase_jwt_algorithms: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["ES256", "RS256"]
    )
    jwks_cache_ttl_seconds: int = Field(default=600, ge=30)

    default_timezone: str = "Asia/Kolkata"
    default_currency: str = Field(default="INR", min_length=3, max_length=3)
    default_language: str = "en"
    supported_languages: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["en", "hi"]
    )
    max_household_size: int = Field(default=20, ge=1, le=100)
    max_monthly_budget_inr: int = Field(default=1_000_000, ge=0)
    max_commute_distance_km: float = Field(default=500, gt=0)
    max_trips_per_week: int = Field(default=100, ge=1)
    location_coordinate_decimals: int = Field(default=2, ge=0, le=3)
    default_latitude: float = Field(default=28.6139, ge=-90.0, le=90.0)
    default_longitude: float = Field(default=77.2090, ge=-180.0, le=180.0)

    open_meteo_geocoding_base_url: AnyHttpUrl = AnyHttpUrl(_DEFAULT_GEOCODING_URL)
    geocoding_country_code: str | None = Field(default="IN", min_length=2, max_length=2)
    geocoding_result_limit: int = Field(default=10, ge=1, le=50)
    geocoding_min_query_length: int = Field(default=2, ge=1, le=10)
    geocoding_language: str = "en"
    geocoding_rate_limit_per_minute: int = Field(default=30, ge=1)
    provider_timeout_seconds: float = Field(default=8, gt=0, le=60)
    provider_max_retries: int = Field(default=1, ge=0, le=5)

    # Environmental Providers & Caching (Phases 4-6)
    data_gov_in_api_key: SecretStr | None = None
    data_gov_in_resource_id: str | None = Field(default="3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69")
    data_gov_in_base_url: AnyHttpUrl = AnyHttpUrl("https://api.data.gov.in/resource")
    open_meteo_air_quality_base_url: AnyHttpUrl = AnyHttpUrl(
        "https://air-quality-api.open-meteo.com/v1/air-quality"
    )
    open_meteo_weather_base_url: AnyHttpUrl = AnyHttpUrl("https://api.open-meteo.com/v1/forecast")
    open_meteo_air_quality_attribution: str = (
        "Air quality forecasts by Open-Meteo.com (CAMS Global model)."
    )
    open_meteo_weather_attribution: str = "Weather data by Open-Meteo.com."
    cpcb_attribution: str = (
        "Station observations from Central Pollution Control Board (CPCB) via data.gov.in."
    )

    cpcb_cache_ttl_seconds: int = Field(default=600, ge=30)
    forecast_cache_ttl_seconds: int = Field(default=2700, ge=60)
    weather_cache_ttl_seconds: int = Field(default=2700, ge=60)
    stale_observation_threshold_minutes: int = Field(default=180, ge=30)
    stale_forecast_threshold_minutes: int = Field(default=360, ge=60)
    recommendation_rules_dir: str | None = None

    # Reserved slots for later phases. Intentionally unused in Phases 1-6.
    google_genai_api_key: SecretStr | None = None
    gemini_model_id: str | None = None

    @field_validator(
        "cors_allowed_origins", "supabase_jwt_algorithms", "supported_languages", mode="before"
    )
    @classmethod
    def _csv(cls, value: object) -> object:
        return _split_csv(value)

    @field_validator(
        "supabase_url",
        "supabase_jwt_jwks_url",
        "supabase_anon_key",
        "supabase_service_role_key",
        "supabase_jwt_issuer",
        "geocoding_country_code",
        "data_gov_in_api_key",
        "data_gov_in_resource_id",
        "recommendation_rules_dir",
        mode="before",
    )
    @classmethod
    def _blank_to_none(cls, value: object) -> object:
        return None if isinstance(value, str) and not value.strip() else value

    @field_validator("default_timezone")
    @classmethod
    def _valid_timezone(cls, value: str) -> str:
        try:
            ZoneInfo(value)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise ValueError(f"unknown IANA timezone: {value}") from exc
        return value

    @field_validator("geocoding_country_code")
    @classmethod
    def _upper_country(cls, value: str | None) -> str | None:
        return value.upper() if value else value

    @model_validator(mode="after")
    def _cross_checks(self) -> Settings:
        if self.default_language not in self.supported_languages:
            raise ValueError("DEFAULT_LANGUAGE must be listed in SUPPORTED_LANGUAGES")
        if any(
            alg.lower() in {"none", "hs256", "hs384", "hs512"}
            for alg in self.supabase_jwt_algorithms
        ):
            raise ValueError("SUPABASE_JWT_ALGORITHMS must be asymmetric (JWKS-verified)")
        if self.app_env in {"staging", "production"}:
            required: dict[str, object] = {
                "SUPABASE_URL": self.supabase_url,
                "SUPABASE_ANON_KEY": self.supabase_anon_key,
                "SUPABASE_JWT_JWKS_URL": self.supabase_jwt_jwks_url,
                "CORS_ALLOWED_ORIGINS": self.cors_allowed_origins or None,
            }
            missing = [name for name, value in required.items() if value is None]
            if missing:
                raise ValueError(
                    f"missing required settings for {self.app_env}: {', '.join(missing)}"
                )
            if "*" in self.cors_allowed_origins:
                raise ValueError("wildcard CORS origins are not allowed outside development")
        return self

    @property
    def supabase_configured(self) -> bool:
        return all([self.supabase_url, self.supabase_anon_key, self.supabase_jwt_jwks_url])

    @property
    def jwt_issuer(self) -> str | None:
        if self.supabase_jwt_issuer:
            return self.supabase_jwt_issuer
        if self.supabase_url:
            return f"{str(self.supabase_url).rstrip('/')}/auth/v1"
        return None

    @property
    def rest_base_url(self) -> str | None:
        return f"{str(self.supabase_url).rstrip('/')}/rest/v1" if self.supabase_url else None

    @property
    def auth_admin_base_url(self) -> str | None:
        return f"{str(self.supabase_url).rstrip('/')}/auth/v1/admin" if self.supabase_url else None


@lru_cache
def get_settings() -> Settings:
    return Settings()
