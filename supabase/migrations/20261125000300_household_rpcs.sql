-- Transaction-safe household operations. Each function body runs in a single transaction: any
-- failure rolls back every related insert/update, so partial households cannot exist.

-- Private helper: apply the optional profile parts (location, commute) for a household.
create or replace function public.apply_household_children(p_household_id uuid, p_profile jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_loc jsonb := p_profile -> 'location';
  v_com jsonb := p_profile -> 'commute';
begin
  delete from public.saved_locations where household_id = p_household_id;
  if v_loc is not null and jsonb_typeof(v_loc) = 'object' then
    insert into public.saved_locations (
      household_id, label, locality, city, region, country_code,
      latitude_rounded, longitude_rounded, is_primary, precision_level)
    values (
      p_household_id, v_loc ->> 'label', nullif(v_loc ->> 'locality', ''), v_loc ->> 'city',
      nullif(v_loc ->> 'region', ''), v_loc ->> 'country_code',
      (v_loc ->> 'latitude_rounded')::numeric, (v_loc ->> 'longitude_rounded')::numeric,
      true, coalesce(v_loc ->> 'precision_level', 'locality'));
  end if;

  delete from public.commute_profiles where household_id = p_household_id;
  if v_com is not null and jsonb_typeof(v_com) = 'object' then
    insert into public.commute_profiles (
      household_id, mode, distance_km_one_way, trips_per_week, vehicle_type, fuel_type, occupancy_persons)
    values (
      p_household_id, v_com ->> 'mode', (v_com ->> 'distance_km_one_way')::numeric,
      (v_com ->> 'trips_per_week')::numeric, nullif(v_com ->> 'vehicle_type', ''),
      nullif(v_com ->> 'fuel_type', ''), coalesce((v_com ->> 'occupancy_persons')::int, 1));
  end if;
end;
$$;

create or replace function public.create_household_profile(p_client_request_id uuid, p_profile jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;
  if p_profile is null or jsonb_typeof(p_profile) <> 'object' then
    raise exception 'invalid profile' using errcode = '22023';
  end if;

  -- Idempotent replay of a duplicate submission.
  select h.id into v_id from public.households h
  where h.created_by_user_id = v_user and h.client_request_id = p_client_request_id;
  if v_id is not null then
    return v_id;
  end if;

  insert into public.households (created_by_user_id, client_request_id, display_name, timezone)
  values (v_user, p_client_request_id, nullif(p_profile ->> 'display_name', ''), p_profile ->> 'timezone')
  returning id into v_id;

  insert into public.household_memberships (household_id, user_id, role) values (v_id, v_user, 'owner');

  insert into public.household_preferences (
    household_id, member_groups, activity_preferences, monthly_budget_inr, preferred_language, unit_preferences)
  values (
    v_id, p_profile -> 'member_groups', coalesce(p_profile -> 'activity_preferences', '{}'::jsonb),
    (p_profile ->> 'monthly_budget_inr')::integer, p_profile ->> 'preferred_language',
    coalesce(p_profile -> 'unit_preferences', '{}'::jsonb));

  -- The helper is SECURITY INVOKER; inside this SECURITY DEFINER function it runs with the
  -- function owner's rights. Every value written here is bound to the household created above.
  perform public.apply_household_children(v_id, p_profile);
  return v_id;
end;
$$;

create or replace function public.update_household_profile(p_household_id uuid, p_profile jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_rows integer;
begin
  if p_profile is null or jsonb_typeof(p_profile) <> 'object' then
    raise exception 'invalid profile' using errcode = '22023';
  end if;

  -- RLS: updates affect zero rows unless the caller is a member of this household.
  update public.households
     set display_name = nullif(p_profile ->> 'display_name', '')
   where id = p_household_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then
    raise exception 'household not found' using errcode = 'PT404';
  end if;

  update public.household_preferences
     set member_groups = p_profile -> 'member_groups',
         activity_preferences = coalesce(p_profile -> 'activity_preferences', '{}'::jsonb),
         monthly_budget_inr = (p_profile ->> 'monthly_budget_inr')::integer,
         preferred_language = p_profile ->> 'preferred_language',
         unit_preferences = coalesce(p_profile -> 'unit_preferences', '{}'::jsonb)
   where household_id = p_household_id;

  perform public.apply_household_children(p_household_id, p_profile);
end;
$$;

-- Readiness probe used by GET /health/ready: proves PostgREST, Postgres and migrations are in place.
create or replace function public.readiness_probe()
returns boolean
language sql
stable
set search_path = ''
as $$ select true; $$;

revoke execute on function public.apply_household_children(uuid, jsonb) from public, anon;
-- Invoker rights: when called directly by a user, RLS still limits it to households they belong to.
grant execute on function public.apply_household_children(uuid, jsonb) to authenticated;
revoke execute on function public.create_household_profile(uuid, jsonb) from public, anon;
revoke execute on function public.update_household_profile(uuid, jsonb) from public, anon;
grant execute on function public.create_household_profile(uuid, jsonb) to authenticated;
grant execute on function public.update_household_profile(uuid, jsonb) to authenticated;
grant execute on function public.readiness_probe() to anon, authenticated;
