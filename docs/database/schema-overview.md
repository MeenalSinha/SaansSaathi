# Schema overview

Implemented from the Phase 0 logical design, scoped to Phase 3. All timestamps are `timestamptz` (UTC). All keys are UUIDs.

| Table | Purpose | Notable constraints |
|---|---|---|
| `households` | A household | `created_by_user_id` -> `auth.users` (SET NULL); unique `(created_by_user_id, client_request_id)` for idempotent creation |
| `household_memberships` | Users in a household | role in `owner`, `adult_member`; unique `(user_id, household_id)`; cascade on both FKs |
| `household_preferences` | Member-group counts, activities, budget, language, units | one row per household; JSON shape checks (adults >= 1, no extra keys so no individual identities); budget >= 0 |
| `saved_locations` | Locality with rounded coordinates | one primary per household; coordinates paired and in range; `precise_opt_in` forbidden in Phase 3 |
| `commute_profiles` | One commute per household (ADR-005) | non-negative numbers; vehicle/fuel only for car or two-wheeler |

Functions: `set_updated_at`, `is_household_member`, `is_household_owner`, `create_household_profile`, `update_household_profile`, `apply_household_children`, `readiness_probe`.

Deliberately absent: consent records (post-MVP; `consent_record_id` is a reserved nullable column), environmental tables, any table holding names or dates of birth.
