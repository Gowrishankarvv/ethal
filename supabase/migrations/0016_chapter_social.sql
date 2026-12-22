-- 0016_chapter_social.sql : the end of a chapter: reactions, comments (with reports), invite-a-friend.
-- Idempotent: safe to run again. Run by hand in the Supabase SQL Editor (never `supabase db push`).
--  * chapter_reactions: one per reader per chapter (love / sad / wow / laugh). Counts are public; who reacted is not.
--  * comments: readers write on open chapters; public read of visible comments goes through chapter_comments()
--    so a commenter's name shows without opening profiles. Writers can hide comments on their own stories, admins any.
--  * comment_reports: a reader flags a comment; admins see them.
--  * referrals: profiles.ref_code; a new account (< 3 days old) that came from an invite gets 7 days, and so does the
--    inviter (at most 10 rewards a month). Demo accounts never take part.

-- ---------- reactions ----------
create table if not exists public.chapter_reactions (
  chapter_id bigint not null references public.chapters on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('love','sad','wow','laugh')),
  created_at timestamptz not null default now(),
  primary key (chapter_id, user_id)
);
alter table public.chapter_reactions enable row level security;
drop policy if exists "reactions own read" on public.chapter_reactions;
create policy "reactions own read" on public.chapter_reactions for select to authenticated using (user_id = auth.uid());
revoke all on public.chapter_reactions from anon, authenticated;
grant select on public.chapter_reactions to authenticated;

create or replace function public.chapter_reaction_counts(p_chapter bigint)
returns table (kind text, n bigint) language sql stable security definer set search_path = public as $$
  select kind, count(*) from chapter_reactions where chapter_id = p_chapter group by kind;
$$;
revoke execute on function public.chapter_reaction_counts(bigint) from public;
grant execute on function public.chapter_reaction_counts(bigint) to anon, authenticated;

