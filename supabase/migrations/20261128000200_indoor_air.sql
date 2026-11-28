-- SaansSaathi Phase 8: Indoor Air Quality Assistant.
-- Table: room_profiles.

create table public.room_profiles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null,
  room_type text not null check (
    room_type in ('bedroom', 'living_room', 'children_room', 'kitchen', 'home_office', 'other')
  ),
  length_m numeric(5, 2) not null check (length_m > 0 and length_m <= 50),
  width_m numeric(5, 2) not null check (width_m > 0 and width_m <= 50),
  height_m numeric(5, 2) not null check (height_m > 0 and height_m <= 15),
  target_ach numeric(4, 1) not null default 5.0 check (target_ach >= 1.0 and target_ach <= 20.0),
  purifier_cadr_cmh numeric(6, 1) check (purifier_cadr_cmh is null or purifier_cadr_cmh >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index room_profiles_household_idx on public.room_profiles (household_id);
create index room_profiles_created_at_idx on public.room_profiles (created_at desc);

-- Security: Enable and force Row Level Security
alter table public.room_profiles enable row level security;
alter table public.room_profiles force row level security;

-- Revoke all permissions from anon
revoke all on public.room_profiles from anon;

-- Grant permissions to authenticated
grant select, insert, update, delete on public.room_profiles to authenticated;

-- Policies for room_profiles
create policy room_profiles_select_policy on public.room_profiles
  for select to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy room_profiles_insert_policy on public.room_profiles
  for insert to authenticated
  with check (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy room_profiles_update_policy on public.room_profiles
  for update to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  )
  with check (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy room_profiles_delete_policy on public.room_profiles
  for delete to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );
