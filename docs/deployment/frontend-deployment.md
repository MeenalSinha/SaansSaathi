# Production Frontend Deployment Guide (Vercel)

**Project:** SaansSaathi
**Service:** Next.js 15 Web Application
**Target Platform:** Vercel (Edge Network)
**Node Version:** 22.x (LTS)

---

## 1. Architecture & Build Configuration

SaansSaathi frontend is built with Next.js 15 App Router using React 19 and TypeScript strict mode. It is pre-rendered at the edge with SSR support for authenticated sessions.

- **Vercel Framework Preset:** Next.js
- **Build Command:** `npm run build`
- **Output Directory:** `.next`
- **Install Command:** `npm ci`
- **Root Directory:** `frontend/`

---

## 2. Required Production Environment Variables

Configure these in the Vercel Project Settings under **Environment Variables** (Target: Production & Preview):

| Variable Name | Required | Description | Example / Production Value |
|---|---|---|---|
| `NEXT_PUBLIC_APP_NAME` | Yes | Display brand name | `SaansSaathi` |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Backend Cloud Run API URL | `https://api.saansaathi.in/api/v1` |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project HTTPS URL | `https://[PROJECT-REF].supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase client anon public key | `eyJhbGciOi...` |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical production web domain | `https://saansaathi.in` |

> **Security Note:** Never inject `SUPABASE_SERVICE_ROLE_KEY` or any private backend secrets into the frontend environment. Only `NEXT_PUBLIC_*` variables are exposed to client bundles.

---

## 3. Security Headers (`vercel.json`)

All responses from Vercel include the following HTTP security headers configured in `frontend/vercel.json`:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`

---

## 4. Deployment Steps

### Option A: Automatic Git Integration (Recommended)
1. Link GitHub repository `MeenalSinha/SaansSaathi` to Vercel.
2. Set Root Directory to `frontend`.
3. Configure the 5 required environment variables listed above.
4. Push to `main` branch; Vercel automatically deploys production builds.

### Option B: Vercel CLI
```bash
cd frontend
npm install -g vercel
vercel login
vercel link
vercel env pull .env.production.local
vercel --prod
```

---

## 5. Post-Deployment Verification

1. **Root URL:** `https://saansaathi.in/` renders landing page with 0 console errors.
2. **Status Page:** `https://saansaathi.in/status` reports backend connectivity.
3. **Locale Toggle:** Switching English `[EN]` / Hindi `[हिन्दी]` renders correctly without page reloads.
4. **Auth Flow:** Sign up with a test email, verify redirect to `/onboarding`.
5. **No Horizontal Overflow:** Mobile layout verified clean at 360px viewport width.
