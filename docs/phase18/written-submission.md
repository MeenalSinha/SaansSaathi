# SaansSaathi (साँस साथी) — Official Hackathon Written Submission

**Project Name:** SaansSaathi  
**Tagline:** Breathe smarter. Live safer. Build cleaner communities.  
**Track:** AI for Environmental & Social Impact / Google Cloud & Gemini Hackathon  
**Target Region:** Delhi NCR, India (Delhi, Noida, Gurugram, Ghaziabad, Faridabad)  
**Primary Beneficiary:** Urban family households (parents, young children, asthmatic members, elderly)  
**Repository:** `https://github.com/MeenalSinha/SaansSaathi`  
**License:** Apache 2.0 / Open Source  

---

## SECTION A: PROJECT IDENTITY & METADATA

- **Project Lead & Principal Architect:** Meenal Sinha
- **Technology Stack:** Next.js 15 App Router, React 19, TypeScript strict mode, Tailwind CSS, FastAPI 0.115, Pydantic v2, Google Gemini 2.0 Flash (`google-genai`), Supabase Managed PostgreSQL 15+ with Forced Row-Level Security, Open-Meteo API, CPCB / OGD India Open Data, Docker, Google Cloud Run, Vercel.
- **Development Lifecycle:** 18 distinct phases executed with strict definition-of-done criteria, automated CI gates, and zero tolerated regressions.

---

## SECTION B: PROBLEM STATEMENT & GEOGRAPHICAL CONTEXT

Delhi NCR consistently ranks among the most polluted metropolitan regions on Earth, with winter ambient PM2.5 concentrations routinely exceeding 300 to 500 µg/m³ — over 20 to 30 times the safe threshold established by the World Health Organization.

