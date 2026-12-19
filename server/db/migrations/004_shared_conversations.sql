-- NawakAi Public Read-Only Shared Conversations Migration
-- File: server/db/migrations/004_shared_conversations.sql
-- Target: PostgreSQL 15+ / Supabase
-- Powers ChatGPT/Gemini-style read-only public links (/s/:shareId) for NawakNgobrol & NawakStudio.

create table if not exists public.shared_conversations (
  id text primary key,
  surface text not null default 'ngobrol' check (surface in ('ngobrol', 'studio')),
  owner_user_id text nullable,
  conversation_id text nullable,
  title text not null,
  messages jsonb not null default '[]'::jsonb,
  files jsonb nullable,
  created_at timestamptz not null default now(),
  expires_at timestamptz nullable,
  is_revoked boolean not null default false
);

create index if not exists idx_shared_conversations_active_created
  on public.shared_conversations (is_revoked, created_at desc);

create index if not exists idx_shared_conversations_owner
  on public.shared_conversations (owner_user_id, created_at desc);

alter table public.shared_conversations enable row level security;

-- NOTE:
-- All reads/writes are performed exclusively by the Render BFF server using SUPABASE_SERVICE_ROLE_KEY.
-- Keep RLS enabled with no anonymous write policies so shared snapshots remain immutable from clients.
