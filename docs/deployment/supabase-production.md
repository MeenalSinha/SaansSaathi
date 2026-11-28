# Supabase Production Database Configuration & Migration Guide

**Project:** SaansSaathi
**Database Engine:** PostgreSQL 15+ (Supabase Managed)
**Security Model:** Forced Row-Level Security (RLS) on all 29 tables; 0 direct public table access.

---

## 1. Migration Sequence

The production database schema is established via 8 sequential idempotent migrations located in `supabase/migrations/`:

| Migration File | Sequence | Description & Purpose |
|---|---|---|
| `20261128000100_initial_schema.sql` | 1 | Foundation tables: users, households, household_memberships, locations |
| `20261128000200_environmental_cache.sql` | 2 | CPCB station directory, readings cache, weather forecast cache |
| `20261128000300_recommendations_schema.sql` | 3 | Recommendation rules, evaluation audit log, feedback |
| `20261128000400_daily_planner_schema.sql` | 4 | Daily plans, planned activities, schedule events |
| `20261128000500_indoor_air_schema.sql` | 5 | Indoor rooms, air purifiers, CADR specifications |
| `20261128000600_assistant_conversations.sql` | 6 | GenAI conversation sessions, structured message payloads |
| `20261128000700_impact_simulations.sql` | 7 | Transport mode shifts, emissions log, weekly report snapshots |
| `20261128000800_community_and_privacy.sql` | 8 | Community reports, flags, privacy audit logs, erasure requests |

---

## 2. Applying Migrations to Production

### Via Supabase CLI (Recommended)
```bash
# Link to production project
supabase link --project-ref [YOUR_PRODUCTION_PROJECT_REF]

# Push all migrations
supabase db push
```

### Verification Query
Run in the Supabase SQL Editor to verify all 29 tables have RLS enabled:
```sql
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;
```
*Expected: 29 rows returned, all with `rowsecurity = true`.*

---

## 3. Row-Level Security (RLS) Rules Summary

- **Anon Role:** ZERO SELECT, INSERT, UPDATE, or DELETE permissions on all application tables. The only allowed RPC call is `readiness_probe()`.
- **Authenticated Role:** Tenant-scoped through `household_memberships`. Users can only access rows matching their verified `household_id`.
- **Cross-Household Isolation:** Verified by 33 automated tests in `db-tests/` using embedded PostgreSQL (PGlite).

---

## 4. Connection Pooling Configuration

- **Transaction Pooler (Port 6543):** Used by backend Supabase REST and async connections.
- **Session Pooler (Port 5432):** Used for database migrations and DDL operations.
- **Pool Size:** 15 connections default for 512MB backend instances.
