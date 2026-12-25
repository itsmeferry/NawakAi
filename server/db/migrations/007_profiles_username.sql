-- Langkah 4 Login: username unik untuk signup.
-- Jalankan MANUAL oleh Ferry di Supabase SQL Editor setelah 006.
-- Aman dijalankan ulang (idempotent).
alter table public.profiles add column if not exists username text;
create unique index if not exists profiles_username_unique
  on public.profiles (lower(username)) where username is not null;
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_username_format'
  ) then
    alter table public.profiles add constraint profiles_username_format
      check (username is null or username ~ '^[a-z][a-z0-9_.]{3,19}$');
  end if;
end $$;
-- Cek ketersediaan dari client (RLS own-row tetap berlaku untuk baca
-- profil; untuk cek username orang lain RPC security definer terbatas):
create or replace function public.username_available(candidate text)
returns boolean language sql security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(candidate));
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;
