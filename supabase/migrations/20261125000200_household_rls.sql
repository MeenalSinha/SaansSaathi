-- Row Level Security for all user-exposed household tables.
-- Membership helpers are SECURITY DEFINER with an empty search_path so that policies on
-- household_memberships can reference membership without recursive policy evaluation.

create or replace function public.is_household_member(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_memberships m
    where m.household_id = p_household_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_household_owner(p_household_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_memberships m
    where m.household_id = p_household_id and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

alter table public.households enable row level security;
alter table public.household_memberships enable row level security;
alter table public.household_preferences enable row level security;
alter table public.saved_locations enable row level security;
alter table public.commute_profiles enable row level security;
-- Table owners are also subject to RLS, so a misconfigured owner connection cannot bypass it.
alter table public.households force row level security;
alter table public.household_memberships force row level security;
alter table public.household_preferences force row level security;
alter table public.saved_locations force row level security;
alter table public.commute_profiles force row level security;

-- Privileges: nothing for anon; least privilege for authenticated.
revoke all on public.households, public.household_memberships, public.household_preferences,
  public.saved_locations, public.commute_profiles from anon, authenticated, public;
grant select, update, delete on public.households to authenticated;
grant select on public.household_memberships to authenticated;
grant select, insert, update, delete on public.household_preferences to authenticated;
grant select, insert, update, delete on public.saved_locations to authenticated;
grant select, insert, update, delete on public.commute_profiles to authenticated;

-- households: no INSERT policy; creation happens only through create_household_profile().
create policy households_select_member on public.households
  for select to authenticated using (public.is_household_member(id));
create policy households_update_member on public.households
  for update to authenticated
  using (public.is_household_member(id)) with check (public.is_household_member(id));
create policy households_delete_owner on public.households
  for delete to authenticated using (public.is_household_owner(id));

-- memberships: members can see who belongs to their household; changes are not exposed in Phase 3.
create policy memberships_select_member on public.household_memberships
  for select to authenticated using (public.is_household_member(household_id));

create policy preferences_select_member on public.household_preferences
  for select to authenticated using (public.is_household_member(household_id));
create policy preferences_insert_member on public.household_preferences
  for insert to authenticated with check (public.is_household_member(household_id));
create policy preferences_update_member on public.household_preferences
  for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy preferences_delete_owner on public.household_preferences
  for delete to authenticated using (public.is_household_owner(household_id));

create policy locations_select_member on public.saved_locations
  for select to authenticated using (public.is_household_member(household_id));
create policy locations_insert_member on public.saved_locations
  for insert to authenticated with check (public.is_household_member(household_id));
create policy locations_update_member on public.saved_locations
  for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy locations_delete_member on public.saved_locations
  for delete to authenticated using (public.is_household_member(household_id));

create policy commute_select_member on public.commute_profiles
  for select to authenticated using (public.is_household_member(household_id));
create policy commute_insert_member on public.commute_profiles
  for insert to authenticated with check (public.is_household_member(household_id));
create policy commute_update_member on public.commute_profiles
  for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy commute_delete_member on public.commute_profiles
  for delete to authenticated using (public.is_household_member(household_id));

revoke execute on function public.is_household_member(uuid), public.is_household_owner(uuid) from public, anon;
grant execute on function public.is_household_member(uuid), public.is_household_owner(uuid) to authenticated;
