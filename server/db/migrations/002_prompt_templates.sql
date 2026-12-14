-- NawakAi Prompt Templates Migration
-- File: server/db/migrations/002_prompt_templates.sql
-- Target: PostgreSQL 15+ / Supabase
-- Background CC0 prompt template store powering dynamic floating pills & silent enrichment

create table if not exists public.prompt_templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  act_title text not null,
  pill_label text not null,
  surface text not null check (surface in ('NGOBROL', 'STUDIO')),
  category text not null default 'general',
  prompt_body text not null,
  starter_text text,
  icon text not null default 'sparkles',
  is_featured boolean not null default false,
  is_custom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_prompt_templates_surface_featured
  on public.prompt_templates (surface, is_featured, updated_at desc);

create index if not exists idx_prompt_templates_category
  on public.prompt_templates (surface, category);

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_prompt_templates_updated_at') then
    create trigger trg_prompt_templates_updated_at before update on public.prompt_templates
      for each row execute function public.set_updated_at();
  end if;
end $$;

alter table public.prompt_templates enable row level security;
