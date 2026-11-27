# ADR-005: Phase 1-3 implementation decisions and deviations from Phase 0

Status: accepted. These record where implementation made a choice the Phase 0 package left open, or
deliberately deviated from it. Phase 0 ADRs 001-004 are otherwise unchanged.

## 1. Single data path: browser -> FastAPI -> PostgREST with the user's JWT
The browser uses Supabase only for authentication. All household reads and writes go through FastAPI,
which verifies the JWT against the project JWKS and then calls PostgREST **with the caller's own token**,
so Postgres RLS is evaluated for that user. The backend never uses the service-role key for ordinary
requests. Rationale: one authorisation path to audit, with RLS as the final boundary.

## 2. Migrations live in `supabase/migrations/`
Phase 1 suggested `backend/migrations/`. The Supabase CLI convention is used instead so that
`supabase db push` works unchanged. The backend directory holds no SQL.

## 3. One commute profile per household in Phase 3
Phase 0 allows many. Onboarding collects one, so `commute_profiles.household_id` is `UNIQUE`.
Relaxing this later is an additive migration (drop the constraint, add `is_primary`).

## 4. Creation and update are SQL functions
`create_household_profile` (SECURITY DEFINER, with `auth.uid()` checks, idempotent on
`client_request_id`) and `update_household_profile` (SECURITY INVOKER, so RLS applies) make multi-table
writes atomic. Clients cannot INSERT into `households` or `household_memberships` directly.

## 5. `created_by_user_id` is `ON DELETE SET NULL`; membership cascades
Ownership is expressed by membership, not by the creator column, so removing a user cannot silently
delete a household that other members still use. Account deletion removes only sole-owned households.

## 6. Controlled vocabularies and limits come from the backend
`GET /api/v1/meta/options` is the single source for enums and numeric limits. The frontend does not
duplicate them. Response types are generated from the OpenAPI document (`npm run gen:api`).

## 7. Asymmetric JWT verification only
`HS256`/`none` are rejected at configuration time. Projects still on a legacy shared secret must
migrate to JWT signing keys (JWKS) first.

## 8. Rate limiting is in-process
Geocoding is limited per user with an in-memory sliding window (Phase 0 requires a limit). With more
than one backend instance, move it to a shared store.

## 9. Components deliberately not built
A chart container was not created: there is no chart data until Phase 5, and an unused component would
violate the "no meaningless components" rule. The Hindi catalog is intentionally an empty object; Hindi
is shown as unavailable rather than machine-translated.

## 10. Location without coordinates
If geocoding is down, users may enter a locality manually. Such a record has `NULL` coordinates and is
labelled as manual; later phases must geocode it before provider lookups.
