import Link from "@/components/Link";
import { TriangleAlert } from "lucide-react";
import { requireRole, istMonth, rupees } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import { count, plural, demoUserIds, fetchAll, isDemoOrder, monthLabel, showDemo, type ReportRow } from "@/lib/admin-data";
import Pager from "@/components/Pager";
import DemoSwitch from "../DemoSwitch";
import { markPaid } from "../actions";

const PER = 25;
type SP = { month?: string; q?: string; page?: string; demo?: string; over?: string; amt?: string; ref?: string; error?: string; ok?: string };

/** Monthly writer shares and manual UPI payouts. Paid > share is always flagged, and saving it needs a reason. */
export default async function Payouts({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole(["admin"]);
  const withDemo = showDemo(sp);
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "") ? sp.month! : istMonth();
  const q = (sp.q ?? "").trim().slice(0, 60);
  const a = adminClient();

  const [{ data: realRep, error }, demoRep, { data: writers }, { data: pays }, allPays, demoIds, cfg] = await Promise.all([
    supabase.rpc("month_report", { p_month: month }),
    withDemo ? supabase.rpc("month_report", { p_month: month, p_include_demo: true }) : Promise.resolve(null),
    a.from("writers").select("id, payout_upi"),
    a.from("payouts").select("writer_id, reference, reason, paid_at").eq("month", month),
    fetchAll<{ amount_paise: number; paid_at: string; razorpay_order_id: string; user_id: string }>((f, t) =>
      a.from("payments").select("amount_paise, paid_at, razorpay_order_id, user_id").eq("status", "paid").order("id").range(f, t)),
    withDemo ? Promise.resolve(new Set<string>()) : demoUserIds(),
    settings(),
  ]);
  const real = (realRep ?? []) as ReportRow[];
  const shown = ((demoRep?.data ?? realRep) ?? []) as ReportRow[];
  const realShare = new Map(real.map((r) => [r.writer_id, Number(r.share_paise)]));
  const upi = new Map((writers ?? []).map((w) => [w.id, w.payout_upi as string | null]));
  const pay = new Map((pays ?? []).map((p) => [p.writer_id, p]));

  const over = real.filter((r) => Number(r.paid_paise) > Number(r.share_paise));
  const list = q ? shown.filter((r) => r.pen_name.toLowerCase().includes(q.toLowerCase())) : shown;
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const rows = list.slice((page - 1) * PER, page * PER);

  // the "more than share" prompt after markPaid sent the admin back
  const prompt = sp.over ? real.find((r) => r.writer_id === sp.over) : undefined;
  const promptAmt = Math.round(Number(sp.amt) || 0);

  // revenue by month (all time)
  const byMonth = new Map<string, { paise: number; n: number; demo: number }>();
  for (const p of allPays) {
    const m = istMonth(new Date(p.paid_at));
    const v = byMonth.get(m) ?? { paise: 0, n: 0, demo: 0 };
    const isDemo = isDemoOrder(p.razorpay_order_id) || demoIds.has(p.user_id);
    if (isDemo && !withDemo) { v.demo += p.amount_paise; } else { v.paise += p.amount_paise; v.n++; }
    byMonth.set(m, v);
  }

  const keep = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams({ month });
    if (q) u.set("q", q);
    if (withDemo) u.set("demo", "1");
    for (const [k, v] of Object.entries(extra)) if (v === undefined) u.delete(k); else u.set(k, v);
    return `/admin/payouts?${u}`;
  };
  const Hidden = () => (<>
    <input type="hidden" name="month" value={month} />
    {q && <input type="hidden" name="q" value={q} />}
    {page > 1 && <input type="hidden" name="page" value={String(page)} />}
    {withDemo && <input type="hidden" name="demo" value="1" />}
  </>);
  const PayForm = ({ r }: { r: ReportRow }) => (
    <form action={markPaid} className="flex flex-wrap gap-1">
      <Hidden /><input type="hidden" name="writer_id" value={r.writer_id} />
      <input name="amount" type="number" step="0.01" min="0.01" defaultValue={((realShare.get(r.writer_id) ?? 0) / 100).toFixed(2)} className="field min-h-11 w-28 py-1" aria-label={`Total paid to ${r.pen_name} for ${month}, in rupees`} />
      <input name="reference" placeholder="UPI ref" defaultValue={pay.get(r.writer_id)?.reference ?? ""} className="field min-h-11 w-32 py-1" aria-label="UPI reference" />
      <button className="btn btn-line min-h-11 py-1">Paid</button>
    </form>
  );
  const Paid = ({ r }: { r: ReportRow }) => {
    const share = realShare.get(r.writer_id) ?? 0, paid = Number(r.paid_paise);
    return (
      <span className="tabular-nums">
        <span className={paid > share ? "font-bold text-danger" : paid > 0 && paid === share ? "text-ok" : ""}>{rupees(paid)}</span>
        {paid > share && <span className="block text-xs font-bold text-danger">{rupees(paid - share)} over share</span>}
        {paid > 0 && paid < share && <span className="block text-xs text-mute">{rupees(share - paid)} to pay</span>}
      </span>
    );
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Payouts</h1>
        <DemoSwitch hidden={!withDemo} href={keep({ demo: withDemo ? undefined : "1" })} />
      </div>
      <p className="mt-1 text-sm text-mute">
        Shares are live until the month is closed. Platform keeps {cfg.platform}%; the rest is split among monetized writers by members&apos; premium reads.
        {withDemo && " Shares below include demo data; the payout check always uses the real share."}
      </p>
      {error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">Could not load the month report. Is migration 0010 applied?</p>}
      {sp.error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{sp.error}</p>}
      {sp.ok && <p role="status" className="mt-4 rounded-md bg-wash p-3 text-sm">Payout saved.</p>}

      <form className="mt-4 flex flex-wrap items-end gap-2">
        <label><span className="lbl">Month</span><input type="month" name="month" defaultValue={month} className="field min-h-11" /></label>
        <label className="min-w-40 flex-1"><span className="lbl">Writer</span><input type="search" name="q" defaultValue={q} placeholder="Search pen name" className="field min-h-11" /></label>
        {withDemo && <input type="hidden" name="demo" value="1" />}
        <button className="btn btn-ink min-h-11">Show</button>
      </form>

      {prompt && promptAmt > 0 && (
        <div id="over" role="alert" className="mt-4 rounded-md bg-danger/10 p-4 ring-2 ring-danger">
          <p className="flex items-center gap-2 font-bold text-danger"><TriangleAlert size={18} aria-hidden /> {rupees(promptAmt)} is more than <span className="ml">{prompt.pen_name}</span>&apos;s share ({rupees(Number(prompt.share_paise))}).</p>
          <p className="mt-1 text-sm">Why are you paying {rupees(promptAmt - Number(prompt.share_paise))} extra? The reason is saved with the payout.</p>
          <form action={markPaid} className="mt-3">
            <Hidden /><input type="hidden" name="writer_id" value={prompt.writer_id} />
            <input type="hidden" name="amount" value={(promptAmt / 100).toFixed(2)} />
            {sp.ref && <input type="hidden" name="reference" value={sp.ref.slice(0, 120)} />}
            <label><span className="lbl">Reason (required)</span>
              <input name="reason" required minLength={3} maxLength={300} placeholder="e.g. advance, bonus, correction" className="field min-h-11" autoFocus /></label>
            <p className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-red min-h-11">Save payout anyway</button>
              <Link href={keep({ page: page > 1 ? String(page) : undefined })} className="btn btn-line min-h-11">Cancel</Link>
            </p>
          </form>
        </div>
      )}

      {over.length > 0 && (
        <div className="mt-4 rounded-md bg-danger/10 p-4 ring-1 ring-danger">
          <p className="flex items-center gap-2 font-bold text-danger"><TriangleAlert size={18} aria-hidden /> {over.length === 1 ? "1 payout is" : `${over.length} payouts are`} higher than the share.</p>
          <ul className="mt-1 text-sm">
            {over.map((r) => <li key={r.writer_id}><span className="ml">{r.pen_name}</span>: paid {rupees(Number(r.paid_paise))}, share {rupees(Number(r.share_paise))} ({rupees(Number(r.paid_paise) - Number(r.share_paise))} over). Reason: {pay.get(r.writer_id)?.reason ? <q>{pay.get(r.writer_id)!.reason}</q> : <b>none recorded</b>}</li>)}
          </ul>
        </div>
      )}

      <h2 className="mt-8 text-2xl">{monthLabel(month)}</h2>
      {/* phones: cards */}
      <ul className="mt-3 divide-y divide-rule border-y border-rule md:hidden">
        {rows.map((r) => {
          const bad = Number(r.paid_paise) > (realShare.get(r.writer_id) ?? 0);
          return (
            <li key={r.writer_id} className={`py-3 ${bad ? "bg-danger/5" : ""}`}>
              <p className="flex justify-between gap-2"><b className="ml">{r.pen_name}</b>{!r.monetized && <span className="text-xs text-mute">not monetized</span>}</p>
              <dl className="mt-1 grid grid-cols-3 gap-2 text-sm">
                <div><dt className="text-mute">Reads</dt><dd className="tabular-nums">{count(Number(r.premium_reads))}</dd></div>
                <div><dt className="text-mute">Share</dt><dd className="tabular-nums">{rupees(Number(r.share_paise))}</dd></div>
                <div><dt className="text-mute">Paid</dt><dd><Paid r={r} /></dd></div>
              </dl>
              <p className="mt-1 text-sm">UPI: {upi.get(r.writer_id) ?? <span className="text-mute">not set</span>}</p>
              <div className="mt-2"><PayForm r={r} /></div>
            </li>
          );
        })}
      </ul>
      {/* desktop: table */}
      <div className="mt-3 hidden overflow-x-auto md:block">
        <table className="w-full text-left text-[15px] [&_td]:pr-4 [&_th]:pr-4 [&_th]:font-normal">
          <thead className="border-b border-rule text-sm text-mute"><tr><th className="py-2">Writer</th><th className="text-right">Premium reads</th><th className="text-right">Share</th><th className="text-right">Paid</th><th>UPI</th><th>Record payout (total for month)</th></tr></thead>
          <tbody className="divide-y divide-rule">
            {rows.map((r) => (
              <tr key={r.writer_id} className={Number(r.paid_paise) > (realShare.get(r.writer_id) ?? 0) ? "bg-danger/5" : ""}>
                <td className="py-2"><span className="ml">{r.pen_name}</span>{!r.monetized && <span className="block text-xs text-mute">not monetized</span>}</td>
                <td className="text-right tabular-nums">{count(Number(r.premium_reads))}</td>
                <td className="text-right tabular-nums">{rupees(Number(r.share_paise))}</td>
                <td className="text-right"><Paid r={r} /></td>
                <td className="text-sm">{upi.get(r.writer_id) ?? <span className="text-mute">not set</span>}</td>
                <td className="py-2"><PayForm r={r} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="py-4 text-mute">{q ? `No writer matches "${q}".` : "No writers."}</p>}
      <p className="mt-2 text-sm text-mute">{list.length ? `${(page - 1) * PER + 1}–${Math.min(page * PER, list.length)} of ${list.length} writers · ${PER} per page` : ""}</p>
      <Pager page={page} pages={pages} href={(n) => keep({ page: String(n) })} />

      <h2 id="months" className="mt-10 scroll-mt-4 text-2xl">Revenue by month</h2>
      <ul className="mt-2 divide-y divide-rule border-y border-rule">
        {[...byMonth.entries()].sort((x, y) => y[0].localeCompare(x[0])).map(([m, v]) => (
          <li key={m} className="flex flex-wrap items-center justify-between gap-2 py-1">
            <Link className="inline-flex min-h-11 items-center underline" href={keep({ month: m, page: undefined })}>{monthLabel(m)}</Link>
            <span className="tabular-nums">{rupees(v.paise)} · {plural(v.n, "payment")}{v.demo > 0 && <span className="text-sm text-mute"> · {rupees(v.demo)} demo hidden</span>}</span>
          </li>
        ))}
        {!byMonth.size && <li className="py-3 text-mute">No payments yet.</li>}
      </ul>
    </section>
  );
}
