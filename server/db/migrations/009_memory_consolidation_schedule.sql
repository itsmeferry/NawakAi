-- NawakAi Memory Consolidation Schedule (Fase 2)
-- File: server/db/migrations/009_memory_consolidation_schedule.sql
-- Menambah last_consolidated_at ke user_memory_consent (migration 005)
-- agar scheduler server + trigger app tahu kapan user opt-in terakhir
-- dikonsolidasi (maks 1x/24 jam).
-- Jalankan manual di Supabase SQL Editor. Sebelum dijalankan, konsolidasi
-- tetap jalan: due-check memakai cache in-process dan storage='memory'
-- dilaporkan jujur untuk penanda jadwalnya.

alter table public.user_memory_consent
  add column if not exists last_consolidated_at timestamptz;

create index if not exists idx_user_memory_consent_enabled_consolidated
  on public.user_memory_consent (enabled, last_consolidated_at);
