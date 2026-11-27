# 06 — External API & Integration Plan

**Version:** 1.0 · **Date:** 25 November 2026

## 1. Integration principles

1. Integrate only documented, authorized providers; respect licensing, rate limits and attribution.
2. Confirm actual endpoint access, schema, fields, coverage and quotas in a Phase 4 proof of concept before depending on a provider.
3. Keep source observations separate from model forecasts.
4. Normalize provider data into domain contracts; do not leak provider-specific payloads into frontend code.
5. Every value carries source, data type, unit, timestamp, location/station context and quality status.
6. Provider errors must produce explicit unavailable/partial states, not mock readings.
7. Do not assume every Delhi NCR locality has a nearby CPCB station or a sufficiently granular forecast grid.

## 2. Provider registry

| Provider | Intended use | Status in Phase 0 | Key caveat |
|---|---|---|---|
| CPCB / OGD India | Official station observations and reported AQI where exposed | Candidate primary source; Phase 4 POC required | Resource schema/availability may vary; instrument values can be abnormal and are presented without human intervention [S01] |
| Open-Meteo Air Quality | Hourly model forecasts for pollutants | Candidate forecast provider | Its European/US AQI outputs are not India's National AQI; forecast is not a station observation [S04] |
| Open-Meteo Weather | Weather context and forecast | Candidate weather provider | Validate variables, timezone, forecast horizon and licence [S15] |
| Open-Meteo Geocoding | Locality search and coordinates | Candidate geocoder | User selection must resolve ambiguity; no silent precise tracking [S09] |
| Gemini API | Natural-language explanation and tool orchestration | Candidate GenAI provider | Use official SDK, server-side key, constrained tools and validated structured output [S11] |
| Supabase | Auth and PostgreSQL | Proposed application infrastructure | RLS policies and server-side authorization required [S12][S13] |

## 3. Integration A — CPCB / data.gov.in observations

**Resource:** Real-time Air Quality Index from various locations (data.gov.in; CPCB-owned resource listing) [S01].

**Purpose:** Obtain actual station-reported observations and reported AQI where supported.

**Phase 4 proof-of-concept checklist:**

- [ ] Confirm current API endpoint and authentication requirement from the official resource page.
- [ ] Confirm current resource identifier and permitted access terms.
- [ ] Retrieve a sample response for multiple NCR stations.
- [ ] Record actual parameter names, station identifiers, units and timestamp format.
- [ ] Establish pollutant-to-parameter mapping using official field metadata.
- [ ] Test missing fields, sentinel values, duplicate stations and malformed records.
- [ ] Confirm whether each observation is instantaneous, rolling or averaged; do not infer averaging period from field name alone.
- [ ] Confirm whether reported AQI is available and how station-level index is represented.
- [ ] Confirm refresh frequency, quotas and service stability.
- [ ] Verify station geolocation and distance calculation method.
- [ ] Confirm attribution requirements.

**Data-quality warning:** OGD describes instrument-generated data displayed without human intervention and warns that abnormal/error values may occur [S01]. Implement plausibility checks and anomaly flags. Never silently replace a suspect value with a guessed value.

**Fallback:** If the API is inaccessible or station coverage is insufficient, show explicit unavailable state and provide forecast data in a separate forecast section. Do not label model forecast as official observed AQI.

## 4. Integration B — Open-Meteo Air Quality API

**Documentation:** [S04].

**Intended variables:** Use only documented hourly pollutant variables required by the MVP (for example PM2.5, PM10, NO2, SO2, CO and O3 when supported). Validate exact variable names when implementing.

**Implementation notes:**

- Request coordinates, selected hourly variables, explicit timezone and forecast horizon.
- Persist provider/model identifier, fetch time, valid time and units.
- Parse each forecast point independently; missing values remain missing.
- Keep model AQI scale metadata separate from Indian AQI.
- Use forecast only for scheduling/context; do not call it an official monitor reading.
- Cache by rounded coordinates, variables, model and time range.
- Review provider attribution and usage rights. Open-Meteo documents non-commercial limits for its free API, attribution under CC BY 4.0 and separate paid/commercial options [S05]. This is a release gate: confirm entitlement for intended hackathon/public/commercial use.

**Candidate request shape (illustrative only; verify API parameters):**

`GET https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat}&longitude={lon}&hourly=pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide&timezone=Asia%2FKolkata`

Do not bake this illustrative URL into production until variable names, licence and current docs are rechecked.

## 5. Integration C — Open-Meteo Weather API

**Documentation:** [S15].

Potential inputs: temperature, relative humidity, wind speed/direction and precipitation, selected based on justified recommendation rules.

Do not imply that a weather variable alone predicts local pollutant concentration. Correlation and forecast uncertainty must be explained carefully. Use weather as context, not a substitute for air-quality observations.

Candidate endpoint: `https://api.open-meteo.com/v1/forecast` (verify supported variables/horizon in current docs).

## 6. Integration D — Geocoding

**Documentation:** [S09].

- Use city, locality and country filter to narrow results.
- Display candidate place names and administrative context; require user confirmation for ambiguous results.
- Convert chosen place to coordinates for provider queries.
- Store locality and rounded coordinates by default.
- Do not persist precise browser coordinates unless specifically requested, explained, and consented to.
- Make manual location selection available even if geocoding is unavailable.

## 7. Integration E — Gemini

**Official documentation:** [S11].

