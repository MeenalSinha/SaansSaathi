# Decision Engine Verification & Determinism Protocol

## 1. Deterministic Architecture
The decision engine (`DecisionEngine` in `backend/app/services/decision_engine.py`) operates as a pure deterministic rule evaluator:
- Input parameters: AQI, PM2.5, demographic flags (`has_children`, `has_older_adults`, `is_vulnerable`), commute status, activity preferences, monthly budget.
- Input context hash: Computed using cryptographic SHA-256 over canonical sorted JSON keys. The identical input context will always yield the exact same hash and identical recommendation output.
- Priority Sorting: Matched recommendations are sorted deterministically by descending `priority` (integer 1–100).
- No LLMs or probabilistic generators are used in Phases 4–6 (LLM explanations are strictly reserved for Phase 9).

## 2. API Security & Trust Boundary
- **Fail-Closed Authentication:** Invalid Bearer tokens immediately terminate with `401 Unauthorized`.
- **Server-Side Truth:** Authenticated evaluations ignore client-supplied `aqi` or `pm2_5` overrides. Environmental values are fetched by the server from verified coordinates.
- **Database Persistence:** Valid evaluations are written to `public.recommendation_evaluations` under Postgres RLS.
