-- SaansSaathi Phase 3: household foundation.
-- Tables: households, household_memberships, household_preferences, saved_locations, commute_profiles.
-- Authentication users are owned by Supabase Auth (auth.users); no credential table is created here.
-- Forward-repair note: all changes are additive; to roll back in a non-production database drop the
-- tables in reverse dependency order (see docs/database/migrations.md).


-- gen_random_uuid() is built in since PostgreSQL 13, so no extension is required.
-- Shared trigger: maintain updated_at in UTC (timestamptz is stored in UTC).
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  created_by_user_id uuid references auth.users (id) on delete set null,
  client_request_id uuid,
  display_name text check (display_name is null or char_length(display_name) between 1 and 80),
  timezone text not null check (char_length(timezone) between 1 and 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Idempotency: a repeated submission with the same client_request_id returns the same household.
create unique index households_creator_request_uidx
  on public.households (created_by_user_id, client_request_id)
  where client_request_id is not null;

create table public.household_memberships (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'adult_member')),
  created_at timestamptz not null default now()
);
create unique index household_memberships_user_household_uidx
  on public.household_memberships (user_id, household_id);
create index household_memberships_household_idx on public.household_memberships (household_id);

create table public.household_preferences (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null unique references public.households (id) on delete cascade,
  member_groups jsonb not null,
  activity_preferences jsonb not null default '{}'::jsonb,
  monthly_budget_inr integer check (monthly_budget_inr is null or monthly_budget_inr >= 0),
  preferred_language text not null check (preferred_language ~ '^[a-z]{2}(-[A-Za-z]{2})?$'),
  unit_preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  -- Structural guards complement (never replace) application-level Pydantic validation.
  constraint member_groups_shape check (
    jsonb_typeof(member_groups) = 'object'
    and (member_groups - 'adults' - 'children' - 'older_adults') = '{}'::jsonb
    and (member_groups ->> 'adults') ~ '^[0-9]+$'
    and (member_groups ->> 'adults')::int >= 1
    and coalesce(member_groups ->> 'children', '0') ~ '^[0-9]+$'
    and coalesce(member_groups ->> 'older_adults', '0') ~ '^[0-9]+$'
  ),
  constraint activity_preferences_shape check (jsonb_typeof(activity_preferences) = 'object'),
  constraint unit_preferences_shape check (jsonb_typeof(unit_preferences) = 'object')
);

create table public.saved_locations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  locality text check (locality is null or char_length(locality) <= 120),
  city text not null check (char_length(city) between 1 and 120),
  region text check (region is null or char_length(region) <= 120),
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  latitude_rounded numeric(6, 3) check (latitude_rounded between -90 and 90),
  longitude_rounded numeric(7, 3) check (longitude_rounded between -180 and 180),
  is_primary boolean not null default true,
  precision_level text not null check (precision_level in ('locality', 'coarse_coordinates', 'precise_opt_in')),
  -- Reserved for the later consent-records table (post-MVP); intentionally has no FK yet.
  consent_record_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coordinates_pair check ((latitude_rounded is null) = (longitude_rounded is null)),
  -- Phase 3 never stores precise coordinates: three decimals is the hard upper bound (~110 m).
  constraint no_precise_opt_in_in_phase3 check (precision_level <> 'precise_opt_in')
);
create unique index saved_locations_one_primary_uidx
  on public.saved_locations (household_id) where is_primary;
create index saved_locations_household_primary_idx on public.saved_locations (household_id, is_primary);

create table public.commute_profiles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null unique references public.households (id) on delete cascade,
  mode text not null check (mode in (
    'walking', 'cycling', 'public_bus', 'metro_rail', 'auto_or_e_rickshaw',
    'ride_hailing', 'car', 'two_wheeler', 'other')),
  distance_km_one_way numeric(7, 2) not null check (distance_km_one_way >= 0),
  trips_per_week numeric(6, 2) not null check (trips_per_week >= 0),
  vehicle_type text check (vehicle_type in ('hatchback', 'sedan', 'suv', 'scooter', 'motorcycle', 'other')),
  fuel_type text check (fuel_type in ('petrol', 'diesel', 'cng', 'electric', 'hybrid')),
  occupancy_persons integer not null default 1 check (occupancy_persons >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicle_only_for_private_modes check (
    mode in ('car', 'two_wheeler') or (vehicle_type is null and fuel_type is null))
);

create trigger households_set_updated_at before update on public.households
  for each row execute function public.set_updated_at();
create trigger household_preferences_set_updated_at before update on public.household_preferences
  for each row execute function public.set_updated_at();
create trigger saved_locations_set_updated_at before update on public.saved_locations
  for each row execute function public.set_updated_at();
create trigger commute_profiles_set_updated_at before update on public.commute_profiles
  for each row execute function public.set_updated_at();

comment on table public.households is 'A household; owned through household_memberships. No personal names are stored.';
comment on table public.saved_locations is 'Locality-level location with rounded coordinates only (ADR-004).';
