-- NawakAi Hub fase 0: kuota harian, nonce anti-replay, idempotency.
-- Jalankan manual di Supabase SQL Editor master SEBELUM HUB_ENABLED=true.
-- Tanpa migration ini permukaan berbiaya hub fail-closed (502).
-- Tidak ada isi percakapan/konteks/data warga yang disimpan di sini.

create table if not exists public.hub_usage_daily (
  day date not null,
  scope_type text not null check (scope_type in ('app','tenant','user')),
  scope_id text not null,
  surface text not null default 'chat',
  used int not null default 0 check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (day, scope_type, scope_id, surface)
);

create table if not exists public.hub_nonce (
  key_id text not null,
  nonce text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (key_id, nonce)
);
create index if not exists idx_hub_nonce_expires on public.hub_nonce (expires_at);

create table if not exists public.hub_idempotency (
  key_id text not null,
  idempotency_key text not null,
  body_hash text not null,
  status text not null default 'pending' check (status in ('pending','completed')),
  response jsonb,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (key_id, idempotency_key)
);
create index if not exists idx_hub_idempotency_expires
  on public.hub_idempotency (expires_at);

alter table public.hub_usage_daily enable row level security;
alter table public.hub_nonce enable row level security;
alter table public.hub_idempotency enable row level security;
-- Tanpa policy publik: hanya service role server yang mengakses.

-- Klaim nonce atomik; nonce kedaluwarsa boleh dipakai ulang.
create or replace function public.hub_claim_nonce(
  p_key_id text, p_nonce text, p_expires_at timestamptz
) returns boolean
language plpgsql
as $$
declare
  v_inserted int;
begin
  delete from public.hub_nonce
   where key_id = p_key_id and nonce = p_nonce and expires_at <= now();
  insert into public.hub_nonce (key_id, nonce, expires_at)
  values (p_key_id, p_nonce, p_expires_at)
  on conflict (key_id, nonce) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted > 0;
end;
$$;

create or replace function public.hub_get_usage(
  p_day date, p_app_id text, p_tenant_id text, p_user_hash text
) returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'app_used', coalesce((select sum(used) from public.hub_usage_daily
      where day = p_day and scope_type = 'app' and scope_id = p_app_id), 0),
    'tenant_used', coalesce((select sum(used) from public.hub_usage_daily
      where day = p_day and scope_type = 'tenant'
        and scope_id = p_app_id || ':' || p_tenant_id), 0),
    'user_used', case when p_user_hash is null then null else
      coalesce((select sum(used) from public.hub_usage_daily
        where day = p_day and scope_type = 'user'
          and scope_id = p_app_id || ':' || p_tenant_id || ':' || p_user_hash), 0)
      end
  );
$$;

-- Charge atomik tiga lapis (app/tenant/user) dengan advisory lock per
-- app+tenant+hari agar dua request bersamaan tidak melewati batas.
create or replace function public.hub_charge_usage(
  p_day date, p_app_id text, p_tenant_id text, p_user_hash text,
  p_surface text, p_charge int,
  p_app_limit int, p_tenant_limit int, p_user_limit int
) returns jsonb
language plpgsql
as $$
declare
  v_app int; v_tenant int; v_user int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_app_id || ':' || p_tenant_id || ':' || p_day::text, 0));
  select coalesce(sum(used),0) into v_app from public.hub_usage_daily
   where day = p_day and scope_type = 'app' and scope_id = p_app_id;
  select coalesce(sum(used),0) into v_tenant from public.hub_usage_daily
   where day = p_day and scope_type = 'tenant' and scope_id = p_app_id || ':' || p_tenant_id;
  select coalesce(sum(used),0) into v_user from public.hub_usage_daily
   where day = p_day and scope_type = 'user'
     and scope_id = p_app_id || ':' || p_tenant_id || ':' || p_user_hash;

  if v_app + p_charge > p_app_limit
     or v_tenant + p_charge > p_tenant_limit
     or v_user + p_charge > p_user_limit then
    return jsonb_build_object('ok', false, 'app_used', v_app,
      'tenant_used', v_tenant, 'user_used', v_user);
  end if;

  insert into public.hub_usage_daily (day, scope_type, scope_id, surface, used)
  values
    (p_day, 'app', p_app_id, p_surface, p_charge),
    (p_day, 'tenant', p_app_id || ':' || p_tenant_id, p_surface, p_charge),
    (p_day, 'user', p_app_id || ':' || p_tenant_id || ':' || p_user_hash, p_surface, p_charge)
  on conflict (day, scope_type, scope_id, surface)
  do update set used = public.hub_usage_daily.used + excluded.used, updated_at = now();

  return jsonb_build_object('ok', true, 'app_used', v_app + p_charge,
    'tenant_used', v_tenant + p_charge, 'user_used', v_user + p_charge);
end;
$$;
