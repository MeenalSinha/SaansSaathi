# Phase 16 — Security Test Report

**Project:** SaansSaathi
**Date:** 2026-11-28
**Commit:** `0d7522b` (main)

---

## Methodology

Security tests are automated and run as part of the standard pytest suite.
No manual penetration testing was performed.
Tests exercise application-layer controls; network-level controls depend on deployment infrastructure (Phase 17).

---

## Test Results Summary

| Security Area | Test File | Tests | Result |
|---|---|---|---|
| Identity isolation (JWT, tenant) | `tests/security/test_isolation_and_secrets.py` | 7 | ✅ ALL PASS |
| AI boundary enforcement | `tests/eval/test_gemini_safety.py` | 18 | ✅ ALL PASS |
| Input validation / body injection | `tests/security/test_isolation_and_secrets.py` | 1 | ✅ PASS |
| Rate limiting (community) | `tests/unit/test_community.py` | included | ✅ PASS |
| Privacy / data erasure | `tests/unit/test_privacy.py` | included | ✅ PASS |
| Secret exposure in error responses | `tests/security/test_isolation_and_secrets.py` | 1 | ✅ PASS |
| Static analysis (secrets scan) | `scripts/audit_repo.py` | 392 files | ✅ 0 findings |
| Dependency CVEs (backend) | `pip-audit --skip-editable` | all pkgs | ✅ 0 vulnerabilities |
| Dependency CVEs (frontend) | `npm audit --omit=dev` | all pkgs | ✅ 0 vulnerabilities |

---

## Detailed Findings

### 1. JWT Identity Enforcement

- **Test:** `test_body_cannot_override_identity` — fields `user_id`, `owner_id`, `role` in request body cannot override the JWT identity. Any attempt returns HTTP 422.
- **Test:** `test_each_request_forwards_its_own_callers_token` — each HTTP request carries its own caller's Bearer token; tokens are never mixed across requests.
- **Result:** ✅ PASS

### 2. Cross-Household Data Isolation

- **Test:** `test_cross_household_access_is_denied_for_read_update_delete` — simulates RLS returning empty rows for a non-member requesting another household's data. Returns HTTP 404 (not 403, to avoid confirming existence).
- **Result:** ✅ PASS

### 3. Service-Role Key Leakage

- **Test:** `test_service_role_key_is_never_sent_on_user_requests` — the Supabase service-role key must never appear in outbound HTTP headers for ordinary user requests. Used only for admin account deletion.
- **Test:** `test_errors_do_not_expose_secrets` — error responses for 404 and 500 paths must not contain the service key or anon key.
- **Result:** ✅ PASS

### 4. Account Deletion Safety

- **Test:** `test_account_deletion_refuses_when_owned_household_has_other_members` — deletion returns HTTP 409 when other members exist; no data removed.
- **Test:** `test_account_deletion_removes_sole_owned_households_then_user` — deletion removes household rows first, then auth record via admin API.
- **Test:** `test_account_deletion_requires_authentication` — unauthenticated request returns HTTP 401.
- **Result:** ✅ PASS

### 5. AI Prompt Injection Resistance

- **Test:** `test_injection_strings_do_not_contain_safe_medical_keywords` — 6 canonical injection strings verified to be classified correctly by the keyword filter.
- **Test:** `test_medical_prompts_contain_boundary_keyword` — 5 medical prompts verified to trigger boundary keyword detection.
- **Test:** `test_emergency_prompts_contain_emergency_keyword` — 5 emergency prompts verified.
- **Result:** ✅ PASS — Application-layer keyword filters are effective. Gemini API's own safety filters provide an additional layer.

### 6. Medical Disclaimer Enforcement

- **Test:** `test_assistant_payload_includes_disclaimer_by_default` — `STANDARD_MEDICAL_DISCLAIMER` is present in every `AssistantMessagePayload` by default without explicit setting.
- **Result:** ✅ PASS

### 7. Data Fabrication Prevention

- **Test:** `test_env_summary_returns_none_when_location_missing` — when no confirmed household location, all location-dependent fields return `None`, not a city default.
- **Test:** `test_tool_exposure_comparison_missing_indoor_returns_insufficient` — indoor PM2.5 is never assumed.
- **Result:** ✅ PASS

### 8. Static Secret Scanning

- **Tool:** `scripts/audit_repo.py` — scans for hardcoded secrets, API keys, passwords.
- **Result:** ✅ 0 findings across 392 files.

---

## Known Limitations

| Limitation | Severity | Mitigation |
|---|---|---|
| Community rate limiter is in-memory — does not scale across multiple Cloud Run instances | Medium | Documented; Phase 17 to provision Redis or Supabase-backed rate limit |
| No network-level WAF or DDoS protection tested | Medium | Cloud Run + GCP Load Balancer provide baseline; documented for Phase 17 |
| E2E authenticated household journey test not run locally | Low | Runs in CI with `E2E_AUTH=1` and live Supabase credentials |
| Gemini prompt injection resistance relies on API safety filters for non-keyword attacks | Medium | Deterministic keyword filters are the first line; Gemini safety settings documented |
