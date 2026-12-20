-- 0004_reader_prefs.sql  (NOT applied yet: owner runs it in the Supabase SQL Editor)
-- Section 4: keep reader settings (theme, text size, spacing, font) on the account, so they follow the reader
-- to a new phone. Until this is run, settings live only in the browser (localStorage) and everything works.
-- Idempotent: safe to run twice.

alter table public.profiles add column if not exists reader_prefs jsonb not null default '{}'::jsonb;

-- small and well-formed only (no one can store megabytes in their profile)
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_reader_prefs_small') then
    alter table public.profiles add constraint profiles_reader_prefs_small
      check (jsonb_typeof(reader_prefs) = 'object' and pg_column_size(reader_prefs) < 1024);
  end if;
end $$;

-- The existing "edit own name" policy already lets a user update only their own profile row,
-- and the role-change guard trigger from 0001 still blocks role changes. Nothing else to grant.