- Use the official Google GenAI SDK and current supported model listed at implementation time.
- Keep API keys on the backend, in managed secrets.
- Give the model a concise context object and allowlisted tools; never expose SQL, raw database tools or arbitrary network fetch tools.
- Use structured output with a strict response schema.
- Tool functions return validated typed data including source and timestamp.
- Apply token, request and user-level rate limits.
- Do not send full household profile; pass only the relevant minimal fields.
- Treat user prompts and retrieved community content as untrusted input.
- Do not permit the model to change user data or initiate external side effects in MVP.
- Provide deterministic text fallback when the model fails, refuses, times out or returns invalid structure.
- Record model identifier, prompt/template version and outcome metadata without retaining unnecessary sensitive prompt data.

## 8. Integration F — Supabase

- Use Supabase Auth for identity.
- Verify access token on FastAPI for protected endpoints.
- Enable RLS on every table exposed via Supabase API.
- Write explicit household-membership policies and test them.
- Do not place service-role key in frontend. Service role bypasses RLS [S12][S13].
- Use migrations for schema changes and separate development/staging/production projects.

## 9. Internal service API proposal

All routes under `/api/v1`; exact schemas are in `../schemas/` and will be implemented in Phase 1 onward.

| Method | Route | Auth | Purpose | MVP |
|---|---|---|---|---|
| GET | `/health` | No | Liveness/readiness (no secrets) | Yes |
| GET | `/locations/search?q=` | User/rate limit | Locality search proxy | Yes |
| POST | `/households` | User | Create household | Yes |
| GET/PATCH | `/households/{id}` | Member | Read/update household | Yes |
| POST | `/locations` | Member | Save selected locality | Yes |
| GET | `/environment/summary?location_id=` | Member | Observation and forecast summary | Yes |
| GET | `/environment/history?location_id=&parameter=` | Member | Available historical observations | Yes, if source history exists |
| POST | `/plans/daily` | Member | Generate plan | Yes |
| GET | `/plans/{id}` | Member | Retrieve plan | Yes |
| POST | `/recommendations/{id}/events` | Member | Accept/dismiss/complete | Yes |
| POST | `/indoor/estimate` | Member | Room-volume/CADR calculation | Yes |
| POST | `/impact/exposure-proxy` | Member | Exposure-time proxy comparison | Yes |
| POST | `/impact/commute` | Member | Transport emissions/cost estimate | Yes, only with vetted factor |
| POST | `/assistant/messages` | Member | Gemini Advisor | Yes |
| DELETE | `/conversations/{id}` | Owner/authorized member | Delete conversation | Yes, if history stored |

Community and notifications endpoints are post-MVP.

## 10. Standard normalized metric contract

Every environmental measurement must include:

- `parameter`: canonical parameter enum.
- `value`: finite numeric value or null with missing reason.
- `unit`: canonical unit.
- `data_kind`: `observation`, `forecast`, `historical_observation`, or `derived`.
- `source`: provider/resource label.
- `station_id` and `station_name`: where applicable.
- `observed_at` or `valid_at`: source time.
- `fetched_at`: retrieval time.
- `quality_status`: `valid`, `partial`, `stale`, `suspect`, `invalid`, `unavailable`.
- `averaging_period`: when known.
- `attribution`: where required.

## 11. Caching policy proposal

TTL values are starting hypotheses and must be adjusted to actual provider cadence and terms in Phase 4.

| Data | Initial cache hypothesis | Rule |
|---|---:|---|
| Geocoding result | 7 days | Cache public locality metadata, not personal query history |
| CPCB station observation | 5–15 minutes | Never rewrite observed timestamp; mark stale after threshold |
| Air-quality forecast | 30–60 minutes | Retain forecast issue/fetch time and valid time separately |
| Weather forecast | 30–60 minutes | Provider-specific policy governs |
| Derived AQI | Same as its input snapshot | Store calculation version and input IDs |
| Daily plan | Until invalidated/expiry | Regenerate when data/profile changes materially |
| Gemini response | Do not cache by default | Avoid serving one household's personal answer to another |

Do not exceed provider terms or cache longer than a source's permitted use. Cache behavior must be measurable and visible through operational metrics.

## 12. Failure and fallback matrix

| Failure | User-visible behaviour | Backend behaviour |
|---|---|---|
| CPCB unavailable | Observations unavailable; forecast shown separately if available | Bounded retry; eligible cache marked stale |
| No nearby station | Explain nearest available station and distance, or unavailable | Do not imply locality-level measurement |
| Open-Meteo unavailable | Forecast unavailable; do not substitute observation | Circuit breaker and retry later |
| Geocoder unavailable | Manual city/locality input | Validate coordinates if supplied through trusted map selection |
| Gemini unavailable | Use deterministic recommendation text; chat reports temporary unavailability | Timeout, no unbounded retries |
| Supabase unavailable | Safe error; no unpersisted success claim | Fail closed for protected data |
| Partial pollutant fields | Show only validated values | Preserve missingness and quality status |
| Invalid provider payload | Do not display suspicious values as valid | Quarantine/log redacted diagnostic metadata |

## 13. Licensing and launch gates

- Recheck Open-Meteo's current terms, commercial-use restrictions and attribution before public deployment [S05].
- Verify OGD/CPCB resource-specific reuse terms and API quotas before implementation [S01].
- Confirm Google Gemini pricing, model availability, data processing terms and regional restrictions before enabling real household queries [S11].
- Confirm Supabase plan, backups, region and security configuration before production [S12][S13].
