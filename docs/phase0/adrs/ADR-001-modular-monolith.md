# ADR-001 — Use a Modular Monolith for the MVP

- **Status:** Accepted for MVP planning
- **Date:** 25 November 2026

## Context

SaansSaathi has several domains (environment, rules, planning, indoor air, impact, AI) but a small initial team and short hackathon delivery horizon. Microservices would add deployment, tracing, networking and operational overhead before scale or ownership boundaries are known.

## Decision

Use one FastAPI deployment with clear internal Python modules/services. Keep Next.js as a separate frontend application. External providers are integrated through adapters. Domain modules communicate through typed interfaces rather than direct provider-specific coupling.

## Consequences

**Positive:** simpler local development, deployment, testing and transactions; clear domain separation remains possible.

**Negative:** one backend deployable has shared scaling and release boundaries; module boundaries must be enforced through code review/tests.

## Revisit when

Independent modules have demonstrated different scaling, availability, team ownership or release needs that justify a service split.
