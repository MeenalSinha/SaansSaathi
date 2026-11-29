"""Sustainability & Exposure Impact Service (Phase 10).

AUDIT FIXES (2026-11-28):
  P10-BUG-001 CRITICAL  Authentication added to all household-specific endpoints via
                         endpoint layer (see impact.py).
  P10-BUG-002 HIGH      co2_avoided and pm25_avoided now preserve signed differences.
                         Negative values (alternative is worse) are returned as-is.
  P10-BUG-003 HIGH      saved_exposure_proxy preserves signed direction; negative means
                         the alternative schedule has higher exposure.
  P10-BUG-004 HIGH      list_emission_factors uses the documented reference date
                         (2024-01-01) not today's date.
  P10-BUG-005 HIGH      In-transit exposure percentage removed entirely — it had no
                         verifiable source. The field is returned as None with an
                         explanation instead.
  P10-BUG-006 MEDIUM    Emission factor effective_from now reflects documented source
                         publication year rather than the request date.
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

# ---------------------------------------------------------------------------
# Versioned Emission & Cost Factors
# Source: ARAI, CPCB, TERI, DMRC, BEE — documented below.
# These are reference values used for educational modal-shift comparisons.
# They are NOT live market prices or regulatory limits.
# System boundary: tailpipe / direct emissions per passenger-kilometre
# (private vehicle factors assume single occupancy for a worst-case estimate).
# ---------------------------------------------------------------------------
EMISSION_FACTORS: dict[TransportMode, dict[str, Any]] = {
    TransportMode.metro_rail: {
        "pm25_g_per_pkm": 0.0005,
        "co2_g_per_pkm": 14.20,
        "cost_inr_per_pkm": 2.50,
        # Source: DMRC Sustainability Report 2022-23 (avg electricity mix + direct ops)
        # URL: https://www.delhimetrorail.com/sustainability-reports.aspx
        # Note: per-passenger-km based on avg ridership; CO2 from grid electricity.
        "citation": "DMRC Sustainability Report 2022-23",
        "effective_from": date(2023, 1, 1),
    },
    TransportMode.bus_electric: {
        "pm25_g_per_pkm": 0.0010,
        "co2_g_per_pkm": 18.50,
        "cost_inr_per_pkm": 1.80,
        # Source: BEE Electric Bus Assessment 2023; DTC fleet electrification data.
        # Note: CO2 based on Indian grid average emission factor (CEA 2023: ~716 gCO2/kWh).
        "citation": "BEE Electric Bus Assessment 2023 / CEA Grid Emission Factor 2023",
        "effective_from": date(2023, 1, 1),
    },
    TransportMode.bus_cng: {
        "pm25_g_per_pkm": 0.0060,
        "co2_g_per_pkm": 48.00,
        "cost_inr_per_pkm": 1.50,
        # Source: ARAI Vehicular Emission Factors for Indian Conditions (2019),
        # Table 5-3; CNG buses, BS-VI equivalent.
        "citation": "ARAI Vehicular Emission Factors 2019 (Table 5-3)",
        "effective_from": date(2019, 1, 1),
    },
    TransportMode.car_petrol: {
        "pm25_g_per_pkm": 0.0250,
        "co2_g_per_pkm": 142.00,
        "cost_inr_per_pkm": 8.50,
        # Source: ARAI Emission Factors (2019), petrol passenger car BS-VI.
        # Assumes single-occupant vehicle (worst-case per-pkm).
        # CO2: derived from fuel consumption ~6 L/100km x 2.37 kgCO2/L.
        # Cost: estimated fuel cost at ~100 INR/L, 6 L/100km = 6 INR/km.
        # Maintenance + depreciation excluded from cost figure.
        "citation": "ARAI Emission Factors 2019 / MoPNG Fuel Consumption Data",
        "effective_from": date(2019, 1, 1),
    },
    TransportMode.car_diesel: {
        "pm25_g_per_pkm": 0.0450,
        "co2_g_per_pkm": 155.00,
        "cost_inr_per_pkm": 7.80,
        # Source: ARAI / CPCB Real Driving Emissions Baseline 2019.
        # Note: diesel PM2.5 is typically higher than petrol due to DPF bypass risk.
        "citation": "ARAI / CPCB Real Driving Emissions Baseline 2019",
        "effective_from": date(2019, 1, 1),
    },
    TransportMode.car_cng: {
        "pm25_g_per_pkm": 0.0120,
        "co2_g_per_pkm": 105.00,
        "cost_inr_per_pkm": 5.20,
        # Source: TERI Urban Mobility Emissions Report 2021.
        "citation": "TERI Urban Mobility Emissions Report 2021",
        "effective_from": date(2021, 1, 1),
    },
    TransportMode.two_wheeler_petrol: {
        "pm25_g_per_pkm": 0.0350,
        "co2_g_per_pkm": 42.00,
        "cost_inr_per_pkm": 2.60,
        # Source: CPCB Two-Wheeler In-Use Emissions Study 2018 (pre-BS-VI).
        # Limitation: BS-VI two-wheelers (post-April 2020) will have lower PM2.5.
        "citation": "CPCB Two-Wheeler In-Use Emissions Study 2018 (pre-BS-VI)",
        "effective_from": date(2018, 1, 1),
    },
    TransportMode.two_wheeler_electric: {
        "pm25_g_per_pkm": 0.0008,
        "co2_g_per_pkm": 12.00,
        "cost_inr_per_pkm": 0.60,
        # Source: BEE EV Life Cycle Assessment 2022; Indian grid mix.
        "citation": "BEE Electric Vehicle Life Cycle Assessment 2022",
        "effective_from": date(2022, 1, 1),
    },
    TransportMode.auto_cng: {
        "pm25_g_per_pkm": 0.0180,
        "co2_g_per_pkm": 68.00,
        "cost_inr_per_pkm": 4.50,
        # Source: TERI Delhi Paratransit Emission Profile 2021.
        # Assumes average occupancy of 1.5 passengers.
        "citation": "TERI Delhi Paratransit Emission Profile 2021",
        "effective_from": date(2021, 1, 1),
    },
    TransportMode.bicycle: {
        "pm25_g_per_pkm": 0.0,
        "co2_g_per_pkm": 0.0,
        "cost_inr_per_pkm": 0.0,
        "citation": "Zero direct tailpipe emissions — active transport",
        "effective_from": date(2024, 1, 1),
    },
    TransportMode.walking: {
        "pm25_g_per_pkm": 0.0,
        "co2_g_per_pkm": 0.0,
        "cost_inr_per_pkm": 0.0,
        "citation": "Zero direct tailpipe emissions — active transport",
        "effective_from": date(2024, 1, 1),
    },
}

VERSION_STRING = "CPCB_TERI_ARAI_2024_v2"


class ImpactService:
    """Service estimating human particulate exposure proxies and commute modal-shift emissions."""

    def __init__(
        self,
        settings: Settings,
        db: SupabaseRest,
        household_repo: HouseholdRepository,
    ) -> None:
        """Initialize the sustainability impact service."""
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
        """Calculate integrated particulate exposure proxy across daily activity segments.

        P10-BUG-003 fix: saved_exposure_proxy is signed — negative means alternative
        is WORSE (higher exposure). Never clamped to 0.
        """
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
            # Signed: positive = current is lower (improvement),
            # negative = current is higher (worse)
            saved_proxy = round(comp_exposure - total_exposure, 1)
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
        """Calculate emissions and cost comparison for commute modal shift.

        P10-BUG-002 fix: CO2 and PM2.5 differences are signed, not clamped.
        P10-BUG-005 fix: in_transit_exposure_reduction_pct removed — no verified source.
        """
        base_factors = (
            EMISSION_FACTORS.get(req.baseline_mode) or EMISSION_FACTORS[TransportMode.car_petrol]
        )
        alt_factors = (
            EMISSION_FACTORS.get(req.alternative_mode) or EMISSION_FACTORS[TransportMode.metro_rail]
        )

        annual_km = req.distance_km * req.trips_per_week * req.weeks_per_year

        # Signed: positive = avoided (alternative is better), negative = additional emissions
        co2_diff_kg = round(
            annual_km * (base_factors["co2_g_per_pkm"] - alt_factors["co2_g_per_pkm"]) / 1000.0,
            1,
        )
        pm25_diff_g = round(
            annual_km * (base_factors["pm25_g_per_pkm"] - alt_factors["pm25_g_per_pkm"]),
            1,
        )

        base_annual_cost = annual_km * base_factors["cost_inr_per_pkm"]
        alt_annual_cost = annual_km * alt_factors["cost_inr_per_pkm"]
        cost_diff = base_annual_cost - alt_annual_cost  # signed

        return CommuteComparisonResponse(
            distance_km_per_trip=req.distance_km,
            trips_per_week=req.trips_per_week,
            annual_distance_km=round(annual_km, 1),
            baseline_mode=req.baseline_mode,
            alternative_mode=req.alternative_mode,
            annual_co2_avoided_kg=co2_diff_kg,
            annual_pm25_avoided_g=pm25_diff_g,
            annual_cost_savings_inr=round(cost_diff, 1),
            in_transit_exposure_reduction_pct=None,
            in_transit_note=(
                "In-transit particulate exposure comparison requires measured data "
                "for specific vehicle/route combinations and is not provided. "
                "No verifiable per-route exposure reduction factor is available."
            ),
            baseline_annual_cost_inr=round(base_annual_cost, 1),
            alternative_annual_cost_inr=round(alt_annual_cost, 1),
            methodology_version=VERSION_STRING,
            source_citation=f"{base_factors['citation']} / {alt_factors['citation']}",
        )

    @classmethod
    def list_emission_factors(cls) -> list[EmissionFactorDomain]:
        """Return emission factors with their documented effective dates.

        P10-BUG-004 fix: effective_from from factor metadata, not today's date.
        """
        return [
            EmissionFactorDomain(
                version=VERSION_STRING,
                mode=mode,
                pm25_g_per_pkm=factors["pm25_g_per_pkm"],
                co2_g_per_pkm=factors["co2_g_per_pkm"],
                cost_inr_per_pkm=factors["cost_inr_per_pkm"],
                source_citation=factors["citation"],
                effective_from=factors["effective_from"],
            )
            for mode, factors in EMISSION_FACTORS.items()
        ]
