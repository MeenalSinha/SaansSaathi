# SaansSaathi — Render Free Tier Deployment Guide

This guide provides end-to-end instructions for deploying both the **FastAPI Backend** and the **Next.js Frontend** of SaansSaathi to [Render](https://render.com) under the **Free Tier ($0/month)**.

---

## 1. Architectural Overview on Render

```
                                      +------------------------------------+
                                      |         End Users / Browser        |
                                      +------------------------------------+
                                             |                      |
                    (Next.js Web UI)         |                      |  (REST API Calls / SSR)
                                             v                      v
                +---------------------------------+    +---------------------------------+
                |        saansaathi-frontend      |    |        saansaathi-backend       |
                |  Render Web Service (Node 20)   |--->|  Render Web Service (Python 3)  |
                |  Root: frontend/                |    |  Root: backend/                 |
                |  Plan: Free (512 MB RAM)        |    |  Plan: Free (512 MB RAM)        |
                +---------------------------------+    +---------------------------------+
                                                                |
                                             +------------------+------------------+
                                             |                                     |
                                             v                                     v
                                +-------------------------+           +-------------------------+
                                |      Supabase Cloud     |           |    Google Gemini Flash  |
                                |  PostgreSQL, Auth, RLS  |           |     Air Decision AI     |
                                +-------------------------+           +-------------------------+
```

| Service | Render Service Type | Runtime | Root Directory | Build Command | Start Command | Health Check Path |
|---|---|---|---|---|---|---|
| **Backend** | Web Service | `Python` | `backend` | `pip install --upgrade pip && pip install -r requirements.txt` | `uvicorn app.main:build_app --factory --host 0.0.0.0 --port $PORT --workers 1` | `/api/v1/health/live` |
| **Frontend** | Web Service | `Node` | `frontend` | `npm ci && npm run build` | `npx next start -p $PORT` | `/status` |

---

## 2. Prerequisites

1. **GitHub Repository:** Access to [`MeenalSinha/SaansSaathi`](https://github.com/MeenalSinha/SaansSaathi).
2. **Render Account:** Sign up at [render.com](https://render.com) using your GitHub account.
3. **Supabase Project Credentials:**
   - `SUPABASE_URL`: (e.g., `https://[PROJECT-REF].supabase.co`)
   - `SUPABASE_ANON_KEY`: Client anon key from Project Settings > API
   - `SUPABASE_JWT_ISSUER`: `https://[PROJECT-REF].supabase.co/auth/v1`
   - `SUPABASE_JWT_JWKS_URL`: `https://[PROJECT-REF].supabase.co/auth/v1/.well-known/jwks.json`
   - `SUPABASE_SERVICE_ROLE_KEY`: (Optional, used strictly for user account deletion requests)
4. **Google Gemini API Key:** (Optional, for Phase 9 GenAI Advisor) from Google AI Studio.

---

## 3. Deployment Method A: One-Click Render Blueprint (Recommended)

The repository includes a ready-to-use [`render.yaml`](../../render.yaml) specification file that automatically defines both services, their runtime environments, health checks, and environment configurations.

### Steps:
1. Log in to [Render Dashboard](https://dashboard.render.com).
2. Click **New +** in the top navigation and select **Blueprint**.
3. Connect your GitHub account and choose the **`MeenalSinha/SaansSaathi`** repository.
4. Render will parse `render.yaml` and display the **Blueprint Instance**:
   - `saansaathi-backend` (Web Service, Python, Free)
   - `saansaathi-frontend` (Web Service, Node, Free)
5. Enter the prompted secret environment variables:
   - **`SUPABASE_URL`**
   - **`SUPABASE_ANON_KEY`**
   - **`SUPABASE_JWT_ISSUER`**
   - **`SUPABASE_JWT_JWKS_URL`**
   - **`NEXT_PUBLIC_SUPABASE_URL`** (same as `SUPABASE_URL`)
   - **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** (same as `SUPABASE_ANON_KEY`)
   - **`NEXT_PUBLIC_API_BASE_URL`**: Set to `https://saansaathi-backend.onrender.com/api/v1` *(replace with your backend's assigned name if modified)*.
6. Click **Apply**.
7. Render will automatically build and deploy both services in parallel.

---

## 4. Deployment Method B: Manual Service Setup via Render Dashboard

If you prefer configuring services individually through the web UI, follow these steps:

### Part 1: Deploy Backend (`saansaathi-backend`)

1. In Render Dashboard, click **New +** > **Web Service**.
2. Select your repository: **`MeenalSinha/SaansSaathi`**.
3. Configure the service settings:
   - **Name:** `saansaathi-backend`
   - **Region:** `Singapore` *(closest to India / Delhi NCR)* or your preferred region.
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install --upgrade pip && pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:build_app --factory --host 0.0.0.0 --port $PORT --workers 1`
   - **Instance Type:** `Free`
4. Expand **Advanced** and set:
   - **Health Check Path:** `/api/v1/health/live`
5. Add the **Environment Variables**:

| Key | Value | Purpose |
|---|---|---|
| `APP_ENV` | `production` | Enables production mode and security guards |
| `APP_LOG_LEVEL` | `INFO` | Standard production logging |
| `DEFAULT_TIMEZONE` | `Asia/Kolkata` | Standard Indian IST timezone for diurnal inversion calculations |
| `LOCATION_COORDINATE_DECIMALS` | `2` | 2 decimal places (approx. 1.1 km coarse blur for DPDP privacy) |
| `CORS_ALLOWED_ORIGINS` | `*` | Allows browser requests from your frontend domain |
| `SUPABASE_URL` | `https://[PROJECT-REF].supabase.co` | Supabase Postgres REST endpoint |
| `SUPABASE_ANON_KEY` | `eyJ...` | Supabase client key |
| `SUPABASE_JWT_ISSUER` | `https://[PROJECT-REF].supabase.co/auth/v1` | Supabase auth issuer |
| `SUPABASE_JWT_JWKS_URL` | `https://[PROJECT-REF].supabase.co/auth/v1/.well-known/jwks.json` | Public JWKS URL for cryptographic JWT validation |
| `SUPABASE_JWT_AUDIENCE` | `authenticated` | Expected JWT audience |
| `SUPABASE_JWT_ALGORITHMS` | `ES256,RS256` | Supported signing algorithms |
| `GOOGLE_GENAI_API_KEY` | *(Optional)* | Gemini 2.0 Flash API key |
| `DATA_GOV_IN_API_KEY` | *(Optional)* | CPCB data.gov.in gateway key |

6. Click **Create Web Service**.
7. Wait for the build to finish. Once deployed, note down your backend URL (e.g. `https://saansaathi-backend.onrender.com`).

---

### Part 2: Deploy Frontend (`saansaathi-frontend`)

1. In Render Dashboard, click **New +** > **Web Service**.
2. Select your repository: **`MeenalSinha/SaansSaathi`**.
3. Configure the service settings:
   - **Name:** `saansaathi-frontend`
   - **Region:** `Singapore` *(matching the backend)*.
   - **Branch:** `main`
   - **Root Directory:** `frontend`
   - **Runtime:** `Node`
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npx next start -p $PORT`
   - **Instance Type:** `Free`
4. Expand **Advanced** and set:
   - **Health Check Path:** `/status`
5. Add the **Environment Variables**:

| Key | Value | Purpose |
|---|---|---|
| `NODE_ENV` | `production` | Production Next.js build |
| `NEXT_PUBLIC_APP_NAME` | `SaansSaathi` | Application brand name |
| `NEXT_PUBLIC_API_BASE_URL` | `https://saansaathi-backend.onrender.com/api/v1` | Points frontend client to live Render backend API |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://[PROJECT-REF].supabase.co` | Supabase HTTPS URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJ...` | Supabase anonymous public key |
| `NEXT_PUBLIC_SITE_URL` | `https://saansaathi-frontend.onrender.com` | Canonical web URL |

6. Click **Create Web Service**.
7. Wait for the build to complete (`npm run build` generates all static routes in ~25s).
8. Open your live frontend URL!

---

## 5. Verification & Health Checks

Once deployed, verify your live services:

1. **Backend Health & Dependency Check:**
   ```bash
   curl -s https://saansaathi-backend.onrender.com/api/v1/health/ready
   # Expected response:
   # {"status":"ok","environment":"production"}
   ```

2. **Interactive API Documentation:**
   Open in your browser:
   `https://saansaathi-backend.onrender.com/api/v1/docs`

3. **Frontend System Status Page:**
   Open in your browser:
   `https://saansaathi-frontend.onrender.com/status`
   Verify that all green checkmarks appear for Backend Availability, Database, and Authentication Keys.

4. **Live User Journey Test:**
   - Navigate to `/signup` on your live frontend.
   - Register a test account.
   - Verify that your household profile and Delhi NCR air intelligence load instantly.

---

## 6. Render Free Tier Nuances & Optimization Tips

### 1. Inactivity Spindown (Cold Starts)
- **Behavior:** Render Free Tier web services spin down after **15 minutes of inactivity**.
- **Impact:** The very first request after sleeping will take **30 to 50 seconds** to wake up the service.
- **Optimization:**
  - Fast startup: Uvicorn and Next.js start in under 5 seconds once the container spins up.
  - Keep-Alive Pinger: During hackathon evaluations or presentations, you can set up a free monitor on [UptimeRobot](https://uptimerobot.com) or [cron-job.org](https://cron-job.org) that pings `https://saansaathi-backend.onrender.com/api/v1/health/live` every 10 minutes to prevent spindown.

### 2. Memory Footprint Management (512 MB RAM)
- Render Free Tier instances have **512 MB of RAM**.
- The backend start command is pinned to **`--workers 1`**:
  ```bash
  uvicorn app.main:build_app --factory --host 0.0.0.0 --port $PORT --workers 1
  ```
  A single Uvicorn worker runs the asynchronous FastAPI event loop and uses ~85 MB of RAM, leaving plenty of headroom.
- The Next.js frontend runs with standard standalone production chunking, consuming ~110 MB of RAM during runtime.

### 3. Outbound Internet & Open-Meteo Integration
- Render Free tier includes full outbound internet connectivity, allowing real-time retrieval from Open-Meteo CAMS Global atmospheric models and data.gov.in CPCB station observations without proxy restrictions.
