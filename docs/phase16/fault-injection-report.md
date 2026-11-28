# Phase 16 — Fault Injection Report

**Project:** SaansSaathi
**Date:** 2026-11-28
**Commit:** `0d7522b` (main)

---

## Methodology

Fault injection tests use `respx` mock router to simulate provider failures.
Tests verify that the application degrades gracefully — returning structured error responses, never fabricated data, and without crashing.

---

## Provider Fault Scenarios Tested

### 1. CPCB Provider Unavailable (HTTP 500)

**Test:** `test_environment_endpoints.py` — station unavailable scenario  
**Expected:** API returns HTTP 503 or structured `{"error": {"code": "UPSTREAM_ERROR"}}`.  
**Actual:** ✅ PASS — structured error returned; AQI field is `null`, not a default value.

### 2. CPCB Rate Limited (HTTP 429)

**Test:** `test_cpcb_client.py` — rate limit scenario  
**Expected:** `RateLimitedError` raised; caller receives HTTP 429 with descriptive message.  
**Actual:** ✅ PASS

### 3. Open-Meteo Timeout

**Test:** `test_environment_endpoints.py` — weather timeout scenario  
**Expected:** Weather fields are `null`; AQI data (from CPCB) may still be served independently.  
**Actual:** ✅ PASS — weather block is `null`; AQI block is not affected.

### 4. CPCB Returns Stale Data (> 24 h old)

**Test:** `test_environment_endpoints.py` — stale data scenario  
**Expected:** `is_stale: true` flag in response; UI surfaces the staleness warning.  
**Actual:** ✅ PASS

### 5. Gemini API Unavailable

**Test:** `test_assistant.py` — Gemini not configured  
**Expected:** Deterministic fallback answer synthesised from real tool results; `safety_category` = `service_unavailable`.  
**Actual:** ✅ PASS — fallback uses actual tool call results; no hardcoded text injected.

### 6. Supabase DB Unreachable (health probe fails)

**Test:** `test_health_and_meta.py` — readiness probe failure  
**Expected:** `GET /api/v1/health/ready` returns HTTP 503.  
**Actual:** ✅ PASS

### 7. Invalid JWT / Expired Token

**Test:** `test_recommendations_api.py` (`test_evaluate_invalid_token_fails_closed`)  
**Expected:** HTTP 401 with message "Invalid or expired authentication credentials".  
**Actual:** ✅ PASS — fails closed; no anonymous fallback.

### 8. Missing Household Location for Environmental Summary

**Test:** `tests/eval/test_gemini_safety.py` (`test_env_summary_returns_none_when_location_missing`)  
**Expected:** All location-dependent fields return `None`; `data_unavailable_reason` populated.  
**Actual:** ✅ PASS

---

## Summary

| Fault Scenario | Graceful Degradation | Fabricated Data | Result |
|---|---|---|---|
| CPCB HTTP 500 | ✅ Structured error | None | ✅ PASS |
| CPCB HTTP 429 | ✅ Rate limit error | None | ✅ PASS |
| Open-Meteo timeout | ✅ Null weather block | None | ✅ PASS |
| Stale CPCB data | ✅ `is_stale: true` | None | ✅ PASS |
| Gemini unavailable | ✅ Deterministic fallback | None | ✅ PASS |
| Supabase unreachable | ✅ HTTP 503 | None | ✅ PASS |
| Invalid JWT | ✅ HTTP 401 | None | ✅ PASS |
| No household location | ✅ Null fields + reason | None | ✅ PASS |

**All 8 fault scenarios handled correctly. Zero fabricated data injected on failure.**
