-- 0018: web push subscriptions (one row per browser/app install). Written and read by the server (service role);
-- a signed-in user may also see and remove their own. Safe to run more than once.
create table if not exists public.push_subscriptions (
  endpoint text primary key check (length(endpoint) between 20 and 1000),
  user_id uuid not null references public.profiles on delete cascade,
  p256dh text not null check (length(p256dh) between 40 and 200),
  auth text not null check (length(auth) between 10 and 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions for select using (user_id = auth.uid());
drop policy if exists "remove own push subscriptions" on public.push_subscriptions;
create policy "remove own push subscriptions" on public.push_subscriptions for delete using (user_id = auth.uid());
grant select, delete on public.push_subscriptions to authenticated;
