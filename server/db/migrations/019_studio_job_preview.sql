-- NawakAi C3b blueprint coding: loop perbaikan + preview golden tasks.
-- Jalankan manual di Supabase SQL Editor master NawakAi, setelah 018.
-- Preview disajikan worker dari origin terpisah tanpa token NawakAi;
-- screenshot Playwright diambil di worker, tabel hanya menyimpan rujukan.
-- TANPA isi berkas/secret: hanya status iterasi dan rujukan preview.

alter table public.studio_jobs
  add column if not exists repair_iteration int not null default 0
    check (repair_iteration >= 0 and repair_iteration <= 3),
  add column if not exists preview_url text,
  add column if not exists screenshot_ref text;

-- Status previewing/repairing untuk mesin status blueprint 10.3.
alter table public.studio_jobs drop constraint if exists studio_jobs_status_check;
alter table public.studio_jobs add constraint studio_jobs_status_check
  check (status in ('waiting_worker','queued','running','checking','building',
                    'previewing','repairing','completed','failed','cancelled'));