-- set / change / clear my reaction (p_kind null clears). Only on a published chapter of a published story.
create or replace function public.set_reaction(p_chapter bigint, p_kind text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_demo_user(auth.uid()) then raise exception 'not allowed'; end if;
  if not exists (select 1 from chapters c join stories s on s.id = c.story_id
                 where c.id = p_chapter and c.status = 'published' and s.status = 'published') then raise exception 'no chapter'; end if;
  if p_kind is null then delete from chapter_reactions where chapter_id = p_chapter and user_id = auth.uid(); return; end if;
  if p_kind not in ('love','sad','wow','laugh') then raise exception 'bad kind'; end if;
  insert into chapter_reactions (chapter_id, user_id, kind) values (p_chapter, auth.uid(), p_kind)
  on conflict (chapter_id, user_id) do update set kind = excluded.kind, created_at = now();
end $$;
revoke execute on function public.set_reaction(bigint, text) from public, anon;
grant execute on function public.set_reaction(bigint, text) to authenticated;

-- ---------- comments ----------
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  chapter_id bigint not null references public.chapters on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  body text not null check (length(btrim(body)) between 1 and 1000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_chapter on public.comments (chapter_id, created_at desc) where not hidden;
alter table public.comments enable row level security;
drop policy if exists "comments own read" on public.comments;
create policy "comments own read" on public.comments for select to authenticated using (user_id = auth.uid() or is_admin());
revoke all on public.comments from anon, authenticated;
grant select on public.comments to authenticated;

create or replace function public.chapter_comments(p_chapter bigint, p_limit int default 20, p_before bigint default null)
returns table (id bigint, body text, created_at timestamptz, name text, mine boolean, can_hide boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.body, c.created_at, coalesce(nullif(btrim(p.display_name), ''), 'Reader'),
         c.user_id = auth.uid(),
         (auth.uid() is not null and (is_admin() or exists (select 1 from chapters ch join stories s on s.id = ch.story_id where ch.id = c.chapter_id and s.writer_id = auth.uid())))
  from comments c join profiles p on p.id = c.user_id
  where c.chapter_id = p_chapter and not c.hidden and (p_before is null or c.id < p_before)
  order by c.id desc limit greatest(1, least(p_limit, 50));
$$;
revoke execute on function public.chapter_comments(bigint, int, bigint) from public;
grant execute on function public.chapter_comments(bigint, int, bigint) to anon, authenticated;

create or replace function public.chapter_comment_count(p_chapter bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from comments where chapter_id = p_chapter and not hidden;
$$;
revoke execute on function public.chapter_comment_count(bigint) from public;
grant execute on function public.chapter_comment_count(bigint) to anon, authenticated;

-- write a comment: logged in, not demo, open chapter, at most 10 comments a day
create or replace function public.add_comment(p_chapter bigint, p_body text) returns bigint
language plpgsql security definer set search_path = public as $$
declare new_id bigint;
begin
  if auth.uid() is null or is_demo_user(auth.uid()) then raise exception 'not allowed'; end if;
  if length(btrim(coalesce(p_body,''))) not between 1 and 1000 then raise exception 'length'; end if;
  if not exists (select 1 from chapters c join stories s on s.id = c.story_id
                 where c.id = p_chapter and c.status = 'published' and s.status = 'published') then raise exception 'no chapter'; end if;
  if (select count(*) from comments where user_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then raise exception 'too many'; end if;
  insert into comments (chapter_id, user_id, body) values (p_chapter, auth.uid(), btrim(p_body)) returning id into new_id;
  return new_id;
end $$;
revoke execute on function public.add_comment(bigint, text) from public, anon;
grant execute on function public.add_comment(bigint, text) to authenticated;

-- remove: the author deletes their own; the story's writer or an admin hides any on that story
create or replace function public.remove_comment(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare c comments;
begin
  select * into c from comments where id = p_id;
  if not found or auth.uid() is null then return; end if;
  if c.user_id = auth.uid() then delete from comments where id = p_id; return; end if;
  if is_admin() or exists (select 1 from chapters ch join stories s on s.id = ch.story_id where ch.id = c.chapter_id and s.writer_id = auth.uid()) then
    update comments set hidden = true where id = p_id;
  end if;
end $$;
revoke execute on function public.remove_comment(bigint) from public, anon;
grant execute on function public.remove_comment(bigint) to authenticated;

-- ---------- comment reports ----------
create table if not exists public.comment_reports (
  comment_id bigint not null references public.comments on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  reason text not null default '' check (length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_reports enable row level security;
drop policy if exists "reports admin read" on public.comment_reports;
create policy "reports admin read" on public.comment_reports for select to authenticated using (is_admin());
revoke all on public.comment_reports from anon, authenticated;
grant select on public.comment_reports to authenticated;

create or replace function public.report_comment(p_id bigint, p_reason text default '') returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or is_demo_user(auth.uid()) then raise exception 'not allowed'; end if;
  insert into comment_reports (comment_id, user_id, reason) values (p_id, auth.uid(), left(coalesce(p_reason,''), 200))
  on conflict do nothing;
end $$;
revoke execute on function public.report_comment(bigint, text) from public, anon;
grant execute on function public.report_comment(bigint, text) to authenticated;

-- ---------- referrals ----------
alter table public.profiles add column if not exists ref_code text;
update public.profiles set ref_code = substr(md5(random()::text || id::text), 1, 10) where ref_code is null;
alter table public.profiles alter column ref_code set default substr(md5(random()::text || clock_timestamp()::text), 1, 10);
create unique index if not exists profiles_ref_code on public.profiles (ref_code);

create table if not exists public.referrals (
  referred uuid primary key references public.profiles on delete cascade,
  referrer uuid not null references public.profiles on delete cascade,
  rewarded boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.referrals enable row level security;
drop policy if exists "referrals own read" on public.referrals;
create policy "referrals own read" on public.referrals for select to authenticated using (referrer = auth.uid() or referred = auth.uid() or is_admin());
revoke all on public.referrals from anon, authenticated;
grant select on public.referrals to authenticated;

create or replace function public.my_ref_code() returns text language sql stable security definer set search_path = public as $$
  select ref_code from profiles where id = auth.uid();
$$;
revoke execute on function public.my_ref_code() from public, anon;
grant execute on function public.my_ref_code() to authenticated;

-- the new reader claims an invite once. Returns true when both got 7 days.
create or replace function public.claim_referral(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); inviter uuid; rewarded_this_month int;
begin
  if me is null or is_demo_user(me) or p_code is null then return false; end if;
  select id into inviter from profiles where ref_code = p_code;
  if inviter is null or inviter = me or is_demo_user(inviter) then return false; end if;
  if (select created_at from profiles where id = me) < now() - interval '3 days' then return false; end if;
  if exists (select 1 from referrals where referred = me) then return false; end if;
  select count(*) into rewarded_this_month from referrals where referrer = inviter and rewarded and created_at > date_trunc('month', now());
  insert into referrals (referred, referrer, rewarded) values (me, inviter, rewarded_this_month < 10);
  insert into memberships (user_id, ends_at) values (me, now() + interval '7 days')
    on conflict (user_id) do update set ends_at = greatest(memberships.ends_at, now()) + interval '7 days', updated_at = now();
  if rewarded_this_month < 10 then
    insert into memberships (user_id, ends_at) values (inviter, now() + interval '7 days')
      on conflict (user_id) do update set ends_at = greatest(memberships.ends_at, now()) + interval '7 days', updated_at = now();
  end if;
  return true;
end $$;
revoke execute on function public.claim_referral(text) from public, anon;
grant execute on function public.claim_referral(text) to authenticated;
