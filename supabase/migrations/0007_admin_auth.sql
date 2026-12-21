-- 0007_admin_auth.sql: super admin login with password + 2FA (TOTP), login log and lockout.
-- Run in the Supabase SQL Editor AFTER 0006. Safe to run more than once.
--
-- BEFORE running: set your admin password (scripts/set-admin-password.ts) and be ready to scan a QR code with
-- Google Authenticator / Authy at /admin/login. After this file runs, admin powers in the database need a
-- 2FA-verified session (aal2): an admin who logged in with only an email code is treated as a normal user.
-- Locked out? See docs/ADMIN_LOGIN.md (reset 2FA from the SQL Editor).

-- ---------- 1. admin powers only with 2FA ----------
-- Same as 0001, plus: the session must be "aal2" (password/OTP + a verified TOTP code).
-- The service role (server code, SQL Editor) is not affected: it bypasses RLS and needs no is_admin().
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

-- ---------- 2. admin login log + lockout ----------
-- Every attempt at /admin/login: time, email, IP, step, result. Only server code (service role) reads/writes it.
create table if not exists public.admin_login_attempts (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  email text not null,
  ip text,
  step text not null check (step in ('password', 'enroll', 'mfa')),
  ok boolean not null,
  reason text
);
create index if not exists admin_login_attempts_email_at on public.admin_login_attempts (email, at desc);
create index if not exists admin_login_attempts_ip_at on public.admin_login_attempts (ip, at desc);
alter table public.admin_login_attempts enable row level security;
revoke all on public.admin_login_attempts from anon, authenticated;
-- (no policies: anon/authenticated cannot see or write it; the server uses the service role)
