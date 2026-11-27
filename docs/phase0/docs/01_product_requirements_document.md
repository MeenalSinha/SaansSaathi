# Product Requirements Document (PRD)

**Version:** 1.0 | **Date:** 25 November 2026 | **Status:** implementation baseline

## 1. Vision and positioning

SaansSaathi helps urban families convert local air-quality information into practical, affordable daily decisions that can reduce avoidable exposure and support lower-emission routines. It is a household air-quality decision companion, not simply another AQI dashboard.

## 2. Problem statement

During high-pollution episodes, households make time-sensitive decisions about outdoor activities, school commutes, ventilation, cooking, cleaning, transport and filtration. Existing information is fragmented. A single AQI number may not explain which station produced it, how recent it is, what the forecast suggests or which actions fit a household’s schedule and budget.

## 3. Goals

- Make local air-quality and weather context understandable.
- Distinguish official station observations from model forecasts.
- Generate context-aware daily actions with deterministic, testable rules.
- Explain why an action is recommended, for whom and for how long it remains valid.
- Provide affordable-first indoor source-control guidance.
- Explain transport alternatives and quantify impact only when factors are defensible.
- Ground conversational answers in application data and approved guidance.
- Preserve user control over profile, location and conversation data.

## 4. Non-goals

- Diagnosis, treatment, prescriptions or personal disease-risk prediction.
- Replacing a doctor, official advisory, school policy or emergency service.
- Measuring indoor PM without a sensor.
- Guaranteeing a specific time/activity is safe.
- Source attribution, citywide AQI prediction or source-apportionment.
- Calculating Indian National AQI from foreign AQI indices.
- Live traffic routing or precise route exposure in MVP.
- A public community network or crowdsourced reporting in MVP.

## 5. Primary persona

**Adult household coordinator:** Delhi NCR resident managing a household of approximately 2–6 people; recurring work/school/errand/exercise activities; limited time; limited-to-moderate budget; may have children or older adults in household; may not own an air purifier or indoor monitor. Wants clear, non-technical, practical guidance.

Secondary personas for later releases: outdoor workers, school administrators, community volunteers, students and individual professionals.

## 6. Geography and coverage

Initial focus: Delhi NCT and selected supported localities in Gautam Buddh Nagar, Ghaziabad, Gurugram and Faridabad. “Supported” means locality geocoding and a suitable official station/forecast grid are actually available. Display nearest station and timestamp; do not imply that a station measures the user’s street or home.

## 7. Core journey

1. Adult user signs up/logs in.
2. Selects city/locality manually or optionally grants approximate location permission.
3. Creates a coarse household profile and activity/commute/budget preferences.
4. Sees source-labelled current station observations and separately labelled model forecasts.
5. Deterministic engine evaluates environmental data and household routine.
6. Daily plan shows ranked actions with trigger, explanation, target group, time window, cost and sources.
7. Indoor module suggests low-cost source-control steps and optional room sizing.
8. Gemini advisor explains current data and recommendations using allowed backend tools.
9. User compares routine/commute scenarios with transparent estimates.
10. User can edit or delete personal data and conversation history.

## 8. Product modules

| Module | Purpose | Phase | MVP |
|---|---|---:|---:|
| Authentication & Household Onboarding | Secure identity, location and coarse household context | 3 | Yes |
| Air Intelligence Dashboard | Official observations, forecasts, weather, trends and provenance | 4–5 | Yes |
| Household Decision Engine | Reproducible rules using validated context | 6 | Yes |
| Daily Routine Planner | Actionable schedule adjustments | 7 | Yes |
| Indoor Air Assistant | Source control, ventilation context and room/CADR estimate | 8 | Yes |
| GenAI Advisor | Grounded natural-language explanation and tool use | 9 | Yes |
| Impact Simulator | Exposure-time proxy and factor-backed transport emissions | 10 | Bounded |
| Family Protection | Richer member-specific workflows | 11 | Partial coarse groups only |
| Community Intelligence | Groups, reports, initiatives and moderation | 12 | No |
| Notifications & Reports | Alerts and weekly summaries | 13 | No |
| Accessibility & Localization | Inclusive UX, English/Hindi | 14 | Core baseline yes |
| Security & Privacy | Data protection and operational controls | 15 | Minimum controls from first release |

## 9. Recommendation contract

Every recommendation contains: stable ID; rule ID/version; category; priority; target household group; action; reason; triggering inputs; source references; valid-from/until; cost band; limitations; and re-evaluation triggers. The engine may return “insufficient data” or “no change recommended”. It must not force a plan where required inputs are missing or stale.

## 10. UX/content principles

Calm, practical, non-alarmist and accessible. Avoid “safe”, “risk-free”, “prevents disease” and guaranteed health outcomes. Prefer comparative language (“forecast is lower than earlier window”). Explain acronyms. Display provider, data type, timestamp and limitations near the value. English and Hindi copy must be reviewed by fluent speakers.

## 11. Success measures

- 100% of displayed environmental values show source, type, unit and timestamp.
- 0 fabricated live environmental readings in production.
- 100% reproducibility for critical deterministic rules from identical normalized inputs.
- 0 unsupported live numbers in the AI critical evaluation suite.
- Core journeys pass on 360px viewport.
- No unauthorized cross-household data access in security tests.

## 12. Assumptions and dependencies

- Official CPCB/OGD resource API can be accessed; Phase 4 must prove it.
- Open-Meteo covers required forecast variables/locations and is permitted for the intended deployment.
- Gemini API has a supported model and tools/structured response capability at implementation time; model remains configurable.
- Dependencies: data.gov.in/CPCB, Open-Meteo, CAQM, NCDC/MoHFW, Supabase, Gemini and hosting/secrets provider.

## 13. Product constraints

Monitoring coverage is uneven; forecasts are modelled and spatially approximate; indoor air cannot be inferred from outdoor AQI alone; transport estimates need sourced factors; provider outage must be handled gracefully; legal and provider terms must be revalidated before launch.

## 14. Release definition

MVP release requires the full household journey using real external data, provenance and stale-state handling, deterministic rules, grounded Gemini tool use, tested calculation methods, privacy/security controls and only defensible impact metrics. A polished dashboard alone is not an MVP.
