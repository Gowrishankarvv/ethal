-- 0009_covers.sql: story cover upload (Cover v2 Part B + C).
-- Run in the Supabase SQL Editor AFTER 0008. Safe to run more than once.
--  * covers bucket: max 2 MB, only webp / png / jpeg
--  * a writer uploads, replaces and deletes files only in their own folder covers/<writer id>/ (admin: any folder)
--  * demo accounts (@thaal.invalid) cannot upload (they are shared on the live site)
--  * stories.cover_url may only point at the writer's own folder in our covers bucket (or be empty)

update storage.buckets set public = true, file_size_limit = 2097152,
  allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg']
  where id = 'covers';

create or replace function public.can_write_cover(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() ->> 'email', '') not like '%@thaal.invalid'
    and (is_admin() or (
      (storage.foldername(p_name))[1] = auth.uid()::text
      and exists (select 1 from profiles where id = auth.uid() and role in ('writer', 'admin'))
    ));
$$;
revoke execute on function public.can_write_cover(text) from public;
grant execute on function public.can_write_cover(text) to authenticated;

drop policy if exists "covers upload by writers" on storage.objects;
drop policy if exists "covers insert own folder" on storage.objects;
drop policy if exists "covers update own folder" on storage.objects;
drop policy if exists "covers delete own folder" on storage.objects;
drop policy if exists "covers select own folder" on storage.objects;
-- the files are public by URL anyway; this lets the storage API list / replace / remove the writer's own files
create policy "covers select own folder" on storage.objects for select to authenticated
  using (bucket_id = 'covers' and public.can_write_cover(name));
create policy "covers insert own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and public.can_write_cover(name));
create policy "covers update own folder" on storage.objects for update to authenticated
  using (bucket_id = 'covers' and public.can_write_cover(name))
  with check (bucket_id = 'covers' and public.can_write_cover(name));
create policy "covers delete own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'covers' and public.can_write_cover(name));

-- cover_url guard: empty, or https://<project>.supabase.co/storage/v1/object/public/covers/<writer id>/<file>.<webp|png|jpg|jpeg>
create or replace function public.guard_story_cover() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.cover_url is null or new.cover_url = '' then new.cover_url := null; return new; end if;
  if tg_op = 'UPDATE' and new.cover_url is not distinct from old.cover_url and new.writer_id = old.writer_id then return new; end if;
  if auth.uid() is null or pg_trigger_depth() > 1 then return new; end if;
  if new.cover_url !~ ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/covers/'
                       || new.writer_id::text || '/[A-Za-z0-9._-]+\.(webp|png|jpe?g)$') then
    raise exception 'cover must be an image uploaded to your own covers folder';
  end if;
  return new;
end $$;
drop trigger if exists stories_guard_cover on public.stories;
create trigger stories_guard_cover before insert or update on public.stories for each row execute function public.guard_story_cover();
