import Link from "next/link";
import { requireRole, istMonth, rupees } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import { markPaid } from "./actions";

/** Seeded by scripts/seed-demo.ts; not real money. */
const isDemo = (orderId: string | null) => !!orderId?.startsWith("demo_");
const DemoBadge = () => <span className="rounded-sm bg-margin/10 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-margin">Demo</span>;

type Row = { writer_id: string; pen_name: string; premium_reads: number; share_paise: number; paid_paise: number };

export default async function Admin({ searchParams }: { searchParams: Promise<{ month?: string; error?: string; ok?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"]);
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "") ? sp.month! : istMonth();
  const a = adminClient();
  const [{ data: report }, { data: pays }, { count: members }, { data: writers }, cfg] = await Promise.all([
    supabase.rpc("month_report", { p_month: month }),
    a.from("payments").select("amount_paise, paid_at, razorpay_order_id").eq("status", "paid").order("paid_at", { ascending: false }).limit(5000),
    a.from("memberships").select("user_id", { count: "exact", head: true }).gt("ends_at", new Date().toISOString()),
    a.from("writers").select("id, pen_name, slug, active, payout_upi").order("created_at"),
    settings(),
  ]);
  const byMonth = new Map<string, { paise: number; n: number; demo: number }>();
  for (const p of pays ?? []) { const m = istMonth(new Date(p.paid_at!)); const v = byMonth.get(m) ?? { paise: 0, n: 0, demo: 0 }; v.paise += p.amount_paise; v.n++; if (isDemo(p.razorpay_order_id)) v.demo += p.amount_paise; byMonth.set(m, v); }
  const cur = byMonth.get(month) ?? { paise: 0, n: 0, demo: 0 };
  const writersShare = Math.floor(cur.paise * (100 - cfg.platform) / 100);
  const upi = new Map((writers ?? []).map((w) => [w.id, w.payout_upi]));
  const rows = (report ?? []) as Row[];

  return (
    <section>
      <h1 className="text-3xl">Overview</h1>
      {sp.error && <p role="alert" className="mt-4 rounded-md bg-margin/10 p-3 text-sm font-semibold text-margin">{sp.error}</p>}
      {sp.ok && <p className="mt-4 rounded-md bg-wash p-3 text-sm">Saved.</p>}

      <form className="mt-6 flex items-end gap-2"><label><span className="lbl">Month</span><input type="month" name="month" defaultValue={month} className="field min-h-11" /></label><button className="btn btn-line min-h-11">Show</button></form>

      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[["Revenue", rupees(cur.paise)], ["Payments", String(cur.n)], ["Writers' share", rupees(writersShare)], ["Active members now", String(members ?? 0)]].map(([k, v]) => (
          <div key={k} className="rounded-md bg-wash p-4"><p className="text-sm text-mute">{k}</p><p className="text-2xl font-bold">{v}</p></div>
        ))}
      </div>
      {cur.demo > 0 && <p className="mt-2 text-sm"><DemoBadge /> {rupees(cur.demo)} of this month&apos;s revenue is demo data (scripts/seed-demo.ts).</p>}
      <p className="mt-2 text-sm text-mute">Platform keeps {cfg.platform}%. The rest is split by each writer's share of members' premium chapter reads in {month}.</p>

      <h2 className="mt-10 text-2xl">Writers: {month}</h2>
      <div className="relative mt-3 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-[15px] [&_td]:whitespace-nowrap [&_td]:pr-4 [&_th]:whitespace-nowrap [&_th]:pr-4">
          <thead className="border-b border-rule text-mute"><tr><th className="py-2">Writer</th><th>Premium reads</th><th>Share</th><th>Paid</th><th>UPI</th><th>Record payout</th></tr></thead>
          <tbody className="divide-y divide-rule">
            {rows.map((r) => (
              <tr key={r.writer_id}>
                <td className="ml py-2">{r.pen_name}</td><td>{r.premium_reads}</td><td>{rupees(r.share_paise)}</td>
                <td className={r.paid_paise >= r.share_paise && r.share_paise > 0 ? "text-ok" : ""}>{rupees(r.paid_paise)}</td>
                <td className="text-sm">{upi.get(r.writer_id) ?? <span className="text-mute">not set</span>}</td>
                <td>
                  <form action={markPaid} className="flex gap-1">
                    <input type="hidden" name="writer_id" value={r.writer_id} /><input type="hidden" name="month" value={month} />
                    <input name="amount" type="number" step="0.01" min="0" defaultValue={(r.share_paise / 100).toFixed(2)} className="field min-h-11 w-24 py-1" aria-label="Amount in rupees" />
                    <input name="reference" placeholder="UPI ref" className="field min-h-11 w-28 py-1" />
                    <button className="btn btn-line min-h-11 py-1">Paid</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-2xl">Revenue by month</h2>
      <ul className="mt-2 divide-y divide-rule border-y border-rule">
        {[...byMonth.entries()].map(([m, v]) => <li key={m} className="flex justify-between py-2"><Link className="inline-block py-2.5 underline" href={`/admin?month=${m}`}>{m}</Link><span>{rupees(v.paise)} · {v.n} payments{v.demo > 0 && <> · <DemoBadge /> {rupees(v.demo)}</>}</span></li>)}
        {!byMonth.size && <li className="py-2 text-mute">No payments yet.</li>}
      </ul>

      <p className="mt-10"><Link href="/admin/orders" className="btn btn-line min-h-11">All payments →</Link></p>
    </section>
  );
}
