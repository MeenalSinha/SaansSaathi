# Row Level Security

RLS is **enabled and forced** on every table. `anon` has no table privileges. `authenticated` has only what is listed.

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| households | member | none (RPC only) | member | **owner** |
| household_memberships | member | none | none | none |
| household_preferences | member | member | member | owner |
| saved_locations | member | member | member | member |
| commute_profiles | member | member | member | member |

`member` = `is_household_member(household_id)` and `owner` = `is_household_owner(household_id)`. Both are `SECURITY DEFINER`, `STABLE`, with `search_path = ''` and read `auth.uid()` (wrapped in `select` for plan caching). They exist so membership checks do not recurse through the memberships policy.

Tested behaviours (`db-tests/tests/rls.test.ts`): users see only their households in all tables; non-members update zero rows and cannot insert children; users cannot change memberships or escalate roles; adult members cannot delete; a row cannot be moved to a foreign household; anon is denied; RPCs require a subject and bind ownership to the token, ignoring identity fields in the payload; a failed update leaves the old profile intact.

Known limitation: the PGlite harness proves policy logic on PostgreSQL semantics, but Supabase-specific behaviour (JWT claim plumbing through PostgREST) is exercised only when run against a real project.
