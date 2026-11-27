from __future__ import annotations

from app.domain.environmental.enums import AQICategory, Pollutant
from app.services.aqi_calculator import (
    calculate_indian_aqi,
    calculate_sub_index,
)


def test_sub_index_pm25_exact_breakpoints() -> None:
    # 0 -> 0
    res0 = calculate_sub_index(Pollutant.PM2_5, 0.0)
    assert res0 is not None
    assert res0.sub_index == 0
    assert res0.category == AQICategory.GOOD

    # 30 -> 50 (boundary of Good)
    res30 = calculate_sub_index(Pollutant.PM2_5, 30.0)
    assert res30 is not None
    assert res30.sub_index == 50
    assert res30.category == AQICategory.GOOD

    # 60 -> 100 (boundary of Satisfactory)
    res60 = calculate_sub_index(Pollutant.PM2_5, 60.0)
    assert res60 is not None
    assert res60.sub_index == 100
    assert res60.category == AQICategory.SATISFACTORY

    # 90 -> 200 (boundary of Moderate)
    res90 = calculate_sub_index(Pollutant.PM2_5, 90.0)
    assert res90 is not None
    assert res90.sub_index == 200
    assert res90.category == AQICategory.MODERATE

    # 120 -> 300 (boundary of Poor)
    res120 = calculate_sub_index(Pollutant.PM2_5, 120.0)
    assert res120 is not None
    assert res120.sub_index == 300
    assert res120.category == AQICategory.POOR

    # 250 -> 400 (boundary of Very Poor)
    res250 = calculate_sub_index(Pollutant.PM2_5, 250.0)
    assert res250 is not None
    assert res250.sub_index == 400
    assert res250.category == AQICategory.VERY_POOR

    # 380 -> Severe (> 400)
    res380 = calculate_sub_index(Pollutant.PM2_5, 380.0)
    assert res380 is not None
    assert res380.sub_index == 500
    assert res380.category == AQICategory.SEVERE


def test_sub_index_pm10() -> None:
    res = calculate_sub_index(Pollutant.PM10, 100.0)
    assert res is not None
    assert res.sub_index == 100
    assert res.category == AQICategory.SATISFACTORY


def test_three_pollutant_rule_enforcement() -> None:
    # Rule 1: At least 3 pollutants required.
    # Case A: Only 2 pollutants provided (PM2.5 and PM10) -> Insufficient data!
    concentrations_two = {
        Pollutant.PM2_5: 45.0,
        Pollutant.PM10: 85.0,
    }
    res_two = calculate_indian_aqi(concentrations_two)
    assert res_two.is_insufficient_data is True
    assert res_two.aqi is None
    assert "at least 3 pollutants" in (res_two.insufficient_reason or "")

    # Rule 2: One pollutant MUST be PM2.5 or PM10.
    # Case B: 3 pollutants provided, but NO PM (NO2, SO2, CO) -> Insufficient data!
    concentrations_no_pm = {
        Pollutant.NO2: 50.0,
        Pollutant.SO2: 40.0,
        Pollutant.CO: 1.0,
    }
    res_no_pm = calculate_indian_aqi(concentrations_no_pm)
    assert res_no_pm.is_insufficient_data is True
    assert res_no_pm.aqi is None
    assert "at least PM2.5 or PM10" in (res_no_pm.insufficient_reason or "")

    # Rule 3: Valid combination: 3 pollutants including PM2.5 -> Success!
    concentrations_valid = {
        Pollutant.PM2_5: 75.0,  # sub-index around 150 (Moderate)
        Pollutant.NO2: 40.0,  # sub-index 50 (Good)
        Pollutant.CO: 1.0,  # sub-index 50 (Good)
    }
    res_valid = calculate_indian_aqi(concentrations_valid)
    assert res_valid.is_insufficient_data is False
    assert res_valid.aqi is not None
    assert res_valid.dominant_pollutant == Pollutant.PM2_5
    assert res_valid.category == AQICategory.MODERATE
    assert res_valid.aqi == 150


def test_dominant_pollutant_max_sub_index() -> None:
    # When NO2 has higher sub-index than PM2.5, dominant should be NO2
    concentrations = {
        Pollutant.PM2_5: 25.0,  # sub-index ~42 (Good)
        Pollutant.PM10: 40.0,  # sub-index ~40 (Good)
        Pollutant.NO2: 150.0,  # sub-index 163 (Moderate)
    }
    res = calculate_indian_aqi(concentrations)
    assert res.is_insufficient_data is False
    assert res.dominant_pollutant == Pollutant.NO2
    assert res.aqi == 170
    assert res.category == AQICategory.MODERATE


def test_invalid_negative_concentration() -> None:
    res = calculate_sub_index(Pollutant.PM2_5, -10.0)
    assert res is None


def test_temporal_coverage_validation() -> None:
    from app.services.aqi_calculator import CPCB_NAQI_VERSION, validate_temporal_coverage

    assert CPCB_NAQI_VERSION == "2014-v1.0"
    # 24h pollutants (PM2.5, PM10, etc.) require >= 16 hours
    assert validate_temporal_coverage(Pollutant.PM2_5, 16) is True
    assert validate_temporal_coverage(Pollutant.PM2_5, 15) is False
    assert validate_temporal_coverage(Pollutant.PM10, 16) is True
    assert validate_temporal_coverage(Pollutant.PM10, 8) is False

    # 8h pollutants (CO, O3) require >= 6 hours
    assert validate_temporal_coverage(Pollutant.CO, 6) is True
    assert validate_temporal_coverage(Pollutant.CO, 5) is False
    assert validate_temporal_coverage(Pollutant.O3, 6) is True
    assert validate_temporal_coverage(Pollutant.O3, 4) is False
