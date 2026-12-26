-- NawakAi Memory Consolidation (Fase 1)
-- File: server/db/migrations/008_memory_consolidation.sql
-- Menambah kind episodik/semantik/prosedural, confidence, source_count,
-- dan expires_at ke user_memory_items (migration 005).
-- Jalankan manual di Supabase SQL Editor. Sebelum dijalankan, konsolidasi
-- tetap jalan dengan fallback in-process dan storage='memory' dilaporkan
-- jujur oleh BFF — tidak diklaim persisten.

alter table public.user_memory_items
  add column if not exists kind text
    check (kind in ('episodic', 'semantic', 'procedural')),
  add column if not exists confidence double precision
    check (confidence >= 0 and confidence <= 1),
  add column if not exists source_count integer not null default 1,
  add column if not exists expires_at timestamptz;

create index if not exists idx_user_memory_items_user_kind
  on public.user_memory_items (user_id, kind);
