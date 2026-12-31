import Link from "@/components/Link";
import { requireRole, rupees } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { STATUS_ML, type BookOrder } from "@/lib/store";
import { setBookOrder } from "./actions";

type Row = BookOrder & { books: { title: string } | null; writers: { pen_name: string } | null; profiles: { display_name: string } | null };

/** Bookstore orders (0019). ?all=1 shows every status; default: paid orders waiting to be posted. */
export default async function AdminBooks({ searchParams }: { searchParams: Promise<{ all?: string; done?: string; error?: string }> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const admin = adminClient();
  let q = admin.from("book_orders").select("*, books(title), writers(pen_name), profiles(display_name)").neq("status", "created");
  if (!sp.all) q = q.eq("status", "paid");
  const { data, error } = await q.order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []) as Row[];
  const { data: paid } = await admin.from("book_orders").select("amount_paise, commission_paise").in("status", ["paid", "shipped", "delivered"]);
  const gross = (paid ?? []).reduce((a, r) => a + r.amount_paise, 0), ours = (paid ?? []).reduce((a, r) => a + r.commission_paise, 0);
  return (
    <section>
      <h1 className="text-3xl">Book orders</h1>
      <p className="mt-1 text-sm text-mute">Sales so far {rupees(gross)} · Ithaal commission {rupees(ours)} · writers {rupees(gross - ours)}</p>
      <p className="mt-2 flex gap-2 text-sm">
        <Link href="/admin/books" aria-current={!sp.all ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-md px-3 ${!sp.all ? "bg-ink text-on-ink" : "bg-wash"}`}>To post</Link>
        <Link href="/admin/books?all=1" aria-current={sp.all ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-md px-3 ${sp.all ? "bg-ink text-on-ink" : "bg-wash"}`}>All</Link>
      </p>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">Could not load orders: has SQL 0019 been run?</p>}
      {sp.error && <p role="alert" className="mt-3 text-sm font-semibold text-danger">That change is not allowed for this order.</p>}
      {sp.done && <p role="status" className="mt-3 text-sm font-semibold text-ok">Updated.</p>}
      {rows.length === 0 ? <p className="mt-6 text-mute">{sp.all ? "No book orders yet." : "Nothing waiting to be posted."}</p> : (
        <ul className="mt-4 divide-y divide-rule rounded-md bg-sheet ring-1 ring-rule">
          {rows.map((o) => (
            <li key={o.id} className="grid gap-2 p-3 sm:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <p className="font-bold"><span translate="no">{o.books?.title}</span> × {o.qty} · {rupees(o.amount_paise)} <span className="text-sm font-normal text-mute">(Ithaal {rupees(o.commission_paise)})</span></p>
                <p className="text-sm text-mute">#{o.id} · {new Date(o.paid_at ?? o.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · writer <span translate="no">{o.writers?.pen_name}</span> · buyer <span translate="no">{o.profiles?.display_name}</span> · <b>{STATUS_ML[o.status]?.[1] ?? o.status}</b>{o.tracking && ` · ${o.tracking}`}</p>
                <p translate="no" className="text-sm">{o.ship_name}, {o.ship_phone}, {o.ship_address}, {o.ship_city}, {o.ship_state} {o.ship_pin}</p>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {o.status === "paid" && (
                  <form action={setBookOrder} className="flex gap-2">
                    <input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value="shipped" />
                    <input name="tracking" placeholder="Tracking (optional)" className="field w-40" maxLength={80} />
                    <button className="btn btn-ink">Shipped</button>
                  </form>
                )}
                {o.status === "shipped" && (
                  <form action={setBookOrder}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value="delivered" /><button className="btn btn-line">Delivered</button></form>
                )}
                {o.status === "paid" && (
                  <form action={setBookOrder}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value="cancelled" /><button className="btn btn-line text-danger">Cancel</button></form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 max-w-2xl text-xs text-mute">Cancelling here does not refund: refund the payment in the Razorpay dashboard first, then cancel.</p>
    </section>
  );
}
