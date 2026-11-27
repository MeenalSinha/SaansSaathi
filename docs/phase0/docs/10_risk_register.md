# 10 — Project Risk Register

**Version:** 1.0 · **Date:** 25 November 2026

Scales: Probability and impact are Low / Medium / High. Ratings are initial qualitative estimates; review at each phase gate.

| ID | Risk | Probability | Impact | Mitigation / response | Owner role | Trigger / evidence |
|---|---|---|---|---|---|---|
| R-01 | CPCB/OGD API access, schema or quotas unsuitable | Medium | High | Phase 4 proof of concept; provider adapter; confirm endpoint/terms/fields; fallback clearly to unavailable and separate forecast | Data integration lead | No stable authorized NCR sample or schema changes |
| R-02 | No suitable nearby station for a selected locality | High | High | Show station name/distance; don't imply locality measurement; permit locality coverage messaging; forecast separately labelled | Product + data lead | Distance or station coverage threshold not met |
| R-03 | Official data has anomalous/instrument-error values | Medium | High | Plausibility flags, timestamp checks, never silently correct; display suspect/unavailable | Data lead | Invalid range, duplicates, abrupt unexplained jumps |
| R-04 | Model forecasts are mistaken for actual local conditions | Medium | High | Separate contracts, labels, UI zones, training and tests | Product + frontend lead | UI screenshot/automated test shows blended data |
| R-05 | Open-Meteo free tier cannot be used for commercial deployment | Medium | High | Review licence and acquire commercial plan or choose alternate provider before launch | Product/legal | Intended use violates current terms [S05] |
| R-06 | Environmental recommendation is unsafe or too definitive | Medium | High | Reviewed rules, NCDC guidance, conservative wording, medical boundary, red-team test set | Domain/safety reviewer | Advice says "safe", prescribes treatment or contradicts official guidance |
| R-07 | AQI incorrectly computed due wrong averaging/data eligibility | Medium | High | Implement official CPCB method, version breakpoints, test against references; prefer official AQI | Data/QA lead | Insufficient pollutants/hours or reference mismatch |
| R-08 | Locality forecasts too coarse for street-level decisions | High | Medium | Describe spatial resolution and uncertainty; avoid exact street claims; user can select representative locality | Product lead | User expects block-level precision |
| R-09 | Gemini hallucinates readings, factors or citations | Medium | High | Deterministic tools, strict schema, source IDs, value matching, fallback | AI lead | Model invents number or source |
| R-10 | Prompt injection causes tool misuse or disclosure | Medium | High | Allowlisted read-only tools, untrusted prompt boundaries, no arbitrary SQL/URL, red-team testing | Security/AI lead | Unexpected tool call or private data in output |
| R-11 | Sensitive location/household data exposed | Medium | High | Minimize data, rounded location, RLS, API authorization, negative tests, incident response | Security lead | Cross-household access or key leakage |
| R-12 | DPDP implementation incomplete or legal interpretation wrong | Medium | High | Track staged commencement; privacy-by-design now; obtain qualified Indian legal review | Product/legal | Policy change or launch without notice/consent controls |
| R-13 | Emissions factors are outdated or non-comparable | High | High | Version source, geography, unit and system boundary; withhold numeric value if unsupported | Sustainability/QA lead | Missing factor source or incompatible boundary |
| R-14 | Impact proxy misrepresented as health or AQI improvement | Medium | High | Adjacent limitations, separate metrics and copy review | Product/safety lead | User-facing claim says dose/risk/AQI reduction |
| R-15 | Provider outage/latency degrades core experience | Medium | Medium | Cache with freshness, timeout, retry, circuit breaker, partial UI and deterministic fallback | Backend lead | Elevated timeout/error rate |
| R-16 | AI cost or abuse exceeds budget | Medium | Medium | Rate/token limits, quotas, prompt minimization, usage monitoring | Backend/AI lead | Per-user cost spike or abnormal requests |
| R-17 | Scope expands beyond hackathon time | High | Medium | Enforce MVP boundary and P0 priorities; defer community/notifications | Product owner | Unplanned feature enters sprint |
| R-18 | UI accessibility or mobile layout fails for family users | Medium | Medium | Keyboard/screen-reader checks, contrast, mobile viewport acceptance | Frontend/QA lead | Critical flow blocked at 360 px or keyboard only |
| R-19 | Persistent data design becomes difficult to migrate | Medium | Medium | Versioned migrations, ADRs, canonical contracts, no ad hoc schema edits | Backend lead | Schema change without migration/tests |
| R-20 | Demonstration depends on live API availability | Medium | Medium | Prepare a labelled demo plan with fallbacks; clearly distinguish live vs recorded test fixtures | Demo lead | Provider unavailable during judging |

## Risk review cadence

- Review high-impact risks before starting Phases 4, 6, 9, 10, 15 and 17.
- Record risk state, owner, mitigation evidence and residual risk in project issues.
- New legal, provider or safety findings must be assessed before implementation, not deferred to final submission.
