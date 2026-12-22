-- 0014_writer_signup.sql : anyone logged in can become a writer (self sign-up) + richer writer profile.
-- Idempotent: safe to run again. Run by hand in the Supabase SQL Editor (never `supabase db push`).
--
-- Sign-up itself runs on the server (app/become-a-writer/start/actions.ts) with the service role after its own checks
-- (logged in, not demo, role = reader, own-work box ticked). So no new insert policy for writers is needed here.
--  * writers: district, genres (max 3), youtube, writing_since: public profile fields the writer edits.
--  * writers: joined_via ('admin' | 'self'), originals_ack_at, reviewed_at: admin-only (guard below).
--    Self-joined writers with reviewed_at null are the admin "New writers" review list. Publishing is not blocked.

alter table public.writers add column if not exists district text;
alter table public.writers add column if not exists genres text[] not null default '{}';
alter table public.writers add column if not exists youtube text;
alter table public.writers add column if not exists writing_since int;
alter table public.writers add column if not exists joined_via text not null default 'admin';
alter table public.writers add column if not exists originals_ack_at timestamptz;
alter table public.writers add column if not exists reviewed_at timestamptz;

do $$ begin
  alter table public.writers add constraint writers_district_len check (district is null or length(district) <= 40);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.writers add constraint writers_genres_max3 check (cardinality(genres) <= 3);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.writers add constraint writers_youtube_len check (youtube is null or length(youtube) <= 80);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.writers add constraint writers_since_range check (writing_since is null or writing_since between 1950 and 2100);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.writers add constraint writers_joined_via_check check (joined_via in ('admin','self'));
exception when duplicate_object then null; end $$;

-- public profile columns (joined_via / originals_ack_at / reviewed_at stay private: the server reads them with the service role)
grant select (district, genres, youtube, writing_since) on public.writers to anon, authenticated;

-- a writer may edit their own profile, but not the admin-only fields (0003 + 0006 list + the new review fields)
create or replace function public.guard_writer_fields() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() or pg_trigger_depth() > 1 then return new; end if;
  if new.active is distinct from old.active
     or new.slug is distinct from old.slug
     or new.monetization_status is distinct from old.monetization_status
     or new.followers_count is distinct from old.followers_count
     or new.early_access_enabled is distinct from old.early_access_enabled
     or new.joined_via is distinct from old.joined_via
     or new.originals_ack_at is distinct from old.originals_ack_at
     or new.reviewed_at is distinct from old.reviewed_at
     or new.id is distinct from old.id then
    raise exception 'only an admin can change this field';
  end if;
  return new;
end $$;

create index if not exists writers_new_review on public.writers (created_at desc) where joined_via = 'self' and reviewed_at is null;
