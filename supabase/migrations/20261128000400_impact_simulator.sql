-- SaansSaathi Phase 10: Pollution Exposure & Sustainability Impact Simulator.
-- Tables: emission_factor_versions, impact_estimates.

create table public.emission_factor_versions (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  mode text not null check (
    mode in (
      'metro_rail',
      'bus_cng',
      'bus_electric',
      'car_petrol',
      'car_diesel',
      'car_cng',
      'two_wheeler_petrol',
      'two_wheeler_electric',
      'auto_cng',
      'bicycle',
      'walking'
    )
  ),
  pm25_g_per_pkm numeric(8, 5) not null check (pm25_g_per_pkm >= 0),
  co2_g_per_pkm numeric(8, 2) not null check (co2_g_per_pkm >= 0),
  cost_inr_per_pkm numeric(8, 2) not null check (cost_inr_per_pkm >= 0),
  source_citation text not null,
  effective_from date not null default current_date,
  unique (version, mode)
);

create index emission_factor_versions_idx on public.emission_factor_versions (version, mode);

create table public.impact_estimates (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  calculation_type text not null check (
    calculation_type in ('commute_modal_shift', 'exposure_reduction', 'purifier_run_comparison')
  ),
  inputs jsonb not null,
  results jsonb not null,
  created_at timestamptz not null default now()
);

create index impact_estimates_household_idx on public.impact_estimates (household_id);
create index impact_estimates_created_at_idx on public.impact_estimates (created_at desc);

-- Security: Enable and force Row Level Security
alter table public.emission_factor_versions enable row level security;
alter table public.emission_factor_versions force row level security;

alter table public.impact_estimates enable row level security;
alter table public.impact_estimates force row level security;

-- Revoke all permissions from anon
revoke all on public.emission_factor_versions from anon;
revoke all on public.impact_estimates from anon;

-- Grant permissions to authenticated
grant select on public.emission_factor_versions to authenticated;
grant select, insert, delete on public.impact_estimates to authenticated;

-- Policies for emission_factor_versions (read-only for all authenticated users)
create policy emission_factor_versions_select_policy on public.emission_factor_versions
  for select to authenticated
  using (true);

-- Policies for impact_estimates (isolated by household membership)
create policy impact_estimates_select_policy on public.impact_estimates
  for select to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy impact_estimates_insert_policy on public.impact_estimates
  for insert to authenticated
  with check (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy impact_estimates_delete_policy on public.impact_estimates
  for delete to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

-- Seed authoritative emission factors: CPCB / ARAI / TERI 2024 / DMRC baseline
insert into public.emission_factor_versions (version, mode, pm25_g_per_pkm, co2_g_per_pkm, cost_inr_per_pkm, source_citation)
values
  ('CPCB_TERI_2024_v1', 'metro_rail', 0.0005, 14.20, 2.50, 'DMRC Sustainability Report & TERI Transit Study 2024'),
  ('CPCB_TERI_2024_v1', 'bus_electric', 0.0010, 18.50, 1.80, 'DTC Electric Fleet Carbon Assessment 2024'),
  ('CPCB_TERI_2024_v1', 'bus_cng', 0.0060, 48.00, 1.50, 'CPCB & ARAI Vehicular Emission Baseline'),
  ('CPCB_TERI_2024_v1', 'car_petrol', 0.0250, 142.00, 8.50, 'ARAI Emission Factors / MoPNG Fuel Index'),
  ('CPCB_TERI_2024_v1', 'car_diesel', 0.0450, 155.00, 7.80, 'ARAI / CPCB Real Driving Emissions Baseline'),
  ('CPCB_TERI_2024_v1', 'car_cng', 0.0120, 105.00, 5.20, 'TERI Urban Mobility Emissions Report'),
  ('CPCB_TERI_2024_v1', 'two_wheeler_petrol', 0.0350, 42.00, 2.60, 'CPCB Two-Wheeler In-Use Emissions Study'),
  ('CPCB_TERI_2024_v1', 'two_wheeler_electric', 0.0008, 12.00, 0.60, 'BEE Electric Vehicle Life Cycle Assessment'),
  ('CPCB_TERI_2024_v1', 'auto_cng', 0.0180, 68.00, 4.50, 'TERI Delhi Paratransit Emission Profile'),
  ('CPCB_TERI_2024_v1', 'bicycle', 0.0000, 0.00, 0.00, 'Zero Direct Emissions Active Transport'),
  ('CPCB_TERI_2024_v1', 'walking', 0.0000, 0.00, 0.00, 'Zero Direct Emissions Active Transport');
