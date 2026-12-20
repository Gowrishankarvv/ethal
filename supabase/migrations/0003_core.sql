-- Thaal 0003_core: follows, featured stories, monetization badge, search + scale indexes, admin content query,
-- and two launch-blocker fixes (writers cannot change admin-only fields; phone sign-ups get a name).
-- Safe to run more than once. Run in Supabase → SQL Editor (needs 0001; 0002 is independent). Never `db push`.
-- Applied by the owner on 2026-12-21.

-- ---------- extensions ----------
create extension if not exists pg_trgm with schema extensions;

-- ---------- writers: admin-only fields ----------
alter table public.writers add column if not exists monetization_status text not null default 'none';
alter table public.writers add column if not exists followers_count int not null default 0;
do $$ begin
  alter table public.writers add constraint writers_monetization_status_check
    check (monetization_status in ('none','pending','approved','paused'));
exception when duplicate_object then null; end $$;
-- public columns (payout_upi stays hidden)
grant select (monetization_status, followers_count) on public.writers to anon, authenticated;

-- BLOCKER FIX: a writer may edit their own profile, but not active / slug / monetization / follower count.
-- Admins, the service role (auth.uid() is null) and our own triggers (pg_trigger_depth() > 1) may.
create or replace function public.guard_writer_fields() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() or pg_trigger_depth() > 1 then return new; end if;
  if new.active is distinct from old.active
     or new.slug is distinct from old.slug
     or new.monetization_status is distinct from old.monetization_status
     or new.followers_count is distinct from old.followers_count
     or new.id is distinct from old.id then
    raise exception 'only an admin can change this field';
  end if;
  return new;
end $$;
drop trigger if exists writers_guard_fields on public.writers;
create trigger writers_guard_fields before update on public.writers for each row execute function public.guard_writer_fields();

-- ---------- stories: featured on home (admin only) ----------
alter table public.stories add column if not exists featured_at timestamptz;
create or replace function public.guard_story_fields() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() or pg_trigger_depth() > 1 then return new; end if;
  if tg_op = 'INSERT' then
    new.featured_at := null;
  elsif new.featured_at is distinct from old.featured_at or new.writer_id is distinct from old.writer_id then
    raise exception 'only an admin can change this field';
  end if;
  return new;
end $$;
drop trigger if exists stories_guard_fields on public.stories;
create trigger stories_guard_fields before insert or update on public.stories for each row execute function public.guard_story_fields();

-- ---------- follows ----------
create table if not exists public.follows (
  follower_id uuid not null references public.profiles on delete cascade,
  writer_id uuid not null references public.writers on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, writer_id),
  check (follower_id <> writer_id)
);
create index if not exists follows_writer on public.follows (writer_id, created_at desc);
alter table public.follows enable row level security;
drop policy if exists "follows own read" on public.follows;
create policy "follows own read" on public.follows for select using (follower_id = auth.uid() or writer_id = auth.uid() or is_admin());
drop policy if exists "follows own insert" on public.follows;
create policy "follows own insert" on public.follows for insert with check (follower_id = auth.uid());
drop policy if exists "follows own delete" on public.follows;
create policy "follows own delete" on public.follows for delete using (follower_id = auth.uid() or is_admin());

-- keep writers.followers_count in step (cheap to read on every card, 700+ writers)
create or replace function public.follows_count() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update writers set followers_count = followers_count + 1 where id = new.writer_id;
  elsif tg_op = 'DELETE' then
    update writers set followers_count = greatest(followers_count - 1, 0) where id = old.writer_id;
  end if;
  return null;
end $$;
drop trigger if exists follows_count_trg on public.follows;
create trigger follows_count_trg after insert or delete on public.follows for each row execute function public.follows_count();
-- correct any drift (safe to re-run)
update public.writers w set followers_count = coalesce((select count(*) from public.follows f where f.writer_id = w.id), 0)
 where followers_count is distinct from coalesce((select count(*) from public.follows f where f.writer_id = w.id), 0);

-- ---------- indexes for 700 writers / 1000+ stories ----------
create index if not exists stories_published_updated on public.stories (updated_at desc) where status = 'published';
create index if not exists stories_writer on public.stories (writer_id);
create index if not exists stories_genre on public.stories (genre);
create index if not exists stories_featured on public.stories (featured_at desc) where featured_at is not null;
create index if not exists stories_title_trgm on public.stories using gin (title extensions.gin_trgm_ops);
create index if not exists writers_pen_name_trgm on public.writers using gin (pen_name extensions.gin_trgm_ops);
create index if not exists reads_month_chapter on public.reads (month, chapter_id);

-- ---------- reads per story this month (server only) ----------
create or replace function public.story_month_reads(p_month text, p_writer uuid default null)
returns table (story_id bigint, reads bigint) language sql stable security definer set search_path = public as $$
  select c.story_id, count(*)::bigint
  from reads r join chapters c on c.id = r.chapter_id
  where r.month = p_month and (p_writer is null or r.writer_id = p_writer)
  group by c.story_id;
$$;
revoke execute on function public.story_month_reads(text, uuid) from public, anon, authenticated;
grant execute on function public.story_month_reads(text, uuid) to service_role;

-- ---------- /admin/content: search, filter, sort, page in one query (server only, after an admin check) ----------
create or replace function public.admin_content(
  p_q text default null, p_genre text default null, p_status text default null, p_monetized text default null,
  p_sort text default 'newest', p_month text default null, p_limit int default 25, p_offset int default 0)
returns table (id bigint, slug text, title text, genre text, status text, featured_at timestamptz, updated_at timestamptz,
               writer_id uuid, pen_name text, writer_slug text, monetization_status text,
               chapters bigint, reads bigint, total bigint)
language sql stable security definer set search_path = public, extensions as $$
  with r as (
    select c.story_id, count(*) as n from reads x join chapters c on c.id = x.chapter_id
    where x.month = coalesce(p_month, ist_month()) group by c.story_id
  ), ch as (
    select story_id, count(*) as n from chapters group by story_id
  )
  select s.id, s.slug, s.title, s.genre, s.status, s.featured_at, s.updated_at,
         w.id, w.pen_name, w.slug, w.monetization_status,
         coalesce(ch.n, 0), coalesce(r.n, 0), count(*) over ()
  from stories s
  join writers w on w.id = s.writer_id
  left join r on r.story_id = s.id
  left join ch on ch.story_id = s.id
  where (coalesce(p_q, '') = '' or s.title ilike '%' || p_q || '%' or w.pen_name ilike '%' || p_q || '%')
    and (coalesce(p_genre, '') = '' or s.genre = p_genre)
    and (coalesce(p_status, '') = '' or s.status = p_status or (p_status = 'featured' and s.featured_at is not null))
    and (coalesce(p_monetized, '') = '' or (p_monetized = 'yes') = (w.monetization_status = 'approved'))
  order by
    case when p_sort = 'reads' then coalesce(r.n, 0) end desc nulls last,
    case when p_sort = 'title' then s.title end asc,
    s.updated_at desc, s.id desc
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
$$;
revoke execute on function public.admin_content(text, text, text, text, text, text, int, int) from public, anon, authenticated;
grant execute on function public.admin_content(text, text, text, text, text, text, int, int) to service_role;

-- ---------- BLOCKER FIX: phone sign-ups got an empty display name ----------
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
                           nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
                           'Reader'))
  on conflict do nothing;
  return new;
end $$;
update public.profiles set display_name = 'Reader' where trim(display_name) = '';
