# 09 — MVP Boundary, Scope & Prioritization

**Version:** 1.0 · **Date:** 25 November 2026

## 1. Product release definition

The MVP is the smallest complete product that proves the central promise: convert local environmental information plus household context into actionable, explainable decisions. It is not the smallest collection of screens.

**MVP boundary:** Phase 0 planning is followed by implementation Phases 1–10. The MVP includes foundational security, privacy and accessibility controls from the start; Phases 14–16 later deepen/audit these qualities rather than postponing them entirely.

## 2. MVP feature set

| Capability | MVP scope | Not included in MVP |
|---|---|---|
| Identity | Signup/login, recovery, session, one or more adult household memberships | Social login expansion unless needed |
| Onboarding | Manual city/locality choice, coarse household groups, routine/budget preferences | Child accounts, exact child identity, exact home/work address |
| Environment | CPCB/OGD observations where available; Open-Meteo forecast; weather context | Guaranteed coverage for every locality; proprietary sensor network |
| Dashboard | AQI/available pollutants, source/time/unit, forecast chart and freshness | Advanced regional prediction models |
| Decision engine | Versioned deterministic rules for a limited, reviewed set of scenarios | Autonomous agent decisions or clinical risk scores |
| Daily planner | Household-aware daily actions, schedule alternatives, accept/dismiss/complete | Calendar write access and push notifications |
| Indoor advisor | Source-control education, room volume and CADR sizing estimate, user-selected ACH | Indoor PM2.5 estimates without sensors, product marketplace |
| GenAI advisor | Gemini with a few read-only allowlisted tools and schema-validated responses | Autonomous browsing, code execution, arbitrary database access |
| Exposure proxy | Forecast concentration × scheduled hours, with clear limitation | Inhaled dose or health-risk prediction |
| Commute calculator | Versioned factor-backed CO2e/cost comparison; withhold results when factor unavailable | Live route optimization, live transit fare/route integrations |
| User history | Saved plans/recommendation actions; optional chat retention | Complex analytics/user profiling |

## 3. Explicit post-MVP scope

Defer until core MVP is tested:

- Community groups, public reports, report moderation and neighbourhood initiatives (Phase 12).
- Push notifications and scheduled weekly summaries (Phase 13).
- Voice input/output and broader language expansion beyond English/Hindi baseline (future extension).
- Native iOS/Android application.
- Indoor sensor integrations and personal exposure devices.
- Predictive models trained on local historical datasets.
- School administration dashboards and employer dashboards.
- Marketplace/affiliate commerce for purifiers or masks.
- Medical record integration, diagnosis, risk scoring or treatment advice.
- Exact route/location tracking.

## 4. Prioritization method

- **P0 — Must have:** without this the product is unsafe, incomplete or fails the core promise.
- **P1 — Should have:** materially improves usefulness or trust; include if core schedule permits.
- **P2 — Could have:** useful enhancement after the MVP works.
- **Out:** intentionally excluded from current release.

## 5. Priority list

| ID | Feature | Priority | Phase | Acceptance evidence |
|---|---|---:|---:|---|
| F-01 | Auth and household ownership | P0 | 3 | Auth + cross-household tests |
| F-02 | Location selection and locality search | P0 | 3–4 | Manual selection works; permission optional |
| F-03 | CPCB observation integration | P0 | 4 | Live provider POC and source provenance |
| F-04 | Forecast integration | P0 | 4 | Forecast data type/time clearly labelled |
| F-05 | Dashboard and freshness states | P0 | 5 | UI contract tests and screenshot QA |
| F-06 | Indian AQI interpretation | P0 | 5 | CPCB reference test vectors and data eligibility |
| F-07 | Household deterministic decision engine | P0 | 6 | Traceable rule tests |
| F-08 | Daily planner | P0 | 7 | Complete create/update/complete flow |
| F-09 | Indoor air guidance and room estimator | P0 | 8 | Formula and safety tests |
| F-10 | Gemini Advisor using actual tools | P0 | 9 | Grounding and safety evaluation |
| F-11 | Exposure-time proxy | P1 | 10 | Methodology and unit tests |
| F-12 | Transport CO2e/cost calculator | P1 | 10 | Source-backed factors and calculation tests |
| F-13 | Family member group targeting | P1 | 11 | Distinct outputs based on coarse groups |
| F-14 | Community intelligence | P2 | 12 | Moderation/privacy design and tests |
| F-15 | Notifications and weekly report | P2 | 13 | Preference and trigger tests |
| F-16 | Hindi localization and accessibility audit | P1 | 14 | Accessibility acceptance and language QA |
| F-17 | Production security hardening | P0 | 15 | Threat model findings remediated |
| F-18 | Complete QA and release regression | P0 | 16 | Release suite passes |
| F-19 | Production deployment and runbooks | P0 | 17 | Deployment verification |
| F-20 | Hackathon submission pack | P1 | 18 | Verified demo and materials |

## 6. MVP acceptance gates

### Gate A — Environmental trust
- Official observations and model forecasts cannot be confused in API or UI.
- All visible metric values have source, unit, timestamp and quality status.
- Missing/stale/unavailable values are handled without fabricated values.
- Indian AQI calculations obey CPCB input rules.

### Gate B — Decision value
- The deterministic engine provides at least a reviewed initial rule library covering outdoor activity timing, ventilation caution, indoor source control and commute alternatives.
- Each recommendation states the trigger, action, reason, target group if applicable, evidence and expiry.
- Same inputs and same rule version yield same result.

### Gate C — AI trust
- Gemini uses allowlisted application tools.
- Numeric values match tool outputs.
- Unsupported medical claims and unsafe advice are rejected.
- Deterministic fallback works without Gemini.

### Gate D — User value
- New household can complete onboarding and retrieve a usable daily plan.
- User can understand recommendations and mark them accepted/dismissed/completed.
- Indoor room estimator explains assumptions.
- Commute impact result is withheld if factor quality is insufficient.

### Gate E — Security and accessibility baseline
- Household ownership is enforced at API and database levels.
- Keys remain server-side.
- Core flows keyboard accessible and usable on mobile.
- Privacy controls and deletion process are available before public launch.

## 7. Scope-change control

For any proposed feature add-on during MVP:
1. State the user problem and persona.
2. Identify affected FR/NFR IDs.
3. Estimate data, security, legal and testing impact.
4. Identify what will be deferred to keep the MVP small.
5. Update this document, architecture, schema and traceability matrix.
6. Require explicit acceptance before implementation.

## 8. Suggested demo scope

A polished demo should show one household journey end-to-end: choose a locality; see a real source-labelled station observation and distinct forecast; create a household; generate a deterministic daily plan; inspect an indoor air recommendation; ask Gemini a grounded question; compare a commute with transparent factors. Do not demo fabricated live data if a provider is unavailable. A clearly labelled recorded test fixture may be used only as a test scenario, not represented as live data.
