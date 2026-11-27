# Installation

Requirements: Python 3.12+, Node.js 20.11+ (22 recommended), npm 10+, a Supabase project (free tier is enough).

## 1. Supabase project
1. Create a project. In **Authentication > Sign In / Providers** keep Email enabled; decide whether e-mail confirmation is required.
2. **Authentication > URL Configuration**: set Site URL to your frontend origin and add `<origin>/auth/callback` to the redirect allow-list.
3. **Project Settings > JWT Keys**: use asymmetric signing keys so `/auth/v1/.well-known/jwks.json` exposes public keys.
4. Apply the migrations: `supabase link --project-ref <ref> && supabase db push`, or paste each file from `supabase/migrations/` in order into the SQL editor.
5. Collect: project URL, anon key (public). The service-role key is optional and only needed for account deletion.

## 2. Backend
```bash
cd backend
python3 -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env        # fill SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_JWT_JWKS_URL, CORS_ALLOWED_ORIGINS
uvicorn app.main:build_app --factory --reload
```
Check: `curl localhost:8000/api/v1/health/live` and `.../health/ready` (200 only when JWKS and the database probe succeed).

## 3. Frontend
```bash
cd frontend
npm ci
cp .env.example .env.local   # fill NEXT_PUBLIC_API_BASE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run dev
```
If a required variable is missing, the app shows a "Configuration required" banner naming the variable and protected routes redirect to login. Nothing is substituted.

## 4. Database tests
```bash
cd db-tests && npm ci && npm test
```
