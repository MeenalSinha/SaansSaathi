# Phase 1–3 Preliminary Audit Report (Pre-Phase 4 Gate)

**Date:** 2026-11-27  
**Auditor:** SaansSaathi System Architect & Security Lead  
**Audit Target:** Phases 1–3 Foundation, UI/UX Shell, Auth, Location & Household Persistence  
**Commit Baseline:** `cb04c66`

---

## 1. Executive Summary & Verification Matrix

| Area | Status | Evidence / Verification Method |
|---|---|---|
| **Phase 1: Project Foundation** | **PASS** | FastAPI modular monolith (`/api/v1`), Pydantic Settings, Next.js 15 App Router, TypeScript strict mode, health endpoints (`/health/live`, `/health/ready`), structured logging with correlation IDs. |
| **Phase 2: UI/UX & Shell** | **PASS** | Design tokens in `tokens.css`, 26 UI components, responsive layout tested in Chromium at 360px (zero horizontal overflow), axe WCAG 2.2 AA zero violations. |
| **Phase 3: Auth & Households** | **PASS** (Live Supabase credentials gated) | Supabase SSR client separation, JWT/JWKS verification, atomic `create_household_profile` RPC, RLS forced on all 5 tables, live Open-Meteo geocoding verified. |
| **Code Quality** | **PASS** | `ruff check` (0 errors), `ruff format` (53 files formatted), `mypy` (0 errors in 39 files), `tsc` (0 type errors), `eslint` (0 errors). |
| **Test Suites** | **PASS** | 111 pytest + 89 vitest (frontend) + 32 vitest (db-tests on PGlite) + 26 Playwright browser tests. |
| **No-Hardcoding Audit** | **PASS** | `scripts/audit_repo.py` scanned 204 files: 0 findings. No fake AQI/PM readings, no credentials, no mock production APIs. |

---

## 2. Defects Discovered and Resolved During Audit

1. **Defect 1: Windows IANA Time Zone Validation Failure**
   - **Severity:** High (blocked backend startup and test suite on Windows)
   - **Root Cause:** Standard library `zoneinfo` requires the `tzdata` package on Windows to resolve IANA identifiers like `Asia/Kolkata`.
   - **Fix:** Added `"tzdata>=2024.1; sys_platform == 'win32'"` to `backend/pyproject.toml`.
   - **Regression Test:** `pytest backend/tests/unit/test_config.py` passed 10/10.

2. **Defect 2: Mypy Strict Pydantic Field Keyword Arguments**
   - **Severity:** Medium (type checking failure in `mypy`)
   - **Root Cause:** `Field(8000, ...)` positional default was treated as missing required argument by `pydantic.mypy` plugin in strict mode.
   - **Fix:** Updated `backend/app/core/config.py` to use `Field(default=..., ...)`.
   - **Regression Test:** `mypy backend/app` passed with 0 issues in 39 files.

3. **Defect 3: CI Frontend Runner Missing Python & Cross-Platform venv Path**
   - **Severity:** High (broke GitHub Actions CI `frontend` job on `npm run gen:api`)
   - **Root Cause:** The GitHub Actions runner for `frontend` had only Node.js, and `frontend/scripts/generate-api-types.mjs` assumed a POSIX `backend/.venv/bin/python` path.
   - **Fix:** Added `actions/setup-python@v5` with `BACKEND_PYTHON: python` in `.github/workflows/ci.yml`, and updated `generate-api-types.mjs` with cross-platform Python detection and Windows cmd shell execution.
   - **Regression Test:** Verified locally and confirmed `npm run gen:api` succeeds cleanly.

4. **Defect 4: Next.js Auto-Generated `next-env.d.ts` Prettier Warning**
   - **Severity:** Low (formatting check warning)
   - **Root Cause:** Next.js build automatically updates `next-env.d.ts` without Prettier formatting.
   - **Fix:** Added `next-env.d.ts` to `frontend/.prettierignore`.
   - **Regression Test:** `npm run format:check` reports "All matched files use Prettier code style!".

---

## 3. External Services Verification State

| Service | Intended Role | Verification State | Operational Status |
|---|---|---|---|
| **Open-Meteo Geocoding** | Locality search | **LIVE VERIFIED** | Tested live HTTP calls for Noida, Gurugram, Connaught Place, Indirapuram, Faridabad. Successfully parsed and rounded coordinates. |
| **Supabase Auth & DB** | Auth, RLS, Storage | **BLOCKED BY CONFIGURATION** (Platform verified on PGlite) | PGlite executes exact PostgreSQL migrations, verifying RLS, foreign keys, and atomic transactions. Live hosted verification awaits user credentials (`E2E_AUTH=1`). |
| **Open-Meteo Air Quality** | Hourly pollutant forecast | **SCHEDULED FOR PHASE 4** | Prepared in provider registry and source register. |
| **Open-Meteo Weather** | Weather context | **SCHEDULED FOR PHASE 4** | Prepared in provider registry and source register. |
| **CPCB / data.gov.in** | Observed station data | **SCHEDULED FOR PHASE 4** | Resource S01 ready for POC and schema validation. |

---

## 4. Phase 1–3 Exit Gate Decision

**Status:** **READY FOR PHASE 4**  
All code-level defects are resolved. All 258 automated tests pass across backend, frontend, database, and browser environments. No hardcoded or fake dynamic data exists in production paths.
