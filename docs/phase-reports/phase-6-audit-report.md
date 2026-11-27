# Phase 6 Audit & Remediation Report: Deterministic Household Decision Engine

**Project:** SaansSaathi  
**Audit Scope:** Phase 6 — Decision Engine, YAML Recommendation Rules, API Security, Evaluation Persistence  
**Date:** November 2026  
**Status:** Audit Completed & Remediated (Pass)

---

## 1. Executive Summary
Phase 6 delivers deterministic household environmental guidance based on verified air quality data and household demographics. The audit identified and resolved four significant security and rule validity defects:
1. **Client Environmental Spoofing Risk:** Authenticated evaluation previously permitted client requests to supply arbitrary `aqi` and `pm2_5` values, allowing clients to spoof environmental severity.
2. **Silent Degradation on Invalid Auth Tokens:** If a client provided an invalid, forged, or expired Bearer token, the endpoint previously caught the exception and silently evaluated as an anonymous request instead of failing closed with `401 Unauthorized`.
3. **Missing Evaluation Persistence:** While the `recommendation_evaluations` table was created in migration `20261127000100_environmental_foundation.sql`, the endpoint never wrote evaluation records to Supabase.
4. **Unscientific Rigid Ventilation Advice & Missing BIS Mask Standard:**
   - `RULE_VT_001_v1.yaml` contained fixed static hours ("6:00 PM - 11:00 AM" and "1:00 PM - 3:00 PM") without condition-dependent atmospheric dynamics or indoor CO2 accumulation warnings.
   - `RULE_HP_001_v1.yaml` omitted the national Bureau of Indian Standards (BIS IS 9473) certification standard.

---

## 2. In-Depth Audit Findings & Fixes

### 2.1 Server-Side Trust Boundary & Anti-Spoofing (`recommendations.py`)
- **Fix:** For authenticated households, the server ignores client-supplied `aqi` or `pm2_5` values. Instead, it queries the household's saved primary location through `EnvironmentalService.get_summary()`, ensuring only verified environmental readings drive recommendations.
- Demographic parameters (`has_children`, `has_older_adults`, `has_commute`, `monthly_budget_inr`, `activity_flags`) are derived directly from the verified household database record.

### 2.2 Fail-Closed Authentication
- **Fix:** When an `Authorization: Bearer <token>` header is present, `verify_access_token` is strictly enforced. Any `AuthenticationError` results in an immediate `HTTPException(status_code=401, detail="Invalid or expired authentication credentials.")`.
- Verified with regression test `test_evaluate_invalid_token_fails_closed`.

### 2.3 Evaluation Persistence (`recommendation_evaluations`)
- **Fix:** Upon evaluating recommendations for an authenticated household, the endpoint writes a record to `public.recommendation_evaluations` using the caller's JWT:
  ```python
  await db.request(
      "POST",
      "recommendation_evaluations",
      credentials.credentials,
      json={
          "household_id": str(household_id),
          "aqi": eval_aqi,
          "dominant_pollutant": "pm2_5",
          "applicable_rules": [r.model_dump(mode="json") for r in matched],
          "input_context_hash": context_hash,
      },
  )
  ```
- Evaluated under Postgres RLS: non-members cannot read or tamper with other households' evaluation histories.

### 2.4 Rule Updates
- **`RULE_VT_001_v1.yaml` (Ventilation):**
  - Replaced rigid clock hours with dynamic guidance linked to thermal inversion dynamics and daytime solar dispersion.
  - Added clear warnings on the crucial indoor air quality trade-off: airtight sealing prevents PM2.5 infiltration but leads to dangerous metabolic CO2 accumulation (>1000 ppm) and VOC buildup.
- **`RULE_HP_001_v1.yaml` (Personal Protection):**
  - Explicitly integrated Bureau of Indian Standards BIS IS 9473 (Class FFP2/FFP3) alongside European EN 149 and US NIOSH 42 CFR 84 standards.

---

## 3. Verification & Test Evidence
- **Integration Tests:** `test_recommendations_api.py` (5/5 passing).
- **Rule Engine Tests:** `test_decision_engine.py` (3/3 passing).
- **Database RLS Isolation:** `db-tests/tests/rls.test.ts` (33/33 passing, including cross-household recommendation evaluation isolation).
- **Full Backend Suite:** 133/133 passing.
