-- P3 NawakSkill pribadi: opt-in + skill buatan pengguna terdaftar.
-- Jalankan manual di Supabase SQL Editor master NawakAi.
-- Sebelum migrasi, server jujur storage='memory' (in-process).
-- Tanpa policy publik: hanya service role server; pemilik mengakses
-- lewat endpoint BFF terautentikasi pengguna terdaftar.
create table if not exists public.personal_skill_consent (
  user_id text primary key,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.personal_skill_consent enable row level security;

create table if not exists public.personal_skills (
  id text primary key,
  user_id text not null,
  handle text not null check (handle ~ '^[a-z0-9][a-z0-9_-]{1,39}$'),
  name text not null,
  description text not null default '',
  category text not null default 'Productivity',
  instruction text not null check (char_length(instruction) <= 2000),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, handle)
);
create index if not exists idx_personal_skills_user_updated
  on public.personal_skills (user_id, updated_at desc);
alter table public.personal_skills enable row level security;
