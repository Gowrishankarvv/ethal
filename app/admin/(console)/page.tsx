import Link from "@/components/Link";
import { ChevronRight } from "lucide-react";
import { requireRole, istMonth, rupees } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import { chunks, count, demoUserIds, plural, stuckWindow, fetchAll, isDemoOrder, istDay, istMidnight, monthLabel, prevMonth, showDemo, type ReportRow } from "@/lib/admin-data";
import DemoSwitch from "./DemoSwitch";
import Bars from "./Bars";

type Pay = { amount_paise: number; paid_at: string; razorpay_order_id: string; user_id: string };
type Read = { user_id: string; chapter_id: number; month: string; created_at: string };

/** Admin overview: summary only. Payout recording lives on /admin/payouts. */
export default async function Overview({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const sp = await searchParams;
  const withDemo = showDemo(sp);
  const { supabase } = await requireRole(["admin"]);
  const a = adminClient();

  const now = new Date();
  const month = istMonth(now), today = istDay(now);
  const days = Array.from({ length: 30 }, (_, i) => istDay(new Date(now.getTime() - (29 - i) * 86_400_000)));
  const monthStart = istMidnight(`${month}-01`);
  const from = new Date(Math.min(monthStart.getTime(), istMidnight(days[0]).getTime())).toISOString();
  const stuckAt = stuckWindow(now);

  const [demoIds, pays, members, reads, { data: report }, { data: lastReport }, { count: pendingApps }, { data: stuck }, cfg] = await Promise.all([
    withDemo ? Promise.resolve(new Set<string>()) : demoUserIds(),
    fetchAll<Pay>((f, t) => a.from("payments").select("amount_paise, paid_at, razorpay_order_id, user_id").eq("status", "paid").gte("paid_at", from).order("id").range(f, t)),
    fetchAll<{ user_id: string }>((f, t) => a.from("memberships").select("user_id").gt("ends_at", now.toISOString()).order("user_id").range(f, t)),
    fetchAll<Read>((f, t) => a.from("reads").select("user_id, chapter_id, month, created_at").gte("created_at", from).order("created_at").range(f, t)),
    supabase.rpc("month_report", { p_month: month, p_include_demo: withDemo }),
    supabase.rpc("month_report", { p_month: prevMonth(month) }), // payouts are real money: never with demo data
    a.from("writers").select("id", { count: "exact", head: true }).eq("monetization_status", "pending"),
    a.from("payments").select("razorpay_order_id, user_id").eq("status", "created").lt("created_at", stuckAt.before).gt("created_at", stuckAt.after).limit(1000),
    settings(),
  ]);
  const real = (uid: string) => !demoIds.has(uid);
  const keepPay = (p: { razorpay_order_id: string; user_id: string }) => withDemo || (!isDemoOrder(p.razorpay_order_id) && real(p.user_id));

  // money
  const P = pays.filter(keepPay);
  const hiddenDemo = withDemo ? null : { n: pays.length - P.length, paise: pays.reduce((s, p) => s + p.amount_paise, 0) - P.reduce((s, p) => s + p.amount_paise, 0) };
  const revDay = new Map<string, number>();
  let monthPaise = 0, monthN = 0;
  for (const p of P) {
    const d = istDay(new Date(p.paid_at));
    revDay.set(d, (revDay.get(d) ?? 0) + p.amount_paise);
    if (new Date(p.paid_at) >= monthStart) { monthPaise += p.amount_paise; monthN++; }
  }
  const todayPays = P.filter((p) => istDay(new Date(p.paid_at)) === today);

  // new members this month = first ever paid payment is in this month
  const payers = [...new Set(P.filter((p) => new Date(p.paid_at) >= monthStart).map((p) => p.user_id))];
  const earlier = new Set<string>();
  for (const ids of chunks(payers)) {
    const { data } = await a.from("payments").select("user_id").eq("status", "paid").lt("paid_at", monthStart.toISOString()).in("user_id", ids);
    for (const r of data ?? []) earlier.add(r.user_id);
  }
  const newMembers = payers.filter((u) => !earlier.has(u)).length;
  const activeMembers = members.filter((m) => real(m.user_id)).length;

  // reads
  const R = reads.filter((r) => real(r.user_id));
  const readDay = new Map<string, number>();
  for (const r of R) { const d = istDay(new Date(r.created_at)); readDay.set(d, (readDay.get(d) ?? 0) + 1); }
  const monthReads = R.filter((r) => r.month === month);

  // top stories this month
  const byChapter = new Map<number, number>();
  for (const r of monthReads) byChapter.set(r.chapter_id, (byChapter.get(r.chapter_id) ?? 0) + 1);
  const byStory = new Map<number, { title: string; slug: string; n: number }>();
  for (const ids of chunks([...byChapter.keys()])) {
    const { data } = await a.from("chapters").select("id, story_id, stories(title, slug)").in("id", ids);
    for (const c of data ?? []) {
      const s = c.stories as unknown as { title: string; slug: string } | null;
      const v = byStory.get(c.story_id) ?? { title: s?.title ?? "?", slug: s?.slug ?? "", n: 0 };
      v.n += byChapter.get(c.id) ?? 0;
      byStory.set(c.story_id, v);
    }
  }
  const topStories = [...byStory.values()].sort((x, y) => y.n - x.n).slice(0, 5);

  const rows = (report ?? []) as ReportRow[];
  const topWriters = [...rows].filter((r) => r.premium_reads > 0).sort((x, y) => y.premium_reads - x.premium_reads).slice(0, 5);
  const writersShare = rows.reduce((s, r) => s + Number(r.share_paise), 0);
  const payoutsPending = ((lastReport ?? []) as ReportRow[]).filter((r) => r.monetized && Number(r.paid_paise) < Number(r.share_paise)).length;
  const ordersToCheck = (stuck ?? []).filter(keepPay).length;

  const cards: [string, string, string][] = [
    ["Revenue this month", rupees(monthPaise), `${monthLabel(month)} · ${plural(monthN, "payment")}`],
    ["Revenue today", rupees(todayPays.reduce((s, p) => s + p.amount_paise, 0)), plural(todayPays.length, "payment")],
    ["Active members", count(activeMembers), "membership not expired"],
    ["New members", count(newMembers), "first payment this month"],
    ["Premium reads", count(monthReads.length), "this month, by members"],
    ["Writers' share", rupees(writersShare), `monetized writers · platform keeps ${cfg.platform}%`],
  ];
  const actions: [string, number, string, string][] = [
    ["Pending applications", pendingApps ?? 0, "/admin/applications", "monetization"],
    ["Open reports", 0, "/admin/reports", "copyright, content"], // reports table comes in Stage 4
    ["Unfinished payments", ordersToCheck, "/admin/orders?status=stuck", "membership, not paid after 1 h"],
    ["Payouts pending", payoutsPending, `/admin/payouts?month=${prevMonth(month)}`, `${monthLabel(prevMonth(month))}, paid < share`],
  ];
  const q = withDemo ? "?demo=1" : "";

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Overview</h1>
        <DemoSwitch hidden={!withDemo} href={withDemo ? "/admin" : "/admin?demo=1"} />
      </div>
      <p className="mt-1 text-sm text-mute">
        {hiddenDemo ? <>Demo data hidden: {plural(hiddenDemo.n, "demo payment")} ({rupees(hiddenDemo.paise)}) and everything by @thaal.invalid accounts are left out.</> : <>Showing demo data too. Shares still count only monetized writers.</>}
      </p>

      <ul className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-3">
        {cards.map(([k, v, s]) => (
          <li key={k} className="rounded-md bg-wash p-4">
            <p className="text-sm text-mute">{k}</p>
            <p className="text-xl font-bold tabular-nums sm:text-2xl">{v}</p>
            <p className="text-xs text-mute sm:text-sm">{s}</p>
          </li>
        ))}
      </ul>

      <div className="mt-5 rounded-md border-l-4 border-danger bg-sheet p-4 ring-1 ring-rule">
        <h2 className="text-lg font-bold [font-family:var(--font-sans)]">Action needed</h2>
        <ul className="mt-2 grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(15rem,1fr))]">
          {actions.map(([k, n, href, sub]) => (
            <li key={k}>
              <Link href={href} className="flex min-h-14 items-center justify-between gap-2 rounded-md bg-wash px-3 py-1.5 hover:ring-1 hover:ring-ink">
                <span className="min-w-0"><span className="block whitespace-nowrap">{k}</span><span className="block truncate text-xs text-mute">{sub}</span></span>
                <span className={`min-w-7 rounded-full px-2 text-center text-sm font-bold ${n ? "bg-danger text-paper" : "bg-rule text-mute"}`}>{count(n)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 rounded-md bg-sheet p-4 ring-1 ring-rule">
        <h2 className="text-2xl">Last 30 days</h2>
        <Bars title="Revenue per day" tone="ink" days={days} values={days.map((d) => revDay.get(d) ?? 0)} fmt={rupees}
          total={rupees(days.reduce((s, d) => s + (revDay.get(d) ?? 0), 0)) + " total"} />
        <Bars title="Premium reads per day" tone="ok" days={days} values={days.map((d) => readDay.get(d) ?? 0)} fmt={(n) => `${count(n)} reads`}
          total={count(days.reduce((s, d) => s + (readDay.get(d) ?? 0), 0)) + " total"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-md bg-sheet p-4 ring-1 ring-rule">
          <h2 className="text-2xl">Top 5 writers</h2>
          <p className="text-sm text-mute">{monthLabel(month)}, by premium reads</p>
          <table className="mt-2 w-full text-left tabular-nums">
            <thead className="border-b border-rule text-sm text-mute"><tr><th className="py-2 font-normal">Writer</th><th className="text-right font-normal">Reads</th><th className="text-right font-normal">Share</th></tr></thead>
            <tbody className="divide-y divide-rule">
              {topWriters.map((r) => (
                <tr key={r.writer_id}><td className="ml py-2">{r.pen_name}</td><td className="text-right">{count(Number(r.premium_reads))}</td>
                  <td className="text-right">{r.monetized ? rupees(Number(r.share_paise)) : <span className="text-sm text-mute">not monetized</span>}</td></tr>
              ))}
              {!topWriters.length && <tr><td colSpan={3} className="py-4 text-mute">No premium reads yet this month.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="rounded-md bg-sheet p-4 ring-1 ring-rule">
          <h2 className="text-2xl">Top 5 stories</h2>
          <p className="text-sm text-mute">{monthLabel(month)}, by premium reads</p>
          <table className="mt-2 w-full text-left tabular-nums">
            <thead className="border-b border-rule text-sm text-mute"><tr><th className="py-2 font-normal">Story</th><th className="text-right font-normal">Reads</th></tr></thead>
            <tbody className="divide-y divide-rule">
              {topStories.map((s) => (
                <tr key={s.slug}><td className="ml py-2"><Link href={`/s/${s.slug}`} className="hover:underline">{s.title}</Link></td><td className="text-right">{count(s.n)}</td></tr>
              ))}
              {!topStories.length && <tr><td colSpan={2} className="py-4 text-mute">No premium reads yet this month.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-6 flex flex-wrap gap-2">
        <Link href={`/admin/payouts${q}`} className="btn btn-line min-h-11">Payouts <ChevronRight size={18} aria-hidden /></Link>
        <Link href={`/admin/payouts${q}#months`} className="btn btn-line min-h-11">Revenue by month <ChevronRight size={18} aria-hidden /></Link>
      </p>
    </section>
  );
}
