"""CPCB / data.gov.in real-time Air Quality Index client.

Reference:
- Source S01 (data.gov.in resource: Real-time Air Quality Index from various locations)
- Warns that raw live field-instrument values are displayed without human intervention
  and may contain abnormal readings.

Strict constraints:
- Missing values remain None.
- Values outside plausible physical ranges are flagged as SUSPECT rather than silently changed.
- If DATA_GOV_IN_API_KEY is not configured or upstream is unreachable, returns an explicit
  UNAVAILABLE state; NEVER invents fake station observations.
"""

from __future__ import annotations

import contextlib
import logging
from datetime import UTC, datetime
from typing import Any

import httpx
from fastapi import status

from app.core.config import Settings
from app.core.exceptions import RateLimitedError, UpstreamError, UpstreamTimeoutError
from app.domain.environmental.contracts import (
    PollutantMeasurementDomain,
    StationObservationDomain,
)
from app.domain.environmental.enums import AQICategory, Pollutant, QualityStatus
from app.integrations.cpcb.stations import CPCBStation, find_nearest_station
from app.services.aqi_calculator import get_aqi_category

logger = logging.getLogger("app.cpcb.client")

# Physical sanity bounds: (min_plausible, max_plausible) in µg/m³ (CO in mg/m³)
POLLUTANT_SANITY_BOUNDS: dict[Pollutant, tuple[float, float]] = {
    Pollutant.PM2_5: (0.0, 1500.0),
    Pollutant.PM10: (0.0, 2500.0),
    Pollutant.NO2: (0.0, 1000.0),
    Pollutant.SO2: (0.0, 2000.0),
    Pollutant.CO: (0.0, 100.0),
    Pollutant.O3: (0.0, 1200.0),
    Pollutant.NH3: (0.0, 2500.0),
    Pollutant.PB: (0.0, 50.0),
}

# Parameter name mapping from OGD field variants
OGD_POLLUTANT_NAMES: dict[str, Pollutant] = {
    "pm2.5": Pollutant.PM2_5,
    "pm25": Pollutant.PM2_5,
    "pm2_5": Pollutant.PM2_5,
    "pm10": Pollutant.PM10,
    "no2": Pollutant.NO2,
    "so2": Pollutant.SO2,
    "co": Pollutant.CO,
    "ozone": Pollutant.O3,
    "o3": Pollutant.O3,
    "nh3": Pollutant.NH3,
    "pb": Pollutant.PB,
}


