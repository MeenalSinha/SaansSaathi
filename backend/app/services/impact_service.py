"""Sustainability & Exposure Impact Service (Phase 10).

Calculates time-weighted particulate exposure proxies (sum of C_i * delta t_i),
commute modal-shift emission reductions, and transit exposure differentials.
"""

from __future__ import annotations

import logging
from datetime import date
from typing import Any
from uuid import UUID

from app.core.config import Settings
from app.core.exceptions import AuthorizationError, ValidationFailedError
from app.core.security import AuthenticatedUser
from app.domain.impact.contracts import (
    STANDARD_EXPOSURE_DISCLAIMER,
    CommuteComparisonRequest,
    CommuteComparisonResponse,
    EmissionFactorDomain,
    ExposureProxyRequest,
    ExposureProxyResponse,
    TransportMode,
)
from app.integrations.supabase_rest import SupabaseRest
from app.repositories.households import HouseholdRepository

logger = logging.getLogger(__name__)

# Authoritative Emission & Cost Factors (CPCB / ARAI / TERI 2024 / DMRC Baseline)
EMISSION_FACTORS: dict[TransportMode, dict[str, Any]] = {
    TransportMode.metro_rail: {
        "pm25_g_per_pkm": 0.0005,
        "co2_g_per_pkm": 14.20,
        "cost_inr_per_pkm": 2.50,
        "citation": "DMRC Sustainability Report & TERI Transit Study 2024",
    },
    TransportMode.bus_electric: {
        "pm25_g_per_pkm": 0.0010,
        "co2_g_per_pkm": 18.50,
        "cost_inr_per_pkm": 1.80,
        "citation": "DTC Electric Fleet Carbon Assessment 2024",
    },
    TransportMode.bus_cng: {
        "pm25_g_per_pkm": 0.0060,
        "co2_g_per_pkm": 48.00,
        "cost_inr_per_pkm": 1.50,
        "citation": "CPCB & ARAI Vehicular Emission Baseline",
    },
    TransportMode.car_petrol: {
        "pm25_g_per_pkm": 0.0250,
        "co2_g_per_pkm": 142.00,
        "cost_inr_per_pkm": 8.50,
        "citation": "ARAI Emission Factors / MoPNG Fuel Index",
    },
    TransportMode.car_diesel: {
        "pm25_g_per_pkm": 0.0450,
        "co2_g_per_pkm": 155.00,
        "cost_inr_per_pkm": 7.80,
        "citation": "ARAI / CPCB Real Driving Emissions Baseline",
    },
    TransportMode.car_cng: {
        "pm25_g_per_pkm": 0.0120,
        "co2_g_per_pkm": 105.00,
        "cost_inr_per_pkm": 5.20,
        "citation": "TERI Urban Mobility Emissions Report",
    },
    TransportMode.two_wheeler_petrol: {
        "pm25_g_per_pkm": 0.0350,
        "co2_g_per_pkm": 42.00,
        "cost_inr_per_pkm": 2.60,
        "citation": "CPCB Two-Wheeler In-Use Emissions Study",
    },
    TransportMode.two_wheeler_electric: {
        "pm25_g_per_pkm": 0.0008,
        "co2_g_per_pkm": 12.00,
        "cost_inr_per_pkm": 0.60,
        "citation": "BEE Electric Vehicle Life Cycle Assessment",
    },
    TransportMode.auto_cng: {
        "pm25_g_per_pkm": 0.0180,
        "co2_g_per_pkm": 68.00,
        "cost_inr_per_pkm": 4.50,
        "citation": "TERI Delhi Paratransit Emission Profile",
    },
    TransportMode.bicycle: {
        "pm25_g_per_pkm": 0.0000,
        "co2_g_per_pkm": 0.00,
        "cost_inr_per_pkm": 0.00,
        "citation": "Zero Direct Emissions Active Transport",
    },
    TransportMode.walking: {
        "pm25_g_per_pkm": 0.0000,
        "co2_g_per_pkm": 0.00,
        "cost_inr_per_pkm": 0.00,
        "citation": "Zero Direct Emissions Active Transport",
    },
}

VERSION_STRING = "CPCB_TERI_2024_v1"


