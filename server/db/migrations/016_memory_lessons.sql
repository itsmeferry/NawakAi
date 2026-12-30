-- NawakAi M1 blueprint memori: skema pelajaran kesalahan.
-- Konteks -> letak salah -> seharusnya bagaimana, per pengguna.
-- Jalankan manual di Supabase SQL Editor master.
-- Sebelum dijalankan, pelajaran tersimpan in-process dan
-- storage='memory' dilaporkan jujur oleh BFF.
-- Pagar: hanya ditulis server untuk pengguna terautentikasi dengan
-- consent memori opt-in aktif; tamu tidak disimpan; permukaan hub
-- ditolak server dan tidak ada di check permukaan; teks diredaksi
-- server sebelum simpan; status awal pending, tidak ada perubahan
-- prompt/routing/jawaban otomatis dari tabel ini.

create table if not exists public.memory_lessons (
  id text primary key,
  user_id text not null,
  source text not null check (source in ('thumbs_down','user_correction','backtest_failure')),
  surface text not null check (surface in ('ngobrol','studio','voice','backtest')),
  category text not null default 'jawaban',
  context text not null,
  mistake text not null,
  should_be text not null,
  status text not null default 'pending' check (status in ('pending','active','rejected')),
  occurrences int not null default 1 check (occurrences >= 1),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '180 days')
);

create index if not exists idx_memory_lessons_user_seen
  on public.memory_lessons (user_id, last_seen_at desc);
create index if not exists idx_memory_lessons_user_status
  on public.memory_lessons (user_id, status);

alter table public.memory_lessons enable row level security;
-- Tanpa policy publik: hanya service role server yang mengakses.
-- Pemilik melihat/menghapus lewat endpoint BFF terautentikasi.
