# 11 — Requirements Traceability & Acceptance Matrix

**Version:** 1.0 · **Date:** 25 November 2026

This matrix maps the actual requirement IDs in `02_software_requirements_specification.md` to their implementation phases and verification evidence.

| User outcome / capability | Requirement IDs | Phase | Required verification evidence | Priority |
|---|---|---:|---|---|
| User registers and securely manages household profile | FR-001–FR-005 | 3 | Auth, CRUD, role and cross-household negative tests | P0 |
| User retrieves genuine station observations | FR-006, FR-009, FR-011 | 4–5 | Provider POC, schema/field validation, provenance and stale-data tests | P0 |
| User retrieves distinct hourly forecasts | FR-007, FR-009–FR-012 | 4–5 | Forecast contract tests; UI verifies forecast type/time/legend | P0 |
| User can inspect weather context | FR-008 | 4–5 | API unit/time tests and visible units | P1 |
| User can understand station coverage | FR-013 | 5 | Station identity/distance and unavailable coverage tests | P1 |
| User sees valid India AQI interpretation, not foreign AQI relabelled | FR-010, FR-011 | 5 | CPCB method reference tests, insufficient-data tests and UI labelling review | P0 |
| Household receives traceable contextual actions | FR-014–FR-016, NFR-006 | 6 | Deterministic rule tests, reason/source mapping and missing-data suppression | P0 |
| Household generates and updates daily plan | FR-017–FR-019 | 7 | Create/refresh/reschedule/complete E2E and persistence tests | P0/P1 |
| Household receives safe indoor source-control advice | FR-020, FR-022 | 8 | Approved guidance source review, ventilation edge-case tests | P0 |
| User sizes room/clean-air delivery requirement transparently | FR-021 | 8 | Unit/geometry tests, assumptions and caveat review | P1 |
| Different household groups receive suitable general guidance | FR-023 | 8–11 | Rule tests for coarse groups; no diagnosis/individual medical profile | P1 |
| AI advisor uses real backend data/tools | FR-024–FR-026 | 9 | Tool authorization, numeric value matching, injection and safety tests | P0 |
| User can review/delete conversation history | FR-027 | 9, 15 | Ownership, deletion and retention tests | P1 |
| User compares schedule exposure-time proxy | FR-028 | 10 | Unit, missing-hour and caveat tests | P1 |
| User compares transport emissions and financial costs | FR-029–FR-030 | 10 | Versioned factor, system boundary, reproducibility and price-source tests | P1 |
| User understands CO2e is not ambient AQI reduction | FR-031 | 10 | Content review and test for prohibited claim | P0 |
| Community groups/reports operate with moderation | FR-032 | 12 | Authorization, abuse, privacy and moderation E2E | P2 / post-MVP |
| Notifications and weekly reports honour preference | FR-033–FR-034 | 13 | Trigger, quiet hours, deduplication, stale-data and report reproducibility | P2 / post-MVP |
| Core content works in English and Hindi | FR-035 | 14 | Reviewed translation and locale regression | P1 / post-MVP |
| Performance, responsiveness and reliability targets met | NFR-001–NFR-004 | 16–17 | Load test, viewport matrix, fault injection and uptime traces | P0 |
| Provenance, explainability and tenant isolation verified | NFR-005–NFR-008 | 15–16 | Contract, traceability, security and privacy review | P0 |
| Accessibility, localization and maintainability verified | NFR-009–NFR-012 | 14–16 | WCAG 2.2 AA audit, locale QA, CI and architecture review | P0/P1 |
| Observability, efficiency and portability verified | NFR-013–NFR-015 | 15–17 | Redacted log review, cost/cache report and staging deployment | P0 |

## Evidence convention

Each completed requirement must link to one or more verifiable artefacts:

- automated test ID and CI result;
- API contract and test result;
- UI journey evidence (including empty/error/stale states);
- calculation methodology/source version;
- authorization/security test;
- deployment smoke test;
- documented and approved exception with owner and due date.

A screen alone is not evidence of a working feature. A unit test alone is not evidence of an end-to-end user journey.

## Definition of done for each feature

1. User story and acceptance criteria are documented.
2. Data source/algorithm and provenance are identified.
3. Server validation and authorization are implemented.
4. Loading, empty, stale, unavailable and error states exist where applicable.
5. Unit and integration tests cover normal and edge cases.
6. Frontend interactions work using keyboard and on mobile.
7. Logs do not expose secrets or unnecessary personal data.
8. Documentation and API/schema contracts are updated.
9. No critical regression is introduced.
10. Evidence is recorded before the next phase begins.
