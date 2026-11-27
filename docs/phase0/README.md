# SaansSaathi — Phase 0 Product Definition & Technical Planning Pack

**Version:** 1.0 | **Prepared:** 25 November 2026 | **Status:** Phase 0 planning baseline

## Package purpose

This is the complete Phase 0 planning baseline, prepared before application implementation. It includes the PRD, SRS, architecture, user journeys, logical data model, API integration plan, environmental calculation methodology, security/privacy/safety requirements, MVP priorities, risk register, traceability, checklists, diagrams, JSON contracts, configuration inventory, source register and architecture decisions.

It is not a runnable application. No production code, API credentials, real readings, production migrations or live integrations are included; those are later-phase deliverables.

## Start here

1. `docs/00_phase0_summary.md` — decisions and handoff.
2. `docs/01_product_requirements_document.md` — product purpose, users, modules and scope.
3. `docs/02_software_requirements_specification.md` — functional/non-functional requirements and acceptance criteria.
4. `docs/03_system_architecture.md` — system architecture, components, API boundaries and deployment.
5. `docs/04_user_journeys.md` — onboarding, daily plan, AI and failure journeys.
6. `docs/05_database_design.md` — logical schema, relationships, RLS and retention.
7. `docs/06_api_integration_plan.md` — providers, endpoints, contracts, cache and fallbacks.
8. `docs/07_environmental_calculation_methodology.md` — AQI, exposure proxy, CADR, transport estimates.
9. `docs/08_security_privacy_and_safety.md` — security, DPDP planning, AI and health boundaries.
10. `docs/09_mvp_scope_and_prioritization.md` — MVP boundary, priorities and release gates.
11. `docs/10_risk_register.md` — risks, owners, mitigations and contingencies.
12. `docs/11_traceability_and_acceptance_matrix.md` — requirements mapped to evidence.
13. `docs/12_phase_zero_exit_checklist.md` — Phase 0 completion and implementation gates.
14. `docs/13_assumption_and_open_question_log.md` — assumptions, decisions to validate and stop-ship conditions.
15. `references/source_register.md` — external research sources reviewed on 25 November 2026.

## Core product decisions

- **Product:** SaansSaathi — “Breathe smarter. Live safer. Build cleaner communities.”
- **Primary persona:** adult household coordinator in an urban family household.
- **Initial geography:** Delhi NCR, with location coverage limited by available official station observations and forecast grids.
- **Product promise:** translate air-quality information into transparent, context-aware household actions.
- **Decision model:** deterministic environmental/household rules choose recommendations; Gemini explains and helps users explore them. Gemini does not invent readings or make critical environmental calculations.
- **Observed vs forecast:** CPCB/OGD station observations and Open-Meteo model forecasts remain separate. Open-Meteo European/US AQI indices must never be relabelled as India’s National AQI.
- **MVP:** Phases 1–10. Community, push notifications, voice and citizen reporting are post-MVP.
- **Privacy:** approximate location, coarse household group data, no child identity or diagnoses in MVP.

## Important caveats

The source register was reviewed on 25 November 2026. Provider APIs, model availability, rate limits, licensing and legal commencement can change. Revalidate before implementation and public launch. Open-Meteo’s free API is for non-commercial use and subject to its limits and attribution conditions; confirm entitlement before use [S05]. DPDP commencement is staged; this package is engineering planning, not legal advice [S10].

## Folder map

```text
SaansSaathi_Phase0/
├── README.md
├── docs/          PRD, SRS, architecture, journeys, data, API, safety, priorities
├── diagrams/      Mermaid source diagrams
├── schemas/       Draft JSON Schemas for domain contracts
├── config/        Provider registry and environment variable inventory
├── references/   Source register and research notes
├── scripts/      Package structure validator
├── adrs/          Accepted Architecture Decision Records
└── templates/     Provider verification and decision-rule templates
```

## Validate the package

From this directory, run `python scripts/validate_phase0_package.py`. For the optional YAML and JSON Schema meta-validation checks, install `PyYAML` and `jsonschema` with `pip install -r requirements-validation.txt`. The validator checks package contents and local Markdown links; it does not test live providers, legal compliance or rendered diagrams.

## Handoff rules

- Treat `FR-*` and `NFR-*` IDs as the implementation baseline.
- A feature is not complete merely because a screen exists; backend behaviour, data validation, tests and end-to-end evidence are required.
- Provider access and legal review are explicit gates. This package does not claim they have already been completed.
- Test fixtures may be used in isolated tests; never present fixtures as live production data.
