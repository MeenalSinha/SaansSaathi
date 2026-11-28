-- Phase 15: Security, DPDP / GDPR Privacy Compliance, and Audit Logging
-- Tables: consent_records, privacy_requests, audit_events

create table if not exists public.consent_records (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    consent_type text not null check (consent_type in ('terms_of_service', 'privacy_policy', 'environmental_research', 'community_visibility')),
    granted boolean not null default true,
    ip_coarse text,
    user_agent text,
    created_at timestamptz not null default now(),
    revoked_at timestamptz
);

create index if not exists idx_consent_records_user on public.consent_records (user_id, consent_type);

create table if not exists public.privacy_requests (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    request_type text not null check (request_type in ('export', 'erasure')),
    status text not null check (status in ('pending', 'processing', 'completed', 'rejected')) default 'pending',
    data_payload jsonb,
    created_at timestamptz not null default now(),
    completed_at timestamptz
);

create index if not exists idx_privacy_requests_user on public.privacy_requests (user_id, request_type);

create table if not exists public.audit_events (
    id uuid primary key default gen_random_uuid(),
    actor_id uuid references auth.users(id) on delete set null,
    action text not null,
    resource_type text not null,
    resource_id text,
    metadata jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
);

create index if not exists idx_audit_events_actor on public.audit_events (actor_id, created_at desc);

-- Force Row Level Security (RLS) on all tables
alter table public.consent_records enable row level security;
alter table public.consent_records force row level security;

alter table public.privacy_requests enable row level security;
alter table public.privacy_requests force row level security;

alter table public.audit_events enable row level security;
alter table public.audit_events force row level security;

-- RLS Policies
create policy consent_records_owner_select on public.consent_records
    for select to authenticated
    using (user_id = auth.uid());

create policy consent_records_owner_insert on public.consent_records
    for insert to authenticated
    with check (user_id = auth.uid());

create policy consent_records_owner_update on public.consent_records
    for update to authenticated
    using (user_id = auth.uid())
    with check (user_id = auth.uid());

create policy privacy_requests_owner_select on public.privacy_requests
    for select to authenticated
    using (user_id = auth.uid());

create policy privacy_requests_owner_insert on public.privacy_requests
    for insert to authenticated
    with check (user_id = auth.uid());

create policy audit_events_owner_select on public.audit_events
    for select to authenticated
    using (actor_id = auth.uid());

create policy audit_events_owner_insert on public.audit_events
    for insert to authenticated
    with check (actor_id = auth.uid());

-- Revoke all permissions from anonymous role
revoke all on public.consent_records from anon;
revoke all on public.privacy_requests from anon;
revoke all on public.audit_events from anon;
