-- 0011_home.sql: data for the new home page (Phase 4). Run by hand in the Supabase SQL Editor.
-- Idempotent: safe to run more than once.
--
--  1. home_banners      slider on the home page. Everyone reads the live ones; only admins (aal2) write.
--  2. daily_reads       one row per (reader, chapter, IST day). Feeds "trending now", "Top 10 this week" and the
--                       reading streak ONLY. month_report and the payout split keep using public.reads (premium
--                       reads); nothing here touches money.
--                       Rules: a reader sees only their own rows; writers get counts only, never who read;
--                       demo accounts (@thaal.invalid) and writers reading their own story are never counted;
--                       only logged-in readers are counted (anonymous visits are not).
--  3. reading_progress  last chapter per (reader, story) so "continue reading" follows the account across devices.
--  4. settings          home_moods and home_spotlight as JSON text.
-- Banner pictures go in the existing public "covers" bucket under banners/ (2 MB limit already set in 0009);
-- can_write_cover() already lets admins write any path and keeps writers in their own folder.

-- ---------- helpers ----------
create or replace function public.ist_day(t timestamptz default now()) returns date
language sql stable as $$ select (t at time zone 'Asia/Kolkata')::date $$;

create or replace function public.is_demo_user(p_user uuid) returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce((select email from auth.users where id = p_user), '') like '%@thaal.invalid'
$$;
revoke execute on function public.is_demo_user(uuid) from public, anon, authenticated;

-- ---------- 1. home_banners ----------
create table if not exists public.home_banners (
  id bigint generated always as identity primary key,
  kind text not null default 'custom' check (kind in ('story', 'book', 'membership', 'custom')),
  title text not null check (char_length(title) between 1 and 120),
  subtitle text check (char_length(subtitle) <= 240),
  title_en text check (char_length(title_en) <= 120),
  subtitle_en text check (char_length(subtitle_en) <= 240),
  button_label text check (char_length(button_label) <= 40),
  button_en text check (char_length(button_en) <= 40),
  -- our own path (/s/...) or an https address; never javascript:, data: or //host
  link text check (link is null or link ~ '^/[^/\\]' or link = '/' or link ~ '^https://[^\s]+$'),
  image_url text check (image_url is null or image_url ~ '^https://[^\s]+$' or image_url ~ '^/[^/\\]'),
  story_id bigint references public.stories on delete set null,
  effect text not null default 'none' check (effect in ('none', 'rain')),
  sort int not null default 0,
  active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index if not exists home_banners_live on public.home_banners (sort) where active;
alter table public.home_banners enable row level security;

drop policy if exists "banners read live" on public.home_banners;
create policy "banners read live" on public.home_banners for select
  using (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
drop policy if exists "banners admin read" on public.home_banners;
create policy "banners admin read" on public.home_banners for select to authenticated using (is_admin());
drop policy if exists "banners admin insert" on public.home_banners;
create policy "banners admin insert" on public.home_banners for insert to authenticated with check (is_admin());
drop policy if exists "banners admin update" on public.home_banners;
create policy "banners admin update" on public.home_banners for update to authenticated using (is_admin()) with check (is_admin());
drop policy if exists "banners admin delete" on public.home_banners;
create policy "banners admin delete" on public.home_banners for delete to authenticated using (is_admin());
revoke all on public.home_banners from anon, authenticated;
grant select on public.home_banners to anon, authenticated;
grant insert, update, delete on public.home_banners to authenticated;

-- ---------- 2. daily_reads ----------
create table if not exists public.daily_reads (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  chapter_id bigint not null references public.chapters on delete cascade,
  story_id bigint not null references public.stories on delete cascade,
  writer_id uuid not null references public.writers on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, chapter_id, day)
);
create index if not exists daily_reads_day_story on public.daily_reads (day, story_id);
create index if not exists daily_reads_user_day on public.daily_reads (user_id, day);
alter table public.daily_reads enable row level security;

drop policy if exists "daily reads own" on public.daily_reads;
create policy "daily reads own" on public.daily_reads for select to authenticated using (user_id = auth.uid());
-- no insert/update/delete policies: only record_daily_read() (service role) writes
revoke all on public.daily_reads from anon, authenticated;
grant select on public.daily_reads to authenticated;

-- Called by the server after a chapter's text was served to a logged-in reader.
create or replace function public.record_daily_read(p_user uuid, p_chapter bigint) returns void
language sql security definer set search_path = public as $$
  insert into daily_reads (user_id, day, chapter_id, story_id, writer_id)
  select p_user, ist_day(), c.id, s.id, s.writer_id
  from chapters c join stories s on s.id = c.story_id
  where c.id = p_chapter
    and c.status = 'published' and s.status = 'published'
    and s.writer_id <> p_user
    and not is_demo_user(p_user)
    and exists (select 1 from profiles where id = p_user)
    -- a locked chapter (premium, or members-first) counts only for members
    and ((not c.is_premium and (c.members_until is null or c.members_until <= now())) or is_member(p_user))
  on conflict do nothing;
$$;
revoke execute on function public.record_daily_read(uuid, bigint) from public, anon, authenticated;
grant execute on function public.record_daily_read(uuid, bigint) to service_role;

-- Distinct readers per published story over the last p_days IST days (today included). Counts only.
-- "Trending now" = 2 days, "Top 10 this week" = 7 days.
create or replace function public.trending_stories(p_days int default 7, p_limit int default 10)
returns table (story_id bigint, readers bigint)
language sql stable security definer set search_path = public as $$
  select d.story_id, count(distinct d.user_id) as readers
  from daily_reads d join stories s on s.id = d.story_id and s.status = 'published'
  where d.day > ist_day() - greatest(1, least(p_days, 31))
    and not is_demo_user(d.user_id)
  group by d.story_id
  order by readers desc, max(d.created_at) desc
  limit greatest(1, least(p_limit, 50));
$$;
revoke execute on function public.trending_stories(int, int) from public;
grant execute on function public.trending_stories(int, int) to anon, authenticated, service_role;

-- A writer's own story (or any story for an admin): readers and reads per day, last p_days. Counts only.
create or replace function public.story_read_counts(p_story bigint, p_days int default 30)
returns table (day date, readers bigint, reads bigint)
language sql stable security definer set search_path = public as $$
  select d.day, count(distinct d.user_id), count(*)
  from daily_reads d
  where d.story_id = p_story
    and d.day > ist_day() - greatest(1, least(p_days, 366))
    and (is_admin() or exists (select 1 from stories s where s.id = p_story and s.writer_id = auth.uid()))
  group by d.day order by d.day;
$$;
revoke execute on function public.story_read_counts(bigint, int) from public, anon;
grant execute on function public.story_read_counts(bigint, int) to authenticated, service_role;

-- The caller's reading streak: days in a row with at least one read. A streak stays alive until the end of
-- the next day, so "current" still counts yesterday's run before today's first read.
create or replace function public.my_streak()
returns table (current_days int, longest_days int, read_today boolean)
language sql stable security definer set search_path = public as $$
  with days as (select distinct day from daily_reads where user_id = auth.uid()),
  runs as (select day, day - (row_number() over (order by day))::int as grp from days),
  islands as (select min(day) as first_day, max(day) as last_day, count(*)::int as n from runs group by grp)
  select
    coalesce((select n from islands where last_day >= ist_day() - 1 order by last_day desc limit 1), 0),
    coalesce((select max(n) from islands), 0),
    exists (select 1 from days where day = ist_day());
$$;
revoke execute on function public.my_streak() from public, anon;
grant execute on function public.my_streak() to authenticated;

-- ---------- 3. reading_progress ----------
create table if not exists public.reading_progress (
  user_id uuid not null references public.profiles on delete cascade,
  story_id bigint not null references public.stories on delete cascade,
  chapter_id bigint not null references public.chapters on delete cascade,
  chapter_number int not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, story_id)
);
create index if not exists reading_progress_recent on public.reading_progress (user_id, updated_at desc);
alter table public.reading_progress enable row level security;

