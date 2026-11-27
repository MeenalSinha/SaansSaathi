# Phase 5 Audit & Remediation Report: Air Intelligence Engine & Dashboard

**Project:** SaansSaathi  
**Audit Scope:** Phase 5 — CPCB AQI Calculation Engine, Environmental Summary Service, Data Freshness, Frontend Charts  
**Date:** November 2026  
**Status:** Audit Completed & Remediated (Pass)

---

## 1. Executive Summary
Phase 5 establishes the scientific core of SaansSaathi: calculating authentic CPCB Indian National AQI and rendering real-time environmental summaries and forecast trends. The audit identified and remediated four critical technical and presentation defects:
1. **Forecast AQI Misrepresentation:** When station observations were missing, the backend calculated synthetic CPCB sub-indices and AQI categories on 1-hour spot forecast concentrations from Open-Meteo CAMS Global, violating CPCB standards.
2. **Missing CPCB Temporal Completeness Rules:** The calculation engine lacked formal checks and documentation for CPCB's minimum data completeness requirements (16 hours for 24-hr averages, 6 hours for 8-hr averages).
3. **Forecast Freshness Confusion:** In `environmental_service.py`, `forecast_fetched_at` was assigned `forecast_points[0].valid_at` (the model simulation timestamp), and `is_forecast_stale` was hardcoded to `False`.
4. **Misleading Regulatory Reference Line on Hourly Chart:** The frontend forecast chart compared 1-hour spot forecast values directly against the CPCB 24-hour daily standard (60 µg/m³) without clarifying that 60 µg/m³ is a 24-hr daily average standard.

---

## 2. In-Depth Audit Findings & Fixes

### 2.1 Refusal to Fabricate CPCB AQI from 1-Hour Spot Forecasts
- **Finding:** CPCB National AQI (Source S02/S03) is strictly defined for 24-hour averages (PM2.5, PM10, NO2, SO2, NH3, Pb) and 8-hour averages (CO, O3). Calculating sub-indices on 1-hour spot forecast points is scientifically invalid and misleads users.
- **Remediation in `environmental_service.py`:**
  - When station observations are missing, pollutant cards derived from CAMS forecasts set `sub_index=None` and `category=None`.
  - `aqi_summary` explicitly sets `source_type="unavailable"`, `aqi=None`, `is_insufficient_data=True`, and `insufficient_reason="Official CPCB observations unavailable. Forecast model provides spot concentrations only, without synthetic CPCB AQI."`
  - Only genuine station observation measurements can trigger `calculate_indian_aqi`.

### 2.2 Formal CPCB Temporal Coverage Criteria (`aqi_calculator.py`)
- **Remediation:**
  - Defined `CPCB_NAQI_VERSION = "2014-v1.0"`.
  - Added constants `MIN_HOURS_24H_COVERAGE = 16` and `MIN_HOURS_8H_COVERAGE = 6`.
  - Added validation function `validate_temporal_coverage(pollutant: Pollutant, hours_covered: int) -> bool`.
  - Added unit test coverage in `test_aqi_calculator.py`.

### 2.3 Forecast Freshness Tracking (`environmental_cache.py` & `environmental_service.py`)
- **Finding:** Freshness previously checked `valid_at` and ignored actual fetch age.
- **Remediation:**
  - `CacheEntry` now records `cached_at_dt = datetime.now(UTC)` on entry instantiation.
  - `get_forecast` returns `tuple[list[HourlyForecastPointDomain], datetime | None]`.
  - `is_forecast_stale` evaluates dynamically:
    ```python
    forecast_age = int((now - forecast_fetched_at).total_seconds() / 60) if forecast_fetched_at else None
    is_forecast_stale = forecast_age is not None and forecast_age > (self._settings.forecast_cache_ttl_seconds // 60)
    ```

### 2.4 Hourly Forecast Chart Clarification (`hourly-forecast-chart.tsx`)
- **Remediation:**
  - Label updated from `CPCB Standard: 60 µg/m³` to `CPCB 24-hr Standard (60 µg/m³ - daily ref)`.
  - Explanatory caption added: `"Forecasted 1-hour spot concentrations in µg/m³. Red dashed line indicates CPCB 24-hr standard (60 µg/m³) for daily average reference; hourly spot values naturally fluctuate around daily means."`

---

## 3. Verification & Test Evidence
- **AQI Unit Tests:** `backend/tests/unit/test_aqi_calculator.py` (6/6 passing).
- **Endpoint Tests:** `backend/tests/integration/test_environment_endpoints.py` (4/4 passing, including spot forecast sub-index assertions).
- **Frontend Quality:** ESLint clean (0 errors), Prettier format clean, TypeScript compile clean, 89 Vitest tests passing, Next.js build succeeding (10 routes).
