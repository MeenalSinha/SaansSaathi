# Phase 3 report: authentication, onboarding, households

Result: **PASS WITH WARNINGS**. Application logic and database rules verified; live Supabase and live geocoding not verified.

## Delivered
Signup, login, logout, password recovery, SSR session handling and route protection; backend JWT verification; geocoding search with debounce, cancellation, disambiguation, explicit confirmation, device-location opt-in with immediate rounding, and manual fallback; 7-step onboarding wizard with idempotent atomic save; profile view/edit with dirty-state guard; household deletion (owner, typed confirmation); account deletion (server-side, optional); dashboard bound to real data with truthful empty states; migrations with RLS.

## Criteria
| Criterion | Evidence |
|---|---|
| Users register/login/logout/recover | forms + login tests; Supabase calls mocked in tests |
| JWT verified independently | 8 token-failure cases, alg-confusion, JWKS outage -> 503 |
| Identity from token only | security tests reject identity fields; `/me` ignores spoofed headers |
| Protected routes | 14 middleware tests; live redirects observed |
| Real geocoding, no static lists | adapter calls the configured provider; tests use provider-shaped fixtures; **live call not verified** |
| Location confirmed before saving; precision explicit | picker tests; server rounds coordinates regardless of client |
| Atomic household creation | RPC; DB test proves full rollback; idempotent on `client_request_id` |
| RLS and negative tests | 20+ RLS cases on PGlite |
| Profile edit / location removal / deletion | API + editor; backend tests |
| No children's names or medical data | schemas `extra=forbid`, JSON shape constraint, counts only |

## Warnings and follow-ups
1. Supabase Auth, PostgREST and Open-Meteo were not exercised live. First action after configuring a project: run the full-journey Playwright spec and hit `/health/ready`.
2. Account deletion needs `SUPABASE_SERVICE_ROLE_KEY` on the backend and only deletes sole-owned households; ownership transfer is not implemented.
3. Geocoding terms/attribution must be rechecked before production (attribution text is shown in the UI).
4. Rate limiting is in-process (single instance).
5. Membership management (inviting adult members) is out of scope; the `adult_member` role and policies are in place and tested.
