-- 0005_reader.sql  (owner runs it in the Supabase SQL Editor. 0004 is kept for the store.)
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

-- ---------- Story ratings (Section 3): 1-5 stars at the end of a chapter ----------
-- One rating per reader per story (they can change it). Logged-in, email-confirmed readers only;
-- a writer cannot rate their own story. Averages are read through story_rating_stats() (server only).
create table if not exists public.ratings (
  user_id uuid not null references public.profiles on delete cascade,
  story_id bigint not null references public.stories on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, story_id)
);
create index if not exists ratings_story on public.ratings (story_id);
alter table public.ratings enable row level security;

-- auth.users is not readable by signed-in users, so the "confirmed account" check runs as definer
create or replace function public.is_confirmed() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from auth.users u where u.id = auth.uid() and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null));
$$;
grant execute on function public.is_confirmed() to authenticated;

drop policy if exists "own ratings read" on public.ratings;
create policy "own ratings read" on public.ratings for select using (user_id = auth.uid());
drop policy if exists "rate others' stories" on public.ratings;
create policy "rate others' stories" on public.ratings for insert with check (
  user_id = auth.uid()
  and public.is_confirmed()
  and not exists (select 1 from public.stories s where s.id = story_id and s.writer_id = auth.uid())
);
drop policy if exists "change own rating" on public.ratings;
create policy "change own rating" on public.ratings for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "remove own rating" on public.ratings;
create policy "remove own rating" on public.ratings for delete using (user_id = auth.uid());

create or replace function public.story_rating_stats(p_ids bigint[])
returns table (story_id bigint, avg_stars numeric, n bigint)
language sql stable security definer set search_path = public as $$
  select story_id, round(avg(stars)::numeric, 1), count(*) from ratings where story_id = any(p_ids) group by story_id;
$$;
revoke execute on function public.story_rating_stats(bigint[]) from public, anon, authenticated;
grant execute on function public.story_rating_stats(bigint[]) to service_role;

-- After running: set NEXT_PUBLIC_RATINGS=1 in .env.local / Vercel to show the stars.

-- ---------- Reading time (Section 3) ----------
-- Word count kept by Postgres itself, so cards can show "N min" without sending chapter text anywhere.
alter table public.chapters add column if not exists words integer
  generated always as (case when btrim(body) = '' then 0 else coalesce(array_length(regexp_split_to_array(btrim(body), '\s+'), 1), 0) end) stored;
grant select (words) on public.chapters to anon, authenticated;
