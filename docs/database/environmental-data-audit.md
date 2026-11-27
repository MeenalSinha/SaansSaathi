# Environmental & Recommendation Database Audit

## 1. Migration Inventory & Schema Architecture
Two SQL migrations were introduced for Phases 4 and 6 under `supabase/migrations/`:
- `20261127000100_environmental_foundation.sql`: Tables and indexes.
- `20261127000200_environmental_rls.sql`: Row-Level Security, permission revocations, and access policies.

### Tables
1. **`public.environment_snapshots`**:
   - Stores point-in-time environmental summaries for households.
   - Foreign key: `household_id uuid references public.households(id) on delete cascade`.
   - Coordinates stored with 4-decimal-place rounding (`numeric(7, 4)`).
   - Indexes: `household_id`, `created_at desc`.
2. **`public.environment_measurements`**:
   - Normalized pollutant observations from CAAQMS stations.
   - Pollutant check constraint: `check (pollutant in ('pm2_5', 'pm10', 'no2', 'so2', 'co', 'o3', 'nh3', 'pb'))`.
   - Index: `(station_id, pollutant, observed_at desc)`.
3. **`public.forecast_runs` & `public.forecast_points`**:
   - Model run metadata and hourly time-series points.
   - Cascading deletion from runs to points.
4. **`public.recommendation_evaluations`**:
   - Historical evaluation records for households.
   - Stores `aqi`, `dominant_pollutant`, `applicable_rules` (jsonb), and cryptographic `input_context_hash`.
   - Index: `(household_id, evaluated_at desc)`.

---

## 2. Row Level Security & Privacy Policies
- **Forced RLS:** Every public table enables and forces RLS (`force row level security`).
- **Anon Revocation:** All direct table permissions for role `anon` are revoked.
- **Cross-Household Isolation:**
  - `recommendation_evaluations`: Select policy strictly requires membership in the target household:
    ```sql
    using (household_id in (select household_id from public.household_memberships where user_id = auth.uid()))
    ```
  - `environment_snapshots`: Select policy restricts private snapshots to household members.

---

## 3. Test Verification
Verified using PGlite in `db-tests/tests/rls.test.ts`:
- Alice and Carol (members of Household A) successfully read Household A evaluations.
- Bob (Household B) receives 0 rows when attempting to query Household A records.
- Anonymous queries are rejected outright with permission denied.
- 33/33 tests pass in `db-tests`.
