# Production Backend Deployment Guide (Google Cloud Run)

**Project:** SaansSaathi
**Service:** FastAPI Backend API (`saansaathi-backend`)
**Target Platform:** Google Cloud Run (Managed)
**Region:** `asia-south1` (Mumbai, India — minimizing latency to Delhi NCR)
**Container Registry:** Google Artifact Registry

---

## 1. Architecture & Sizing

The SaansSaathi backend is a modular FastAPI monolith containerized using a multi-stage Docker build with unprivileged non-root execution (`saans:saans` UID 10001).

- **CPU:** 1 vCPU
- **Memory:** 512 MiB
- **Concurrency:** 80 requests per instance
- **Min Instances:** 0 (scale to zero during idle hours to minimize cost)
- **Max Instances:** 10 (auto-scaling limit to protect upstream quotas)
- **Request Timeout:** 60 seconds
- **Port:** 8000

---

## 2. Secret Management (Google Secret Manager)

All production credentials are stored in Google Secret Manager and mounted as environment variables in Cloud Run:

| Secret Name in Secret Manager | Injected Env Var | Purpose |
|---|---|---|
| `saansaathi-supabase-url` | `SUPABASE_URL` | Supabase Postgres REST endpoint |
| `saansaathi-supabase-anon-key` | `SUPABASE_ANON_KEY` | Client anon key |
| `saansaathi-supabase-service-role-key` | `SUPABASE_SERVICE_ROLE_KEY` | Admin role for account deletion only |
| `saansaathi-supabase-jwt-jwks-url` | `SUPABASE_JWT_JWKS_URL` | Supabase JWKS public keys for JWT verification |
| `saansaathi-gemini-api-key` | `GOOGLE_GENAI_API_KEY` | Gemini 2.0 Flash API key |
| `saansaathi-cpcb-api-key` | `CPCB_API_KEY` | data.gov.in / CPCB API gateway key |

### Non-Secret Environment Variables
- `APP_ENV=production`
- `CORS_ALLOWED_ORIGINS=["https://saansaathi.in","https://www.saansaathi.in"]`
- `LOCATION_COORDINATE_DECIMALS=2` (approx 1.1 km privacy blur)
- `PROVIDER_TIMEOUT_SECONDS=8.0`
- `PROVIDER_MAX_RETRIES=2`

---

## 3. Automated Build & Deployment via Cloud Build

The pipeline is defined in `cloudbuild.yaml`:
```bash
# Submit manual deployment build:
gcloud builds submit --config=cloudbuild.yaml .
```

### Direct CLI Deployment Alternative:
```bash
gcloud run deploy saansaathi-backend \
  --image=asia-south1-docker.pkg.dev/$PROJECT_ID/saansaathi/backend:latest \
  --region=asia-south1 \
  --platform=managed \
  --allow-unauthenticated \
  --port=8000 \
  --min-instances=0 \
  --max-instances=10 \
  --memory=512Mi \
  --cpu=1 \
  --timeout=60s \
  --set-env-vars=APP_ENV=production,LOCATION_COORDINATE_DECIMALS=2 \
  --set-secrets=SUPABASE_URL=saansaathi-supabase-url:latest,SUPABASE_ANON_KEY=saansaathi-supabase-anon-key:latest,SUPABASE_SERVICE_ROLE_KEY=saansaathi-supabase-service-role-key:latest,SUPABASE_JWT_JWKS_URL=saansaathi-supabase-jwt-jwks-url:latest,GOOGLE_GENAI_API_KEY=saansaathi-gemini-api-key:latest,CPCB_API_KEY=saansaathi-cpcb-api-key:latest
```

---

## 4. Health Checks & Probes

The container exposes two standardized probes:
- **Liveness / Readiness Probe:** `GET /api/v1/health/ready`
  - Validates internal configuration and Supabase DB ping via RPC `readiness_probe`.
  - Returns HTTP 200 when ready, HTTP 503 when degraded.
- **Service Status:** `GET /api/v1/status`
  - Returns operational metadata, API version, and upstream status.

---

## 5. Verification Checklist

```bash
# Verify deployed service URL
BACKEND_URL=$(gcloud run services describe saansaathi-backend --region=asia-south1 --format='value(status.url)')

# Probe health
curl -f "$BACKEND_URL/api/v1/health/ready"

# Verify OpenAPI docs
curl -I "$BACKEND_URL/api/v1/docs"
```
