"""Official Central Pollution Control Board (CPCB) National AQI Calculation Engine.

References:
- CPCB: "How is AQI Calculated?" (Source S02)
- CPCB: "About National Air Quality Index" (Source S03)
- Phase 0: 07_environmental_calculation_methodology.md

Rules enforced:
1. Linear sub-index interpolation using official breakpoint intervals.
2. At least three pollutants required, of which at least one MUST be PM2.5 or PM10.
3. Sub-index calculation rounded to nearest integer; overall AQI is the maximum valid sub-index.
4. If criteria are unmet, returns an insufficient_data result with an explicit reason.
5. Strict refusal to relabel foreign AQI scales (US or European AQI).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Final

from app.domain.environmental.enums import AQICategory, Pollutant

CPCB_NAQI_VERSION: Final[str] = "2014-v1.0"
AQI_METHODOLOGY_VERSION: Final[str] = "CPCB-NAQI-2014/2026-v1.0"

# CPCB Temporal Coverage Requirements (Source S02/S03):
# - 24-hour average requires minimum 16 hours of monitored data (>= 66.7%).
# - 8-hour average (CO, O3) requires minimum 6 hours of monitored data (>= 75%).
MIN_HOURS_24H_COVERAGE: Final[int] = 16
MIN_HOURS_8H_COVERAGE: Final[int] = 6


def validate_temporal_coverage(pollutant: Pollutant, hours_covered: int) -> bool:
    """Validates whether temporal data completeness satisfies official CPCB criteria."""
    if pollutant in (Pollutant.CO, Pollutant.O3):
        return hours_covered >= MIN_HOURS_8H_COVERAGE
    return hours_covered >= MIN_HOURS_24H_COVERAGE


# (I_lo, I_hi, category, category_display)
AQI_SCALE: Final[list[tuple[int, int, AQICategory, str]]] = [
    (0, 50, AQICategory.GOOD, "Good"),
    (51, 100, AQICategory.SATISFACTORY, "Satisfactory"),
    (101, 200, AQICategory.MODERATE, "Moderate"),
    (201, 300, AQICategory.POOR, "Poor"),
    (301, 400, AQICategory.VERY_POOR, "Very Poor"),
    (401, 500, AQICategory.SEVERE, "Severe"),
]

# Breakpoints per pollutant: list of (B_lo, B_hi, I_lo, I_hi)
# Units: PM2.5, PM10, NO2, SO2, O3, NH3, Pb in µg/m³; CO in mg/m³
BREAKPOINTS: Final[dict[Pollutant, list[tuple[float, float, int, int]]]] = {
    Pollutant.PM2_5: [
        (0.0, 30.0, 0, 50),
        (30.1, 60.0, 51, 100),
        (60.1, 90.0, 101, 200),
        (90.1, 120.0, 201, 300),
        (120.1, 250.0, 301, 400),
        (250.1, 380.0, 401, 500),
    ],
    Pollutant.PM10: [
        (0.0, 50.0, 0, 50),
        (50.1, 100.0, 51, 100),
        (100.1, 250.0, 101, 200),
        (250.1, 350.0, 201, 300),
        (350.1, 430.0, 301, 400),
        (430.1, 510.0, 401, 500),
    ],
    Pollutant.NO2: [
        (0.0, 40.0, 0, 50),
        (40.1, 80.0, 51, 100),
        (80.1, 180.0, 101, 200),
        (180.1, 280.0, 201, 300),
        (280.1, 400.0, 301, 400),
        (400.1, 500.0, 401, 500),
    ],
    Pollutant.SO2: [
        (0.0, 40.0, 0, 50),
        (40.1, 80.0, 51, 100),
        (80.1, 380.0, 101, 200),
        (381.0, 800.0, 201, 300),
        (801.0, 1600.0, 301, 400),
        (1601.0, 2000.0, 401, 500),
    ],
    Pollutant.CO: [
        (0.0, 1.0, 0, 50),
        (1.01, 2.0, 51, 100),
        (2.01, 10.0, 101, 200),
        (10.01, 17.0, 201, 300),
        (17.01, 34.0, 301, 400),
        (34.01, 50.0, 401, 500),
    ],
    Pollutant.O3: [
        (0.0, 50.0, 0, 50),
        (50.1, 100.0, 51, 100),
        (100.1, 168.0, 101, 200),
        (168.1, 208.0, 201, 300),
        (208.1, 748.0, 301, 400),
        (748.1, 1000.0, 401, 500),
    ],
    Pollutant.NH3: [
        (0.0, 200.0, 0, 50),
        (200.1, 400.0, 51, 100),
        (400.1, 800.0, 101, 200),
        (800.1, 1200.0, 201, 300),
        (1200.1, 1800.0, 301, 400),
        (1800.1, 2400.0, 401, 500),
    ],
    Pollutant.PB: [
        (0.0, 0.5, 0, 50),
        (0.51, 1.0, 51, 100),
        (1.01, 2.0, 101, 200),
        (2.01, 3.0, 201, 300),
        (3.01, 3.5, 301, 400),
        (3.51, 5.0, 401, 500),
    ],
}


@dataclass(frozen=True)
class SubIndexResult:
    pollutant: Pollutant
    concentration: float
    sub_index: int
    category: AQICategory
    category_display: str


@dataclass(frozen=True)
class AQICalculationResult:
    aqi: int | None
    category: AQICategory | None
    category_display: str | None
    dominant_pollutant: Pollutant | None
    sub_indices: dict[Pollutant, SubIndexResult]
    is_insufficient_data: bool
    insufficient_reason: str | None
    methodology_version: str = AQI_METHODOLOGY_VERSION


def get_aqi_category(aqi_val: int) -> tuple[AQICategory, str]:
    clamped = max(0, min(500, aqi_val))
    for i_lo, i_hi, cat, label in AQI_SCALE:
        if i_lo <= clamped <= i_hi:
            return cat, label
    return AQICategory.SEVERE, "Severe"


def calculate_sub_index(pollutant: Pollutant, concentration: float) -> SubIndexResult | None:
    if concentration < 0:
        return None
    breakpoints = BREAKPOINTS.get(pollutant)
    if not breakpoints:
        return None

    # Handle concentrations beyond the top breakpoint gracefully
    max_b_hi = breakpoints[-1][1]
    if concentration > max_b_hi:
        # Scale to max AQI 500
        return SubIndexResult(
            pollutant=pollutant,
            concentration=concentration,
            sub_index=500,
            category=AQICategory.SEVERE,
            category_display="Severe",
        )

    for b_lo, b_hi, i_lo, i_hi in breakpoints:
        if b_lo <= concentration <= b_hi:
            # Linear interpolation: Ip = ((IHI - ILO)/(BHI - BLO))*(Cp - BLO) + ILO
            sub_index_val = ((i_hi - i_lo) / (b_hi - b_lo)) * (concentration - b_lo) + i_lo
            rounded_si = round(sub_index_val)
            cat, label = get_aqi_category(rounded_si)
            return SubIndexResult(
                pollutant=pollutant,
                concentration=concentration,
                sub_index=rounded_si,
                category=cat,
                category_display=label,
            )

    return None


def calculate_indian_aqi(
    pollutant_concentrations: dict[Pollutant, float | None],
) -> AQICalculationResult:
    """Calculates Indian National AQI per official CPCB methodology.

    Enforces:
    - Minimum 3 valid pollutants.
    - At least one must be PM2.5 or PM10.
    - Max sub-index is overall AQI.
    """
    valid_sub_indices: dict[Pollutant, SubIndexResult] = {}
    for p, val in pollutant_concentrations.items():
        if val is not None and val >= 0:
            res = calculate_sub_index(p, val)
            if res is not None:
                valid_sub_indices[p] = res

    # CPCB Rule Check 1: Minimum 3 pollutants required
    if len(valid_sub_indices) < 3:
        return AQICalculationResult(
            aqi=None,
            category=None,
            category_display=None,
            dominant_pollutant=None,
            sub_indices=valid_sub_indices,
            is_insufficient_data=True,
            insufficient_reason=(
                f"CPCB methodology requires valid readings for at least 3 pollutants "
                f"(found {len(valid_sub_indices)})."
            ),
        )

    # CPCB Rule Check 2: At least one must be PM2.5 or PM10
    has_pm = Pollutant.PM2_5 in valid_sub_indices or Pollutant.PM10 in valid_sub_indices
    if not has_pm:
        return AQICalculationResult(
            aqi=None,
            category=None,
            category_display=None,
            dominant_pollutant=None,
            sub_indices=valid_sub_indices,
            is_insufficient_data=True,
            insufficient_reason=(
                "CPCB methodology requires at least PM2.5 or PM10 to be present among"
                " the pollutants."
            ),
        )

    # Calculate overall AQI: maximum sub-index
    dominant = max(valid_sub_indices.values(), key=lambda r: r.sub_index)
    overall_aqi = dominant.sub_index
    cat, label = get_aqi_category(overall_aqi)

    return AQICalculationResult(
        aqi=overall_aqi,
        category=cat,
        category_display=label,
        dominant_pollutant=dominant.pollutant,
        sub_indices=valid_sub_indices,
        is_insufficient_data=False,
        insufficient_reason=None,
    )
