# SaansSaathi (साँस साथी)

> **Breathe smarter. Live safer. Build cleaner communities.**

SaansSaathi is a full-stack, production-ready household air-quality intelligence platform built specifically for urban family households across Delhi NCR, India. It combines real-time CPCB station observations, multi-hour atmospheric forecasts, deterministic rule-based household protection guidance, indoor purifier CADR sizing, a Gemini-grounded AI advisor, and localized community air intelligence.

---

## 🌟 Platform Capabilities (Phases 1 to 18)

| Capability | Technical Implementation | Highlights |
|---|---|---|
| **Real-Time Air Intelligence** | CPCB Open Data API + CPCB 2014 Sub-Index Calculator | Live PM2.5, PM10, NO2, SO2, CO, O3, NH3; true Indian AQI breakpoints; station distance attribution. |
| **Atmospheric & Weather Context** | Open-Meteo API (Asia/Kolkata) | Hourly temperature, relative humidity, wind speed, precipitation, and thermal inversion risk alerts. |
| **Deterministic Decision Engine** | 7 Certified CPCB/WHO/MoEFCC Rule Engines | Transparent rule IDs, priority ranking, and zero-hallucination protection actions for outdoor activities. |
| **Daily Air Planner** | Dynamic Scheduling Algorithm | Optimizes outdoor exposure windows (e.g. morning vs evening walks, school commute timing). |
| **Indoor Air & Purifier Assistant** | AHAM AC-1-2015 CADR Engine | Room volume-to-CADR sizing (ACH 5.0), clean air delivery verification, and low-cost source control guidance. |
| **Gemini AI Advisor** | Google Gemini 2.0 Flash + Function Calling | Grounded advisory with read-only tools, deterministic safety boundaries, and strict medical disclaimers. |
| **Impact & Emissions Simulator** | MoRTH 2022 / IPCC AR6 Factors | Commute mode shift emissions comparison (CO2 avoided) and honest distinction between ambient AQI and footprint. |
| **Family Vulnerability Protection** | Dynamic Exposure Modeling | Specialized guidance for vulnerable members (infants, elderly, respiratory conditions); dynamic ventilation windows. |
| **Community Air Intelligence** | Geospatial Crowdsourced Reporting | Verified pollution incident reporting, anti-doxxing privacy screening, and collective clean air action. |
| **Smart Notification Engine** | Anti-Fatigue Notification System | AQI category shift alerts, quiet hours suppression (22:00–06:00), and automated weekly environmental reports. |
| **Bilingual Accessibility** | Full Hindi Catalog + WCAG 2.2 AA | Native bilingual toggle (`[EN | हिन्दी]`), zero horizontal overflow, 100% keyboard and screen-reader operable. |
| **Privacy & Security Hardening** | DPDP Act 2023 Aligned Architecture | Row-Level Security on all 29 tables, coordinate blur (~1.1 km), complete user data export, and real erasure. |
| **Quality Assurance & Deployment** | 399 Passing Tests + Vercel + Cloud Run | 228 backend tests, 112 frontend vitest, 33 Postgres RLS tests, 26 Playwright E2E specs; 0 CVEs; 0 lint errors. |

---

## 🏗️ System Architecture

