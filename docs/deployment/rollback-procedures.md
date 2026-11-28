# Production Rollback Procedures

**Project:** SaansSaathi
**Scope:** Immediate Remediation, Rollback Runbooks for Frontend, Backend, and Database

---

## 1. Frontend Rollback Runbook (Vercel)

Vercel provides instant atomic rollback with zero downtime.

### Immediate Action (Time to recovery: < 30 seconds):
1. Navigate to the **Vercel Dashboard** -> Project `saansaathi-frontend` -> **Deployments**.
2. Identify the last known healthy deployment commit hash.
3. Click the three dots `...` next to the deployment -> Select **Instant Rollback**.
4. Confirm rollback; traffic shifts instantly at the DNS/Edge edge router level.

### CLI Rollback:
```bash
# List recent deployments
vercel ls --prod

# Point production alias to previous deployment URL
vercel alias set [PREVIOUS_DEPLOYMENT_URL].vercel.app saansaathi.in
```

---

## 2. Backend Rollback Runbook (Google Cloud Run)

Cloud Run maintains a complete revision history for every service deployment.

### Immediate Action (Time to recovery: < 60 seconds):
1. Identify the previous healthy revision:
   ```bash
   gcloud run revisions list --service=saansaathi-backend --region=asia-south1
   ```
2. Direct 100% of production traffic to the healthy revision:
   ```bash
   gcloud run services update-traffic saansaathi-backend \
     --region=asia-south1 \
     --to-revisions=[PREVIOUS_HEALTHY_REVISION_NAME]=100
   ```

---

## 3. Database Schema Rollback Runbook (Supabase Postgres)

Since schema migrations are irreversible if tables are dropped with data, the rollback policy follows **Expand and Contract**:
- Never drop columns in hot migrations.
- If a migration fails during application:
  1. Inspect `supabase/migrations/` to identify the failing statement.
  2. Apply a targeted compensating SQL script through Supabase SQL Editor.
  3. All tables have point-in-time recovery (PITR) enabled on Supabase Pro projects.

---

## 4. Upstream Provider Outage Emergency Runbook

| Upstream Failure | System Behavior | Operator Action |
|---|---|---|
| CPCB Outage | Backend serves cached station readings (up to 2h) with `is_stale: true`. Returns HTTP 200 with notice. | None required; system self-heals when upstream recovers. |
| Open-Meteo Outage | Weather block returns `null`; AQI continues functioning independently. | None required; graceful degradation active. |
| Gemini API Quota Exhaustion | Advisor automatically switches to deterministic fallback mode. | Increase quota in GCP Console -> Quotas & System Limits. |
