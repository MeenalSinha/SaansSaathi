"""Open-Meteo Air Quality API client for model-based hourly pollutant forecasts.

Reference: Source S04 (Open-Meteo Air Quality API).
Strict constraints:
- Uses CAMS Global model parameters.
- Does NOT relabel European or US AQI as Indian National AQI.
- Missing values remain None; never filled with zeroes.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

import httpx

from app.core.config import Settings
from app.core.exceptions import RateLimitedError, UpstreamError, UpstreamTimeoutError
from app.domain.environmental.contracts import HourlyForecastPointDomain
from app.domain.environmental.enums import Pollutant, QualityStatus

logger = logging.getLogger("app.open_meteo.air_quality")

# Mapping from Open-Meteo hourly parameter name to domain Pollutant enum
OPEN_METEO_POLLUTANT_MAP: dict[str, Pollutant] = {
    "pm2_5": Pollutant.PM2_5,
    "pm10": Pollutant.PM10,
    "nitrogen_dioxide": Pollutant.NO2,
    "sulphur_dioxide": Pollutant.SO2,
    "carbon_monoxide": Pollutant.CO,
    "ozone": Pollutant.O3,
}


class OpenMeteoAirQualityClient:
    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        self._settings = settings
        self._client = client

    async def fetch_forecast(
        self, latitude: float, longitude: float, forecast_days: int = 3
    ) -> list[HourlyForecastPointDomain]:
        s = self._settings
        hourly_params = ",".join(OPEN_METEO_POLLUTANT_MAP.keys())
        params: dict[str, Any] = {
            "latitude": round(latitude, s.location_coordinate_decimals),
            "longitude": round(longitude, s.location_coordinate_decimals),
            "hourly": hourly_params,
            "forecast_days": min(max(1, forecast_days), 5),
            "timezone": "Asia/Kolkata",
        }

        last_error: Exception = UpstreamError("Air quality forecast service is unavailable.")
        for _ in range(s.provider_max_retries + 1):
            try:
                response = await self._client.get(
                    str(s.open_meteo_air_quality_base_url),
                    params=params,
                    timeout=s.provider_timeout_seconds,
                )
            except httpx.TimeoutException as exc:
                last_error = UpstreamTimeoutError("Air quality forecast service timed out.")
                last_error.__cause__ = exc
                continue
            except httpx.HTTPError as exc:
                last_error = UpstreamError("Air quality forecast service is unreachable.")
                last_error.__cause__ = exc
                continue

            if response.status_code == 429:
                raise RateLimitedError("Forecast service rate limit reached. Try again shortly.")
            if response.status_code >= 500:
                last_error = UpstreamError("Forecast service reported an internal error.")
                continue
            if response.status_code >= 400:
                raise UpstreamError("Forecast service rejected the coordinates.")

            return self._parse_forecast(response)

        raise last_error

    def _parse_forecast(self, response: httpx.Response) -> list[HourlyForecastPointDomain]:
        try:
            data = response.json()
            hourly = data.get("hourly", {})
            times: list[str] = hourly.get("time", [])
            points: list[HourlyForecastPointDomain] = []
            tz = ZoneInfo("Asia/Kolkata")

            for idx, time_str in enumerate(times):
                try:
                    # ISO 8601 local time string like "2026-11-28T00:00"
                    dt_naive = datetime.fromisoformat(time_str)
                    dt_aware = dt_naive.replace(tzinfo=tz)
                except ValueError:
                    continue

                for api_param, pollutant_enum in OPEN_METEO_POLLUTANT_MAP.items():
                    series = hourly.get(api_param, [])
                    raw_val = series[idx] if idx < len(series) else None
                    val = float(raw_val) if raw_val is not None else None
                    points.append(
                        HourlyForecastPointDomain(
                            valid_at=dt_aware,
                            pollutant=pollutant_enum,
                            value=val,
                            unit="µg/m³",
                            quality_status=QualityStatus.VALID
                            if val is not None
                            else QualityStatus.UNAVAILABLE,
                        )
                    )

            return points
        except Exception as exc:
            logger.error("Failed to parse Open-Meteo air quality response", exc_info=True)
            raise UpstreamError("Invalid response from air quality forecast service.") from exc
