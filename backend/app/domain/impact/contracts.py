"""Domain contracts for Phase 10: Pollution Exposure & Sustainability Simulator."""

from __future__ import annotations

from datetime import date
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field

STANDARD_EXPOSURE_DISCLAIMER = (
    "This calculation provides an environmental exposure-time proxy "
    "(sum of ambient concentration C_i multiplied by time delta t_i), "
    "not an individual internal clinical dose or lung deposition measurement."
)


class TransportMode(StrEnum):
    metro_rail = "metro_rail"
    bus_cng = "bus_cng"
    bus_electric = "bus_electric"
    car_petrol = "car_petrol"
    car_diesel = "car_diesel"
    car_cng = "car_cng"
    two_wheeler_petrol = "two_wheeler_petrol"
    two_wheeler_electric = "two_wheeler_electric"
    auto_cng = "auto_cng"
    bicycle = "bicycle"
    walking = "walking"


class CalculationType(StrEnum):
    commute_modal_shift = "commute_modal_shift"
    exposure_reduction = "exposure_reduction"
    purifier_run_comparison = "purifier_run_comparison"


class EmissionFactorDomain(BaseModel):
    model_config = ConfigDict(frozen=True)

    version: str
    mode: TransportMode
    pm25_g_per_pkm: float
    co2_g_per_pkm: float
    cost_inr_per_pkm: float
    source_citation: str
    effective_from: date


class ExposureSegment(BaseModel):
    model_config = ConfigDict(extra="forbid")

    environment: str = Field(min_length=1, max_length=50)
    duration_hours: float = Field(gt=0, le=24, description="Duration in hours")
    pm25_ug_m3: float = Field(ge=0, description="Ambient PM2.5 in µg/m³")
    description: str | None = Field(default=None, max_length=200)


class ExposureProxyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    segments: list[ExposureSegment] = Field(min_length=1, max_length=24)
    comparison_segments: list[ExposureSegment] | None = Field(default=None, max_length=24)
    household_id: str | None = None


class ExposureProxyResponse(BaseModel):
    model_config = ConfigDict(frozen=True)

    total_exposure_proxy: float
    total_hours: float
    time_weighted_average_pm25: float
    comparison_exposure_proxy: float | None = None
    saved_exposure_proxy: float | None = None
    saved_exposure_pct: float | None = None
    disclaimer: str = STANDARD_EXPOSURE_DISCLAIMER


class CommuteComparisonRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    distance_km: float = Field(gt=0, le=500, description="One-way commute distance in km")
    trips_per_week: int = Field(default=10, ge=1, le=100, description="One-way trips per week")
    baseline_mode: TransportMode = TransportMode.car_petrol
    alternative_mode: TransportMode = TransportMode.metro_rail
    weeks_per_year: int = Field(default=50, ge=1, le=52)
    household_id: str | None = None


class CommuteComparisonResponse(BaseModel):
    model_config = ConfigDict(frozen=True)

    distance_km_per_trip: float
    trips_per_week: int
    annual_distance_km: float
    baseline_mode: TransportMode
    alternative_mode: TransportMode
    annual_co2_avoided_kg: float
    annual_pm25_avoided_g: float
    annual_cost_savings_inr: float
    in_transit_exposure_reduction_pct: float | None = None
    in_transit_note: str | None = None
    baseline_annual_cost_inr: float
    alternative_annual_cost_inr: float
    methodology_version: str
    source_citation: str
