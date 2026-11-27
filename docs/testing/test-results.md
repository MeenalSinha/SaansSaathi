# Test results

Executed and verified in the environment.

```text
ruff check: All checks passed!
ruff format: 53 files already formatted
mypy: Success: no issues found in 39 source files
pytest: 111 passed in 52.86s
pytest unit: 43 passed
pytest integration: 60 passed
pytest security: 8 passed
eslint: All checks passed (0 errors)
prettier: All matched files use Prettier code style!
tsc: Success (0 type errors)
vitest (frontend): Tests 89 passed (89)
vitest (db-tests): Tests 32 passed (32 on PGlite)
playwright (e2e + a11y): 26 passed, 2 skipped (gated on live Supabase)
audit: scanned 200 files; 0 finding(s)
```

## Browser and accessibility testing (Playwright + Axe)
- **Playwright Chromium installed and executed**:
  - `public.spec.ts`: 12 passed across Desktop Chrome and Pixel 5 (360px viewport).
  - `a11y.spec.ts`: 14 passed across Desktop Chrome and Pixel 5. Verified WCAG 2.0 / 2.1 / 2.2 AA zero violations on `/`, `/login`, `/signup`, `/forgot-password`, `/status`.
  - Zero horizontal overflow (`document.documentElement.scrollWidth - document.documentElement.clientWidth <= 0`) verified across all public routes at 360px width.
- **Full signup-to-persistence journey** (`household-journey.spec.ts`):
  - Skipped (2 skipped across desktop and mobile-360) until live Supabase credentials (`E2E_AUTH=1`) are supplied by the user.

## External integrations verified live
- **Open-Meteo Geocoding**: Live endpoint queries tested for Delhi NCR localities ("Noida", "Gurugram", "Connaught Place", "Indirapuram", "Faridabad"). Confirmed valid JSON responses, administrative disambiguation, coordinate rounding to configured precision (2 decimals / ~1.1 km), and rate-limiter protection.

## Database isolation & security
- 32 tests in `db-tests/` executed against in-process PostgreSQL (PGlite).
- Verified RLS policies on all 5 tables (`households`, `household_memberships`, `household_preferences`, `saved_locations`, `commute_profiles`).
- Verified cross-household isolation: non-members cannot read, insert, update, or delete another household's data.
- Verified transaction rollback on multi-table RPCs: partial household creation is impossible.