class CPCBClient:
    def __init__(self, settings: Settings, client: httpx.AsyncClient) -> None:
        self._settings = settings
        self._client = client

    async def get_station_observation(
        self,
        latitude: float,
        longitude: float,
        city_hint: str | None = None,
    ) -> StationObservationDomain:
        station, _ = find_nearest_station(latitude, longitude, city_hint)
        now = datetime.now(UTC)

        # Check if API key is configured
        api_key = (
            self._settings.data_gov_in_api_key.get_secret_value()
            if self._settings.data_gov_in_api_key
            else None
        )
        if not api_key:
            return StationObservationDomain(
                station_id=station.station_id,
                station_name=station.station_name,
                city=station.city,
                state=station.state,
                latitude=station.latitude,
                longitude=station.longitude,
                observed_at=None,
                fetched_at=now,
                reported_aqi=None,
                reported_aqi_category=None,
                dominant_pollutant=None,
                measurements=[],
                quality_status=QualityStatus.UNAVAILABLE,
                attribution=self._settings.cpcb_attribution,
            )

        resource_id = (
            self._settings.data_gov_in_resource_id or "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"
        )
        url = f"{str(self._settings.data_gov_in_base_url).rstrip('/')}/{resource_id}"
        params: dict[str, Any] = {
            "api-key": api_key,
            "format": "json",
            "offset": 0,
            "limit": 50,
            "filters[city]": station.city,
        }

        try:
            response = await self._client.get(
                url, params=params, timeout=self._settings.provider_timeout_seconds
            )
        except httpx.TimeoutException as exc:
            raise UpstreamTimeoutError("data.gov.in CPCB observation service timed out.") from exc
        except httpx.HTTPError as exc:
            raise UpstreamError("data.gov.in CPCB observation service is unreachable.") from exc

        if response.status_code == status.HTTP_429_TOO_MANY_REQUESTS:
            raise RateLimitedError("data.gov.in rate limit reached. Please retry later.")
        if response.status_code >= status.HTTP_400_BAD_REQUEST:
            raise UpstreamError(f"data.gov.in rejected the query (status {response.status_code}).")

        return self._parse_ogd_response(response, station, now)

    @staticmethod
    def _extract_pollutant_val(r: dict[str, Any]) -> float | None:
        """Extracts numeric pollutant concentration, correctly preserving legitimate 0.0 values."""
        for key in ("pollutant_avg", "pollutant_min", "value"):
            val_raw = r.get(key)
            if val_raw is not None and val_raw != "" and val_raw != "NA":
                try:
                    return float(val_raw)
                except (ValueError, TypeError):
                    pass
        return None

    def _parse_ogd_response(
        self, response: httpx.Response, station: CPCBStation, fetched_at: datetime
    ) -> StationObservationDomain:
        try:
            data = response.json()
            records = data.get("records", [])
            measurements: list[PollutantMeasurementDomain] = []
            observed_at: datetime | None = None
            reported_aqi: int | None = None

            # Filter records for matching station
            station_records = [
                r
                for r in records
                if station.station_name.lower() in str(r.get("station", "")).lower()
                or str(r.get("station_id", "")) == station.station_id
            ]
            matched_station_name = station.station_name

            if not station_records and records:
                # Fallback to city records:
                # Group records strictly by station identifier so readings from different
                # physical stations are NEVER aggregated into an unphysical composite observation.
                records_by_station: dict[str, list[dict[str, Any]]] = {}
                for r in records:
                    st_key = str(r.get("station") or r.get("station_id") or "").strip()
                    if st_key:
                        records_by_station.setdefault(st_key, []).append(r)

                if records_by_station:
                    first_st_key, first_records = next(iter(records_by_station.items()))
                    station_records = first_records
                    matched_station_name = first_st_key

            for r in station_records:
                param_raw = str(r.get("pollutant_id", "") or r.get("pollutant", "")).strip().lower()
                p_enum = OGD_POLLUTANT_NAMES.get(param_raw)
                if not p_enum:
                    continue

                val = self._extract_pollutant_val(r)
                if val is None:
                    continue

                # Check sanity bounds per S01 data-quality warning
                bounds = POLLUTANT_SANITY_BOUNDS.get(p_enum, (0.0, 5000.0))
                q_status = (
                    QualityStatus.SUSPECT
                    if (val < bounds[0] or val > bounds[1])
                    else QualityStatus.VALID
                )

                unit = "mg/m³" if p_enum == Pollutant.CO else "µg/m³"
                measurements.append(
                    PollutantMeasurementDomain(
                        pollutant=p_enum,
                        value=val,
                        unit=unit,
                        averaging_period="24h"
                        if p_enum != Pollutant.CO and p_enum != Pollutant.O3
                        else "8h",
                        quality_status=q_status,
                    )
                )

                # Capture latest update timestamp (never substitute retrieval time)
                update_str = r.get("last_update") or r.get("timestamp")
                if update_str and observed_at is None:
                    with contextlib.suppress(ValueError):
                        observed_at = datetime.fromisoformat(str(update_str).replace("Z", "+00:00"))

                # Capture station reported AQI if present
                aqi_raw = r.get("aqi") or r.get("air_quality_index")
                if (
                    aqi_raw is not None
                    and aqi_raw != ""
                    and aqi_raw != "NA"
                    and reported_aqi is None
                ):
                    with contextlib.suppress(ValueError, TypeError):
                        reported_aqi = int(float(aqi_raw))

            cat: AQICategory | None = None
            if reported_aqi is not None:
                cat, _ = get_aqi_category(reported_aqi)

            overall_status = QualityStatus.VALID if measurements else QualityStatus.UNAVAILABLE

            return StationObservationDomain(
                station_id=station.station_id,
                station_name=matched_station_name,
                city=station.city,
                state=station.state,
                latitude=station.latitude,
                longitude=station.longitude,
                observed_at=observed_at,
                fetched_at=fetched_at,
                reported_aqi=reported_aqi,
                reported_aqi_category=cat,
                dominant_pollutant=None,
                measurements=measurements,
                quality_status=overall_status,
                attribution=self._settings.cpcb_attribution,
            )

        except Exception as exc:
            logger.error("Failed to parse data.gov.in CPCB payload", exc_info=True)
            raise UpstreamError("Invalid response format from data.gov.in.") from exc
