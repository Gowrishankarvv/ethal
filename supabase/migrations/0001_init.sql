-- Ithal: Malayalam reading platform. Readers, writers, ₹49 membership, read-based revenue split.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Reader',
  role text not null default 'reader' check (role in ('reader','writer','admin')),
  created_at timestamptz not null default now()
);

create table public.writers (
  id uuid primary key references public.profiles on delete cascade,
  slug text unique not null check (slug ~ '^[a-z0-9-]{2,40}$'),
  pen_name text not null,
  bio text not null default '',
  avatar_url text,
  instagram text,
  payout_upi text,                -- only the writer and admins can read this (see view below)
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.stories (
  id bigint generated always as identity primary key,
  writer_id uuid not null references public.writers on delete cascade,
  slug text unique not null check (slug ~ '^[a-z0-9-]{2,80}$'),
  title text not null,
  summary text not null default '',
  genre text not null default 'Story',
  cover_url text,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.chapters (
  id bigint generated always as identity primary key,
  story_id bigint not null references public.stories on delete cascade,
  number int not null check (number > 0),
  title text not null,
  body text not null default '',
  is_premium boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (story_id, number)
);

create table public.memberships (
  user_id uuid primary key references public.profiles on delete cascade,
  ends_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create table public.payments (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  amount_paise int not null,
  days int not null,
  razorpay_order_id text unique not null,
  razorpay_payment_id text,
  status text not null default 'created' check (status in ('created','paid','failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- One row per member per premium chapter per month. This is what revenue is split on.
create table public.reads (
  user_id uuid not null references public.profiles on delete cascade,
  chapter_id bigint not null references public.chapters on delete cascade,
  writer_id uuid not null references public.writers on delete cascade,
  month text not null,               -- 'YYYY-MM' (IST)
  created_at timestamptz not null default now(),
  primary key (user_id, chapter_id, month)
);
create index reads_month_writer on public.reads (month, writer_id);

create table public.payouts (
  id bigint generated always as identity primary key,
  writer_id uuid not null references public.writers on delete cascade,
  month text not null,
  amount_paise int not null,
  reference text,
  paid_at timestamptz not null default now(),
  unique (writer_id, month)
);

create table public.settings (key text primary key, value text not null);
insert into public.settings values
  ('membership_price_inr','49'),
  ('membership_days','30'),
  ('platform_percent','30');

-- ---------- helpers ----------
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_member(uid uuid default auth.uid()) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships where user_id = uid and ends_at > now());
$$;

create or replace function public.ist_month(t timestamptz default now()) returns text language sql immutable as $$
  select to_char(t at time zone 'Asia/Kolkata', 'YYYY-MM');
$$;

-- new auth user → profile
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1), 'Reader'))
  on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- users may not promote themselves
create or replace function public.guard_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() is null for the service role / SQL editor; signed-in non-admins cannot change roles
  if new.role <> old.role and auth.uid() is not null and not is_admin() then
    raise exception 'role change not allowed';
  end if;
  return new;
end $$;
create trigger profiles_guard_role before update on public.profiles for each row execute function public.guard_role();

-- payment → membership (idempotent). Extends from now or from current end, whichever is later.
create or replace function public.activate_membership(p_order text, p_payment text) returns void
language plpgsql security definer set search_path = public as $$
declare p payments;
begin
  update payments set status = 'paid', razorpay_payment_id = p_payment, paid_at = now()
   where razorpay_order_id = p_order and status = 'created'
  returning * into p;
  if not found then return; end if;
  insert into memberships (user_id, ends_at) values (p.user_id, now() + make_interval(days => p.days))
  on conflict (user_id) do update
    set ends_at = greatest(memberships.ends_at, now()) + make_interval(days => p.days), updated_at = now();
end $$;
revoke execute on function public.activate_membership(text, text) from public, anon, authenticated;

-- monthly split: revenue × (100 − platform%) shared by each writer's share of premium reads
create or replace function public.month_report(p_month text)
returns table (writer_id uuid, pen_name text, premium_reads bigint, share_paise bigint, paid_paise bigint)
language sql stable security definer set search_path = public as $$
  with rev as (
    select coalesce(sum(amount_paise),0)::numeric as paise from payments where status = 'paid' and ist_month(paid_at) = p_month
  ), pct as (
    select coalesce((select value::numeric from settings where key = 'platform_percent'), 30) as v
  ), r as (
    select writer_id, count(*) as n from reads where month = p_month group by writer_id
  ), tot as (select coalesce(sum(n),0) as n from r)
  select w.id, w.pen_name, coalesce(r.n,0),
         case when tot.n = 0 then 0 else floor(rev.paise * (100 - pct.v) / 100 * coalesce(r.n,0) / tot.n)::bigint end,
         coalesce((select amount_paise from payouts po where po.writer_id = w.id and po.month = p_month), 0)::bigint
  from writers w left join r on r.writer_id = w.id, rev, pct, tot
  where is_admin() or w.id = auth.uid()
  order by 3 desc;
$$;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.writers enable row level security;
alter table public.stories enable row level security;
alter table public.chapters enable row level security;
alter table public.memberships enable row level security;
alter table public.payments enable row level security;
alter table public.reads enable row level security;
alter table public.payouts enable row level security;
alter table public.settings enable row level security;

create policy "own profile" on public.profiles for select using (id = auth.uid() or is_admin());
create policy "edit own name" on public.profiles for update using (id = auth.uid() or is_admin());

create policy "writers public" on public.writers for select using (active or id = auth.uid() or is_admin());
create policy "writer edits self" on public.writers for update using (id = auth.uid() or is_admin());
create policy "admin adds writers" on public.writers for insert with check (is_admin());
-- payout_upi must not be public: hide the column from anon/authenticated, expose through own-row function
revoke select on public.writers from anon, authenticated;
grant select (id, slug, pen_name, bio, avatar_url, instagram, active, created_at) on public.writers to anon, authenticated;

create policy "stories read" on public.stories for select using (status = 'published' or writer_id = auth.uid() or is_admin());
create policy "stories write" on public.stories for all using (writer_id = auth.uid() or is_admin()) with check (writer_id = auth.uid() or is_admin());

-- Premium text is protected in the database itself: only members, the writer and admins can read it.
create policy "chapters read" on public.chapters for select using (
  (status = 'published' and exists (select 1 from stories s where s.id = story_id and s.status = 'published')
     and (not is_premium or is_member()))
  or exists (select 1 from stories s where s.id = story_id and (s.writer_id = auth.uid() or is_admin()))
);
create policy "chapters write" on public.chapters for all
  using (exists (select 1 from stories s where s.id = story_id and (s.writer_id = auth.uid() or is_admin())))
  with check (exists (select 1 from stories s where s.id = story_id and (s.writer_id = auth.uid() or is_admin())));

-- Chapter list (titles, no body) for everyone, so locked chapters still show in the contents
create view public.chapter_index with (security_invoker = false) as
  select c.id, c.story_id, c.number, c.title, c.is_premium, c.published_at
  from chapters c join stories s on s.id = c.story_id
  where c.status = 'published' and s.status = 'published';
grant select on public.chapter_index to anon, authenticated;

create policy "own membership" on public.memberships for select using (user_id = auth.uid() or is_admin());
create policy "own payments" on public.payments for select using (user_id = auth.uid() or is_admin());
create policy "reads admin/writer" on public.reads for select using (writer_id = auth.uid() or is_admin());
create policy "payouts view" on public.payouts for select using (writer_id = auth.uid() or is_admin());
create policy "payouts admin" on public.payouts for all using (is_admin()) with check (is_admin());
create policy "settings read" on public.settings for select using (true);
create policy "settings admin" on public.settings for update using (is_admin());

-- covers bucket (public images)
insert into storage.buckets (id, name, public) values ('covers', 'covers', true) on conflict do nothing;
create policy "covers upload by writers" on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and exists (select 1 from public.profiles where id = auth.uid() and role in ('writer','admin')));

-- count one premium read per member per chapter per month (called by the server, service role)
create or replace function public.record_read(p_user uuid, p_chapter bigint) returns void
language sql security definer set search_path = public as $$
  insert into reads (user_id, chapter_id, writer_id, month)
  select p_user, c.id, s.writer_id, ist_month()
  from chapters c join stories s on s.id = c.story_id
  where c.id = p_chapter and c.is_premium and is_member(p_user) and s.writer_id <> p_user
  on conflict do nothing;
$$;
revoke execute on function public.record_read(uuid, bigint) from public, anon, authenticated;
