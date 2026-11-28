-- SaansSaathi Phase 13: Smart Notification Engine & Weekly Environmental Digest
-- Tables: notification_preferences, notification_events, weekly_household_reports

-- 1. Notification Preferences
create table public.notification_preferences (
  household_id uuid primary key references public.households (id) on delete cascade,
  email_enabled boolean not null default true,
  in_app_enabled boolean not null default true,
  morning_briefing_time time not null default '07:30:00',
  evening_briefing_time time not null default '19:30:00',
  quiet_hours_start time not null default '22:00:00',
  quiet_hours_end time not null default '07:00:00',
  allow_severe_overrides boolean not null default true,
  min_severity_level text not null default 'poor' check (
    min_severity_level in ('moderate', 'poor', 'very_poor', 'severe')
  ),
  updated_at timestamptz not null default now()
);

-- 2. Notification Events (In-app notifications and dispatched alerts)
create table public.notification_events (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  channel text not null check (channel in ('in_app', 'email', 'push')) default 'in_app',
  event_type text not null check (
    event_type in (
      'severe_spike',
      'morning_briefing',
      'evening_summary',
      'ventilation_window',
      'community_alert',
      'weekly_digest'
    )
  ),
  title text not null check (length(title) >= 3 and length(title) <= 150),
  body text not null check (length(body) >= 5 and length(body) <= 1000),
  severity text not null check (severity in ('info', 'warning', 'critical')) default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index notification_events_household_idx on public.notification_events (household_id);
create index notification_events_created_at_idx on public.notification_events (created_at desc);
create index notification_events_unread_idx on public.notification_events (household_id, read) where not read;

-- 3. Weekly Household Reports (Deterministic weekly summaries)
create table public.weekly_household_reports (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  week_start_date date not null,
  week_end_date date not null,
  summary_metrics jsonb not null,
  highlights jsonb not null,
  created_at timestamptz not null default now(),
  unique (household_id, week_start_date)
);

create index weekly_household_reports_household_idx on public.weekly_household_reports (household_id);
create index weekly_household_reports_date_idx on public.weekly_household_reports (week_start_date desc);

-- Security: Enable and force Row Level Security on all 3 tables
alter table public.notification_preferences enable row level security;
alter table public.notification_preferences force row level security;

alter table public.notification_events enable row level security;
alter table public.notification_events force row level security;

alter table public.weekly_household_reports enable row level security;
alter table public.weekly_household_reports force row level security;

-- Revoke all permissions from anon
revoke all on public.notification_preferences from anon;
revoke all on public.notification_events from anon;
revoke all on public.weekly_household_reports from anon;

-- Grant permissions to authenticated
grant select, insert, update on public.notification_preferences to authenticated;
grant select, insert, update, delete on public.notification_events to authenticated;
grant select, insert, delete on public.weekly_household_reports to authenticated;

-- Policies for notification_preferences (household members only)
create policy notification_preferences_select_policy on public.notification_preferences
  for select to authenticated
  using (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

create policy notification_preferences_insert_policy on public.notification_preferences
  for insert to authenticated
  with check (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

create policy notification_preferences_update_policy on public.notification_preferences
  for update to authenticated
  using (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

-- Policies for notification_events (household members only)
create policy notification_events_select_policy on public.notification_events
  for select to authenticated
  using (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

create policy notification_events_insert_policy on public.notification_events
  for insert to authenticated
  with check (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

create policy notification_events_update_policy on public.notification_events
  for update to authenticated
  using (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

create policy notification_events_delete_policy on public.notification_events
  for delete to authenticated
  using (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

-- Policies for weekly_household_reports (household members only)
create policy weekly_household_reports_select_policy on public.weekly_household_reports
  for select to authenticated
  using (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

create policy weekly_household_reports_insert_policy on public.weekly_household_reports
  for insert to authenticated
  with check (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );

create policy weekly_household_reports_delete_policy on public.weekly_household_reports
  for delete to authenticated
  using (
    household_id in (
      select hm.household_id from public.household_memberships hm where hm.user_id = auth.uid()
    )
  );
