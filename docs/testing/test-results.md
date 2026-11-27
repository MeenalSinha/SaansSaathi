# Test results

Executed in the build environment immediately before packaging.

```text
ruff check: All checks passed!
ruff format: 53 files already formatted
mypy: Success: no issues found in 39 source files
pytest: 111 passed in 2.03s
pytest unit: 43 passed in 0.28s
pytest integration: 60 passed in 1.54s
pytest security: 8 passed in 0.23s
eslint: 
prettier: All matched files use Prettier code style!
tsc: 
vitest:       Tests  89 passed (89)
db-tests:       Tests  32 passed (32)
audit: scanned 183 files; 0 finding(s)
```

## Not executed in the build environment
- **Playwright**: browsers cannot be downloaded in the sandbox. Specs are written and type-checked; run them in CI or locally.
- **Full signup-to-persistence journey**: needs a live Supabase project (and outbound access to the geocoding provider).
- **Live Supabase Auth, PostgREST and Open-Meteo calls**: no credentials or egress. Logic is covered with doubles and a real Postgres engine (PGlite).
- **Automated accessibility scan (axe)** and real-device mobile checks.

## Live smoke test (production build + real backend, no Supabase)
- Backend: `/health/live` 200 `ok`; `/health/ready` 503 reporting `jwks` and `database` as `not_configured`; `/me` 401; `/docs` 200.
- Frontend (built with placeholder public values): `/`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/status` return 200; `/overview`, `/household`, `/settings`, `/onboarding` return 307 to `/login?next=...`; unknown path 404. The landing HTML contains no service-role reference.
