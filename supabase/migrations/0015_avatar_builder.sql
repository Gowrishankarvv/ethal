-- 0015_avatar_builder.sql : a drawn avatar the writer builds (skin, hair, clothes...). Idempotent: safe to run again.
-- Run by hand in the Supabase SQL Editor (never `supabase db push`).
-- Only a small JSON of choices is stored; the picture is drawn by lib/avatar.ts, which validates it again.
-- A photo (avatar_url, 0012) still wins when both exist; saving a built avatar removes the photo.

alter table public.writers add column if not exists avatar_cfg jsonb;

do $$ begin
  alter table public.writers add constraint writers_avatar_cfg_shape
    check (avatar_cfg is null or (jsonb_typeof(avatar_cfg) = 'object' and length(avatar_cfg::text) <= 400));
exception when duplicate_object then null; end $$;

grant select (avatar_cfg) on public.writers to anon, authenticated;

-- demo writers (@thaal.invalid, cleared before launch) get a built avatar so the writers page is not all letters.
-- Only rows that have neither a photo nor an avatar yet; real writers are never touched.
update public.writers w set avatar_cfg = v.cfg::jsonb
from (values
  ('ശ്രീനില',   '{"v":1,"skin":2,"hair":"long","hc":0,"face":"none","glasses":false,"bindi":true,"ear":"jhumka","cloth":"saree","cc":2,"bg":0}'),
  ('കടൽക്കാക്ക', '{"v":1,"skin":4,"hair":"side","hc":0,"face":"mous","glasses":false,"bindi":false,"ear":"none","cloth":"collar","cc":3,"bg":1}'),
  ('മഞ്ചാടി',    '{"v":1,"skin":1,"hair":"bun","hc":1,"face":"none","glasses":true,"bindi":false,"ear":"stud","cloth":"dupatta","cc":6,"bg":4}'),
  ('മേഘരാഗം',   '{"v":1,"skin":3,"hair":"curly","hc":0,"face":"beard","glasses":false,"bindi":false,"ear":"none","cloth":"kurta","cc":4,"bg":3}'),
  ('പുഴയോരം',   '{"v":1,"skin":5,"hair":"braid","hc":0,"face":"none","glasses":false,"bindi":true,"ear":"jhumka","cloth":"tee","cc":1,"bg":5}')
) as v(pen, cfg)
where w.pen_name = v.pen and w.avatar_url is null and w.avatar_cfg is null
  and exists (select 1 from auth.users u where u.id = w.id and u.email like '%@thaal.invalid');
