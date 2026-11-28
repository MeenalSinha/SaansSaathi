# Backup & Disaster Recovery Guide

**Project:** SaansSaathi
**RPO (Recovery Point Objective):** < 1 hour
**RTO (Recovery Time Objective):** < 30 minutes

---

## 1. Backup Strategy

### Database Backups (Supabase Managed PostgreSQL)
- **Daily Automated Backups:** Taken automatically at 02:00 UTC and retained for 30 days.
- **Continuous WAL Archiving (PITR):** Point-in-time recovery enabled, allowing restoration to any second within the retention window.
- **Logical Schema Backups:** All 8 idempotent DDL migrations are version-controlled in git repository at `supabase/migrations/`.

### Manual Backup Command
```bash
# Export logical database dump including schema and data
pg_dump -h db.[PROJECT-REF].supabase.co -U postgres -d postgres -F c -b -v -f "saansaathi_backup_$(date +%Y%m%d_%H%M%S).dump"
```

---

## 2. Disaster Recovery Scenarios

### Scenario A: Supabase Regional Data Center Failure
1. Provision a standby Supabase project in alternate region (e.g. AWS Mumbai / GCP Mumbai).
2. Apply migrations `20261128000100` through `20261128000800` using `supabase db push`.
3. Restore latest data dump via `pg_restore`.
4. Update `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in Google Secret Manager.
5. Trigger Cloud Run redeployment; traffic switches to standby database within 15 minutes.

### Scenario B: Accidental Data Corruption or Malicious Deletion
1. Initiate Point-in-Time Recovery (PITR) in Supabase Console to 1 minute prior to the corruption timestamp.
2. Verify table integrity using `db-tests/` validation scripts.
3. Resume normal traffic.
