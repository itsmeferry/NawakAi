-- NawakAi C3a blueprint coding: antrean job worker terisolasi.
-- Jalankan manual di Supabase SQL Editor master NawakAi.
-- Eksekusi build tidak pernah di Render BFF; worker Docker di luar
-- Render mengklaim job dan melaporkan event. Sebelum migrasi ini,
-- antrean berjalan in-process dan status dilaporkan jujur.
-- TANPA isi berkas/secret di tabel ini: hanya id, status, dan log ringkas.

create table if not exists public.studio_jobs (
  id text primary key,
  user_id text not null,
  workspace_id text not null,
  status text not null default 'waiting_worker'
    check (status in ('waiting_worker','queued','running','checking','building','completed','failed','cancelled')),
  steps text[] not null default '{}',
  worker_id text,
  error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  claimed_at timestamptz,
  completed_at timestamptz
);
create index if not exists idx_studio_jobs_user_created
  on public.studio_jobs (user_id, created_at desc);
create index if not exists idx_studio_jobs_status_created
  on public.studio_jobs (status, created_at);

create table if not exists public.studio_job_events (
  id bigint generated always as identity primary key,
  job_id text not null references public.studio_jobs (id) on delete cascade,
  seq int not null,
  status text not null,
  step text,
  level text not null default 'info',
  message text not null,
  created_at timestamptz not null default now(),
  unique (job_id, seq)
);

alter table public.studio_jobs enable row level security;
alter table public.studio_job_events enable row level security;
-- Tanpa policy publik: hanya service role server yang mengakses.
