-- 0012_avatars.sql: writer profile picture (optional).
-- Run in the Supabase SQL Editor AFTER 0011. Safe to run more than once.
--  * "avatars" bucket: public (pictures are shown on public writer pages), max 1 MB, only webp / png / jpeg
--  * a writer uploads, replaces and deletes files only in their own folder avatars/<writer id>/
--  * demo accounts (@thaal.invalid) cannot upload (they are shared on the live site)
--  * readers (not writers) cannot upload; the admin removes a picture from the server (service role)
--  * writers.avatar_url may only point at the writer's own folder in our avatars bucket (or be empty)

alter table public.writers add column if not exists avatar_url text;

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
update storage.buckets set public = true, file_size_limit = 1048576,
  allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg']
  where id = 'avatars';

create or replace function public.can_write_avatar(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() ->> 'email', '') not like '%@thaal.invalid'
    and (storage.foldername(p_name))[1] = auth.uid()::text
    and array_length(storage.foldername(p_name), 1) = 1
    and exists (select 1 from writers where id = auth.uid());
$$;
revoke execute on function public.can_write_avatar(text) from public;
grant execute on function public.can_write_avatar(text) to authenticated;

drop policy if exists "avatars select own folder" on storage.objects;
drop policy if exists "avatars insert own folder" on storage.objects;
drop policy if exists "avatars update own folder" on storage.objects;
drop policy if exists "avatars delete own folder" on storage.objects;
-- the files are public by URL anyway; this lets the storage API list / replace / remove the writer's own files
create policy "avatars select own folder" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.can_write_avatar(name));
create policy "avatars insert own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and public.can_write_avatar(name));
create policy "avatars update own folder" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and public.can_write_avatar(name))
  with check (bucket_id = 'avatars' and public.can_write_avatar(name));
create policy "avatars delete own folder" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and public.can_write_avatar(name));

-- avatar_url guard: empty, or https://<project>.supabase.co/storage/v1/object/public/avatars/<writer id>/<file>.<webp|png|jpg|jpeg>
-- Holds for admins too (an admin may only clear it). The service role (auth.uid() is null) and our own triggers pass.
create or replace function public.guard_writer_avatar() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.avatar_url is null or new.avatar_url = '' then new.avatar_url := null; return new; end if;
  if tg_op = 'UPDATE' and new.avatar_url is not distinct from old.avatar_url then return new; end if;
  if auth.uid() is null or pg_trigger_depth() > 1 then return new; end if;
  if new.avatar_url !~ ('^https://[a-z0-9-]+\.supabase\.co/storage/v1/object/public/avatars/'
                        || new.id::text || '/[A-Za-z0-9._-]+\.(webp|png|jpe?g)$') then
    raise exception 'profile picture must be an image uploaded to your own avatars folder';
  end if;
  return new;
end $$;
drop trigger if exists writers_guard_avatar on public.writers;
create trigger writers_guard_avatar before insert or update on public.writers for each row execute function public.guard_writer_avatar();
