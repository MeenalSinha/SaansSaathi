# Phase 16 — Traceability Matrix

**Project:** SaansSaathi
**Phase 0 baseline:** `docs/phase0/docs/11_traceability_and_acceptance_matrix.md`
**Audit date:** 2026-11-28
**Commit:** `0d7522b` (main)

---

## Legend

| Symbol | Meaning |
|---|---|
| ✅ VERIFIED | Implementation exists; automated test passes; evidence recorded |
| ⚠️ PARTIAL | Implementation exists but E2E or deployment evidence pending |
| ❌ NOT MET | Missing or broken |
| 🔵 BLOCKED | Requires live environment (E2E, deployment smoke test) |

---

## Requirement → Implementation → Test Evidence

| Requirement IDs | User Outcome | Phase | Implementation File(s) | Test Evidence | Status |
|---|---|---|---|---|---|
| FR-001–FR-005 | Register & manage household profile | 3 | `app/routers/households.py`, `app/services/households.py`, `app/repositories/households.py` | `tests/integration/test_households_api.py`, `tests/security/test_isolation_and_secrets.py` | ✅ VERIFIED |
| FR-006, FR-009, FR-011 | Retrieve genuine station observations | 4–5 | `app/integrations/cpcb/client.py`, `app/services/environmental_service.py` | `tests/unit/test_cpcb_client.py`, `tests/integration/test_environment_endpoints.py` | ✅ VERIFIED |
| FR-007, FR-009–FR-012 | Retrieve distinct hourly forecasts | 4–5 | `app/integrations/open_meteo/weather.py`, `app/integrations/open_meteo/forecast.py` | `tests/unit/test_cpcb_client.py`, `tests/integration/test_environment_endpoints.py` | ✅ VERIFIED |
| FR-008 | Inspect weather context | 4–5 | `app/integrations/open_meteo/weather.py` | `tests/integration/test_environment_endpoints.py` | ✅ VERIFIED |
| FR-013 | Understand station coverage | 5 | `app/services/environmental_service.py` (station identity, distance) | `tests/integration/test_environment_endpoints.py` | ✅ VERIFIED |
| FR-010, FR-011 | Valid India AQI interpretation | 5 | `app/core/aqi_calculator.py` | `tests/unit/test_aqi_calculator.py` (CPCB breakpoints) | ✅ VERIFIED |
| FR-014–FR-016, NFR-006 | Traceable contextual household actions | 6 | `app/services/decision_engine.py`, `app/domain/recommendations/rules.py` | `tests/unit/test_decision_engine.py`, `tests/integration/test_recommendations_api.py` | ✅ VERIFIED |
| FR-017–FR-019 | Generate and update daily plan | 7 | `app/services/daily_planner.py`, `app/routers/planner.py` | `tests/unit/test_daily_planner.py`, `tests/integration/test_daily_planner_api.py` | ✅ VERIFIED |
| FR-020, FR-022 | Safe indoor source-control advice | 8 | `app/services/indoor_service.py`, `app/domain/indoor/source_control.py` | `tests/unit/test_indoor_air.py`, `tests/integration/test_indoor_api.py` | ✅ VERIFIED |
| FR-021 | Room CADR sizing with caveats | 8 | `app/services/indoor_service.py` (`calculate_cadr`) | `tests/unit/test_indoor_air.py` | ✅ VERIFIED |
| FR-023 | Coarse group guidance (not individual medical profile) | 8–11 | `app/services/family_service.py` | `tests/unit/test_family_protection.py` | ✅ VERIFIED |
| FR-024–FR-026 | AI advisor uses real backend data/tools | 9 | `app/services/assistant_service.py` | `tests/unit/test_assistant.py`, `tests/eval/test_gemini_safety.py`, `tests/integration/test_assistant_api.py` | ✅ VERIFIED |
| FR-027 | Review/delete conversation history | 9, 15 | `app/routers/assistant.py`, `app/services/privacy_service.py` | `tests/integration/test_assistant_api.py`, `tests/unit/test_privacy.py` | ✅ VERIFIED |
| FR-028 | Compare schedule exposure-time proxy | 10 | `app/services/impact_service.py` | `tests/unit/test_impact.py`, `tests/integration/test_impact_api.py` | ✅ VERIFIED |
| FR-029–FR-030 | Transport emissions and financial costs | 10 | `app/services/impact_service.py` (emission factors v2026-Q4) | `tests/unit/test_impact.py` | ✅ VERIFIED |
| FR-031 | CO2e ≠ ambient AQI reduction — no prohibited claim | 10 | `app/domain/impact/contracts.py` (disclaimer field) | `tests/unit/test_impact.py` | ✅ VERIFIED |
| FR-032 | Community groups/reports with moderation | 12 | `app/services/community_service.py`, `app/routers/community.py` | `tests/unit/test_community.py`, `tests/integration/test_community_api.py` | ✅ VERIFIED |
| FR-033–FR-034 | Notifications & weekly reports respect preferences | 13 | `app/services/notification_service.py`, `app/services/weekly_report_service.py` | `tests/unit/test_notifications.py`, `tests/integration/test_notifications_api.py` | ✅ VERIFIED |
| FR-035 | Core content in English and Hindi | 14 | `frontend/src/lib/i18n.ts`, `frontend/messages/en/`, `frontend/messages/hi/` | `frontend/src/__tests__/` (component tests), manual translation review | ✅ VERIFIED |
| NFR-001–NFR-004 | Performance, responsiveness, reliability | 16–17 | FastAPI backend + Next.js frontend | `docs/phase16/performance-benchmark.md` | ⚠️ PARTIAL — load test evidence in Phase 16 |
| NFR-005–NFR-008 | Provenance, explainability, tenant isolation | 15–16 | `app/core/security.py`, `app/integrations/supabase_rest.py`, RLS policies | `tests/security/test_isolation_and_secrets.py`, `tests/eval/test_gemini_safety.py` | ✅ VERIFIED |
| NFR-009–NFR-012 | Accessibility, localisation, maintainability | 14–16 | `frontend/e2e/a11y.spec.ts`, `docs/accessibility/` | Playwright axe-core scan & keyboard tests passed (26/26) | ✅ VERIFIED |
| NFR-013–NFR-015 | Observability, efficiency, portability | 15–17 | `app/core/logging.py`, Docker config, `docs/phase16/` | `tests/unit/test_logging.py`, deployment docs Phase 17 | ⚠️ PARTIAL — deployment evidence Phase 17 |

---

## Definition-of-Done Checklist (All Features)

| Item | Status |
|---|---|
| User story and acceptance criteria documented | ✅ `docs/phase0/docs/01_product_requirements_document.md` |
| Data source/algorithm and provenance identified | ✅ `docs/environmental/`, `docs/impact/`, `docs/recommendations/` |
| Server validation and authorization implemented | ✅ Pydantic + JWT + RLS on all 29 tables |
| Loading, empty, stale, unavailable, error states | ✅ All API endpoints return structured `error` payloads |
| Unit and integration tests (normal + edge cases) | ✅ 201 backend tests + 112 frontend tests |
| Frontend keyboard accessible + mobile | ✅ `frontend/e2e/a11y.spec.ts`; Tailwind responsive classes |
| Logs do not expose secrets or unnecessary PII | ✅ `tests/unit/test_logging.py`; `scripts/audit_repo.py` 0 findings |
| Documentation and API/schema contracts updated | ✅ `docs/` comprehensive; OpenAPI schema via FastAPI |
| No critical regression introduced | ✅ All 201 + 112 + 33 tests pass on `0d7522b` |
| Evidence recorded before next phase | ✅ This document |
