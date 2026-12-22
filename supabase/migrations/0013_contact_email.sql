-- 0013_contact_email.sql : contact email (not a login) + admin action log. Idempotent: safe to run again.
-- Run by hand in the Supabase SQL Editor (never `supabase db push`).
--
-- Login is by phone OTP only. We still collect an email for receipts and notices, but NOT in auth.users.email
-- (Supabase would send a confirmation mail and it would become a second way to log in). It lives in
-- profiles.contact_email. profiles RLS (0001) already allows a row to be read/updated only by its owner or an admin,
-- and no public view reads profiles, so the email is never public.
--
-- admin_actions: every admin action that changes someone's login (first: "set phone" for older email accounts).
-- Written only by the server with the service role; readable by admins; numbers are stored masked.

alter table public.profiles add column if not exists contact_email text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_contact_email_format') then
    alter table public.profiles add constraint profiles_contact_email_format
      check (contact_email is null or (length(contact_email) <= 254 and contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'));
  end if;
end $$;

-- the "edit own name" policy (0001) lets a reader update their own row (so their own contact email too);
-- role changes stay blocked by guard_role.

create table if not exists public.admin_actions (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_id uuid not null references auth.users (id),
  action text not null check (action in ('set_phone')),
  target_user uuid not null references auth.users (id) on delete cascade,
  detail text not null default '' check (length(detail) <= 200)
);
create index if not exists admin_actions_at on public.admin_actions (at desc);
alter table public.admin_actions enable row level security;

drop policy if exists "admins read actions" on public.admin_actions;
create policy "admins read actions" on public.admin_actions for select using (public.is_admin());
-- no insert/update/delete policy: only the service role (server) writes; nobody edits the log
revoke insert, update, delete on public.admin_actions from anon, authenticated;