class ImpactService:
    def __init__(
        self,
        settings: Settings,
        db: SupabaseRest,
        household_repo: HouseholdRepository,
    ) -> None:
        self._settings = settings
        self._db = db
        self._household_repo = household_repo

    async def _resolve_household_id(
        self, user: AuthenticatedUser, token: str, requested_hid: str | None
    ) -> UUID | None:
        if requested_hid:
            try:
                hh_uuid = UUID(requested_hid)
            except ValueError as exc:
                raise ValidationFailedError("Invalid household ID format.") from exc
            row = await self._household_repo.get_row(token, hh_uuid)
            if not row:
                raise AuthorizationError("Access to requested household denied.")
            return hh_uuid
        rows = await self._household_repo.list_rows(token)
        if rows:
            return UUID(str(rows[0]["id"]))
        return None

    @classmethod
    def calculate_exposure_proxy(cls, req: ExposureProxyRequest) -> ExposureProxyResponse:
        """Calculate integrated particulate exposure proxy across daily activity segments."""
        total_exposure = sum(seg.duration_hours * seg.pm25_ug_m3 for seg in req.segments)
        total_hours = sum(seg.duration_hours for seg in req.segments)
        twa = round(total_exposure / total_hours, 1) if total_hours > 0 else 0.0

        comp_exposure: float | None = None
        saved_proxy: float | None = None
        saved_pct: float | None = None

        if req.comparison_segments:
            comp_exposure = round(
                sum(seg.duration_hours * seg.pm25_ug_m3 for seg in req.comparison_segments), 1
            )
            saved_proxy = round(max(0.0, comp_exposure - total_exposure), 1)
            saved_pct = round((saved_proxy / comp_exposure) * 100, 1) if comp_exposure > 0 else 0.0

        return ExposureProxyResponse(
            total_exposure_proxy=round(total_exposure, 1),
            total_hours=round(total_hours, 2),
            time_weighted_average_pm25=twa,
            comparison_exposure_proxy=comp_exposure,
            saved_exposure_proxy=saved_proxy,
            saved_exposure_pct=saved_pct,
            disclaimer=STANDARD_EXPOSURE_DISCLAIMER,
        )

    @classmethod
    def compare_commute(cls, req: CommuteComparisonRequest) -> CommuteComparisonResponse:
        """Calculate emissions, fuel/fare savings, and exposure difference for commute shifts."""
        base_factors = (
            EMISSION_FACTORS.get(req.baseline_mode) or EMISSION_FACTORS[TransportMode.car_petrol]
        )
        alt_factors = (
            EMISSION_FACTORS.get(req.alternative_mode) or EMISSION_FACTORS[TransportMode.metro_rail]
        )

        annual_km = req.distance_km * req.trips_per_week * req.weeks_per_year

        co2_avoided_kg = max(
            0.0,
            annual_km * (base_factors["co2_g_per_pkm"] - alt_factors["co2_g_per_pkm"]) / 1000.0,
        )
        pm25_avoided_g = max(
            0.0,
            annual_km * (base_factors["pm25_g_per_pkm"] - alt_factors["pm25_g_per_pkm"]),
        )

        base_annual_cost = annual_km * base_factors["cost_inr_per_pkm"]
        alt_annual_cost = annual_km * alt_factors["cost_inr_per_pkm"]
        cost_savings = base_annual_cost - alt_annual_cost

        # In-transit exposure differential (underground / closed air filtration vs roadside plume)
        if req.alternative_mode == TransportMode.metro_rail:
            exposure_reduction = 75.0
        elif req.alternative_mode in (
            TransportMode.bus_electric,
            TransportMode.car_petrol,
            TransportMode.car_cng,
        ):
            exposure_reduction = 40.0
        elif req.baseline_mode in (
            TransportMode.two_wheeler_petrol,
            TransportMode.auto_cng,
        ):
            exposure_reduction = 80.0
        else:
            exposure_reduction = 20.0

        return CommuteComparisonResponse(
            distance_km_per_trip=req.distance_km,
            trips_per_week=req.trips_per_week,
            annual_distance_km=round(annual_km, 1),
            baseline_mode=req.baseline_mode,
            alternative_mode=req.alternative_mode,
            annual_co2_avoided_kg=round(co2_avoided_kg, 1),
            annual_pm25_avoided_g=round(pm25_avoided_g, 1),
            annual_cost_savings_inr=round(cost_savings, 1),
            in_transit_exposure_reduction_pct=exposure_reduction,
            baseline_annual_cost_inr=round(base_annual_cost, 1),
            alternative_annual_cost_inr=round(alt_annual_cost, 1),
            methodology_version=VERSION_STRING,
            source_citation=f"{base_factors['citation']} / {alt_factors['citation']}",
        )

    @classmethod
    def list_emission_factors(cls) -> list[EmissionFactorDomain]:
        today = date.today()
        return [
            EmissionFactorDomain(
                version=VERSION_STRING,
                mode=mode,
                pm25_g_per_pkm=factors["pm25_g_per_pkm"],
                co2_g_per_pkm=factors["co2_g_per_pkm"],
                cost_inr_per_pkm=factors["cost_inr_per_pkm"],
                source_citation=factors["citation"],
                effective_from=today,
            )
            for mode, factors in EMISSION_FACTORS.items()
        ]
