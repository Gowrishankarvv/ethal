import { requireRole, rupees } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import Link from "@/components/Link";
import Pager from "@/components/Pager";
import { plural, stuckWindow } from "@/lib/admin-data";

const PER = 50;
const isDemo = (id: string | null) => !!id?.startsWith("demo_");

/** Membership payments, newest first. ?status=stuck: started but not paid after 1 hour (last 7 days). */
export default async function Orders({ searchParams }: { searchParams: Promise<{ page?: string; status?: string }> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const stuck = sp.status === "stuck";
  const w = stuckWindow();
  let query = adminClient().from("payments")
    .select("id, razorpay_order_id, amount_paise, status, created_at, paid_at, profiles(display_name)", { count: "exact" });
  if (stuck) query = query.eq("status", "created").lt("created_at", w.before).gt("created_at", w.after);
  const { data: rows, count } = await query.order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  const base = stuck ? "/admin/orders?status=stuck&" : "/admin/orders?";
  return (
    <section>
      <h1 className="text-3xl">{stuck ? "Unfinished payments" : "Orders"} <span className="text-base font-normal text-mute">· {plural(count ?? 0, "membership payment")}</span></h1>
      <p className="mt-2 flex flex-wrap gap-2 text-sm">
        <Link href="/admin/orders" aria-current={!stuck ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-md px-3 ${!stuck ? "bg-ink text-on-ink" : "ring-1 ring-rule"}`}>All</Link>
        <Link href="/admin/orders?status=stuck" aria-current={stuck ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-md px-3 ${stuck ? "bg-ink text-on-ink" : "ring-1 ring-rule"}`}>Unfinished (not paid after 1 h)</Link>
      </p>
      {stuck && <p className="mt-2 max-w-2xl text-sm text-mute">A reader opened Razorpay for the membership but the payment did not finish (closed the window, failed, or still pending). No money was taken. If a reader says they paid, search the order id in the Razorpay dashboard; a paid order is picked up by the webhook.</p>}
      <div className="relative mt-4 overflow-x-auto rounded-md ring-1 ring-rule">
        <table className="w-full min-w-[36rem] bg-sheet text-left text-[15px]">
          <thead className="border-b border-rule bg-wash text-sm text-mute"><tr><th className="px-3 py-2">When</th><th>Reader</th><th>Amount</th><th>Status</th><th>Order</th></tr></thead>
          <tbody className="divide-y divide-rule">
            {(rows ?? []).map((p) => (
              <tr key={p.id}>
                <td className="px-3 py-2">{new Date(p.paid_at ?? p.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td>{(p.profiles as unknown as { display_name: string } | null)?.display_name ?? "?"}</td>
                <td>{rupees(p.amount_paise)}</td>
                <td className={p.status === "paid" ? "font-semibold text-ok" : "text-mute"}>{p.status}</td>
                <td className="text-sm">{isDemo(p.razorpay_order_id) && <span className="rounded-sm bg-danger/10 px-1.5 py-0.5 text-xs font-bold uppercase text-danger">Demo</span>} <span className="text-mute">{p.razorpay_order_id}</span></td>
              </tr>
            ))}
            {!rows?.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-mute">{stuck ? "No unfinished payments." : "No payments yet."}</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-mute">Book store orders will appear here too once the marketplace (Section 7) is built.</p>
      <Pager page={page} pages={Math.max(1, Math.ceil((count ?? 0) / PER))} href={(n) => `${base}page=${n}`} />
    </section>
  );
}
