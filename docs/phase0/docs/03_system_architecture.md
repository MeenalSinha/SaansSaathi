# 03 — System Architecture

**Version:** 1.0 · **Date:** 25 November 2026 · **Status:** Proposed Phase 0 baseline

## 1. Architecture goals

1. Keep safety-critical calculations deterministic, testable and traceable.
2. Keep observed station readings distinct from modelled forecasts and user-submitted observations.
3. Make the GenAI layer an explanation and conversational interface, not the source of truth for environmental measurements.
4. Use a modular monolith for the MVP: clear internal service boundaries without premature microservices.
5. Keep provider-specific code behind adapters so providers can be replaced without changing domain logic.
6. Minimize sensitive household and location data.
7. Provide graceful degradation when external APIs or the LLM are unavailable.

## 2. Logical context

```mermaid
flowchart LR
  U[Household user] --> WEB[Next.js web application]
  WEB --> API[FastAPI application API]
  API --> DB[(Supabase PostgreSQL)]
  API --> CPCB[CPCB / OGD observations]
  API --> OM[Open-Meteo forecasts and weather]
  API --> GEO[Geocoding]
  API --> GEM[Gemini API]
  API --> LOG[Logs / monitoring]
```

The browser communicates only with the application API for protected business operations. Public provider requests should be orchestrated by the backend where credentials, caching, provenance and validation need to be controlled. The browser must never receive Gemini secrets, Supabase service-role credentials, or other privileged keys.

## 3. Container architecture

| Container | Responsibility | Baseline technology | Trust boundary |
|---|---|---|---|
| Web client | Accessible UI, onboarding, user interactions, charts | Next.js, React, TypeScript | Untrusted client; validate all inputs server-side |
| API application | Auth verification, orchestration, domain services, API contracts | FastAPI, Pydantic | Main application trust boundary |
| Domain services | AQI interpretation, recommendations, planning, impact estimates | Python modules | Deterministic, unit-tested domain layer |
| Provider adapters | Fetch, normalize, validate, attribute external data | Python HTTP client | Treat provider payloads as untrusted |
| Database | Profiles, preferences, plans, snapshots, audit metadata | Supabase PostgreSQL | RLS plus server-side authorization |
| GenAI adapter | Tool/function calling and validated explanation generation | Official Google GenAI SDK | External processor; minimum context only |
| Observability | Structured logs, errors, latency, health | Structured logging + selected monitor | Redact sensitive values |

## 4. Component design

```mermaid
flowchart TB
  subgraph FE[Frontend]
    PAGES[Pages and layouts]
    UI[Reusable accessible components]
    CLIENT[Typed API client]
    PAGES --> UI --> CLIENT
  end
  subgraph BE[FastAPI modular monolith]
    AUTH[Auth and authorization]
    ROUTES[Versioned API routes]
    ENV[Environmental service]
    AQI[AQI interpretation]
    RULES[Household decision engine]
    PLAN[Daily planner]
    ROOM[Indoor room estimator]
    IMPACT[Impact calculator]
    AI[GenAI orchestration]
    PROVIDERS[Provider adapters]
    ROUTES --> AUTH
    ROUTES --> ENV
    ENV --> AQI
    ROUTES --> RULES
    RULES --> PLAN
    ROUTES --> ROOM
    ROUTES --> IMPACT
    ROUTES --> AI
    ENV --> PROVIDERS
    AI --> RULES
  end
  CLIENT --> ROUTES
  ENV --> DB[(PostgreSQL)]
  ROUTES --> DB
  PROVIDERS --> EXT[External data providers]
  AI --> GEM[Gemini API]
```

### Domain modules

- `identity`: identity verification, user ownership, household membership.
- `profiles`: household, preferences, locality and routines.
- `environment`: provider orchestration, station observations, weather and forecast snapshots.
- `aqi`: CPCB AQI categorization and sub-index validation.
- `recommendations`: versioned rule evaluation, prioritization, evidence and expiry.
- `planner`: daily activities and schedule alternatives.
- `indoor_air`: room geometry and clean-air delivery sizing guidance.
- `impact`: exposure-time proxy, transport emissions and cost comparisons.
- `assistant`: Gemini tool orchestration, response schemas, safety filtering.
- `audit`: important user actions, calculation versions and consent changes.

## 5. Request and data flows

### 5.1 Dashboard request

1. Client requests `/api/v1/environment/summary?location_id=...`.
2. API validates the user's access to the saved location.
3. Environmental service obtains recent station observations and a separate forecast snapshot.
4. Provider adapters validate units, timestamps, station identifiers and expected fields.
5. Data-quality rules mark values as valid, stale, missing or anomalous; suspicious values are not silently repaired.
6. AQI service uses official AQI where available; an independently calculated Indian AQI is returned only when CPCB data requirements are satisfied.
7. API returns each metric with source, observation/forecast type, units and timestamp.
8. UI renders observations and forecasts in separate sections/series.

