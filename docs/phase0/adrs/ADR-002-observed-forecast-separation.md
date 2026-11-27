# ADR-002 — Separate Observations from Forecasts

- **Status:** Accepted
- **Date:** 25 November 2026

## Context

CPCB/OGD station readings represent monitored observations, while Open-Meteo supplies model-based forecast products. They differ in source, spatial resolution, time semantics and uncertainty. Mixing them risks misleading users.

## Decision

Use separate normalized types and separate persistence tables for observed station snapshots and forecast runs/points. Every metric must carry `data_kind`, provider, source time, retrieval time, unit and quality status. UI charts must visibly distinguish the two. A model AQI scale is never relabelled as India's National AQI.

## Consequences

Comparisons are more explicit and data contracts have slightly more structure. The user can understand what was measured versus modelled; the product can handle source failures independently.

## Revisit when

Only if a future provider supplies an explicitly documented unified product; even then preserve source and data-kind lineage.
