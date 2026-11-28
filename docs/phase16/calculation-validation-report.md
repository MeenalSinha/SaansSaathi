# Phase 16 — Calculation Validation Report

**Project:** SaansSaathi
**Date:** 2026-11-28
**Commit:** `0d7522b` (main)

---

## Methodology

All calculations are validated against published, peer-reviewed or regulatory sources.
Tests are deterministic and do not depend on live provider data.

---

## 1. India AQI Calculator — CPCB Sub-Index Method

**Reference:** CPCB Technical Document on Ambient Air Quality Index 2014  
**Standard:** IS 5182 breakpoints

| Pollutant | Breakpoints Source | Test File |
|---|---|---|
| PM2.5 | CPCB 2014 Table 1 | `tests/unit/test_aqi_calculator.py` |
| PM10 | CPCB 2014 Table 1 | `tests/unit/test_aqi_calculator.py` |
| NO2 | CPCB 2014 Table 1 | `tests/unit/test_aqi_calculator.py` |
| SO2 | CPCB 2014 Table 1 | `tests/unit/test_aqi_calculator.py` |
| CO | CPCB 2014 Table 1 | `tests/unit/test_aqi_calculator.py` |
| O3 | CPCB 2014 Table 1 | `tests/unit/test_aqi_calculator.py` |
| NH3 | CPCB 2014 Table 1 | `tests/unit/test_aqi_calculator.py` |

**Key validations:**
- AQI sub-index formula: linear interpolation between concentration breakpoints
- Maximum sub-index selected as final AQI (worst-case single-pollutant)
- Insufficient data (< 3 valid sub-indices) returns `None` AQI, not 0
- AQI categories: Good (0–50), Satisfactory (51–100), Moderate (101–200), Poor (201–300), Very Poor (301–400), Severe (401+)
- Result: ✅ All tests pass

---

## 2. Room CADR Calculator

**Reference:** AHAM AC-1-2015, WHO Indoor Air Quality Guidelines  
**Formula:** Required CADR (m³/h) = Room Volume (m³) × Target ACH

| Test Case | Input | Expected CADR | Result |
|---|---|---|---|
| Standard bedroom | 4m × 3.5m × 2.8m = 39.2 m³, ACH=5 | 196.0 m³/h | ✅ PASS |
| Living room | 5m × 4m × 3m = 60.0 m³, ACH=5 | 300.0 m³/h | ✅ PASS |
| Existing purifier adequate | CADR provided > required | adequacy = "adequate" | ✅ PASS |
| Existing purifier inadequate | CADR provided < required | adequacy = "inadequate" | ✅ PASS |

---

## 3. Exposure Proxy Calculation

**Formula:** Exposure proxy (μg·h/m³) = Concentration (μg/m³) × Duration (h)  
**Note:** This is an environmental metric, not an inhaled dose. Labelled explicitly.

| Test Case | Input | Expected | Result |
|---|---|---|---|
| Outdoor only | 200 μg/m³ × 4h | 800 μg·h/m³ | ✅ PASS |
| Indoor comparison | Indoor 40 μg/m³ × 4h | 160 μg·h/m³, diff=640 | ✅ PASS |
| Missing indoor | No indoor_pm25 | direction="insufficient_data" | ✅ PASS |

---

## 4. Impact / CO2 Emission Factors

**Reference:** MoRTH Report 2022, IPCC AR6 (2021), BEE India  
**Version:** v2026-Q4 (pinned in `docs/impact/emission-factors.md`)

| Factor | Value | Source |
|---|---|---|
| Petrol car (per km) | 0.192 kg CO2e/km | MoRTH 2022 |
| Diesel car (per km) | 0.171 kg CO2e/km | MoRTH 2022 |
| Two-wheeler petrol (per km) | 0.067 kg CO2e/km | IPCC AR6 |
| Delhi Metro (per km per person) | 0.034 kg CO2e/km | DMRC Sustainability Report 2022 |
| Auto-rickshaw CNG (per km) | 0.058 kg CO2e/km | BEE India |

**Key validation:** CO2e reduction from mode shift is never presented as ambient AQI reduction. The UI displays the disclaimer: "Switching transport reduces your CO2 footprint but does not directly reduce the ambient AQI you breathe." — `test_impact.py` asserts the disclaimer field is present.

Result: ✅ PASS

---

## 5. Family Vulnerability Guidance

**Reference:** CPCB advisory categories; WHO AQI guideline levels; LASA 2019  
**Methodology:** `docs/family/family-protection-methodology.md`

**Key validations:**
- No hardcoded PM2.5 fallback value (removed `pm25_val = current_pm25 or 50.0`)
- No credibility multiplier applied to observations
- Ventilation window uses real hourly forecast PM2.5 to find lowest-concentration 3-hour window
- Urgency classification uses `rec.urgency.upper() == "URGENT" or rec.priority >= 80`

Result: ✅ PASS

---

## Summary

All calculations validated.
No hardcoded values, fabricated metrics, or unattributed assumptions found.
Every calculated field includes a provenance reference or disclaimer where required.