drop policy if exists "progress own read" on public.reading_progress;
create policy "progress own read" on public.reading_progress for select to authenticated using (user_id = auth.uid());
drop policy if exists "progress own delete" on public.reading_progress;
create policy "progress own delete" on public.reading_progress for delete to authenticated using (user_id = auth.uid());
-- writes only through save_progress(), which takes the story from the chapter itself
revoke all on public.reading_progress from anon, authenticated;
grant select, delete on public.reading_progress to authenticated;

create or replace function public.save_progress(p_chapter bigint) returns void
language sql security definer set search_path = public as $$
  insert into reading_progress (user_id, story_id, chapter_id, chapter_number, updated_at)
  select auth.uid(), c.story_id, c.id, c.number, now()
  from chapters c join stories s on s.id = c.story_id
  where c.id = p_chapter and c.status = 'published' and s.status = 'published'
    and auth.uid() is not null
    and coalesce(auth.jwt() ->> 'email', '') not like '%@thaal.invalid'
  on conflict (user_id, story_id) do update
    set chapter_id = excluded.chapter_id, chapter_number = excluded.chapter_number, updated_at = excluded.updated_at;
$$;
revoke execute on function public.save_progress(bigint) from public, anon;
grant execute on function public.save_progress(bigint) to authenticated;

-- ---------- 4. settings: moods and spotlight (JSON text, edited on /admin) ----------
insert into public.settings (key, value) values
  ('home_moods', '[{"ml":"പ്രണയം","en":"Love","genre":"Romance"},{"ml":"പേടിക്കാം","en":"Scary","genre":"Horror"},{"ml":"ഉദ്വേഗം","en":"Thrill","genre":"Thriller"},{"ml":"ചെറുകഥ","en":"Short","genre":"Short story"},{"ml":"കവിത","en":"Poems","genre":"Poems"},{"ml":"കുട്ടികൾക്ക്","en":"For kids","genre":"Kids"}]'),
  ('home_spotlight', '{}')
on conflict (key) do nothing;
