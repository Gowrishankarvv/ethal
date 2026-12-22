-- 0017: a writer can mark a story finished ("Completed"). Readers see "The End" after the last chapter
-- and a Completed badge on cards and the story page. Safe to run more than once.
alter table public.stories add column if not exists completed_at timestamptz;
create index if not exists stories_completed on public.stories (completed_at) where completed_at is not null and status = 'published';