Despite the proliferation of air-quality tracking applications, urban households face three acute failures:
1. **The Actionability Deficit:** Existing apps display abstract color badges and scary AQI numbers without telling parents what specific steps to take right now (e.g., *Is Aarav's bedroom purifier properly sized? When should we open windows today?*).
2. **The Data Fabrication & Distortion Problem:** Many consumer apps relabel foreign US-EPA AQI values as "Indian AQI" or display synthetic placeholder numbers when sensors drop offline, misleading families during acute pollution events.
3. **The Unsafe AI Dilemma:** Generic LLM chatbots frequently attempt dangerous medical diagnosis, recommend unverified medication dosages, or invent non-existent outdoor air quality readings.

SaansSaathi was engineered from the ground up to solve these three critical failures.

---

## SECTION C: DETAILED SOLUTION DESCRIPTION

SaansSaathi is a comprehensive, production-grade household air-quality intelligence ecosystem comprising seven core operational pillars:

1. **Real-Time Air Intelligence & Atmospheric Context:** Collects live observations from verified Central Pollution Control Board (CPCB) stations across Delhi NCR, calculating authentic Indian AQI via CPCB 2014 breakpoints. Integrates Open-Meteo atmospheric forecasts to track temperature, humidity, wind velocity, and thermal inversion risk.
2. **Deterministic Household Decision Engine:** Evaluates seven certified, deterministic rule engines (CPCB, WHO, MoEFCC) to provide unambiguous, prioritized protective actions (e.g., outdoor exercise cancellation, school drop timing, mask standards BIS IS 9473 / N95).
3. **Daily Air Exposure Planner:** Dynamically compares household schedules against multi-hour PM2.5 forecast curves, shifting vulnerable activities (e.g., outdoor walks, playtime) to lower-exposure atmospheric windows.
4. **Indoor Air Assistant & CADR Calculator:** Implements AHAM AC-1-2015 standards to calculate room volumes, determine required Clean Air Delivery Rate (CADR at 5.0 ACH), evaluate purifier adequacy, and guide low-cost source control.
5. **Grounded Gemini AI Advisor:** Deploys Google Gemini 2.0 Flash with read-only server tool execution, deterministic medical boundary enforcement, emergency clinic redirection, and mandatory medical disclaimers.
6. **Community Air Intelligence:** Empowers local neighborhoods to report localized pollution hotspots (waste burning, construction dust) with geospatial tagging, automated anti-doxxing screening, and rate-limiting safeguards.
7. **Bilingual & Accessible UI:** Provides an instantaneous English / Hindi toggle (`[EN | हिन्दी]`), WCAG 2.2 AA conformance, zero horizontal overflow, and full keyboard/screen-reader compatibility.

---

## SECTION D: TECHNICAL ARCHITECTURE & STACK

SaansSaathi implements a high-efficiency modular architecture:

```
[ Next.js 15 Edge Frontend (Vercel) ]
                  |  HTTPS / REST / Cookies
                  v
[ FastAPI Core Engine (Google Cloud Run - asia-south1 Mumbai) ]
      |                  |                      |
      v                  v                      v
[ Supabase Postgres ]  [ CPCB & Open-Meteo ]  [ Google Gemini 2.0 Flash ]
(Forced RLS / 29 Tbl)  (In-Memory 15m Cache)   (Function Calling Tools)
```

- **Frontend:** Next.js 15 App Router, React 19, TypeScript strict mode, Tailwind CSS, Lucide React, Radix UI.
- **Backend:** FastAPI, Pydantic v2 domain schemas, Uvicorn factory, HTTPX async client, structured JSON logging with correlation IDs.
- **Database:** Supabase Managed PostgreSQL 15+, 8 idempotent migrations, forced Row-Level Security on all 29 tables, connection pooling.
- **Containerization:** Multi-stage Dockerfile based on `python:3.12-slim`, non-root execution (`saans` UID 10001), built-in healthcheck probe.

---

## SECTION E: DATA SOURCES, PROVENANCE & CALCULATION RIGOR

Every metric and recommendation produced by SaansSaathi is mathematically grounded in established regulatory or peer-reviewed literature:

1. **India AQI Sub-Index Calculation:** Conforms strictly to CPCB Technical Guidelines (2014), Table 1. Requires a minimum of 3 valid pollutant sub-indices including PM2.5 or PM10. Never reports 0 or synthetic averages when data is missing.
2. **Room Clean Air Delivery Rate (CADR):** Conforms to AHAM AC-1-2015 and WHO Indoor Air Quality Guidelines:
   $$\text{Required CADR } (m^3/h) = \text{Room Volume } (m^3) \times \text{Target ACH } (5.0)$$
3. **Particulate Exposure Proxy:** Evaluated as $E = C \times \Delta t$ ($\mu g \cdot h / m^3$). Transparently labeled as an environmental exposure proxy, not an internal biological dose.
4. **Transport Mode Shift & Emissions:** Employs pinned MoRTH 2022 and IPCC AR6 emission factors (e.g., Delhi Metro: 0.034 kg CO2e/p-km vs Solo Petrol Car: 0.192 kg CO2e/km). Explicitly disclaims that CO2 footprint reduction does not reduce the ambient AQI breathed by the commuter.

---

## SECTION F: AI IMPLEMENTATION, FUNCTION CALLING & SAFETY GUARDRAILS

SaansSaathi adopts a strict **Deterministic Precedence Architecture**:
- Critical health decisions and protective actions are generated exclusively by deterministic Python rule engines.
- Generative AI is deployed as an advisory assistant for interactive explanations, synthesis, and conversational inquiries.

### Gemini 2.0 Flash Function-Calling Tools
The advisor executes read-only server tools:
- `tool_get_environment_summary`: Live CPCB station observations for household coordinates.
- `tool_get_daily_plan`: Read-only access to existing scheduled activities (never modifies plans).
- `tool_get_indoor_recommendations`: CADR adequacy and source-control tips.
- `tool_estimate_room_cadr`: Dynamic room volume and purifier sizing.
- `tool_compare_exposure_scenarios`: Particulate exposure scenario modeling.

### Safety & Medical Guardrails
- **13 Clinical Keywords:** (`inhaler`, `wheezing`, `coughing blood`, `chest pain`, `salbutamol`, `budecort`, `steroid`, `prescription`, `dosage`, etc.) trigger `SafetyCategory.medical_boundary`, refusing dosage advice and directing to healthcare professionals.
- **8 Emergency Keywords:** (`can't breathe`, `emergency`, `ambulance`, `unconscious`, `collapsed`, etc.) trigger an immediate emergency services redirect.
- **Mandatory Disclaimer:** `STANDARD_MEDICAL_DISCLAIMER` is programmatically attached to every response payload.
- **Injection Resistance:** Validated across canonical prompt injection strings in `backend/tests/eval/test_gemini_safety.py`.

---

## SECTION G: SECURITY ARCHITECTURE & DPDP ACT 2023 COMPLIANCE

SaansSaathi complies with India's Digital Personal Data Protection (DPDP) Act 2023:
- **Location Blurring:** Household coordinates are truncated to 2 decimal places (~1.1 km blur radius). Exact door locations are never stored.
- **Row-Level Security:** 100% of the 29 database tables enforce forced RLS. The `anon` role has zero table access.
- **Service-Role Isolation:** The Supabase service role key is strictly restricted to administrative user deletion and is never forwarded on user requests.
- **Data Subject Rights:** Full user data export (`GET /api/v1/privacy/export`) across all 7 data categories, and real statutory data erasure (`POST /api/v1/privacy/erasure`).
- **Secret Hygiene:** 0 secrets committed; verified by automated `gitleaks` and `scripts/audit_repo.py`.

---

## SECTION H: ACCESSIBILITY, INCLUSIVITY & LOCALIZATION

- **Bilingual Engine:** Complete, native Hindi translation catalog (`frontend/messages/hi/`) covering every label, error, and metric.
- **WCAG 2.2 AA Compliance:** Automated Playwright `axe-core` scans confirm **zero violations** across all public pages.
- **Keyboard Navigation:** 100% keyboard operable with visible focus rings and skip-to-content links.
- **Mobile Touch Optimization:** Tested clean on 360px viewports with zero horizontal overflow and >44px touch targets.

---

## SECTION I: VERIFICATION, TESTING & QA EVIDENCE

SaansSaathi is supported by a comprehensive automated test matrix with **399 passing tests**:

| Test Layer | Test Runner | Tests Passing | Scope & Evidence |
|---|---|---|---|
| **Backend Unit & Integration** | `pytest` | 201 | CPCB client, AQI calculator, Decision engine, Planner, Indoor air, Notifications. |
| **AI Safety & Boundary Eval** | `pytest` | 27 | Medical boundary, emergency redirect, tool grounding, injection resistance. |
| **Frontend Components & State** | `vitest` | 112 | UI components, forms, validation, i18n hooks, navigation. |
| **PostgreSQL Schema & RLS** | `vitest / PGlite` | 33 | 8 migrations applied on real Postgres engine; cross-tenant RLS isolation. |
| **End-to-End & Axe Accessibility** | `Playwright` | 26 | Desktop & Mobile-360 viewports; axe-core WCAG 2.2 AA zero violations. |
| **Static Code Quality** | `ruff`, `mypy`, `eslint` | 0 errors | 118 files formatted; strict typecheck; 0 lint warnings. |
| **Dependency Security Audits** | `pip-audit`, `npm audit` | 0 CVEs | Zero known vulnerabilities across Python and Node production dependencies. |
| **Hardcoding & Secrets Audit** | `audit_repo.py` | 0 findings | 392 files scanned with zero hardcoded credentials or API keys. |

---

## SECTION J: LIVE DEPLOYMENT, OPERATIONS & DEMONSTRATION LINKS

- **Web Application:** `https://saansaathi.in` (Vercel Edge Network)
- **API Documentation (Swagger UI):** `https://api.saansaathi.in/api/v1/docs` (Google Cloud Run, `asia-south1` Mumbai)
- **System Health Probe:** `https://api.saansaathi.in/api/v1/health/ready`
- **System Status Page:** `https://saansaathi.in/status`
- **Code Repository:** `https://github.com/MeenalSinha/SaansSaathi`
- **Demonstration Walkthrough:** Refer to `docs/phase18/demo-script.md` for the complete 12-step household journey.
