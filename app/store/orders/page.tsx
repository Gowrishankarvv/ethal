import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "@/components/Link";
import { getLang } from "@/lib/i18n/server";
import { inr, STATUS_ML, type BookOrder } from "@/lib/store";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My orders · Ithaal" };

/** The buyer's book orders, newest first (RLS: own orders only). */
export default async function MyOrders({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const { user, supabase } = await getSession();
  if (!user || !supabase) redirect("/login?next=/store/orders");
  const { paid } = await searchParams;
  const en = (await getLang()) === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  const { data } = await supabase.from("book_orders").select("*, books(title)").eq("buyer_id", user.id).neq("status", "created").order("created_at", { ascending: false }).limit(50);
  const rows = (data ?? []) as (BookOrder & { books: { title: string } | null })[];
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-3xl">{p("എന്റെ ഓർഡറുകൾ", "My orders")}</h1>
      {paid && <p role="status" className="mt-4 rounded-md bg-ok/10 p-3 font-semibold text-ok">{p("പണം കിട്ടി. എഴുത്തുകാരൻ പുസ്തകം അയയ്ക്കും: അയച്ചാൽ ഇവിടെ കാണാം.", "Payment received. The writer will post your book: you'll see it here once shipped.")}</p>}
      {rows.length === 0 ? (
        <p className="mt-6 rounded-md bg-wash p-4 text-mute">{p("ഇതുവരെ ഓർഡറുകൾ ഇല്ല.", "No orders yet.")} <Link href="/store" className="font-semibold text-ink underline">{p("പുസ്തകക്കട", "Bookstore")}</Link></p>
      ) : (
        <ul className="mt-6 divide-y divide-rule border-y border-rule">
          {rows.map((o) => (
            <li key={o.id} className="py-3">
              <p className="flex justify-between gap-3"><span translate="no" className="ml font-bold">{o.books?.title ?? "?"} × {o.qty}</span><span className="font-bold">{inr(o.amount_paise)}</span></p>
              <p className="text-sm text-mute">{new Date(o.paid_at ?? o.created_at).toLocaleDateString(en ? "en-IN" : "ml-IN", { day: "numeric", month: "short", year: "numeric" })} · <span className={o.status === "shipped" || o.status === "delivered" ? "font-semibold text-ok" : ""}>{p(...(STATUS_ML[o.status] ?? [o.status, o.status]))}</span>
                {o.tracking && <> · {p("ട്രാക്കിങ്", "Tracking")}: <span translate="no">{o.tracking}</span></>}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-mute">{p("പ്രശ്നമുണ്ടോ?", "A problem?")} <Link href="/contact" className="underline">{p("ബന്ധപ്പെടുക", "Contact us")}</Link></p>
    </section>
  );
}
