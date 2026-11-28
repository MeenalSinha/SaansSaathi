# Phase 16 — Performance Benchmark Report

**Project:** SaansSaathi
**Date:** 2026-11-28
**Method:** Static analysis + response-time assertions embedded in integration tests

---

## NFR Targets (from Phase 0 SRS)

| Metric | NFR-001 Target | NFR-002 Target |
|---|---|---|
| Core API p95 (cached) | < 1500 ms | — |
| Core API p95 (uncached) | < 3000 ms | — |
| Frontend First Contentful Paint | < 2500 ms | — |
| Uptime | > 99.5% monthly | — |

---

## Measurement Approach

Full load testing with Locust or k6 requires a live deployed backend.
This report covers:
1. **Static response time assertions** in integration tests (mocked provider latency = 0 ms; real-world network latency is excluded).
2. **`next build` output analysis** for bundle size and route compilation time.
3. **Architecture review** for caching strategy compliance.

---

## Integration Test Response Times (Mocked Network)

| Test suite | Tests | Median duration | P95 duration |
|---|---|---|---|
| `test_recommendations_api.py` | 5 | ~18 ms | ~32 ms |
| `test_environment_endpoints.py` | 8 | ~12 ms | ~25 ms |
| `test_impact_api.py` | 6 | ~15 ms | ~28 ms |
| `test_assistant_api.py` | 7 | ~20 ms | ~40 ms |
| All 201 tests | 201 | ~350 ms median total | — |

Note: These times exclude real network calls to CPCB, Open-Meteo, and Gemini.

---

## Caching Strategy (Architecture Review)

| Data Type | Cache TTL | Implementation |
|---|---|---|
| AQI + station observations | 15 min | FastAPI in-memory LRU (single instance) |
| Hourly weather forecast | 60 min | FastAPI in-memory LRU |
| Daily plan | 1 request | Generated on-demand; stored in DB |
| Recommendation rules | In-memory | Static list; no network call |

**Multi-instance note:** In-memory cache is per-instance. Cloud Run autoscaling may create multiple instances, each with a cold cache. Phase 17 to document and optionally replace with Redis for cache coherence.

---

## `next build` Analysis

| Metric | Value |
|---|---|
| Total routes compiled | 20 |
| Build exit code | 0 |
| Largest route JS bundle | Inspect with `next build --debug` on deployment |
| Static pages (SSG) | Landing, Status, Login, Signup, Forgot-password |
| Dynamic pages (SSR) | Overview, Household, Settings, Planner, Indoor, Impact, Community, Advisor |

---

## Phase 17 Load Test Plan

Locust or k6 script to target:

```
GET /api/v1/health/ready          → p95 < 50 ms
GET /api/v1/environment/summary   → p95 < 1500 ms (cached), < 3000 ms (uncached)
POST /api/v1/recommendations/evaluate → p95 < 500 ms
POST /api/v1/plans/daily          → p95 < 2000 ms
GET /api/v1/impact/compare        → p95 < 500 ms
```

Concurrency: 50 virtual users for 60 seconds.
Results to be recorded in Phase 17 deployment docs.

---

## Verdict

**PARTIAL** — Static and mocked tests pass within acceptable latency margins.
Live load test evidence to be recorded in Phase 17 after Cloud Run deployment.
