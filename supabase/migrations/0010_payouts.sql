-- 0010: payouts reason + month_report that follows the monetization rules.
-- Safe to run more than once.
--
-- 1. payouts.reason: required by the admin form when a payout is more than the writer's share.
-- 2. month_report(p_month, p_include_demo default false):
--    - only writers with monetization_status = 'approved' share the money (paused / none / pending get 0)
--    - only their reads count in the total, so non-monetized reads do not dilute anyone
--    - demo data is left out: payments with razorpay_order_id 'demo_%' and reads by @thaal.invalid accounts
--    - p_include_demo = true puts demo data back in (admin only; ignored for writers)
--    Same columns as before plus `monetized`, so the old function is dropped first (a new return type needs that).
--    Note: status is read at report time. A writer paused mid-month gets 0 for that month until "close month" (Stage 3)
--    freezes shares.

alter table public.payouts add column if not exists reason text;

drop function if exists public.month_report(text);
drop function if exists public.month_report(text, boolean);

create function public.month_report(p_month text, p_include_demo boolean default false)
returns table (writer_id uuid, pen_name text, premium_reads bigint, share_paise bigint, paid_paise bigint, monetized boolean)
language sql stable security definer set search_path = public as $$
  with demo as (select (p_include_demo and is_admin()) as on_),
  rev as (
    select coalesce(sum(p.amount_paise), 0)::numeric as paise
    from payments p, demo
    where p.status = 'paid' and ist_month(p.paid_at) = p_month
      and (demo.on_ or p.razorpay_order_id not like 'demo\_%')
  ), pct as (
    select coalesce((select value::numeric from settings where key = 'platform_percent'), 30) as v
  ), r as (
    select rd.writer_id, count(*) as n
    from reads rd
    join auth.users u on u.id = rd.user_id, demo
    where rd.month = p_month
      and (demo.on_ or coalesce(u.email, '') not like '%@thaal.invalid')
    group by rd.writer_id
  ), tot as (
    select coalesce(sum(r.n), 0) as n
    from r join writers w on w.id = r.writer_id
    where w.monetization_status = 'approved'
  )
  select w.id, w.pen_name, coalesce(r.n, 0)::bigint,
         case when tot.n = 0 or w.monetization_status <> 'approved' then 0
              else floor(rev.paise * (100 - pct.v) / 100 * coalesce(r.n, 0) / tot.n) end::bigint,
         (select coalesce(sum(po.amount_paise), 0) from payouts po where po.writer_id = w.id and po.month = p_month)::bigint,
         w.monetization_status = 'approved'
  from writers w left join r on r.writer_id = w.id, rev, pct, tot
  where is_admin() or w.id = auth.uid()
  order by 4 desc, 3 desc;
$$;

revoke execute on function public.month_report(text, boolean) from public, anon;
grant execute on function public.month_report(text, boolean) to authenticated, service_role;
