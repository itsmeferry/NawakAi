-- NawakAi Opt-In Long-Term Memory Migration
-- File: server/db/migrations/005_user_memory.sql
-- Target: PostgreSQL 15+ / Supabase
-- Powers strict opt-in memory: nothing is stored or retrieved for a user
-- until they explicitly enable consent, and revoking consent immediately
-- blocks listing/retrieval (items are kept until the user clears them).
--
-- NOTE on user_id: intentionally TEXT with NO foreign key to public.users.
-- The BFF auth subject (req.auth.sub) may come from an external identity
-- provider rather than a row in public.users, so an FK would reject
-- legitimate memory writes for externally-authenticated users. Ownership
-- is enforced in the BFF by always scoping queries to req.auth.sub.

create table if not exists public.user_memory_consent (
  user_id text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.user_memory_items (
  id text primary key,
  user_id text not null,
  content text not null,
  category text not null default 'preference'
    check (category in ('preference', 'project', 'fact', 'workflow')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_memory_items_user_created
  on public.user_memory_items (user_id, created_at desc);

alter table public.user_memory_consent enable row level security;
alter table public.user_memory_items enable row level security;

-- NOTE:
-- All reads/writes are performed exclusively by the Render BFF server using
-- SUPABASE_SERVICE_ROLE_KEY (same model as 004_shared_conversations.sql).
-- Keep RLS enabled with no anonymous/authenticated client policies so memory
-- rows are only reachable through the BFF's requireAuth memory endpoints.
-- Until this migration is applied, the BFF falls back to in-process memory
-- storage and reports storage='memory' in its responses.
