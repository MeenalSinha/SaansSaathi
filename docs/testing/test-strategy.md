# Test strategy

| Layer | Tool | Scope |
|---|---|---|
| Backend unit | pytest | config validation, JWT verification (locally generated EC keys, claim/signature/alg-confusion cases), schemas, limits, completion, logging |
| Backend integration | pytest + respx + httpx ASGI | health, auth rejection on every protected route, geocoding (empty, ambiguous, dedupe, timeout, 429, malformed, rate limit), household API incl. atomic RPC usage, safe error mapping |
| Backend security | pytest | identity only from token, no identity fields in bodies, service-role key never sent on user requests, cross-household denial, account-deletion safety |
| Database | vitest + PGlite | migrations, constraints, RLS, RPC authorisation, atomic rollback, idempotency, cascades |
| Frontend unit/component | vitest + Testing Library | env validation, i18n key coverage, API client error kinds, form validation and mapping, UI primitives, login form, location picker (debounce, disambiguation, confirmation, manual, device permission), onboarding wizard, middleware route protection, status states |
| End-to-end | Playwright | public specs (overflow at 360 px, redirects, keyboard, skip link); gated full journey (`E2E_AUTH=1`) |
| Static | ruff, mypy strict, ESLint, tsc strict, Prettier, `audit_repo.py`, npm audit, pip-audit, gitleaks (CI) |

## Honesty rules
- Mocks (respx, generated keys, fetch stubs, PGlite auth stub) exist only under test paths and are never fallbacks.
- Tests with doubles prove application logic, **not** that live Supabase or Open-Meteo integrations work. Those are listed as unverified in the audit report until run against real services.
