-- Ithal 0002: rate limit for WhatsApp login codes (Supabase "Send SMS" hook → /api/auth/sms-hook).
-- Safe to run more than once. Adds one table and one function; changes nothing that exists.
-- Run in Supabase → SQL Editor. Do NOT use `supabase db push`.

-- One row per code we try to send. Phone numbers are stored only as an HMAC hash, never in full.
create table if not exists public.otp_sends (
  id bigint generated always as identity primary key,
  phone_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists otp_sends_phone_time on public.otp_sends (phone_hash, created_at desc);
create index if not exists otp_sends_time on public.otp_sends (created_at);

-- RLS on with no policies: only the service role (our server) can touch it.
alter table public.otp_sends enable row level security;

-- Returns true and records the send if this phone is under both limits; false otherwise.
-- The advisory lock makes two requests for the same phone at the same moment count one after the other.
create or replace function public.otp_allow(p_hash text, p_per_10min int default 3, p_per_day int default 10)
returns boolean language plpgsql security definer set search_path = public as $$
declare n10 int; nday int;
begin
  perform pg_advisory_xact_lock(hashtext('otp:' || p_hash));
  -- housekeeping: keep a week of history
  delete from otp_sends where created_at < now() - interval '7 days';
  select count(*) filter (where created_at > now() - interval '10 minutes'),
         count(*) filter (where created_at > now() - interval '1 day')
    into n10, nday
    from otp_sends where phone_hash = p_hash;
  if n10 >= p_per_10min or nday >= p_per_day then
    return false;
  end if;
  insert into otp_sends (phone_hash) values (p_hash);
  return true;
end $$;

revoke execute on function public.otp_allow(text, int, int) from public, anon, authenticated;
grant execute on function public.otp_allow(text, int, int) to service_role;
