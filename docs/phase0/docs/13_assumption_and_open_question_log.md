# 13 — Assumptions, Decisions to Validate & Open Questions

**Version:** 1.0 · **Date:** 25 November 2026

This log separates Phase 0 decisions from items requiring live proof, legal review or product-owner confirmation. An assumption must not silently become a production guarantee.

## 1. Current working assumptions

| ID | Assumption | Why used | Validation phase | Impact if false |
|---|---|---|---:|---|
| A-01 | Delhi NCR is the launch geography | Matches problem severity and challenge persona | 0 / product review | Low; geography could narrow |
| A-02 | Initial persona is an adult family household coordinator | Keeps product decisions specific | 0 / product review | Medium; onboarding may change |
| A-03 | Locality-level user choice is adequate for first release | Reduces privacy and avoids false precision | 3 | Medium; some user scenarios may need finer granularity |
| A-04 | Some NCR CPCB/OGD stations can provide usable observation data | Candidate primary observation source | 4 | High; revise source strategy if access/coverage poor |
| A-05 | Open-Meteo forecast coverage is adequate for supported NCR localities | Candidate model forecast source | 4 | Medium; alternative forecast provider may be needed |
| A-06 | Gemini can produce structured explanations and function calls using a supported model/SDK | Planned AI implementation | 9 | Medium; choose alternate supported configuration or simplify |
| A-07 | User-entered routine/commute preferences provide enough context for basic plan generation | Limits profile complexity | 6–7 | Medium; refine onboarding from tests |
| A-08 | Users can provide distance/fuel efficiency for basic commute comparisons | Avoids route tracking | 10 | Medium; impact numbers may be unavailable to some users |
| A-09 | Vetted versioned emission factors will be available for at least one limited transport comparison | Useful differentiator | 10 | High; disable numeric emissions output until source is approved |
| A-10 | English/Hindi are the initial languages | Fits initial launch context | 14 | Low; add further languages later |
| A-11 | Next.js + FastAPI + Supabase are suitable for the team and timeline | Familiar maintainable web architecture | 1 | Medium; can simplify infrastructure if needed |
| A-12 | Vercel + Cloud Run + Supabase can satisfy deployment needs and data-processing constraints | Proposed hosting path | 17 | Medium; region/terms review may change provider |

## 2. Open questions and decision owners

| ID | Question | Required evidence / decision | Owner role | Deadline gate |
|---|---|---|---|---|
| Q-01 | What is the exact live CPCB/OGD API URL, resource ID, auth and current payload? | Successful calls and captured sanitized schema for multiple NCR stations | Data integration | Phase 4 start |
| Q-02 | Which NCR localities have stations close enough for a useful label? | Station inventory, coordinates, distance distribution, coverage copy | Product + data | Phase 4 exit |
| Q-03 | What is the official timestamp and averaging semantics for each exposed pollutant field? | Provider metadata or written documentation; no guessing | Data integration | Before AQI service |
| Q-04 | Can OGD/CPCB data be stored/cached and shown under intended product use? | Terms/licence review, quota confirmation and attribution | Product/legal | Before public demo/release |
| Q-05 | Does Open-Meteo free/non-commercial licensing fit the hackathon and public release plan? | Written interpretation of current terms or appropriate paid plan | Product/legal | Before provider activation |
| Q-06 | Which pollutant variables are available for NCR and at what spatial resolution? | Live forecast API tests and documented model/grid metadata | Data integration | Phase 4 exit |
| Q-07 | What is the freshness threshold for station observations? | Observed provider cadence and source timestamp distribution | Data/QA | Phase 4 exit |
| Q-08 | Which reviewed health advisory excerpts/rules are approved for product language? | Domain expert review and citation/copy approval | Product/safety | Phase 6 before activation |
| Q-09 | Which target ACH values can be offered as selectable room-sizing assumptions? | Expert/source review and disclaimer text; avoid implying one universal value | Indoor-air reviewer | Phase 8 |
| Q-10 | Which Indian road transport factors are current, geographically relevant and comparable? | Source table with units, year, boundary, mode, vehicle class and version | Sustainability reviewer | Phase 10 |
| Q-11 | Which grid emissions factor should be used for electric transport comparisons? | Current CEA factor version and consistent accounting boundary | Sustainability reviewer | Phase 10 |
| Q-12 | Which Gemini model ID, region, quota, retention and price are suitable? | Current official docs and a small safety/cost POC | AI lead | Phase 9 |
| Q-13 | What retention durations apply to profiles, plans, chats, logs and backups? | Data inventory + legal review + operational deletion design | Security/legal | Before public launch |
| Q-14 | What precise-location feature is necessary, if any? | User research showing locality-only is insufficient | Product/privacy | Defer unless justified |
| Q-15 | Which Supabase region and hosting regions meet cost, latency and data considerations? | Deployment/processor review | Platform lead | Phase 17 planning |

## 3. Decisions already made (not open)

- Use a modular monolith for FastAPI MVP; see ADR-001.
- Persist observations and forecasts separately; see ADR-002.
- Keep critical decisions/calculations deterministic and use LLM for explanation; see ADR-003.
- Minimize household and location data; see ADR-004.
- MVP is bounded to Phases 1–10, with a small part of coarse family-group targeting supported within that core.
- Community and notifications are deferred.

## 4. Stop-ship conditions

Do not release a public product if any of the following remain unresolved:

1. Data provider terms do not authorize the planned use.
2. User can see another household's personal data.
3. The application presents a forecast as an official observation or foreign AQI scale as Indian AQI.
4. Critical AQI or impact calculation is not traceable to a verified method/source.
5. AI emits unsupported numerical claims or medical diagnosis/treatment advice.
6. No meaningful deletion/retention/privacy process exists for personal data collected.
7. Any critical/high security issue remains without an approved mitigation.
