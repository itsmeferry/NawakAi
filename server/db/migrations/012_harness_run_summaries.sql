-- NawakAi harness tahap 5: ringkasan run persisten + cost accounting.
-- Jalankan manual di Supabase SQL Editor master.
-- Sebelum migration ini dijalankan, server tetap jalan: pencatatan
-- ringkasan menjadi no-op tercatat (persistFailures di diagnostics),
-- jawaban pengguna tidak pernah gagal karenanya.
-- TANPA isi: tidak ada prompt, jawaban, argumen tool, PII, atau secret
-- di tabel ini, hanya metadata run.

create table if not exists public.harness_run_summaries (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  surface text not null,
  tier text not null,
  branch text not null default 'chat',
  provider text not null,
  model text,
  route_source text,
  tool_iterations int not null default 0 check (tool_iterations >= 0),
  tools_used text[] not null default '{}',
  permission_effect text,
  compaction_turns int not null default 0 check (compaction_turns >= 0),
  qa_status text,
  latency_ms int not null default 0 check (latency_ms >= 0),
  input_tokens int not null default 0 check (input_tokens >= 0),
  output_tokens int not null default 0 check (output_tokens >= 0),
  tokens_estimated boolean not null default true,
  estimated_cost_usd numeric,
  cost_note text not null default ''
);
create index if not exists idx_harness_run_summaries_created
  on public.harness_run_summaries (created_at desc);

alter table public.harness_run_summaries enable row level security;
-- Tanpa policy publik: hanya service role server yang mengakses.

-- Retensi 30 hari. Jalankan berkala (mis. pg_cron bila tersedia):
--   delete from public.harness_run_summaries
--    where created_at < now() - interval '30 days';
