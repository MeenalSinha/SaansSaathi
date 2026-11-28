-- SaansSaathi Phase 9: SaansSaathi GenAI Advisor.
-- Tables: conversations, messages.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  title text not null default 'New Advisory Session',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index conversations_household_idx on public.conversations (household_id);
create index conversations_created_at_idx on public.conversations (created_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system', 'tool')),
  content text not null,
  structured_payload jsonb,
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id);
create index messages_created_at_idx on public.messages (created_at asc);

-- Security: Enable and force Row Level Security
alter table public.conversations enable row level security;
alter table public.conversations force row level security;

alter table public.messages enable row level security;
alter table public.messages force row level security;

-- Revoke all permissions from anon
revoke all on public.conversations from anon;
revoke all on public.messages from anon;

-- Grant permissions to authenticated
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, update, delete on public.messages to authenticated;

-- Policies for conversations
create policy conversations_select_policy on public.conversations
  for select to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy conversations_insert_policy on public.conversations
  for insert to authenticated
  with check (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

create policy conversations_update_policy on public.conversations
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

create policy conversations_delete_policy on public.conversations
  for delete to authenticated
  using (
    household_id in (
      select household_id from public.household_memberships where user_id = auth.uid()
    )
  );

-- Policies for messages
create policy messages_select_policy on public.messages
  for select to authenticated
  using (
    conversation_id in (
      select id from public.conversations where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  );

create policy messages_insert_policy on public.messages
  for insert to authenticated
  with check (
    conversation_id in (
      select id from public.conversations where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  );

create policy messages_update_policy on public.messages
  for update to authenticated
  using (
    conversation_id in (
      select id from public.conversations where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  )
  with check (
    conversation_id in (
      select id from public.conversations where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  );

create policy messages_delete_policy on public.messages
  for delete to authenticated
  using (
    conversation_id in (
      select id from public.conversations where household_id in (
        select household_id from public.household_memberships where user_id = auth.uid()
      )
    )
  );
