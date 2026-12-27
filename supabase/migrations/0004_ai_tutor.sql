-- =============================================================================
-- AI Tutor Conversations & Messages
-- Migration: 0004_ai_tutor.sql
-- =============================================================================

-- -----------------------------------------------------------------------------
-- ai_tutor_conversations
-- -----------------------------------------------------------------------------
create table public.ai_tutor_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'AI Tutor Conversation',
  last_message_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- ai_tutor_messages
-- -----------------------------------------------------------------------------
create table public.ai_tutor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_tutor_conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------
create index idx_ai_tutor_conversations_user_id on public.ai_tutor_conversations (user_id);
create index idx_ai_tutor_conversations_last_message on public.ai_tutor_conversations (last_message_at desc);
create index idx_ai_tutor_messages_conversation_id on public.ai_tutor_messages (conversation_id, created_at asc);
create index idx_ai_tutor_messages_user_id on public.ai_tutor_messages (user_id);

-- -----------------------------------------------------------------------------
-- Updated-at trigger
-- -----------------------------------------------------------------------------
create trigger set_updated_at_ai_tutor_conversations
before update on public.ai_tutor_conversations
for each row
execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.ai_tutor_conversations enable row level security;
alter table public.ai_tutor_messages enable row level security;

create policy "ai_tutor_conversations_select_own" on public.ai_tutor_conversations
  for select to authenticated using (user_id = auth.uid());
create policy "ai_tutor_conversations_insert_own" on public.ai_tutor_conversations
  for insert to authenticated with check (user_id = auth.uid());
create policy "ai_tutor_conversations_update_own" on public.ai_tutor_conversations
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "ai_tutor_conversations_delete_own" on public.ai_tutor_conversations
  for delete to authenticated using (user_id = auth.uid());

create policy "ai_tutor_messages_select_own" on public.ai_tutor_messages
  for select to authenticated using (user_id = auth.uid());
create policy "ai_tutor_messages_insert_own" on public.ai_tutor_messages
  for insert to authenticated with check (user_id = auth.uid());
create policy "ai_tutor_messages_update_own" on public.ai_tutor_messages
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "ai_tutor_messages_delete_own" on public.ai_tutor_messages
  for delete to authenticated using (user_id = auth.uid());
