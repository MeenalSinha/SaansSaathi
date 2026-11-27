# Phase 0 Summary — Decisions and Handoff

## Product definition

SaansSaathi is a GenAI-assisted household air-quality decision-support platform for Delhi NCR families. It combines official ambient station observations, model-based hourly pollutant forecasts, weather context, household routines and a transparent rules engine. It produces practical daily actions, indoor-air guidance, a grounded conversational advisor and carefully labelled impact estimates.

It is not an AQI sensor, source-attribution system, medical device, diagnostic service or guarantee of personal safety. It does not predict personal health outcomes or claim that one household’s behaviour measurably reduces neighbourhood AQI.

## Problem being solved

Families can find AQI numbers, forecasts and broad advisories, but still need to decide whether to reschedule exercise, how to manage ventilation, how to reduce indoor combustion sources, and which commuting alternatives are feasible. SaansSaathi turns fragmented information into household-specific decisions.

## Primary persona

An adult household account holder in Delhi NCR who manages a household with adults and possibly a child group and/or older-adult group. The household has recurring school/work/errand/exercise routines, limited time and a limited-to-moderate budget; it may not have an air purifier or indoor monitor.

Only coarse household categories are needed. Do not collect child names, date of birth, school, individual medical history or diagnosis for MVP.

## Geography

Initial coverage target: Delhi NCT and selected supported localities in Gautam Buddh Nagar (Noida/Greater Noida), Ghaziabad, Gurugram and Faridabad. A locality is “supported” only where geocoding and a suitable official station/forecast grid are available. The app must show station name, timestamp and distance/coverage caveat; never imply street-level measurement.

## Product principles

1. Evidence before explanation.
2. Observation is not forecast.
3. Household context matters.
4. Missing data stays missing; no fabricated precision.
5. Affordable source control comes before purchases.
6. Public-health education is not medical advice.
7. Impact metrics carry units, assumptions and limitations.
8. Collect approximate location and minimal household data.

## Technology baseline

- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS and accessible UI primitives.
- Backend: Python FastAPI modular monolith.
- Database/auth: Supabase PostgreSQL and Supabase Auth.
- GenAI: Google Gemini API via official Google GenAI SDK; model ID configurable.
- Environmental data: CPCB/data.gov.in observations; Open-Meteo Air Quality, Weather and Geocoding APIs; CAQM official orders; curated NCDC/MoHFW guidance.
- Testing: Pytest, Vitest, Playwright.
- Hosting target: Vercel frontend, Google Cloud Run backend, Supabase managed database.

## MVP boundary

MVP (Phases 1–10): account and household onboarding; locality selection; real CPCB/OGD observations; Open-Meteo pollutant/weather forecasts; source/freshness-aware dashboard; deterministic recommendation engine; daily planner; indoor source-control guidance and basic room/CADR sizing; Gemini advisor with allow-listed backend tools; exposure-time proxy; transport emissions only where factors are reviewed, versioned and boundary-consistent.

Not in MVP: public community groups, public pollution reports, push-notification infrastructure, voice assistant, indoor sensor integrations, route optimization, personal health records, medical prediction or source-apportionment claims.

## Proposed success targets (not measured claims)

| Measure | Target |
|---|---:|
| Visible environmental values with provider, type, unit and timestamp | 100% |
| Current-observation responses with freshness state | 100% |
| Fabricated live readings in production | 0 |
| Critical recommendations reproducible from identical inputs | 100% |
| Unsupported live numerical claims in AI evaluation suite | 0 |
| Core journeys pass at 360px mobile viewport | 100% |
| Cross-household access in security tests | 0 |
| Cached core API p95 latency | <1.5s, excluding provider/LLM latency |

## Major implementation gates

- Prove data.gov.in API access, schema and NCR station coverage in Phase 4 [S01].
- Keep CPCB observations distinct from Open-Meteo model forecasts [S01, S04].
- Do not relabel European/US AQI indices as India National AQI [S04].
- Active GRAP stage comes from current official CAQM order, not an inferred AQI threshold [S07].
- Revalidate Open-Meteo terms before public/commercial deployment [S05].
- Recheck DPDP staged commencement and obtain qualified legal review before public launch [S10].

## Phase 0 status

The planning deliverables are assembled. Recommended decision: **READY TO START PHASE 1**, subject to product-owner review. Provider connectivity and legal review remain documented gates, not assumed completed work.
