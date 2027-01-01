-- P4 Tugas Terjadwal pengguna terdaftar.
-- Jalankan manual di Supabase SQL Editor master NawakAi.
-- Sebelum migrasi, server jujur storage='memory' (in-process).
-- Tanpa policy publik: hanya service role server; pemilik mengakses
-- lewat endpoint BFF terautentikasi pengguna terdaftar.
create table if not exists public.scheduled_tasks (
  id text primary key,
  user_id text not null,
  title text not null,
  prompt text not null check (char_length(prompt) <= 2000),
  recurrence text not null check (recurrence in ('once','daily','weekly')),
  timezone text not null default 'Asia/Jakarta',
  next_run_at timestamptz,
  enabled boolean not null default true,
  last_run_at timestamptz,
  last_status text not null default 'never'
    check (last_status in ('never','running','completed','failed')),
  last_result text not null default '',
  run_count int not null default 0 check (run_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_scheduled_tasks_user_due
  on public.scheduled_tasks (user_id, enabled, next_run_at);
alter table public.scheduled_tasks enable row level security;
