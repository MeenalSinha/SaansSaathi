"""Environmental service combining observations, forecasts, weather, and AQI calculations.

Preserves core architectural principles:
- Strict separation between measured station observations and model forecasts.
- Honest handling of unconfigured or missing provider data.
- CPCB Indian National AQI calculation with minimum 3 pollutants / PM rule.
"""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import Any

from app.core.config import Settings
from app.domain.environmental.contracts import (
    HourlyForecastPointDomain,
    StationObservationDomain,
)
from app.domain.environmental.enums import Pollutant, QualityStatus
from app.integrations.cpcb.client import CPCBClient
from app.integrations.cpcb.stations import find_nearest_station
from app.integrations.open_meteo.air_quality import OpenMeteoAirQualityClient
from app.integrations.open_meteo.weather import OpenMeteoWeatherClient
from app.schemas.environment import (
    AQISummary,
    CoverageInfo,
    DataFreshness,
    EnvironmentalSummaryResponse,
    HourlyForecastPoint,
    PollutantCard,
    StationInfo,
    WeatherSummary,
)
from app.services.aqi_calculator import calculate_indian_aqi, calculate_sub_index
from app.services.environmental_cache import EnvironmentalCache

logger = logging.getLogger("app.services.environment")

POLLUTANT_DISPLAY_NAMES: dict[str, str] = {
    "pm2_5": "PM2.5 (Fine Particulates)",
    "pm10": "PM10 (Coarse Particulates)",
    "no2": "NO₂ (Nitrogen Dioxide)",
    "so2": "SO₂ (Sulphur Dioxide)",
    "co": "CO (Carbon Monoxide)",
    "o3": "O₃ (Ozone)",
    "nh3": "NH₃ (Ammonia)",
    "pb": "Pb (Lead)",
}


