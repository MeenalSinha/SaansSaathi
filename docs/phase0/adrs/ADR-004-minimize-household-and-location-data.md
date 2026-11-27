# ADR-004 — Minimize Household and Location Data

- **Status:** Accepted
- **Date:** 25 November 2026

## Context

Personalization requires some household context, but storing exact coordinates, child identities or diagnoses would create unnecessary privacy and security risk for the MVP.

## Decision

Use manually selected locality by default and rounded coordinates for provider lookups. Precise browser geolocation is optional, purpose-specific and not persisted by default. Store only coarse household groups (e.g. child/older adult present) and preferences needed for recommendations. Do not collect child names, school identifiers, diagnoses or medication details in MVP.

## Consequences

Recommendations may be less precise than those based on continuous tracking or detailed health records, but the product is more privacy-preserving and easier to explain. Some highly localized use cases are deliberately unsupported.

## Revisit when

A clear user need, privacy impact assessment, legal review, consent model, retention policy and security design justify additional data.
