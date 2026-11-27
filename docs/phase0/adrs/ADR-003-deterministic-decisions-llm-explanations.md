# ADR-003 — Deterministic Decision Engine, LLM Explanations

- **Status:** Accepted
- **Date:** 25 November 2026

## Context

Environmental and public-health recommendations require traceable inputs and predictable calculations. Generative models can provide useful language and conversational interfaces but may hallucinate numbers, thresholds or unsupported advice.

## Decision

AQI calculations, recommendation triggers, scheduling constraints, room sizing and impact estimates are implemented as deterministic, versioned services. Gemini may call a small set of allowlisted read-only tools and explain their validated results. Responses are schema-checked and may be rejected in favour of deterministic fallback text.

## Consequences

AI answers are more grounded and reproducible, but the rule library and source guidance require careful maintenance. Some questions may receive a conservative "not enough information" response.

## Revisit when

Only after a documented evaluation demonstrates that an additional AI capability is safe, testable and materially improves the product without weakening deterministic controls.
