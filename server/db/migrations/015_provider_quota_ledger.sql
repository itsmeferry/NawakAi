-- NawakAi blueprint F1: buku kuota persisten per provider+model.
-- Jalankan manual di Supabase SQL Editor master.
-- Sebelum migration ini dijalankan, server tetap jalan: pencatatan
-- kuota menjadi no-op tercatat (persistFailures di diagnostics),
-- jawaban pengguna tidak pernah gagal karenanya.
-- TANPA isi: tidak ada prompt, jawaban, PII, atau secret di tabel ini,
-- hanya label provider/model dan angka pemakaian harian (jendela UTC).

create table if not exists public.provider_quota_ledger (
  provider text not null,
  model text not null default '',
  window_day date not null,
  requests int not null default 0 check (requests >= 0),
  successes int not null default 0 check (successes >= 0),
  failures int not null default 0 check (failures >= 0),
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  last_status int,
  last_error_code text,
  cooldown_until timestamptz,
  retry_after_until timestamptz,
  updated_at timestamptz not null default now(),
  primary key (provider, model, window_day)
);
create index if not exists idx_provider_quota_ledger_day
  on public.provider_quota_ledger (window_day desc);

alter table public.provider_quota_ledger enable row level security;
-- Tanpa policy publik: hanya service role server yang mengakses.

-- Tambah pemakaian secara atomik; cooldown/Retry-After hanya maju,
-- tidak pernah mundur oleh delta yang lebih lama.
create or replace function public.record_provider_quota_usage(
  p_provider text,
  p_model text,
  p_window_day date,
  p_requests int,
  p_successes int,
  p_failures int,
  p_input_tokens bigint,
  p_output_tokens bigint,
  p_last_status int,
  p_last_error_code text,
  p_cooldown_until timestamptz,
  p_retry_after_until timestamptz
) returns void
language sql
as $$
  insert into public.provider_quota_ledger as q (
    provider, model, window_day, requests, successes, failures,
    input_tokens, output_tokens, last_status, last_error_code,
    cooldown_until, retry_after_until, updated_at
  ) values (
    p_provider, coalesce(p_model, ''), p_window_day,
    greatest(p_requests, 0), greatest(p_successes, 0), greatest(p_failures, 0),
    greatest(p_input_tokens, 0), greatest(p_output_tokens, 0),
    p_last_status, p_last_error_code, p_cooldown_until, p_retry_after_until, now()
  )
  on conflict (provider, model, window_day) do update set
    requests = q.requests + greatest(p_requests, 0),
    successes = q.successes + greatest(p_successes, 0),
    failures = q.failures + greatest(p_failures, 0),
    input_tokens = q.input_tokens + greatest(p_input_tokens, 0),
    output_tokens = q.output_tokens + greatest(p_output_tokens, 0),
    last_status = coalesce(p_last_status, q.last_status),
    last_error_code = coalesce(p_last_error_code, q.last_error_code),
    cooldown_until = greatest(q.cooldown_until, p_cooldown_until),
    retry_after_until = greatest(q.retry_after_until, p_retry_after_until),
    updated_at = now();
$$;

revoke all on function public.record_provider_quota_usage(
  text, text, date, int, int, int, bigint, bigint, int, text, timestamptz, timestamptz
) from public, anon, authenticated;
grant execute on function public.record_provider_quota_usage(
  text, text, date, int, int, int, bigint, bigint, int, text, timestamptz, timestamptz
) to service_role;

-- Retensi 90 hari. Jalankan berkala (mis. pg_cron bila tersedia):
--   delete from public.provider_quota_ledger
--    where window_day < current_date - interval '90 days';
