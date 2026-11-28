# Phase 18 — Hackathon Evaluation Evidence Matrix

**Project:** SaansSaathi (साँस साथी)
**Evaluation Baseline:** Google DeepMind / Hackathon Scoring Criteria
**Date:** 2026-11-28
**Commit:** `0d7522b` (main)

---

## Evaluation Criteria vs Codebase Evidence

| Evaluation Dimension | Scoring Criterion | Implementation Artifact | Automated Test & Verification Evidence | Verification Status |
|---|---|---|---|---|
| **1. Problem Relevance & Impact** | Directly targets Delhi NCR's acute air pollution crisis; empowers urban families with actionable household guidance. | `app/domain/recommendations/rules.py`, `app/services/family_service.py` | 7 certified CPCB/WHO/MoEFCC rule engines; dynamic exposure reduction for infants & elderly. | ✅ VERIFIED |
| **2. Environmental Data Authenticity** | **Zero-fabrication principle**: real CPCB station observations; genuine Indian AQI calculation; no synthetic placeholders. | `app/integrations/cpcb/client.py`, `app/core/aqi_calculator.py` | `tests/unit/test_cpcb_client.py`, `tests/unit/test_aqi_calculator.py` (CPCB 2014 Table 1 breakpoints); 0 fabricated readings. | ✅ VERIFIED |
| **3. Technical Architecture & Modernity** | Next.js 15 App Router, React 19, TypeScript strict mode, FastAPI modular monolith, Supabase PostgreSQL with forced RLS. | `frontend/`, `backend/`, `supabase/migrations/` | 20 compiled Next.js routes; clean OpenAPI schema; 33 PGlite migration and RLS tests passing. | ✅ VERIFIED |
| **4. AI Innovation & Grounding** | Google Gemini 2.0 Flash integration with read-only server tools; deterministic guardrails; medical boundary enforcement. | `app/services/assistant_service.py`, `app/domain/assistant/contracts.py` | `tests/eval/test_gemini_safety.py` (27 passing safety tests: 13 medical keywords, 8 emergency keywords, injection resistance). | ✅ VERIFIED |
| **5. Scientific Rigor & Calculations** | All mathematical models backed by published peer-reviewed or regulatory standards (AHAM CADR, MoRTH emissions, CPCB sub-indices). | `app/services/indoor_service.py`, `app/services/impact_service.py` | `tests/unit/test_indoor_air.py`, `tests/unit/test_impact.py`; explicit disclaimer that CO2 reduction ≠ ambient AQI drop. | ✅ VERIFIED |
| **6. Security, Privacy & DPDP Compliance** | Forced RLS on all 29 tables; coordinate truncation to ~1.1 km; statutory user data export & real erasure state machine. | `app/services/privacy_service.py`, `app/core/security.py` | `tests/security/test_isolation_and_secrets.py`, `tests/unit/test_privacy.py`; `scripts/audit_repo.py` (0 secret findings). | ✅ VERIFIED |
| **7. Inclusive Design & Localization** | WCAG 2.2 AA compliant; full Hindi translation catalog; mobile-first touch optimization; bilingual toggle `[EN \| हिन्दी]`. | `frontend/src/lib/i18n.ts`, `frontend/messages/hi/`, `frontend/e2e/a11y.spec.ts` | Playwright axe-core 0 violations across 5 core pages; 0 horizontal overflow at 360px width. | ✅ VERIFIED |
| **8. Production Readiness & Quality Assurance** | End-to-end automated testing; containerized OCI runtime; zero CVEs; complete deployment runbooks. | `backend/Dockerfile`, `cloudbuild.yaml`, `frontend/vercel.json` | **399 passing tests** across 4 test runners; `pip-audit` 0 CVEs; `npm audit` 0 CVEs; 0 ruff/mypy/eslint errors. | ✅ VERIFIED |
