# Migrations

Location: `supabase/migrations/`, applied in filename order.

| File | Content |
|---|---|
| `20261125000100_household_foundation.sql` | Tables, constraints, indexes, `updated_at` triggers |
| `20261125000200_household_rls.sql` | RLS enable + force, grants, membership helpers, policies |
| `20261125000300_household_rpcs.sql` | Transactional create/update functions, readiness probe |

Apply: `supabase db push` (linked project) or run the files in order in the SQL editor.

Testing: `cd db-tests && npm test` applies all migrations to an empty PGlite database (a real PostgreSQL engine in WebAssembly) with a minimal stub of `auth.users`/`auth.uid()`, then checks constraints, RLS, idempotency, atomic rollback and cascades. The test also proves RLS-before-tables order fails.

Rollback (non-production): drop `create_household_profile`, `update_household_profile`, `apply_household_children`, `readiness_probe`, then the tables in reverse dependency order. In production prefer forward-fix migrations.

Never edit an applied migration; add a new file.
