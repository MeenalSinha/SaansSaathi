# SaansSaathi

Breathe smarter. Live safer. Build cleaner communities.

SaansSaathi is a household air-quality intelligence platform for urban families in Delhi NCR. This
repository contains **Phases 1 to 3**: the project foundation, the design system and application shell,
and real authentication, location selection and persistent household profiles.

Air-quality data, forecasts, recommendations and the AI Advisor are **not implemented yet** (Phases 4 onward).
The application says so wherever those modules would appear; it never shows placeholder readings.

## What works today

| Area | State |
|---|---|
| Next.js 15 frontend (App Router, TypeScript strict, Tailwind) | Implemented, builds, 89 tests |
| FastAPI backend (`/api/v1`, OpenAPI, structured logs, correlation IDs) | Implemented, 111 tests |
| Supabase Auth (signup, login, logout, password reset, SSR sessions) | Implemented; needs your Supabase project |
| Backend JWT verification (JWKS, issuer, audience, expiry, subject) | Implemented and tested with generated keys |
| Location search (Open-Meteo Geocoding via backend) | Implemented; verified against recorded provider shapes only |
| Household onboarding wizard, profile editing, deletion | Implemented |
| PostgreSQL schema, constraints, RLS, atomic RPCs | Implemented; 32 tests on a real Postgres engine |
| CI (lint, types, tests, audits, gitleaks) | Configured |

See `docs/FINAL_AUDIT_REPORT.md` for exactly what was and was not verified.

## Repository layout

See `docs/FOLDER_STRUCTURE.md`. In short: `frontend/`, `backend/`, `supabase/migrations/`, `db-tests/`,
`docs/` (including the untouched Phase 0 package in `docs/phase0/`), `scripts/`, `.github/workflows/`.

## Quick start

Prerequisites: Python 3.12+, Node.js 20.11+ (22 recommended), and a Supabase project.

```bash
# 1. Database: apply supabase/migrations/*.sql (Supabase CLI: `supabase db push`, or paste in order into the SQL editor)
# 2. Backend
cd backend && python3 -m venv .venv && . .venv/bin/activate && pip install -e ".[dev]"
cp .env.example .env     # fill SUPABASE_* values
uvicorn app.main:build_app --factory --reload
# 3. Frontend (new terminal)
cd frontend && npm ci && cp .env.example .env.local   # fill NEXT_PUBLIC_* values
npm run dev
```

Open http://localhost:3000. API docs: http://localhost:8000/api/v1/docs. System status page: `/status`.

Full instructions: `docs/development/installation.md`, `docs/development/environment-variables.md`.

## Checks

```bash
make lint typecheck test audit
```

## Principles

No hardcoded environmental data, credentials, or fake integrations. Unavailable services produce honest
errors, never artificial success. The service-role key never reaches the browser or ordinary requests.
Row Level Security is a core security boundary and is never disabled.

Environmental decision support only; not medical advice.