```mermaid
graph TD
    Client["Next.js 15 App Router (Vercel Edge)<br/>React 19 / TypeScript / Tailwind CSS / Radix UI"]
    
    subgraph "FastAPI Backend (Google Cloud Run - asia-south1)"
        API["FastAPI 0.115 Core Engine"]
        AuthMiddleware["JWT Authentication (Supabase JWKS)"]
        DecisionEngine["Deterministic Decision Engine"]
        CADREngine["Indoor Air & CADR Engine"]
        ImpactEngine["Emissions & Transport Simulator"]
        AIEngine["Gemini Advisor Service<br/>(gemini-2.0-flash)"]
        Cache["In-Memory LRU Cache (15m TTL)"]
    end

    subgraph "Data & Cloud Infrastructure"
        Supabase["Supabase Managed PostgreSQL 15+<br/>29 Tables · Forced Row-Level Security"]
        CPCB["CPCB / OGD India<br/>National AQI Observations"]
        OpenMeteo["Open-Meteo API<br/>Weather & Atmospheric Forecasts"]
        GeminiAPI["Google Gemini AI Platform"]
    end

    Client -->|HTTPS / REST / Cookies| API
    API --> AuthMiddleware
    API --> DecisionEngine
    API --> CADREngine
    API --> ImpactEngine
    API --> AIEngine
    API --> Cache
    API -->|Async PgPool / REST| Supabase
    API -->|HTTPX Client| CPCB
    API -->|HTTPX Client| OpenMeteo
    AIEngine -->|Function Calling| GeminiAPI
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js:** 22.x LTS (or 20.11+)
- **Python:** 3.12+ (or 3.14)
- **Supabase:** Hosted project or local Supabase CLI

### 1. Database Setup
Apply all 8 migrations located in `supabase/migrations/` in sequential order:
```bash
# Using Supabase CLI:
supabase link --project-ref [YOUR-PROJECT-REF]
supabase db push
```

### 2. Backend Setup
```bash
cd backend
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

pip install -e ".[dev]"
cp .env.example .env    # Fill SUPABASE_URL, SUPABASE_ANON_KEY, etc.
uvicorn app.main:build_app --factory --reload --port 8000
```
- Interactive Swagger UI: `http://localhost:8000/api/v1/docs`
- Health check: `http://localhost:8000/api/v1/health/ready`

### 3. Frontend Setup
```bash
cd frontend
npm ci
cp .env.example .env.local   # Fill NEXT_PUBLIC_* variables
npm run dev
```
- Web Application: `http://localhost:3000`
- System Status: `http://localhost:3000/status`

---

## 🧪 Comprehensive Verification Suite

Run the full testing and quality matrix:

```bash
# 1. Backend Unit, Integration, Security, and AI Eval (228 tests)
cd backend
pytest -v

# 2. Backend Static Analysis (0 errors guaranteed)
ruff check .
ruff format --check .
mypy

# 3. Backend Dependency Security Audit (0 CVEs)
pip-audit --skip-editable

# 4. Frontend Component & Unit Tests (112 tests)
cd ../frontend
npm test

# 5. Frontend Code Standards (0 errors guaranteed)
npm run lint
npm run format:check
npm run typecheck

# 6. Database RLS & Migration Tests (33 tests)
cd ../db-tests
npm test

# 7. End-to-End Playwright & Axe-Core Accessibility Tests (26 tests)
cd ../frontend
npm run test:e2e

# 8. Repository Secret Audit (0 findings guaranteed)
cd ..
python scripts/audit_repo.py
```

---

## 🔒 Security, Privacy & Medical Safety Principles

1. **Zero Fabricated Metrics:** The platform never displays synthetic, placeholder, or estimated AQI values as live measurements. If station data is unavailable or stale, it reports `None` with transparent explanations.
2. **Deterministic Precedence:** Health-critical decisions and outdoor action recommendations are strictly generated by deterministic rule engines with traceable references. Generative AI is used strictly for advisory synthesis, explanations, and user questions.
3. **Medical Boundary Enforcement:** SaansSaathi is not a diagnostic tool and does not provide individual prescriptions or clinical diagnosis. All advisory responses enforce standard medical disclaimers and immediate emergency redirections.
4. **Data Minimization:** Household locations are stored blurred to 2 decimal places (~1.1 km privacy radius). Full data export and statutory data erasure are fully implemented.

---

## 📄 License & Attribution

- **Air Quality Data:** Central Pollution Control Board (CPCB), Ministry of Environment, Forest and Climate Change, Government of India (OGD Platform India / NDSAP).
- **Weather & Forecast:** Atmospheric data provided by Open-Meteo.com under CC BY 4.0.
- **Codebase License:** Apache 2.0 / Open Source for Community Impact.
