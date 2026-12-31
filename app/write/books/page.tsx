import Link from "@/components/Link";
import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n/server";
import { GENRES } from "@/lib/genres";
import { BOOK_COLS, COMMISSION, inr, STATUS_ML, type Book, type BookOrder } from "@/lib/store";
import { saveBook, shipOrder } from "./actions";

const ERR: Record<string, [string, string]> = {
  title: ["പുസ്തകത്തിന്റെ പേര് വേണം.", "The book needs a title."], price: ["വില ₹10 മുതൽ ₹10,000 വരെ.", "Price must be ₹10 to ₹10,000."],
  shipping: ["ഷിപ്പിങ് ₹0 മുതൽ ₹500 വരെ.", "Shipping must be ₹0 to ₹500."], story: ["ആ കഥ നിങ്ങളുടേതല്ല.", "That story is not yours."],
  save: ["സേവ് ആയില്ല. SQL 0019 റൺ ചെയ്തോ?", "Could not save. Has SQL 0019 been run?"], demo: ["ഡെമോ അക്കൗണ്ടിൽ മാറ്റങ്ങൾ സേവ് ആകില്ല.", "Demo account: changes are not saved."],
};

/** Writer desk → Books: the writer's printed books, and orders waiting to be posted. */
export default async function WriterBooks({ searchParams }: { searchParams: Promise<{ id?: string; new?: string; error?: string; saved?: string; shipped?: string }> }) {
  const { user } = await requireRole(["writer", "admin"]);
  const sp = await searchParams;
  const en = (await getLang()) === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  const admin = adminClient();
  const [{ data: bk }, { data: od }, { data: stories }] = await Promise.all([
    admin.from("books").select(BOOK_COLS).eq("writer_id", user.id).order("updated_at", { ascending: false }),
    admin.from("book_orders").select("*, books(title)").eq("writer_id", user.id).in("status", ["paid", "shipped", "delivered"]).order("created_at", { ascending: false }).limit(100),
    admin.from("stories").select("id, title").eq("writer_id", user.id).order("updated_at", { ascending: false }),
  ]);
  const books = (bk ?? []) as Book[];
  const orders = (od ?? []) as (BookOrder & { books: { title: string } | null })[];
  const toShip = orders.filter((o) => o.status === "paid");
  const earned = orders.reduce((a, o) => a + o.writer_paise, 0);
  const editing = sp.id ? books.find((b) => b.id === Number(sp.id)) : undefined;
  const showForm = !!editing || !!sp.new || books.length === 0;
  const f = editing;
  return (
    <section className="mx-auto max-w-3xl">
      <p className="text-sm"><Link href="/write" className="text-mute underline">{p("എഴുത്തുമേശ", "Writer desk")}</Link></p>
      <h1 className="mt-1 text-3xl">{p("എന്റെ പുസ്തകങ്ങൾ", "My printed books")}</h1>
      <p className="mt-1 text-sm text-mute">{p(`നിങ്ങൾ പുസ്തകം അയയ്ക്കുന്നു. വിലയുടെ ${Math.round(COMMISSION * 100)}% ഇതളിന്, ബാക്കിയും ഷിപ്പിങ് തുകയും നിങ്ങൾക്ക്.`, `You post the book. Ithaal keeps ${Math.round(COMMISSION * 100)}% of the price; the rest and the shipping charge are yours.`)}</p>
      {sp.error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{p(...(ERR[sp.error] ?? ERR.save))}</p>}
      {sp.saved && <p role="status" className="mt-4 text-sm font-semibold text-ok">{p("സേവ് ചെയ്തു.", "Saved.")}</p>}
      {sp.shipped && <p role="status" className="mt-4 text-sm font-semibold text-ok">{p("അയച്ചതായി രേഖപ്പെടുത്തി. വാങ്ങിയയാൾക്ക് കാണാം.", "Marked as shipped. The buyer can see it.")}</p>}

      {toShip.length > 0 && (
        <div className="mt-6 rounded-md bg-wash p-4">
          <h2 className="text-xl">{p(`അയയ്ക്കാനുള്ളവ (${toShip.length})`, `To post (${toShip.length})`)}</h2>
          <ul className="mt-2 divide-y divide-rule">
            {toShip.map((o) => (
              <li key={o.id} className="py-3">
                <p className="font-bold"><span translate="no" className="ml">{o.books?.title}</span> × {o.qty}</p>
                <p translate="no" className="whitespace-pre-line text-sm">{o.ship_name}, {o.ship_phone}{"\n"}{o.ship_address}, {o.ship_city}, {o.ship_state} {o.ship_pin}</p>
                <form action={shipOrder} className="mt-2 flex gap-2">
                  <input type="hidden" name="order_id" value={o.id} />
                  <input name="tracking" placeholder={p("ട്രാക്കിങ് നമ്പർ (ഉണ്ടെങ്കിൽ)", "Tracking number (if any)")} className="field min-w-0 flex-1" maxLength={80} />
                  <button className="btn btn-ink shrink-0">{p("അയച്ചു", "Mark shipped")}</button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl">{p("പുസ്തകങ്ങൾ", "Books")}</h2>
        {!showForm && <Link href="/write/books?new=1" className="btn btn-ink min-h-11">{p("പുതിയ പുസ്തകം", "Add a book")}</Link>}
      </div>
      {books.length > 0 && (
        <ul className="mt-2 divide-y divide-rule border-y border-rule">
          {books.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0"><span translate="no" className="ml block truncate font-bold">{b.title}</span>
                <span className="text-sm text-mute">{inr(b.price_paise)} · {p(`സ്റ്റോക്ക് ${b.stock}`, `${b.stock} in stock`)} · {p(...({ draft: ["ഡ്രാഫ്റ്റ്", "Draft"], live: ["കടയിൽ", "In the store"], hidden: ["മറച്ചു", "Hidden"] } as Record<string, [string, string]>)[b.status])}</span></span>
              <Link href={`/write/books?id=${b.id}`} className="btn btn-line shrink-0">{p("എഡിറ്റ്", "Edit")}</Link>
            </li>
          ))}
        </ul>
      )}

      {showForm && (
        <form action={saveBook} className="mt-4 grid gap-3 rounded-md bg-sheet p-4 ring-1 ring-rule sm:grid-cols-2">
          {f && <input type="hidden" name="id" value={f.id} />}
          <label className="sm:col-span-2"><span className="lbl">{p("പുസ്തകത്തിന്റെ പേര്", "Title")}</span><input name="title" defaultValue={f?.title} className="field" maxLength={120} required /></label>
          <label className="sm:col-span-2"><span className="lbl">{p("ചെറുവിവരണം", "Short description")}</span><textarea name="description" defaultValue={f?.description} className="field min-h-24" maxLength={2000} /></label>
          <label><span className="lbl">{p("വില (₹)", "Price (₹)")}</span><input name="price" inputMode="decimal" defaultValue={f ? f.price_paise / 100 : ""} className="field" required /></label>
          <label><span className="lbl">{p("ഷിപ്പിങ് (₹, 0 = സൗജന്യം)", "Shipping (₹, 0 = free)")}</span><input name="shipping" inputMode="decimal" defaultValue={f ? f.shipping_paise / 100 : 0} className="field" /></label>
          <label><span className="lbl">{p("കൈവശമുള്ള കോപ്പി", "Copies in stock")}</span><input name="stock" inputMode="numeric" defaultValue={f?.stock ?? 0} className="field" /></label>
          <label><span className="lbl">{p("പേജ് (ഉണ്ടെങ്കിൽ)", "Pages (optional)")}</span><input name="pages" inputMode="numeric" defaultValue={f?.pages ?? ""} className="field" /></label>
          <label><span className="lbl">{p("വിഭാഗം", "Genre")}</span><select name="genre" defaultValue={f?.genre ?? "Novel"} className="field">{GENRES.map((g) => <option key={g.value} value={g.value}>{en ? g.value : g.ml}</option>)}</select></label>
          <label><span className="lbl">{p("ഇതളിലെ കഥ (ഉണ്ടെങ്കിൽ)", "Story on Ithaal (optional)")}</span><select name="story_id" defaultValue={f?.story_id ?? ""} className="field"><option value="">—</option>{(stories ?? []).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
          <label className="sm:col-span-2"><span className="lbl">{p("നില", "Status")}</span><select name="status" defaultValue={f?.status ?? "draft"} className="field">
            <option value="draft">{p("ഡ്രാഫ്റ്റ് (ആർക്കും കാണില്ല)", "Draft (nobody sees it)")}</option><option value="live">{p("കടയിൽ (വിൽപ്പനയ്ക്ക്)", "In the store (on sale)")}</option><option value="hidden">{p("മറച്ചു", "Hidden")}</option></select></label>
          <div className="flex gap-2 sm:col-span-2"><button className="btn btn-ink min-h-11">{p("സേവ്", "Save")}</button>{books.length > 0 && <Link href="/write/books" className="btn btn-line min-h-11">{p("റദ്ദാക്കുക", "Cancel")}</Link>}</div>
        </form>
      )}

      <p className="mt-8 text-sm text-mute">{p(`ഇതുവരെ പുസ്തക വിൽപ്പനയിൽ നിന്ന് നിങ്ങൾക്ക്: ${inr(earned)}. മാസാവസാനം അക്കൗണ്ടിലേക്ക്/UPI-ലേക്ക്.`, `Earned from books so far: ${inr(earned)}. Paid to your bank/UPI at month end.`)}</p>
    </section>
  );
}
