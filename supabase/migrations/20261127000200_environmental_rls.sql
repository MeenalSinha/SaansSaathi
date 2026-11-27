-- SaansSaathi Phase 4 & Phase 6: RLS and access policies for environmental and recommendation tables.

alter table public.environment_snapshots enable row level security;
alter table public.environment_snapshots force row level security;

alter table public.environment_measurements enable row level security;
alter table public.environment_measurements force row level security;

alter table public.forecast_runs enable row level security;
alter table public.forecast_runs force row level security;

alter table public.forecast_points enable row level security;
alter table public.forecast_points force row level security;

alter table public.recommendation_evaluations enable row level security;
alter table public.recommendation_evaluations force row level security;

-- Revoke all direct permissions from anon on environmental and recommendation tables
revoke all on public.environment_snapshots from anon;
revoke all on public.environment_measurements from anon;
revoke all on public.forecast_runs from anon;
revoke all on public.forecast_points from anon;
revoke all on public.recommendation_evaluations from anon;

-- Grant select to authenticated role
grant select on public.environment_snapshots to authenticated;
grant select on public.environment_measurements to authenticated;
grant select on public.forecast_runs to authenticated;
grant select on public.forecast_points to authenticated;
grant select on public.recommendation_evaluations to authenticated;

-- Policies for environment_snapshots: authenticated users can only view their own household's snapshots or public snapshots
create policy environment_snapshots_select_policy on public.environment_snapshots
  for select to authenticated
  using (
    household_id is null or household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

-- Policies for measurements and forecasts: reference environmental data readable by authenticated users
create policy environment_measurements_select_policy on public.environment_measurements
  for select to authenticated
  using (true);

create policy forecast_runs_select_policy on public.forecast_runs
  for select to authenticated
  using (true);

create policy forecast_points_select_policy on public.forecast_points
  for select to authenticated
  using (true);

-- Policies for recommendation_evaluations: visible only to members of that household
create policy recommendation_evaluations_select_policy on public.recommendation_evaluations
  for select to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );
