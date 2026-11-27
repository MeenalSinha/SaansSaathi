# 04 — User Journeys & Interaction Flows

**Version:** 1.0 · **Date:** 25 November 2026

## 1. Primary persona

**Asha — adult household coordinator in Delhi NCR (illustrative persona)**

Asha manages a four-person household in Noida. The household includes two adults, a school-going child and an older adult. The household has a modest budget, a regular commute and a morning activity routine. Asha wants practical guidance rather than more charts. This persona is fictional and represents a product-design segment, not a real user.

### User needs

- Understand local air quality and how current it is.
- Separate station observations from modelled forecasts.
- Know what to adjust in the family's day.
- Find affordable indoor source-control measures.
- Compare lower-emission travel alternatives.
- Understand why a recommendation was made.
- Retain control of location and household data.

## 2. Journey A — First-time setup

```mermaid
flowchart TD
  A[Landing page] --> B[Explain product and limits]
  B --> C[Sign up / log in]
  C --> D[Choose city and locality]
  D --> E{Share precise location?}
  E -->|No| F[Manual locality selection]
  E -->|Yes, optional| G[Request browser permission]
  F --> H[Create household]
  G --> H
  H --> I[Select coarse member groups]
  I --> J[Set routine, commute and budget]
  J --> K[Review privacy choices]
  K --> L[Load environmental data]
  L --> M[Dashboard with source/freshness labels]
```

### Steps and acceptance criteria

1. Explain that SaansSaathi is decision support, not a medical device or a guarantee of clean air.
2. User can sign up or explore a limited non-personal demo only if a separately isolated demo mode is built later; demo data must be unmistakably labelled.
3. Location is selected manually by default; precise geolocation is optional and must be requested only after a clear explanation.
4. Household member groups are coarse categories. Do not require names, dates of birth or medical diagnoses.
5. Routine information is optional; missing context must not block a useful generic recommendation.
6. User reviews profile fields and data-use controls before saving.
7. Dashboard must state when provider data is unavailable or stale.

## 3. Journey B — Check today's conditions and plan the day

```mermaid
flowchart TD
  A[Open overview] --> B[Fetch observation and forecast separately]
  B --> C{Data valid and fresh?}
  C -->|Yes| D[Interpret AQI / forecast]
  C -->|Partial| E[Show available metrics + caveat]
  C -->|No| F[Show unavailable state]
  D --> G[Load household context]
  E --> G
  F --> H[Offer non-time-critical general guidance]
  G --> I[Run deterministic rules]
  I --> J[Prioritize and schedule recommendations]
  J --> K[Explain why / evidence / expiry]
  K --> L[Accept, dismiss, edit or complete]
  L --> M[Record action event]
```

### Acceptance criteria

- User sees source, data kind (observed/forecast), unit and timestamp for each metric.
- Forecast is not shown as an official station observation.
- Recommendations identify the relevant household context and condition.
- User can see the rule/evidence explanation in plain language.
- User can dismiss or mark an action complete; no action is marked complete automatically.
- When data is unavailable, the app does not invent a current AQI or time-specific safe window.

## 4. Journey C — Ask the AI Advisor

```mermaid
sequenceDiagram
  participant U as User
  participant W as Web app
  participant A as FastAPI
  participant R as Deterministic services
  participant G as Gemini
  U->>W: Ask question
  W->>A: Authenticated message + request context
  A->>A: Validate, authorize, rate-limit
  A->>G: Question + minimum context + allowed tools
  G-->>A: Tool request or structured response
  A->>R: Execute allowlisted calculation/data tool
  R-->>A: Typed result with units and provenance
  A->>G: Return verified tool result
  G-->>A: Structured explanation
  A->>A: Validate schema and safety constraints
  A-->>W: Answer + evidence + limitations
  W-->>U: Display answer
```

### Acceptance criteria

- Tool calls are server-side, allowlisted, read-only in the MVP and authorized for the current user.
- The model cannot request raw database queries or arbitrary URLs.
- Numerical responses must match deterministic tool outputs exactly, subject only to formatting/rounding rules.
- When context is missing, the assistant asks one focused follow-up or states the limitation.
- The assistant does not diagnose, prescribe or override a clinician's advice.
- User can clear or delete conversational history according to the retention design.

## 5. Journey D — Room assessment

1. User chooses a room and enters dimensions or volume.
2. User enters ceiling height if dimensions are length × width.
3. User selects a target air-change rate (ACH) as an assumption; UI explains that no single ACH is appropriate for every room or circumstance.
4. User optionally provides a purifier's CADR from its product label/manual.
5. Service estimates a target clean-air delivery rate as room volume × selected ACH, with consistent units.
6. UI explains that this is equipment-sizing guidance, not a measurement of indoor PM2.5 or a guarantee of achieved air changes.
7. Source-control steps are shown alongside filtration; ozone-generating devices are not recommended.

**Acceptance criteria:** invalid/negative dimensions are rejected; units are explicit; assumptions are editable; no indoor PM reduction is claimed without measurement.

## 6. Journey E — Compare commute options

1. User enters route distance, return/one-way frequency, mode, vehicle/fuel where applicable, occupancy and optional fuel efficiency.
2. Service selects a vetted, versioned emission factor matching the mode, geography, unit and system boundary.
3. If no compatible factor exists, numeric CO2e results are withheld and the UI explains why.
4. Calculator presents estimated emissions and cost under stated assumptions.
5. User compares alternatives and saves the preferred option if desired.

**Acceptance criteria:** calculations are reproducible; factors are cited/versioned; passenger-km and vehicle-km boundaries are not mixed; local air pollutants are not inferred from CO2e totals.

## 7. Journey F — External provider failure

```mermaid
flowchart TD
  A[Request provider data] --> B{Provider responds?}
  B -->|Yes| C[Validate payload]
  B -->|Timeout / error| D{Eligible cached snapshot?}
  C --> E{Data passes quality checks?}
  E -->|Yes| F[Return fresh, sourced values]
  E -->|No| G[Mark invalid or partial]
  D -->|Yes| H[Return cached value as stale with timestamp]
  D -->|No| I[Return unavailable]
  F --> J[UI shows provenance]
  G --> J
  H --> J
  I --> J
```

A stale cache cannot be labelled live. Time-sensitive actions must be downgraded or omitted when the data is too old for that rule.

## 8. Journey G — Privacy controls

- User can review selected locality and location precision.
- User can change or remove a saved location.
- User can edit or delete household profile data.
- User can disable optional conversational history and optional notifications.
- User can request account deletion through a clearly documented process.
- Deletion must include defined treatment of backups, audit records and legal retention exceptions.
- Consent, privacy notice and deletion requests are logged with minimum necessary metadata.

## 9. MVP journey coverage

| Journey | MVP? | Required before MVP acceptance |
|---|---|---|
| First-time setup | Yes | Auth, locality, household and preferences |
| Today's conditions | Yes | Real data adapters, provenance, freshness, error states |
| Daily plan | Yes | Deterministic rules and schedule UI |
| AI Advisor | Yes | Gemini + validated tools + guardrails |
| Room assessment | Yes | Geometry and CADR sizing assumptions |
| Commute comparison | Yes | Vetted versioned factors or clear unavailable state |
| Community reporting | No | Deferred to post-MVP |
| Push notifications | No | Deferred to post-MVP |

