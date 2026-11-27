# Environment variables

Examples with no secrets: `backend/.env.example`, `frontend/.env.example`. Never commit `.env*` files (git-ignored).

## Frontend (public; visible to the browser)
| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_NAME` | yes | Display/config sanity value |
| `NEXT_PUBLIC_API_BASE_URL` | yes | Backend base, e.g. `https://api.example/api/v1` |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase **anon** key (public by design; protected by RLS) |
| `NEXT_PUBLIC_SITE_URL` | no | Public origin for e-mail links; defaults to `window.location.origin` |

Next.js inlines `NEXT_PUBLIC_*` at **build time**; rebuild after changing them.

## Backend
| Variable | Required | Default | Purpose |
|---|---|---|---|
| `APP_ENV` | no | `development` | `development/test/staging/production`; staging and production enforce the required set below |
| `APP_HOST`, `APP_PORT` | no | `127.0.0.1`, `8000` | Bind address (used by tooling) |
| `APP_LOG_LEVEL` | no | `INFO` | Log level |
| `CORS_ALLOWED_ORIGINS` | prod | empty | Comma-separated origins; `*` rejected outside development |
| `SUPABASE_URL` | prod | | Project URL |
| `SUPABASE_ANON_KEY` | prod | | Sent as `apikey` with the user's JWT |
| `SUPABASE_JWT_JWKS_URL` | prod | | JWKS endpoint for signature verification |
| `SUPABASE_JWT_ISSUER` | no | `<SUPABASE_URL>/auth/v1` | Expected `iss` |
| `SUPABASE_JWT_AUDIENCE` | no | `authenticated` | Expected `aud` |
| `SUPABASE_JWT_ALGORITHMS` | no | `ES256,RS256` | Asymmetric only |
| `SUPABASE_SERVICE_ROLE_KEY` | no | unset | Server-only. Enables `POST /account/delete`. Never used for ordinary requests |
| `DEFAULT_TIMEZONE`, `DEFAULT_CURRENCY`, `DEFAULT_LANGUAGE`, `SUPPORTED_LANGUAGES` | no | `Asia/Kolkata`, `INR`, `en`, `en,hi` | Household defaults |
| `MAX_HOUSEHOLD_SIZE`, `MAX_MONTHLY_BUDGET_INR`, `MAX_COMMUTE_DISTANCE_KM`, `MAX_TRIPS_PER_WEEK` | no | 20, 1000000, 500, 100 | Validation limits (also served to the UI) |
| `LOCATION_COORDINATE_DECIMALS` | no | `2` | Rounding applied before storage (about 1.1 km) |
| `OPEN_METEO_GEOCODING_BASE_URL` | no | provider default | Geocoding endpoint |
| `GEOCODING_COUNTRY_CODE`, `GEOCODING_RESULT_LIMIT`, `GEOCODING_MIN_QUERY_LENGTH`, `GEOCODING_LANGUAGE`, `GEOCODING_RATE_LIMIT_PER_MINUTE` | no | `IN`, 10, 2, `en`, 30 | Search behaviour |
| `PROVIDER_TIMEOUT_SECONDS`, `PROVIDER_MAX_RETRIES` | no | 8, 1 | Outbound HTTP behaviour |
| `JWKS_CACHE_TTL_SECONDS` | no | 600 | Key cache |

## Reserved for later phases (read but unused)
`DATA_GOV_IN_API_KEY`, `DATA_GOV_IN_RESOURCE_ID`, `OPEN_METEO_BASE_URL`, `OPEN_METEO_WEATHER_BASE_URL`, `OPEN_METEO_ATTRIBUTION_TEXT`, `GOOGLE_GENAI_API_KEY`, `GEMINI_MODEL_ID`. No credentials are invented; leave blank.

## Account deletion setup
Set `SUPABASE_SERVICE_ROLE_KEY` on the backend only (never in the frontend or CI logs). Without it the endpoint returns 503 `not_configured` and the UI explains that deletion is not enabled. Households with other members block deletion (409); sole-owned households are removed first.