### 5.2 Daily recommendation flow

1. API loads allowed household context and a current environment snapshot.
2. Deterministic engine evaluates versioned rules.
3. Each recommendation includes rule ID/version, inputs used, reason, priority, evidence and expiry.
4. Planner places compatible actions into the requested date/time window.
5. Optional Gemini call rewrites the structured result into concise, user-friendly language without adding new actions or numerical claims.
6. Response schema is validated; unsupported statements are removed or the deterministic text is used as fallback.

### 5.3 AI Advisor flow

1. User message is validated and rate-limited.
2. Assistant receives the minimum necessary context, not the full household record.
3. Model may request allowlisted read-only tools such as `get_environment_summary`, `get_daily_plan`, `estimate_room_cadr` or `compare_commute_options`.
4. Tool calls execute on the server with the authenticated user's authorization context.
5. Numeric outputs come from deterministic services.
6. Model produces a structured answer with source references and uncertainty.
7. Output is checked for medical diagnosis, unsupported measurements, unsafe advice and schema violations.
8. Conversation content is stored only according to the configured retention/consent policy.

## 6. API conventions

- Base path: `/api/v1`.
- JSON request/response bodies; ISO 8601 timestamps with timezone.
- Use explicit units in field names or metadata (`pm25_ug_m3`, `distance_km`).
- Include `request_id` in responses and logs.
- Use consistent errors: `code`, `message`, `retryable`, `request_id`.
- Use pagination for lists; cap page size.
- Validate every request with Pydantic; validate frontend responses with typed schemas.
- Never return provider payloads directly to the client.
- Use idempotency keys for retryable write operations where duplicate creation is harmful.

## 7. Deployment view

```mermaid
flowchart LR
  B[Browser / mobile web] --> V[Vercel: Next.js]
  V --> C[Cloud Run: FastAPI]
  C --> S[(Supabase Postgres + Auth)]
  C --> O[Open-Meteo]
  C --> D[CPCB / OGD]
  C --> G[Gemini API]
  C --> M[Logs, metrics, error monitoring]
```

The deployment providers are proposed, not provisioned. Choose deployment region, secrets management, networking, data residency and provider terms during Phase 17. Keep the application operable if Gemini is unavailable; core deterministic features must not depend on the LLM.

## 8. Caching and resilience

- Cache by provider, coordinates/station, requested variables and time window.
- Cache TTL must be provider- and data-type-specific; store `fetched_at`, source timestamp and freshness status.
- Never extend a source observation's timestamp when serving cached data.
- For stale cache, show stale status and last update; do not label it current.
- Retry only transient failures with bounded exponential backoff and jitter.
- Respect provider rate limits and `Retry-After`.
- Use circuit breakers or short-lived provider failure states to avoid request storms.
- Do not use stale data to issue time-critical recommendations unless the rule explicitly allows it and labels the limitation.
- Set connection/request timeouts and response-size limits.

## 9. Quality attributes and initial operational targets

These are proposed acceptance targets, not measured claims:

| Attribute | Target |
|---|---|
| Provenance | 100% of visible environmental metrics carry source, data type, unit and timestamp |
| Integrity | 0 fabricated or fixture-derived readings in production |
| Determinism | Same normalized inputs + same rule version yield same recommendations |
| AI numeric grounding | 0 new numeric claims not present in validated tool output |
| Authorization | 0 cross-household data access in automated authorization tests |
| Responsive use | Core journeys usable at 360 px viewport and desktop |
| Performance | Cached API service p95 <1.5 s excluding external provider and LLM latency; establish baseline in Phase 16 |
| Resilience | Provider/LLM failure produces explicit partial/unavailable states rather than false certainty |

## 10. Technology constraints and implementation notes

- Next.js and FastAPI are separate deployable applications.
- Use a single Python package/module layout initially; do not split into microservices without demonstrated scaling or organizational need.
- Supabase Auth identity must be verified server-side before accessing records.
- RLS is defense in depth, not a substitute for API ownership checks.
- Supabase service-role credentials bypass RLS and must stay server-side.
- Use migrations committed to version control; don't rely on ad hoc dashboard schema changes.
- Use a provider registry and domain-level normalized models to avoid provider schema leakage.
- Pin dependency versions and update through review.

## 11. Architecture decisions

See `../adrs/ADR-001-modular-monolith.md` through `ADR-004-minimize-household-and-location-data.md`.
