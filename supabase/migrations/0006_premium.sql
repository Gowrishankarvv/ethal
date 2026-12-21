-- 0006_premium.sql: Section 5, premium features (early access for members).
-- Run AFTER 0005_reader.sql, in the Supabase SQL Editor. Safe to run more than once.
--
-- What it does:
--  1. writers.early_access_enabled: admin-only switch. Monetized writers (status 'approved') get early access
--     automatically, without the switch.
--  2. chapters.members_until: a free chapter is members-only until this time, then opens for everyone by itself
--     (the read rule compares with now(), so no cron job is needed).
--  3. The "chapters read" rule treats an early-access chapter like a premium one until members_until.
--  4. chapter_index (the public table of contents) shows members_until, so pages can show the badge and date.
--  5. record_read counts early-access reads by members as premium reads, so they enter the writers' split.

-- ---------- 1. writers.early_access_enabled ----------
alter table public.writers add column if not exists early_access_enabled boolean not null default false;
grant select (early_access_enabled) on public.writers to anon, authenticated;

-- the 0003 guard, plus early_access_enabled: a writer cannot switch it on for themself
create or replace function public.guard_writer_fields() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_admin() or pg_trigger_depth() > 1 then return new; end if;
  if new.active is distinct from old.active
     or new.slug is distinct from old.slug
     or new.monetization_status is distinct from old.monetization_status
     or new.followers_count is distinct from old.followers_count
     or new.early_access_enabled is distinct from old.early_access_enabled
     or new.id is distinct from old.id then
    raise exception 'only an admin can change this field';
  end if;
  return new;
end $$;

create or replace function public.early_access_allowed(p_writer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select w.early_access_enabled or w.monetization_status = 'approved' from writers w where w.id = p_writer), false);
$$;
grant execute on function public.early_access_allowed(uuid) to anon, authenticated;

-- ---------- 2. chapters.members_until ----------
alter table public.chapters add column if not exists members_until timestamptz;

-- writers may set it only when early access is on for them, and at most 30 days ahead.
-- Premium chapters are members-only anyway, so members_until is cleared on them.
create or replace function public.guard_chapter_early() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.is_premium then new.members_until := null; return new; end if;
  if new.members_until is null then return new; end if;
  if tg_op = 'UPDATE' and new.members_until is not distinct from old.members_until then return new; end if;
  if auth.uid() is null or is_admin() or pg_trigger_depth() > 1 then return new; end if;
  if not early_access_allowed((select s.writer_id from stories s where s.id = new.story_id)) then
    raise exception 'early access is not on for this writer';
  end if;
  if new.members_until > now() + interval '30 days' then
    raise exception 'early access can last at most 30 days';
  end if;
  return new;
end $$;
drop trigger if exists chapters_guard_early on public.chapters;
create trigger chapters_guard_early before insert or update on public.chapters for each row execute function public.guard_chapter_early();

-- ---------- 3. read rule ----------
drop policy if exists "chapters read" on public.chapters;
create policy "chapters read" on public.chapters for select using (
  (status = 'published' and exists (select 1 from stories s where s.id = story_id and s.status = 'published')
     and ((not is_premium and (members_until is null or members_until <= now())) or is_member()))
  or exists (select 1 from stories s where s.id = story_id and (s.writer_id = auth.uid() or is_admin()))
);

-- ---------- 4. table of contents ----------
-- same columns as 0001 in the same order, members_until added at the end
create or replace view public.chapter_index with (security_invoker = false) as
  select c.id, c.story_id, c.number, c.title, c.is_premium, c.published_at, c.members_until
  from chapters c join stories s on s.id = c.story_id
  where c.status = 'published' and s.status = 'published';
grant select on public.chapter_index to anon, authenticated;

-- ---------- 5. count early-access reads ----------
create or replace function public.record_read(p_user uuid, p_chapter bigint) returns void
language sql security definer set search_path = public as $$
  insert into reads (user_id, chapter_id, writer_id, month)
  select p_user, c.id, s.writer_id, ist_month()
  from chapters c join stories s on s.id = c.story_id
  where c.id = p_chapter
    and (c.is_premium or (c.members_until is not null and c.members_until > now()))
    and is_member(p_user) and s.writer_id <> p_user
  on conflict do nothing;
$$;
revoke execute on function public.record_read(uuid, bigint) from public, anon, authenticated;
