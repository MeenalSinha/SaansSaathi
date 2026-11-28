from __future__ import annotations

import pytest
from app.domain.impact.contracts import (
    CommuteComparisonRequest,
    ExposureProxyRequest,
    ExposureSegment,
    TransportMode,
)
from app.services.impact_service import ImpactService


def test_exposure_proxy_calculation() -> None:
    # 2 hours outdoor at 250 ug/m3 (500 ug.h/m3)
    # 8 hours indoor filtered at 30 ug/m3 (240 ug.h/m3)
    # Total: 740 ug.h/m3 over 10 hours -> TWA = 74.0 ug/m3
    req = ExposureProxyRequest(
        segments=[
            ExposureSegment(environment="outdoor", duration_hours=2.0, pm25_ug_m3=250.0),
            ExposureSegment(environment="indoor_filtered", duration_hours=8.0, pm25_ug_m3=30.0),
        ]
    )
    res = ImpactService.calculate_exposure_proxy(req)

    assert res.total_exposure_proxy == 740.0
    assert res.total_hours == 10.0
    assert res.time_weighted_average_pm25 == 74.0
    assert res.comparison_exposure_proxy is None
    assert "environmental exposure-time proxy" in res.disclaimer


def test_exposure_proxy_with_comparison() -> None:
    # Baseline: 10 hours unmitigated at 200 ug/m3 = 2000 ug.h/m3
    # Mitigated: 2h outdoor (400) + 8h filtered (160) = 560 ug.h/m3
    # Saved: 1440 ug.h/m3 (72.0% reduction)
    req = ExposureProxyRequest(
        segments=[
            ExposureSegment(environment="outdoor", duration_hours=2.0, pm25_ug_m3=200.0),
            ExposureSegment(environment="indoor_filtered", duration_hours=8.0, pm25_ug_m3=20.0),
        ],
        comparison_segments=[
            ExposureSegment(
                environment="outdoor_unmitigated", duration_hours=10.0, pm25_ug_m3=200.0
            ),
        ],
    )
    res = ImpactService.calculate_exposure_proxy(req)

    assert res.total_exposure_proxy == 560.0
    assert res.comparison_exposure_proxy == 2000.0
    assert res.saved_exposure_proxy == 1440.0
    assert res.saved_exposure_pct == 72.0


def test_commute_modal_shift_car_to_metro() -> None:
    # 15km, 10 trips/week, 50 weeks/year = 7500 km
    req = CommuteComparisonRequest(
        distance_km=15.0,
        trips_per_week=10,
        baseline_mode=TransportMode.car_petrol,
        alternative_mode=TransportMode.metro_rail,
        weeks_per_year=50,
    )
    res = ImpactService.compare_commute(req)

    assert res.annual_distance_km == 7500.0
    assert res.annual_co2_avoided_kg == pytest.approx(958.5, rel=1e-2)
    assert res.annual_pm25_avoided_g == pytest.approx(183.8, rel=1e-2)
    assert res.annual_cost_savings_inr == 45000.0
    assert res.in_transit_exposure_reduction_pct is None
    assert res.in_transit_note is not None


def test_commute_modal_shift_negative_emissions_savings() -> None:
    # Shifting from clean mode (metro) to emitting mode (car) produces negative avoided emissions
    req = CommuteComparisonRequest(
        distance_km=10.0,
        trips_per_week=5,
        baseline_mode=TransportMode.metro_rail,
        alternative_mode=TransportMode.car_petrol,
        weeks_per_year=50,
    )
    res = ImpactService.compare_commute(req)
    assert res.annual_co2_avoided_kg < 0
    assert res.annual_pm25_avoided_g < 0


def test_list_emission_factors() -> None:
    factors = ImpactService.list_emission_factors()
    assert len(factors) == 11
    modes = {f.mode for f in factors}
    assert TransportMode.metro_rail in modes
    assert TransportMode.car_petrol in modes
    assert TransportMode.bicycle in modes
