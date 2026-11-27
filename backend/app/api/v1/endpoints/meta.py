from __future__ import annotations

from fastapi import APIRouter

from app.api.deps import SettingsDep
from app.domain.vocab import (
    PRIVATE_VEHICLE_MODES,
    CommuteMode,
    DistanceUnit,
    FuelType,
    OtherActivity,
    TemperatureUnit,
    VehicleType,
)
from app.schemas.common import Envelope, envelope
from app.schemas.meta import OptionsOut

router = APIRouter(prefix="/meta", tags=["meta"])


@router.get("/options", response_model=Envelope[OptionsOut], summary="Controlled vocabularies")
async def options(settings: SettingsDep) -> Envelope[OptionsOut]:
    return envelope(
        OptionsOut(
            commute_modes=[m.value for m in CommuteMode],
            private_vehicle_modes=sorted(m.value for m in PRIVATE_VEHICLE_MODES),
            vehicle_types=[v.value for v in VehicleType],
            fuel_types=[f.value for f in FuelType],
            other_activities=[a.value for a in OtherActivity],
            distance_units=[u.value for u in DistanceUnit],
            temperature_units=[u.value for u in TemperatureUnit],
            supported_languages=settings.supported_languages,
            default_language=settings.default_language,
            default_timezone=settings.default_timezone,
            currency=settings.default_currency,
            max_household_size=settings.max_household_size,
            max_monthly_budget=settings.max_monthly_budget_inr,
            max_commute_distance_km=settings.max_commute_distance_km,
            max_trips_per_week=settings.max_trips_per_week,
            coordinate_decimals=settings.location_coordinate_decimals,
            geocoding_min_query_length=settings.geocoding_min_query_length,
        )
    )
