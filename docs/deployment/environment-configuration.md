# Environment Configuration & Provider Licensing

**Project:** SaansSaathi
**Scope:** Complete Environment Matrix, Secrets Register & Third-Party Provider Licensing

---

## 1. Complete Environment Variable Matrix

| Variable | Scope | Required | Production Value / Pattern | Sensitive |
|---|---|---|---|---|
| `APP_ENV` | Backend | Yes | `production` | No |
| `PORT` | Backend | Yes | `8000` | No |
| `CORS_ALLOWED_ORIGINS` | Backend | Yes | `["https://saansaathi.in"]` | No |
| `SUPABASE_URL` | Backend | Yes | `https://[REF].supabase.co` | No |
| `SUPABASE_ANON_KEY` | Backend | Yes | `eyJ...` (anon key) | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend | Yes | `eyJ...` (service role) | **YES (Secret)** |
| `SUPABASE_JWT_JWKS_URL` | Backend | Yes | `https://[REF].supabase.co/auth/v1/.well-known/jwks.json` | No |
| `GOOGLE_GENAI_API_KEY` | Backend | Yes | `AIzaSy...` | **YES (Secret)** |
| `GEMINI_MODEL_ID` | Backend | Yes | `gemini-2.0-flash` | No |
| `CPCB_API_KEY` | Backend | Optional | API key for data.gov.in | **YES (Secret)** |
| `LOCATION_COORDINATE_DECIMALS` | Backend | Yes | `2` (~1.1 km privacy blur) | No |
| `PROVIDER_TIMEOUT_SECONDS` | Backend | Yes | `8.0` | No |
| `PROVIDER_MAX_RETRIES` | Backend | Yes | `2` | No |
| `NEXT_PUBLIC_APP_NAME` | Frontend | Yes | `SaansSaathi` | No |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend | Yes | `https://api.saansaathi.in/api/v1` | No |
| `NEXT_PUBLIC_SUPABASE_URL` | Frontend | Yes | `https://[REF].supabase.co` | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Frontend | Yes | `eyJ...` (anon key) | No |
| `NEXT_PUBLIC_SITE_URL` | Frontend | Yes | `https://saansaathi.in` | No |

---

## 2. Third-Party Provider Verification & Terms of Use

### A. Central Pollution Control Board (CPCB) / National Air Quality Index (NAQI)
- **Source:** CPCB via Open Government Data (OGD) Platform India (`data.gov.in`).
- **Licensing:** National Data Sharing and Accessibility Policy (NDSAP) — Government of India.
- **Attribution Requirement:** "Air quality data sourced from Central Pollution Control Board (CPCB), Ministry of Environment, Forest and Climate Change, Government of India." Displayed in all UI metric cards and API payloads.
- **Usage Constraints:** Non-commercial public safety and community health dissemination permitted under fair use.

### B. Open-Meteo Weather API
- **Source:** Open-Meteo GmbH.
- **Licensing:** Non-commercial open access with mandatory attribution.
- **Attribution Requirement:** "Weather and atmospheric forecast data provided by Open-Meteo.com under CC BY 4.0."
- **Commercial Notice:** For commercial deployment exceeding 10,000 requests/day, an Open-Meteo commercial API key subscription is required. Current hackathon and MVP non-commercial usage operates within standard rate limits.

### C. Google Gemini API
- **Model:** `gemini-2.0-flash`
- **Terms:** Google Cloud Generative AI terms of service.
- **Safety Filtering:** Grounded with real tool executions; no patient medical diagnosis; standard medical disclaimer enforced in every response payload.
