import { requireRole, rupees } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import Pager from "@/components/Pager";

const PER = 50;
const isDemo = (id: string | null) => !!id?.startsWith("demo_");

/** Membership payments, newest first. */
export default async function Orders({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireRole(["admin"]);
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const { data: rows, count } = await adminClient().from("payments")
    .select("id, razorpay_order_id, amount_paise, status, created_at, paid_at, profiles(display_name)", { count: "exact" })
    .order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);
  return (
    <section>
      <h1 className="text-3xl">Orders <span className="text-base font-normal text-mute">· {count ?? 0} membership payments</span></h1>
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
                <td className="text-sm">{isDemo(p.razorpay_order_id) && <span className="rounded-sm bg-margin/10 px-1.5 py-0.5 text-xs font-bold uppercase text-margin">Demo</span>} <span className="text-mute">{p.razorpay_order_id}</span></td>
              </tr>
            ))}
            {!rows?.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-mute">No payments yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-mute">Book store orders will appear here too once the marketplace (Section 7) is built.</p>
      <Pager page={page} pages={Math.max(1, Math.ceil((count ?? 0) / PER))} href={(n) => `/admin/orders?page=${n}`} />
    </section>
  );
}
