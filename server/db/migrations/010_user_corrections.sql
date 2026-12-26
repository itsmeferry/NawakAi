-- NawakAi Fase 3: koreksi user sebagai kandidat dataset.
-- Hanya ditulis server untuk user terautentikasi + consent memori opt-in.
-- Teks sudah diredaksi server (rahasia/email/telepon) sebelum disimpan.
-- Jalankan manual di Supabase SQL Editor. Sebelum dijalankan, koreksi
-- tersimpan in-process dan storage='memory' dilaporkan jujur.

create table if not exists public.user_corrections (
  id text primary key,
  user_id text not null,
  prompt text not null,
  expected text not null default '',
  actual text not null default '',
  reasons jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  occurrences int not null default 1,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  suggested_action text not null default ''
);

create index if not exists idx_user_corrections_user_seen
  on public.user_corrections (user_id, last_seen_at desc);

alter table public.user_corrections enable row level security;
-- Tanpa policy publik: hanya service role server yang mengakses.