class EnvironmentalService:
    def __init__(
        self,
        settings: Settings,
        cpcb_client: CPCBClient,
        aq_client: OpenMeteoAirQualityClient,
        weather_client: OpenMeteoWeatherClient,
        cache: EnvironmentalCache,
    ) -> None:
        self._settings = settings
        self._cpcb = cpcb_client
        self._aq = aq_client
        self._weather = weather_client
        self._cache = cache

    async def get_observations(
        self, latitude: float, longitude: float, city: str | None = None
    ) -> StationObservationDomain:
        key = EnvironmentalCache.make_key("cpcb", latitude, longitude, city or "")
        cached = self._cache.get(key)
        if isinstance(cached, StationObservationDomain):
            return cached

        obs = await self._cpcb.get_station_observation(latitude, longitude, city)
        self._cache.set(key, obs, self._settings.cpcb_cache_ttl_seconds)
        return obs

    async def get_forecast(
        self, latitude: float, longitude: float
    ) -> tuple[list[HourlyForecastPointDomain], datetime | None]:
        key = EnvironmentalCache.make_key("open_meteo_aq", latitude, longitude)
        entry = self._cache.get_entry(key)
        if entry is not None and isinstance(entry.value, list):
            return entry.value, entry.cached_at_dt

        try:
            points = await self._aq.fetch_forecast(latitude, longitude)
            now = datetime.now(UTC)
            self._cache.set(key, points, self._settings.forecast_cache_ttl_seconds)
            return points, now
        except Exception:
            logger.warning("Failed to fetch air quality forecast", exc_info=True)
            return [], None

    async def get_weather(self, latitude: float, longitude: float) -> tuple[Any, list[Any]]:
        key = EnvironmentalCache.make_key("open_meteo_weather", latitude, longitude)
        cached = self._cache.get(key)
        if isinstance(cached, tuple):
            return cached

        try:
            res = await self._weather.fetch_weather(latitude, longitude)
            self._cache.set(key, res, self._settings.weather_cache_ttl_seconds)
            return res
        except Exception:
            logger.warning("Failed to fetch weather forecast", exc_info=True)
            return None, []

    def get_coverage(self, latitude: float, longitude: float, city: str) -> CoverageInfo:
        station, dist = find_nearest_station(latitude, longitude, city)
        return CoverageInfo(
            city=city,
            has_nearby_station=dist <= 40.0,
            nearest_station_id=station.station_id,
            nearest_station_name=station.station_name,
            approximate_distance_km=dist,
            forecast_available=True,
            weather_available=True,
        )

    async def get_summary(
        self,
        latitude: float,
        longitude: float,
        locality: str | None,
        city: str,
        region: str | None,
    ) -> EnvironmentalSummaryResponse:
        now = datetime.now(UTC)
        station, dist = find_nearest_station(latitude, longitude, city)

        # 1. Station observations
        observation = await self.get_observations(latitude, longitude, city)

        # 2. Air Quality Forecasts
        forecast_points, forecast_fetched_at = await self.get_forecast(latitude, longitude)

        # 3. Weather
        current_weather, _ = await self.get_weather(latitude, longitude)

        # 4. Process Observations & Calculate AQI
        pollutant_cards: list[PollutantCard] = []
        concentrations: dict[Pollutant, float | None] = {}

        if observation.quality_status != QualityStatus.UNAVAILABLE and observation.measurements:
            for m in observation.measurements:
                concentrations[m.pollutant] = m.value
                sub_res = calculate_sub_index(m.pollutant, m.value) if m.value is not None else None
                pollutant_cards.append(
                    PollutantCard(
                        key=m.pollutant.value,
                        display_name=POLLUTANT_DISPLAY_NAMES.get(
                            m.pollutant.value, m.pollutant.value.upper()
                        ),
                        value=m.value,
                        unit=m.unit,
                        averaging_period=m.averaging_period,
                        data_kind="observation",
                        source=f"CPCB ({observation.station_name})",
                        observed_at=observation.observed_at,
                        quality_status=m.quality_status.value,
                        sub_index=sub_res.sub_index if sub_res else None,
                        category=sub_res.category_display if sub_res else None,
                    )
                )

        # If observation is not available, populate cards from the latest forecast point
        # as a distinct forecast card. Crucial: 1-hour spot forecast concentrations
        # are NEVER assigned synthetic CPCB sub-indices or AQI categories.
        if not pollutant_cards and forecast_points:
            # Group by pollutant for the earliest forecast valid_at
            first_time = forecast_points[0].valid_at
            for fp in forecast_points:
                if fp.valid_at == first_time:
                    concentrations[fp.pollutant] = fp.value
                    pollutant_cards.append(
                        PollutantCard(
                            key=fp.pollutant.value,
                            display_name=POLLUTANT_DISPLAY_NAMES.get(
                                fp.pollutant.value, fp.pollutant.value.upper()
                            ),
                            value=fp.value,
                            unit=fp.unit,
                            averaging_period="1h",
                            data_kind="forecast",
                            source="Open-Meteo CAMS Global",
                            observed_at=fp.valid_at,
                            quality_status=fp.quality_status.value,
                            sub_index=None,
                            category=None,
                        )
                    )

        # 5. Determine AQI Summary
        aqi_summary: AQISummary
        if observation.reported_aqi is not None:
            cat_display = (
                observation.reported_aqi_category.value.replace("_", " ").title()
                if observation.reported_aqi_category
                else "Moderate"
            )
            aqi_summary = AQISummary(
                aqi=observation.reported_aqi,
                category=cat_display,
                category_key=observation.reported_aqi_category.value
                if observation.reported_aqi_category
                else "moderate",
                dominant_pollutant=None,
                dominant_pollutant_display="Reported by station",
                source_type="official_reported",
                methodology_version="CPCB Station Published AQI",
                is_insufficient_data=False,
                insufficient_reason=None,
            )
        elif observation.measurements:
            calc_result = calculate_indian_aqi(concentrations)
            if not calc_result.is_insufficient_data and calc_result.aqi is not None:
                aqi_summary = AQISummary(
                    aqi=calc_result.aqi,
                    category=calc_result.category_display,
                    category_key=calc_result.category.value if calc_result.category else None,
                    dominant_pollutant=calc_result.dominant_pollutant.value
                    if calc_result.dominant_pollutant
                    else None,
                    dominant_pollutant_display=POLLUTANT_DISPLAY_NAMES.get(
                        calc_result.dominant_pollutant.value
                        if calc_result.dominant_pollutant
                        else "",
                        calc_result.dominant_pollutant.value.upper()
                        if calc_result.dominant_pollutant
                        else None,
                    ),
                    source_type="calculated_cpcb",
                    methodology_version=calc_result.methodology_version,
                    is_insufficient_data=False,
                    insufficient_reason=None,
                )
            else:
                aqi_summary = AQISummary(
                    aqi=None,
                    category=None,
                    category_key=None,
                    dominant_pollutant=None,
                    dominant_pollutant_display=None,
                    source_type="unavailable",
                    methodology_version="CPCB National AQI 2014/2026",
                    is_insufficient_data=True,
                    insufficient_reason=calc_result.insufficient_reason
                    or "Insufficient pollutant measurements for official CPCB AQI.",
                )
        else:
            # When observations are missing, never invent an official CPCB AQI from 1-hour forecasts
            aqi_summary = AQISummary(
                aqi=None,
                category=None,
                category_key=None,
                dominant_pollutant=None,
                dominant_pollutant_display=None,
                source_type="unavailable",
                methodology_version="CPCB National AQI 2014/2026",
                is_insufficient_data=True,
                insufficient_reason=(
                    "Official CPCB station observations unavailable. Forecast model provides"
                    " spot concentrations only, without synthetic CPCB AQI."
                ),
            )

        # 6. Transform Forecast into Hourly Time Series for UI Charts
        # Pivot by timestamp: list of points with pm2_5, pm10, no2, so2, co, o3
        time_buckets: dict[datetime, dict[str, float | None]] = {}
        for fp in forecast_points:
            t_dt = fp.valid_at
            if t_dt not in time_buckets:
                time_buckets[t_dt] = {
                    "pm2_5": None,
                    "pm10": None,
                    "no2": None,
                    "so2": None,
                    "co": None,
                    "o3": None,
                }
            time_buckets[t_dt][fp.pollutant.value] = fp.value

        hourly_chart_points = [
            HourlyForecastPoint(
                valid_at=dt,
                pm2_5=vals.get("pm2_5"),
                pm10=vals.get("pm10"),
                no2=vals.get("no2"),
                so2=vals.get("so2"),
                co=vals.get("co"),
                o3=vals.get("o3"),
            )
            for dt, vals in sorted(time_buckets.items(), key=lambda x: x[0])
        ]

        # 7. Weather Summary
        weather_summary: WeatherSummary | None = None
        if current_weather is not None:
            weather_summary = WeatherSummary(
                temperature_c=current_weather.temperature_c,
                relative_humidity_pct=current_weather.relative_humidity_pct,
                wind_speed_kmh=current_weather.wind_speed_kmh,
                wind_direction_deg=current_weather.wind_direction_deg,
                precipitation_mm=current_weather.precipitation_mm,
                observed_at=current_weather.observed_at,
                attribution=current_weather.attribution,
            )

        # 8. Station Info
        station_info = StationInfo(
            station_id=station.station_id,
            station_name=station.station_name,
            city=station.city,
            approximate_distance_km=dist,
            last_observed_at=observation.observed_at,
        )

        # 9. Freshness Tracking
        obs_age = (
            int((now - observation.fetched_at).total_seconds() / 60)
            if observation.fetched_at
            else None
        )
        is_obs_stale = (
            obs_age is not None and obs_age > self._settings.stale_observation_threshold_minutes
        )

        forecast_age = (
            int((now - forecast_fetched_at).total_seconds() / 60) if forecast_fetched_at else None
        )
        is_forecast_stale = forecast_age is not None and forecast_age > (
            self._settings.forecast_cache_ttl_seconds // 60
        )

        freshness = DataFreshness(
            observation_fetched_at=observation.fetched_at,
            observation_age_minutes=obs_age,
            is_observation_stale=is_obs_stale,
            forecast_fetched_at=forecast_fetched_at,
            is_forecast_stale=is_forecast_stale,
            status_label="Live data" if not is_obs_stale else "Stale observation (cached)",
        )

        # 10. Attributions
        attributions = [
            self._settings.cpcb_attribution,
            self._settings.open_meteo_air_quality_attribution,
            self._settings.open_meteo_weather_attribution,
        ]

        return EnvironmentalSummaryResponse(
            locality=locality,
            city=city,
            region=region,
            country_code="IN",
            latitude_rounded=round(latitude, self._settings.location_coordinate_decimals),
            longitude_rounded=round(longitude, self._settings.location_coordinate_decimals),
            aqi=aqi_summary,
            station=station_info,
            pollutants=pollutant_cards,
            weather=weather_summary,
            hourly_forecast=hourly_chart_points,
            freshness=freshness,
            attributions=attributions,
        )
