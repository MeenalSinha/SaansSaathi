"""Open-Meteo Weather API client for contextual weather information.

Reference: Source S15 (Open-Meteo Weather Forecast API).
Weather data is strictly contextual; it is never used as a proxy for pollutant measurement.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

import httpx

from app.core.config import Settings
from app.core.exceptions import RateLimitedError, UpstreamError, UpstreamTimeoutError
from app.domain.environmental.contracts import CurrentWeatherDomain, HourlyWeatherPointDomain

logger = logging.getLogger("app.open_meteo.weather")


class OpenMeteoWeatherClient:
    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        self._settings = settings
        self._client = client

    async def fetch_weather(
        self, latitude: float, longitude: float, forecast_days: int = 3
    ) -> tuple[CurrentWeatherDomain | None, list[HourlyWeatherPointDomain]]:
        s = self._settings
        vars_list = (
            "temperature_2m,relative_humidity_2m,precipitation,"
            "wind_speed_10m,wind_direction_10m"
        )
        params: dict[str, Any] = {
            "latitude": round(latitude, s.location_coordinate_decimals),
            "longitude": round(longitude, s.location_coordinate_decimals),
            "current": vars_list,
            "hourly": vars_list,
            "forecast_days": min(max(1, forecast_days), 5),
            "timezone": "Asia/Kolkata",
        }

        last_error: Exception = UpstreamError("Weather forecast service is unavailable.")
        for _ in range(s.provider_max_retries + 1):
            try:
                response = await self._client.get(
                    str(s.open_meteo_weather_base_url),
                    params=params,
                    timeout=s.provider_timeout_seconds,
                )
            except httpx.TimeoutException as exc:
                last_error = UpstreamTimeoutError("Weather service timed out.")
                last_error.__cause__ = exc
                continue
            except httpx.HTTPError as exc:
                last_error = UpstreamError("Weather service is unreachable.")
                last_error.__cause__ = exc
                continue

            if response.status_code == 429:
                raise RateLimitedError("Weather service rate limit reached. Try again shortly.")
            if response.status_code >= 500:
                last_error = UpstreamError("Weather service reported an internal error.")
                continue
            if response.status_code >= 400:
                raise UpstreamError("Weather service rejected the coordinates.")

            return self._parse_weather(response)

        raise last_error

    def _parse_weather(
        self, response: httpx.Response
    ) -> tuple[CurrentWeatherDomain | None, list[HourlyWeatherPointDomain]]:
        try:
            data = response.json()
            tz = ZoneInfo("Asia/Kolkata")

            # Parse current weather
            current = data.get("current", {})
            current_domain: CurrentWeatherDomain | None = None
            if current and "time" in current:
                dt_naive = datetime.fromisoformat(current["time"])
                current_domain = CurrentWeatherDomain(
                    observed_at=dt_naive.replace(tzinfo=tz),
                    temperature_c=current.get("temperature_2m"),
                    relative_humidity_pct=current.get("relative_humidity_2m"),
                    wind_speed_kmh=current.get("wind_speed_10m"),
                    wind_direction_deg=current.get("wind_direction_10m"),
                    precipitation_mm=current.get("precipitation"),
                    attribution=self._settings.open_meteo_weather_attribution,
                )

            # Parse hourly weather points
            hourly = data.get("hourly", {})
            times: list[str] = hourly.get("time", [])
            temps = hourly.get("temperature_2m", [])
            humids = hourly.get("relative_humidity_2m", [])
            winds = hourly.get("wind_speed_10m", [])
            wind_dirs = hourly.get("wind_direction_10m", [])
            precips = hourly.get("precipitation", [])

            hourly_points: list[HourlyWeatherPointDomain] = []
            for i, time_str in enumerate(times):
                try:
                    dt = datetime.fromisoformat(time_str).replace(tzinfo=tz)
                except ValueError:
                    continue
                hourly_points.append(
                    HourlyWeatherPointDomain(
                        valid_at=dt,
                        temperature_c=temps[i] if i < len(temps) else None,
                        relative_humidity_pct=humids[i] if i < len(humids) else None,
                        wind_speed_kmh=winds[i] if i < len(winds) else None,
                        wind_direction_deg=wind_dirs[i] if i < len(wind_dirs) else None,
                        precipitation_mm=precips[i] if i < len(precips) else None,
                    )
                )

            return current_domain, hourly_points
        except Exception as exc:
            logger.error("Failed to parse Open-Meteo weather response", exc_info=True)
            raise UpstreamError("Invalid response from weather forecast service.") from exc
