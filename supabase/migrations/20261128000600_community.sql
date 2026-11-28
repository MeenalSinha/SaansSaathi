-- SaansSaathi Phase 12: Community Air Intelligence & Collective Clean Air Action
-- Tables: community_groups, community_memberships, community_reports,
--         report_moderation_events, community_initiatives, initiative_participation.

-- 1. Community Groups
create table public.community_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) >= 3 and length(name) <= 120),
  slug text not null unique check (length(slug) >= 3 and length(slug) <= 120),
  description text not null,
  city text not null default 'Delhi NCR',
  locality text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index community_groups_slug_idx on public.community_groups (slug);
create index community_groups_locality_idx on public.community_groups (locality);

-- 2. Community Memberships
create table public.community_memberships (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.community_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  household_id uuid references public.households (id) on delete set null,
  role text not null check (role in ('member', 'moderator', 'admin')) default 'member',
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create index community_memberships_user_idx on public.community_memberships (user_id);
create index community_memberships_group_idx on public.community_memberships (group_id);

-- 3. Community Reports (Zero resident profiling; coarse locality only)
create table public.community_reports (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.community_groups (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  household_id uuid references public.households (id) on delete set null,
  category text not null check (
    category in (
      'smoke_plume',
      'waste_burning',
      'construction_dust',
      'road_dust',
      'biomass_burning',
      'industrial_emission',
      'other'
    )
  ),
  coarse_locality text not null check (length(coarse_locality) >= 3 and length(coarse_locality) <= 120),
  description text not null check (length(description) >= 10 and length(description) <= 1000),
  status text not null check (
    status in ('pending_review', 'approved', 'flagged', 'rejected')
  ) default 'pending_review',
  severity text not null check (
    severity in ('low', 'medium', 'high', 'severe')
  ) default 'medium',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index community_reports_group_idx on public.community_reports (group_id);
create index community_reports_status_idx on public.community_reports (status);
create index community_reports_created_at_idx on public.community_reports (created_at desc);

-- 4. Report Moderation Events
create table public.report_moderation_events (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.community_reports (id) on delete cascade,
  moderator_id uuid not null references auth.users (id) on delete cascade,
  action text not null check (action in ('approve', 'reject', 'flag')),
  reason text check (reason is null or length(reason) <= 500),
  created_at timestamptz not null default now()
);

create index report_moderation_events_report_idx on public.report_moderation_events (report_id);

-- 5. Community Initiatives
create table public.community_initiatives (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.community_groups (id) on delete cascade,
  title text not null check (length(title) >= 5 and length(title) <= 150),
  description text not null check (length(description) >= 10 and length(description) <= 2000),
  target_date date not null,
  status text not null check (
    status in ('upcoming', 'active', 'completed', 'cancelled')
  ) default 'upcoming',
  action_type text not null check (
    action_type in (
      'carpool',
      'tree_canopy_wash',
      'anti_idling',
      'cyclothon',
      'clean_cooking_advocacy',
      'other'
    )
  ),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index community_initiatives_group_idx on public.community_initiatives (group_id);
create index community_initiatives_target_date_idx on public.community_initiatives (target_date);

-- 6. Initiative Participation
create table public.initiative_participation (
  id uuid primary key default gen_random_uuid(),
  initiative_id uuid not null references public.community_initiatives (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  household_id uuid references public.households (id) on delete set null,
  status text not null check (status in ('pledged', 'completed', 'cancelled')) default 'pledged',
  created_at timestamptz not null default now(),
  unique (initiative_id, user_id)
);

create index initiative_participation_user_idx on public.initiative_participation (user_id);
create index initiative_participation_initiative_idx on public.initiative_participation (initiative_id);

-- Security: Enable and force Row Level Security on all 6 tables
alter table public.community_groups enable row level security;
alter table public.community_groups force row level security;

alter table public.community_memberships enable row level security;
alter table public.community_memberships force row level security;

alter table public.community_reports enable row level security;
alter table public.community_reports force row level security;

alter table public.report_moderation_events enable row level security;
alter table public.report_moderation_events force row level security;

alter table public.community_initiatives enable row level security;
alter table public.community_initiatives force row level security;

alter table public.initiative_participation enable row level security;
alter table public.initiative_participation force row level security;

-- Revoke all permissions from anon
revoke all on public.community_groups from anon;
revoke all on public.community_memberships from anon;
revoke all on public.community_reports from anon;
revoke all on public.report_moderation_events from anon;
revoke all on public.community_initiatives from anon;
revoke all on public.initiative_participation from anon;

-- Grant permissions to authenticated
grant select, insert, update on public.community_groups to authenticated;
grant select, insert, update, delete on public.community_memberships to authenticated;
grant select, insert, update, delete on public.community_reports to authenticated;
grant select, insert on public.report_moderation_events to authenticated;
grant select, insert, update on public.community_initiatives to authenticated;
grant select, insert, update, delete on public.initiative_participation to authenticated;

-- Policies for community_groups
create policy community_groups_select_policy on public.community_groups
  for select to authenticated
  using (true);

create policy community_groups_insert_policy on public.community_groups
  for insert to authenticated
  with check (created_by = auth.uid());

create policy community_groups_update_policy on public.community_groups
  for update to authenticated
  using (
    id in (
      select cm.group_id from public.community_memberships cm
      where cm.user_id = auth.uid() and cm.role = 'admin'
    )
  );

-- Policies for community_memberships
create policy community_memberships_select_policy on public.community_memberships
  for select to authenticated
  using (
    user_id = auth.uid() or
    group_id in (
      select cm.group_id from public.community_memberships cm where cm.user_id = auth.uid()
    )
  );

create policy community_memberships_insert_policy on public.community_memberships
  for insert to authenticated
  with check (user_id = auth.uid() and role = 'member');

create policy community_memberships_update_policy on public.community_memberships
  for update to authenticated
  using (
    group_id in (
      select cm.group_id from public.community_memberships cm
      where cm.user_id = auth.uid() and cm.role = 'admin'
    )
  );

create policy community_memberships_delete_policy on public.community_memberships
  for delete to authenticated
  using (
    user_id = auth.uid() or
    group_id in (
      select cm.group_id from public.community_memberships cm
      where cm.user_id = auth.uid() and cm.role = 'admin'
    )
  );

-- Policies for community_reports
create policy community_reports_select_policy on public.community_reports
  for select to authenticated
  using (
    status = 'approved' or
    user_id = auth.uid() or
    group_id in (
      select cm.group_id from public.community_memberships cm
      where cm.user_id = auth.uid() and cm.role in ('moderator', 'admin')
    )
  );

create policy community_reports_insert_policy on public.community_reports
  for insert to authenticated
  with check (
    user_id = auth.uid() and
    status = 'pending_review' and
    group_id in (
      select cm.group_id from public.community_memberships cm where cm.user_id = auth.uid()
    )
  );

create policy community_reports_update_policy on public.community_reports
  for update to authenticated
  using (
    (user_id = auth.uid() and status = 'pending_review') or
    group_id in (
      select cm.group_id from public.community_memberships cm
      where cm.user_id = auth.uid() and cm.role in ('moderator', 'admin')
    )
  );

create policy community_reports_delete_policy on public.community_reports
  for delete to authenticated
  using (
    user_id = auth.uid() or
    group_id in (
      select cm.group_id from public.community_memberships cm
      where cm.user_id = auth.uid() and cm.role = 'admin'
    )
  );

-- Policies for report_moderation_events
create policy report_moderation_events_select_policy on public.report_moderation_events
  for select to authenticated
  using (
    moderator_id = auth.uid() or
    report_id in (
      select cr.id from public.community_reports cr where cr.user_id = auth.uid()
    ) or
    report_id in (
      select cr.id from public.community_reports cr
      join public.community_memberships cm on cm.group_id = cr.group_id
      where cm.user_id = auth.uid() and cm.role in ('moderator', 'admin')
    )
  );

create policy report_moderation_events_insert_policy on public.report_moderation_events
  for insert to authenticated
  with check (
    moderator_id = auth.uid() and
    report_id in (
      select cr.id from public.community_reports cr
      join public.community_memberships cm on cm.group_id = cr.group_id
      where cm.user_id = auth.uid() and cm.role in ('moderator', 'admin')
    )
  );

-- Policies for community_initiatives
create policy community_initiatives_select_policy on public.community_initiatives
  for select to authenticated
  using (true);

create policy community_initiatives_insert_policy on public.community_initiatives
  for insert to authenticated
  with check (
    group_id in (
      select cm.group_id from public.community_memberships cm
      where cm.user_id = auth.uid() and cm.role in ('moderator', 'admin')
    )
  );

create policy community_initiatives_update_policy on public.community_initiatives
  for update to authenticated
  using (
    group_id in (
      select cm.group_id from public.community_memberships cm
      where cm.user_id = auth.uid() and cm.role in ('moderator', 'admin')
    )
  );

-- Policies for initiative_participation
create policy initiative_participation_select_policy on public.initiative_participation
  for select to authenticated
  using (true);

create policy initiative_participation_insert_policy on public.initiative_participation
  for insert to authenticated
  with check (user_id = auth.uid());

create policy initiative_participation_update_policy on public.initiative_participation
  for update to authenticated
  using (user_id = auth.uid());

create policy initiative_participation_delete_policy on public.initiative_participation
  for delete to authenticated
  using (user_id = auth.uid());

-- Initial Default Delhi NCR Community Collective
insert into public.community_groups (name, slug, description, locality, city)
values (
  'Delhi NCR Clean Air Collective',
  'delhi-ncr-collective',
  'A regional collective of households, schools, and neighbourhood associations collaborating to reduce particulate pollution exposure and coordinate local mitigation across Delhi NCR.',
  'National Capital Region',
  'Delhi NCR'
) on conflict (slug) do nothing;
