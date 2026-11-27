# Software Requirements Specification (SRS)

**Version:** 1.0 | **Date:** 25 November 2026

## 1. Scope and actors

The system receives user-selected locality and coarse household context, retrieves external observations/forecasts, validates and normalizes data, applies deterministic rules, stores plans/preferences and uses Gemini to explain verified results. Actors: guest (limited public/demo view), authenticated household owner, later-release community member, platform operator and external providers.

## 2. Functional requirements

### Identity and onboarding

| ID | Requirement | Acceptance criteria | Priority/Phase |
|---|---|---|---|
| FR-001 | Secure registration, login, logout and session expiry | Invalid/expired token cannot access household endpoints | P0 / 3 |
| FR-002 | City/locality search and explicit location selection | Results are disambiguated and include state/country; user confirms one | P0 / 3 |
| FR-003 | Optional approximate device location | Permission only after user action; manual search works if denied; exact coordinates not stored by default | P0 / 3 |
| FR-004 | Coarse household profile | Group counts, schedule, commute, budget; no child identity or diagnosis | P0 / 3 |
| FR-005 | Profile review/update/delete | Ownership enforced; delete workflow tested | P0 / 3 |

### Environmental data and dashboard

| ID | Requirement | Acceptance criteria | Priority/Phase |
|---|---|---|---|
| FR-006 | Retrieve CPCB/OGD station observations | Provider, station, timestamp, pollutant/AQI values and quality status retained; no synthetic fallback | P0 / 4 |
| FR-007 | Retrieve Open-Meteo hourly pollutant forecast | Every point tagged forecast, with model/retrieval metadata | P0 / 4 |
| FR-008 | Retrieve weather context | Variables have units and timestamps | P1 / 4 |
| FR-009 | Show provenance/freshness for every environment value | Provider, type, unit, time and freshness label visible | P0 / 5 |
| FR-010 | Distinguish India National AQI from foreign indices | EU/US indices never labelled India AQI | P0 / 5 |
| FR-011 | Handle stale, missing, abnormal and invalid data | Explicit state; critical rules suppress unsuitable inputs | P0 / 4–5 |
| FR-012 | Dashboard with pollutant cards and hourly chart | Observation and forecast series have separate legends and timestamps | P0 / 5 |
| FR-013 | Show nearest station and coverage caveat | Station name and distance/nearest qualifier shown where available | P1 / 5 |

### Decision engine and planner

| ID | Requirement | Acceptance criteria | Priority/Phase |
|---|---|---|---|
| FR-014 | Deterministic household recommendation rules | Schema-valid output with rule IDs, triggers and source refs | P0 / 6 |
| FR-015 | Prioritize by urgency, relevance, feasibility and evidence | Stable order; no unsupported health severity score | P0 / 6 |
| FR-016 | Return insufficient-data outcome | Missing/stale inputs do not produce unjustified time-specific recommendation | P0 / 6 |
| FR-017 | Generate date-specific daily plan | Plan has activities, time window, rationale, snapshot refs and expiry | P0 / 7 |
| FR-018 | Accept/dismiss/complete/reschedule plan items | State persists and is household scoped | P1 / 7 |
| FR-019 | Re-evaluate on changed data/profile | New context hash/snapshot; old plan marked historical/superseded | P1 / 7 |

### Indoor air and household context

| ID | Requirement | Acceptance criteria | Priority/Phase |
|---|---|---|---|
| FR-020 | Provide indoor source-control guidance | Approved content reference; no unsafe DIY recommendations | P0 / 8 |
| FR-021 | Calculate room volume and optional CADR requirement | Formula and assumptions visible; target ACH not presented as universal medical standard | P1 / 8 |
| FR-022 | Ventilation decision support uses outdoor and indoor context | No blind window-opening advice during elevated outdoor particulate conditions; trade-off explained | P0 / 8 |
| FR-023 | Coarse group-tailored recommendations | Child/older-adult group guidance without individual profiles or diagnosis | P1 / 8–11 |

### Gemini advisor

