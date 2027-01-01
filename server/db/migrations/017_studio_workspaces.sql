-- NawakAi C1 blueprint coding: workspace proyek persisten NawakStudio.
-- Jalankan manual di Supabase SQL Editor master NawakAi.
-- Sebelum dijalankan, workspace berjalan in-process dan BFF melaporkan
-- storage='memory' dengan jujur. Tahap ini tanpa eksekusi: tidak ada
-- build/install/run di Render; sandbox nyata tahap C3 di worker terpisah.
-- Pagar: hanya server (service role) yang mengakses; route Studio wajib
-- pengguna terdaftar, tamu ditolak; kuota coding 5 aksi/hari ditegakkan
-- server. Berkas adalah milik pengguna sendiri, terlihat dan bisa dihapus.

create table if not exists public.studio_workspaces (
  id text primary key,
  user_id text not null,
  name text not null,
  template text not null default 'web'
    check (template in ('web','android-capacitor','import','blank')),
  current_files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_studio_workspaces_user
  on public.studio_workspaces (user_id, updated_at desc);

create table if not exists public.studio_files (
  workspace_id text not null references public.studio_workspaces(id) on delete cascade,
  user_id text not null,
  path text not null,
  language text not null default 'text',
  content text not null,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, path)
);
create index if not exists idx_studio_files_user
  on public.studio_files (user_id);

create table if not exists public.studio_snapshots (
  id text primary key,
  workspace_id text not null references public.studio_workspaces(id) on delete cascade,
  user_id text not null,
  label text not null default 'Snapshot',
  files jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_studio_snapshots_workspace
  on public.studio_snapshots (workspace_id, created_at desc);
create index if not exists idx_studio_snapshots_user
  on public.studio_snapshots (user_id, created_at desc);

alter table public.studio_workspaces enable row level security;
alter table public.studio_files enable row level security;
alter table public.studio_snapshots enable row level security;
-- Tanpa policy publik: hanya service role server yang mengakses.
-- Pemilik melihat/menghapus lewat endpoint BFF pengguna terdaftar.
