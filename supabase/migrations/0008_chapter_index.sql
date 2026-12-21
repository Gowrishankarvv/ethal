-- 0008_chapter_index.sql: replace the security-definer VIEW public.chapter_index with a FUNCTION
-- (Supabase advisor: "Security Definer View", critical). Same rows and columns as before, so nothing
-- changes for readers: a story's published chapters (table of contents, lock marks), never the chapter body.
-- Run in the Supabase SQL Editor AFTER 0007. Safe to run more than once.

drop view if exists public.chapter_index;

-- Table of contents of one story: only when the story is published, only published chapters.
-- Security definer on purpose: it shows the titles of members-only chapters to everyone (so the lock marks
-- appear), while the "chapters read" rule keeps their text private. It never returns body.
create or replace function public.chapter_index(p_story_id bigint)
returns table (id bigint, story_id bigint, number int, title text, is_premium boolean, published_at timestamptz, members_until timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id, c.story_id, c.number, c.title, c.is_premium, c.published_at, c.members_until
  from chapters c join stories s on s.id = c.story_id
  where c.story_id = p_story_id and c.status = 'published' and s.status = 'published'
  order by c.number;
$$;
revoke execute on function public.chapter_index(bigint) from public;
grant execute on function public.chapter_index(bigint) to anon, authenticated, service_role;
