# Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Red "Configuration required" banner | A `NEXT_PUBLIC_*` variable is missing or not a valid URL. Fix `.env.local` and restart/rebuild. |
| `/status` shows "Backend unavailable" | API not running, wrong `NEXT_PUBLIC_API_BASE_URL`, or CORS. Check the browser console and `CORS_ALLOWED_ORIGINS` includes the exact frontend origin. |
| `/health/ready` returns 503 with `not_configured` | `SUPABASE_*` not set. Expected in development without Supabase. |
| `/health/ready` database `unavailable` | Migrations not applied (`readiness_probe` missing) or wrong anon key. Apply `supabase/migrations`. |
| 401 on every API call after login | Backend `SUPABASE_JWT_ISSUER`/audience mismatch, or the project still signs with a legacy shared secret (HS256). Enable JWT signing keys and use the JWKS URL. |
| 503 `Authentication keys are temporarily unavailable` | JWKS URL unreachable from the backend. |
| Confirmation link returns to `/login?error=callback` | Redirect URL not in the Supabase allow-list, or link already used. |
| Location search "unavailable" | Provider unreachable or rate limited; use manual entry. Check outbound network from the backend. |
| Account deletion says "not enabled" | `SUPABASE_SERVICE_ROLE_KEY` not configured on the backend. |
| `npm run gen:api` fails | Backend virtualenv missing; set `BACKEND_PYTHON` or run the backend install first. |
| Type errors after backend schema change | Run `make gen-api`. |