| ID | Requirement | Acceptance criteria | Priority/Phase |
|---|---|---|---|
| FR-024 | Contextual conversational advisor | Answers use backend tools, source and relevant timestamps | P0 / 9 |
| FR-025 | Allow-listed tools only | No arbitrary URL, SQL, account/admin or privileged actions | P0 / 9 |
| FR-026 | Validate output and safety | Invalid output rejected; numerical claims match backend tool results | P0 / 9 |
| FR-027 | User can view/delete conversation history | Ownership and retention enforced | P1 / 9,15 |

### Impact and sustainability

| ID | Requirement | Acceptance criteria | Priority/Phase |
|---|---|---|---|
| FR-028 | Compare schedule exposure-time proxies | Labelled µg·h/m³ proxy, never inhaled dose or risk | P1 / 10 |
| FR-029 | Estimate transport emissions where factor exists | Source/version/unit/boundary/occupancy recorded; otherwise suppress number | P1 / 10 |
| FR-030 | Estimate financial commute difference | User inputs or current sourced prices; assumptions editable | P1 / 10 |
| FR-031 | Distinguish household CO2e from ambient AQI | Never claim personal travel choice lowered neighbourhood AQI by measured amount | P0 / 10 |

### Later release

| ID | Requirement | Acceptance criteria | Priority/Phase |
|---|---|---|---|
| FR-032 | Moderated neighbourhood groups/reports | User-submitted unverified reports labelled; abuse/privacy controls | P2 / 12 |
| FR-033 | Configurable alerts | Consent, quiet hours, deduplication, no stale-data alert | P2 / 13 |
| FR-034 | Weekly reports | Reproducible from stored events and factors | P2 / 13 |
| FR-035 | English and Hindi | Critical flows and safety content reviewed in both languages | P1 / 14 |

## 3. Non-functional requirements

| ID | Area | Requirement/target | Verification |
|---|---|---|---|
| NFR-001 | Performance | Cached core API p95 <1.5s under pilot load, excluding providers/LLM | Load test/traces |
| NFR-002 | Responsive | Core journeys at 360px to desktop | Playwright viewport matrix |
| NFR-003 | Availability | Platform target 99.5% monthly; external provider availability excluded | Uptime monitor |
| NFR-004 | Reliability | Timeouts, bounded retries, circuit breaker and partial results | Fault injection |
| NFR-005 | Data integrity | Source, timestamp, unit and type on every observation/forecast | Contract tests |
| NFR-006 | Explainability | Each recommendation maps to rule ID and evidence | Traceability tests |
| NFR-007 | Security | TLS, secrets management, auth, authorization, tenant isolation | Security tests |
| NFR-008 | Privacy | Data minimization, purpose, access/delete pathways | Privacy review |
| NFR-009 | Accessibility | Target WCAG 2.2 AA on core journey | Automated + manual audit |
| NFR-010 | Localization | Externalized English/Hindi copy, correct units/time formats | Locale regression |
| NFR-011 | Maintainability | Modular services, typed contracts, lint and architecture docs | CI/static analysis |
| NFR-012 | Testability | Core calculations/rules deterministic without network dependency | Unit suite |
| NFR-013 | Observability | Logs/metrics/traces redact secrets and private chat/profile content | Log inspection |
| NFR-014 | Efficiency | Geospatial caching, per-user AI quotas and cost limits | Usage/cost review |
| NFR-015 | Portability | Configuration separated; frontend/backend independently deployable | Staging deployment |

## 4. Data quality and system interface requirements

- Store source time separately from ingestion time; preserve unit and averaging period.
- Prefer official CPCB AQI. Independent calculation is allowed only when CPCB data completeness and pollutant requirements are satisfied [S02].
- Open-Meteo forecast concentrations stay separate from station observations [S04].
- Initial station staleness threshold: >3 hours from source timestamp; configure and review after real cadence measurement.
- Every provider error maps to a normalized code: timeout, quota, provider unavailable, malformed response, no station, stale, unsupported location.
- Planned APIs are catalogued in `docs/03_system_architecture.md`.

## 5. Completion rule

No requirement is complete until the backend behaviour exists, UI state is accurate, happy and failure paths are tested, provenance/authorization is verified where applicable, and traceability evidence is recorded.
