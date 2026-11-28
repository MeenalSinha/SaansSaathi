-- SaansSaathi Phase 7: AI-Powered Daily Routine Planner.
-- Tables: daily_plans, activity_events.

create table public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  plan_date date not null,
  status text not null check (status in ('draft', 'active', 'superseded', 'expired')),
  input_context_hash text not null,
  summary text not null,
  forecast_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index daily_plans_household_date_status_idx on public.daily_plans (household_id, plan_date, status);
create index daily_plans_created_at_idx on public.daily_plans (created_at desc);

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  daily_plan_id uuid not null references public.daily_plans (id) on delete cascade,
  activity_type text not null check (
    activity_type in (
      'morning_exercise',
      'evening_exercise',
      'work_commute',
      'school_commute',
      'grocery_trips',
      'ventilation',
      'outdoor_activity',
      'other'
    )
  ),
  title text not null,
  description text not null,
  original_time timestamptz,
  suggested_start timestamptz not null,
  suggested_end timestamptz not null,
  forecast_pm25 numeric(6, 2),
  forecast_aqi_category text,
  reason text not null,
  action_status text not null default 'recommended' check (
    action_status in ('recommended', 'accepted', 'dismissed', 'completed', 'rescheduled')
  ),
  rule_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (suggested_end >= suggested_start)
);

create index activity_events_plan_id_idx on public.activity_events (daily_plan_id);
create index activity_events_suggested_start_idx on public.activity_events (suggested_start);

-- Security: Enable and force RLS
alter table public.daily_plans enable row level security;
alter table public.daily_plans force row level security;

alter table public.activity_events enable row level security;
alter table public.activity_events force row level security;

-- Revoke all direct permissions from anon
revoke all on public.daily_plans from anon;
revoke all on public.activity_events from anon;

-- Grant standard permissions to authenticated
grant select, insert, update, delete on public.daily_plans to authenticated;
grant select, insert, update, delete on public.activity_events to authenticated;

-- Policies for daily_plans
create policy daily_plans_select_policy on public.daily_plans
  for select to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy daily_plans_insert_policy on public.daily_plans
  for insert to authenticated
  with check (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy daily_plans_update_policy on public.daily_plans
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

create policy daily_plans_delete_policy on public.daily_plans
  for delete to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

-- Policies for activity_events (transitively scoped via parent daily_plans)
create policy activity_events_select_policy on public.activity_events
  for select to authenticated
  using (
    daily_plan_id in (
      select id from public.daily_plans where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  );

create policy activity_events_insert_policy on public.activity_events
  for insert to authenticated
  with check (
    daily_plan_id in (
      select id from public.daily_plans where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  );

create policy activity_events_update_policy on public.activity_events
  for update to authenticated
  using (
    daily_plan_id in (
      select id from public.daily_plans where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  )
  with check (
    daily_plan_id in (
      select id from public.daily_plans where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  );

create policy activity_events_delete_policy on public.activity_events
  for delete to authenticated
  using (
    daily_plan_id in (
      select id from public.daily_plans where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  );
