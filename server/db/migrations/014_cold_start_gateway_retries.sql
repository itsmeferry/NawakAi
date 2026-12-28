-- NawakAi 0.13 tahap 2: kolom retry gateway pada ringkasan run.
-- Jalankan manual di Supabase SQL Editor master.
-- Sebelum migration ini dijalankan, server tetap jalan: insert dengan
-- kolom baru gagal lalu dicoba ulang tanpa kolom voice/retry, jadi
-- pencatatan lama tetap persisten dan jawaban tidak pernah gagal.
-- TANPA isi percakapan: hanya jumlah retry 502/503 per run.

alter table public.harness_run_summaries
  add column if not exists gateway_retries int not null default 0
    check (gateway_retries >= 0);
