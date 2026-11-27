from __future__ import annotations

import logging
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.security import HTTPAuthorizationCredentials

from app.api.deps import (
    EnvironmentalServiceDep,
    SettingsDep,
    bearer_scheme,
    get_household_service,
)
from app.core.exceptions import AuthenticationError
from app.core.security import verify_access_token
from app.domain.environmental.contracts import StationObservationDomain
from app.schemas.environment import (
    CoverageInfo,
    EnvironmentalSummaryResponse,
    HourlyForecastPoint,
    WeatherSummary,
)
from app.services.households import HouseholdService

router = APIRouter(prefix="/environment", tags=["environment"])
logger = logging.getLogger("app.api.environment")


@router.get("/summary", response_model=EnvironmentalSummaryResponse)
async def get_environmental_summary(
    request: Request,
    env_service: EnvironmentalServiceDep,
    settings: SettingsDep,
    household_service: Annotated[HouseholdService, Depends(get_household_service)],
    latitude: Annotated[float | None, Query(ge=-90.0, le=90.0)] = None,
    longitude: Annotated[float | None, Query(ge=-180.0, le=180.0)] = None,
    locality: Annotated[str | None, Query(max_length=150)] = None,
    city: Annotated[str | None, Query(max_length=100)] = None,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> EnvironmentalSummaryResponse:
    target_lat = latitude
    target_lon = longitude
    target_locality = locality
    target_city = city or "Delhi"
    target_region: str | None = None

    if credentials and credentials.scheme.lower() == "bearer" and credentials.credentials:
        jwks = request.app.state.jwks
        if not jwks:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Authentication provider is unavailable.",
            )
        try:
            user = await verify_access_token(credentials.credentials, settings, jwks)
        except AuthenticationError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication credentials.",
            ) from exc

        if target_lat is None or target_lon is None:
            summaries = await household_service.list_households(user)
            if summaries:
                hh = await household_service.get_household(user, summaries[0].id)
                loc = hh.location
                if loc and loc.latitude_rounded is not None and loc.longitude_rounded is not None:
                    target_lat = loc.latitude_rounded
                    target_lon = loc.longitude_rounded
                    target_locality = target_locality or loc.locality
                    target_city = loc.city or target_city
                    target_region = loc.region

    if target_lat is None or target_lon is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Latitude and longitude coordinates are required when no household"
                " location is saved."
            ),
        )

    return await env_service.get_summary(
        latitude=target_lat,
        longitude=target_lon,
        locality=target_locality,
        city=target_city,
        region=target_region,
    )


@router.get("/coverage", response_model=CoverageInfo)
def get_coverage(
    env_service: EnvironmentalServiceDep,
    latitude: Annotated[float, Query(ge=-90.0, le=90.0)],
    longitude: Annotated[float, Query(ge=-180.0, le=180.0)],
    city: Annotated[str, Query(max_length=100)] = "Delhi",
) -> CoverageInfo:
    return env_service.get_coverage(latitude, longitude, city)


@router.get("/forecast", response_model=list[HourlyForecastPoint])
async def get_forecast(
    env_service: EnvironmentalServiceDep,
    latitude: Annotated[float, Query(ge=-90.0, le=90.0)],
    longitude: Annotated[float, Query(ge=-180.0, le=180.0)],
) -> list[HourlyForecastPoint]:
    forecast_points, _ = await env_service.get_forecast(latitude, longitude)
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

    return [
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


@router.get("/weather", response_model=WeatherSummary)
async def get_weather(
    env_service: EnvironmentalServiceDep,
    latitude: Annotated[float, Query(ge=-90.0, le=90.0)],
    longitude: Annotated[float, Query(ge=-180.0, le=180.0)],
) -> WeatherSummary:
    current_weather, _ = await env_service.get_weather(latitude, longitude)
    if current_weather is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Weather service is currently unavailable.",
        )
    return WeatherSummary(
        temperature_c=current_weather.temperature_c,
        relative_humidity_pct=current_weather.relative_humidity_pct,
        wind_speed_kmh=current_weather.wind_speed_kmh,
        wind_direction_deg=current_weather.wind_direction_deg,
        precipitation_mm=current_weather.precipitation_mm,
        observed_at=current_weather.observed_at,
        attribution=current_weather.attribution,
    )


@router.get("/observations", response_model=StationObservationDomain)
async def get_observations(
    env_service: EnvironmentalServiceDep,
    latitude: Annotated[float, Query(ge=-90.0, le=90.0)],
    longitude: Annotated[float, Query(ge=-180.0, le=180.0)],
    city: Annotated[str | None, Query(max_length=100)] = None,
) -> StationObservationDomain:
    return await env_service.get_observations(latitude, longitude, city)
