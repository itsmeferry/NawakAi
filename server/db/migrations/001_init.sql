-- NawakAi Production Database Migration
-- File: server/db/migrations/001_init.sql
-- Target: PostgreSQL 15+ / Supabase
-- Covers: Gelombang 1 (Task #1 - #4) & Gelombang 2 (Task #5 - #7)

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. USERS
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  password_hash text,
  display_name text not null default 'Pengguna NawakAi',
  role text not null default 'member' check (role in ('member', 'guest', 'admin')),
  is_guest boolean not null default false,
  preferred_language text not null default 'id',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_email on public.users (email) where email is not null;

-- ---------------------------------------------------------------------------
-- 2. SESSIONS (Refresh Token Store - hashed only, never raw tokens)
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  refresh_token_hash text not null unique,
  device_label text not null default 'web',
  user_agent text,
  ip_address text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_sessions_user on public.sessions (user_id);
create index if not exists idx_sessions_expires on public.sessions (expires_at);

-- ---------------------------------------------------------------------------
-- 3. CONVERSATIONS
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  preview_text text not null default '',
  origin_surface text not null default 'Ngobrol' check (origin_surface in ('Ngobrol', 'Voice', 'Home')),
  pinned boolean not null default false,
  archived boolean not null default false,
  linked_task_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_conversations_user_updated on public.conversations (user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- 4. MESSAGES
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id text primary key,
  conversation_id text not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  tool_mode text,
  workflow text,
  combo_tier text,
  route_source text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created on public.messages (conversation_id, created_at asc);

-- ---------------------------------------------------------------------------
-- 5. PROJECTS (NawakStudio)
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  name text not null,
  type text not null default 'web' check (type in ('android', 'web', 'game', 'code', 'import')),
  goal text not null default '',
  template text not null default 'blank',
  status text not null default 'Draft' check (status in ('Draft', 'In progress', 'Needs review', 'Build ready')),
  plan_steps jsonb not null default '[]'::jsonb,
  files jsonb not null default '[]'::jsonb,
  logs jsonb not null default '[]'::jsonb,
  build_state text not null default 'idle' check (build_state in ('idle', 'building', 'ready')),
  linked_task_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_user_updated on public.projects (user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- 6. ATTACHMENTS & ARTIFACTS (Object Storage Metadata)
-- ---------------------------------------------------------------------------
create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  conversation_id text references public.conversations (id) on delete set null,
  storage_provider text not null default 'supabase' check (storage_provider in ('supabase', 's3', 'r2', 'local')),
  storage_key text not null unique,
  original_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  kind text not null default 'upload' check (kind in ('upload', 'pdf', 'docx', 'csv', 'xlsx', 'image', 'code', 'other')),
  sha256_hash text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_attachments_user_created on public.attachments (user_id, created_at desc);
create index if not exists idx_attachments_conversation on public.attachments (conversation_id);

-- ---------------------------------------------------------------------------
-- 7. JOBS (Persistent Server Job Queue)
-- ---------------------------------------------------------------------------
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  idempotency_key text not null,
  type text not null check (type in ('chat', 'document', 'image', 'research', 'studio_build')),
  title text not null,
  prompt text not null default '',
  origin_surface text not null default 'Ngobrol' check (origin_surface in ('Voice', 'Ngobrol', 'Studio')),
  status text not null default 'queued' check (status in ('queued', 'running', 'validating', 'completed', 'failed', 'cancelled')),
  progress integer not null default 0 check (progress between 0 and 100),
  payload jsonb not null default '{}'::jsonb,
  result jsonb,
  error_message text,
  attempts integer not null default 0,
  max_attempts integer not null default 3,
  conversation_id text,
  project_id text,
  artifact_id uuid references public.attachments (id) on delete set null,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

create index if not exists idx_jobs_user_status on public.jobs (user_id, status, created_at desc);

-- ---------------------------------------------------------------------------
-- 8. USAGE QUOTAS (Rate Limit & Daily Budget Control)
-- ---------------------------------------------------------------------------
create table if not exists public.usage_quotas (
  user_id uuid not null references public.users (id) on delete cascade,
  period_date date not null default current_date,
  chat_count integer not null default 0,
  document_count integer not null default 0,
  image_count integer not null default 0,
  research_count integer not null default 0,
  upload_bytes bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, period_date)
);

-- ---------------------------------------------------------------------------
-- 9. MODEL AUDIT LOGS (Internal Observability — never expose raw keys)
-- ---------------------------------------------------------------------------
create table if not exists public.model_audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id) on delete set null,
  job_id uuid references public.jobs (id) on delete set null,
  operation text not null,
  route_source text not null,
  model_name text,
  latency_ms integer,
  status text not null check (status in ('ok', 'fallback', 'error')),
  error_code text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.model_audit_logs (created_at desc);

-- ---------------------------------------------------------------------------
-- 10. UPDATED_AT TRIGGER
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_users_updated_at') then
    create trigger trg_users_updated_at before update on public.users
      for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_conversations_updated_at') then
    create trigger trg_conversations_updated_at before update on public.conversations
      for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_projects_updated_at') then
    create trigger trg_projects_updated_at before update on public.projects
      for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_jobs_updated_at') then
    create trigger trg_jobs_updated_at before update on public.jobs
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 11. SUPABASE ROW LEVEL SECURITY (RLS)
-- BFF connects with service_role key; policies protect direct PostgREST access.
-- ---------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.projects enable row level security;
alter table public.attachments enable row level security;
alter table public.jobs enable row level security;
alter table public.usage_quotas enable row level security;
alter table public.model_audit_logs enable row level security;

create policy "users_self_select" on public.users
  for select using (auth.uid() = id);
create policy "conversations_owner_all" on public.conversations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "messages_owner_all" on public.messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "projects_owner_all" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "attachments_owner_all" on public.attachments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "jobs_owner_all" on public.jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "usage_quotas_owner_select" on public.usage_quotas
  for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 12. SUPABASE STORAGE BUCKET (run in Supabase SQL Editor if using Storage)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('nawakai-artifacts', 'nawakai-artifacts', false)
on conflict (id) do nothing;
