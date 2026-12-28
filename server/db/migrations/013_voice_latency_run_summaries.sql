-- NawakAi 0.13 tahap 1: kolom latensi voice pada ringkasan run.
-- Jalankan manual di Supabase SQL Editor master.
-- Sebelum migration ini dijalankan, server tetap jalan: insert dengan
-- kolom voice gagal lalu dicoba ulang tanpa kolom voice, jadi
-- pencatatan lama tetap persisten dan jawaban tidak pernah gagal.
-- TANPA isi percakapan: hanya angka latensi, sumber TTS, cold start.

alter table public.harness_run_summaries
  add column if not exists first_token_ms int check (first_token_ms is null or first_token_ms >= 0),
  add column if not exists first_tts_ms int check (first_tts_ms is null or first_tts_ms >= 0),
  add column if not exists voice_total_ms int check (voice_total_ms is null or voice_total_ms >= 0),
  add column if not exists tts_source text,
  add column if not exists cold_start boolean not null default false;
