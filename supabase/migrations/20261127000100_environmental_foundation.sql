-- SaansSaathi Phase 4 & Phase 6: Environmental foundation and recommendation evaluation persistence.
-- Tables: environment_snapshots, environment_measurements, forecast_runs, forecast_points, recommendation_evaluations.

create table public.environment_snapshots (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households (id) on delete cascade,
  location_latitude numeric(7, 4) not null,
  location_longitude numeric(7, 4) not null,
  locality text,
  city text not null,
  aqi integer,
  aqi_category text,
  dominant_pollutant text,
  source_type text not null,
  freshness_status text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
create index environment_snapshots_household_idx on public.environment_snapshots (household_id);
create index environment_snapshots_created_at_idx on public.environment_snapshots (created_at desc);

create table public.environment_measurements (
  id uuid primary key default gen_random_uuid(),
  station_id text not null,
  station_name text not null,
  city text not null,
  pollutant text not null check (pollutant in ('pm2_5', 'pm10', 'no2', 'so2', 'co', 'o3', 'nh3', 'pb')),
  value numeric(10, 2),
  unit text not null,
  averaging_period text not null,
  quality_status text not null,
  observed_at timestamptz not null,
  fetched_at timestamptz not null default now()
);
create index environment_measurements_station_pollutant_idx on public.environment_measurements (station_id, pollutant, observed_at desc);

create table public.forecast_runs (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  model text not null,
  latitude numeric(7, 4) not null,
  longitude numeric(7, 4) not null,
  run_at timestamptz not null default now()
);

create table public.forecast_points (
  id uuid primary key default gen_random_uuid(),
  forecast_run_id uuid not null references public.forecast_runs (id) on delete cascade,
  valid_at timestamptz not null,
  pollutant text not null check (pollutant in ('pm2_5', 'pm10', 'no2', 'so2', 'co', 'o3', 'nh3', 'pb')),
  value numeric(10, 2),
  unit text not null,
  quality_status text not null
);
create index forecast_points_run_valid_idx on public.forecast_points (forecast_run_id, valid_at);

create table public.recommendation_evaluations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  evaluated_at timestamptz not null default now(),
  aqi integer,
  dominant_pollutant text,
  applicable_rules jsonb not null,
  input_context_hash text not null
);
create index recommendation_evaluations_household_idx on public.recommendation_evaluations (household_id, evaluated_at desc);
