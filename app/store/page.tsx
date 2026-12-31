import type { Metadata } from "next";
import Link from "@/components/Link";
import Cover from "@/components/Cover";
import { supabaseReady } from "@/lib/config";
import { getLang } from "@/lib/i18n/server";
import { BOOK_COLS, inr, type Book } from "@/lib/store";
import { adminClient, getSession } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Bookstore · Ithaal" : "പുസ്തകക്കട · ഇതൾ" };
}

/** Printed books, sold and posted by the writers themselves (0019). */
export default async function Store() {
  const en = (await getLang()) === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  const { profile } = await getSession();
  const writer = profile?.role === "writer" || profile?.role === "admin";
  let books: (Book & { pen_name: string })[] = [];
  if (supabaseReady()) {
    const sb = adminClient();
    const { data } = await sb.from("books").select(BOOK_COLS).eq("status", "live").order("updated_at", { ascending: false }).limit(60);
    const ids = [...new Set((data ?? []).map((b) => b.writer_id))];
    const { data: ws } = ids.length ? await sb.from("writers").select("id, pen_name").in("id", ids) : { data: [] };
    const name = new Map((ws ?? []).map((w) => [w.id, w.pen_name as string]));
    books = ((data ?? []) as Book[]).map((b) => ({ ...b, pen_name: name.get(b.writer_id) ?? "" }));
  }
  return (
    <section className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-3xl">{p("പുസ്തകക്കട", "Bookstore")}</h1>
        <span className="flex gap-4 text-sm">
          {writer && <Link href="/write/books" className="font-semibold underline">{p("എന്റെ പുസ്തകം വിൽക്കാം", "Sell my book")}</Link>}
          <Link href="/store/orders" className="text-mute underline">{p("എന്റെ ഓർഡറുകൾ", "My orders")}</Link>
        </span>
      </div>
      <p className="mt-1 text-mute">{p("എഴുത്തുകാർ നേരിട്ട് അയച്ചുതരുന്ന അച്ചടിച്ച പുസ്തകങ്ങൾ.", "Printed books, posted to you by the writers themselves.")}</p>
      {books.length === 0 ? (
        <div className="mt-6 rounded-md bg-wash p-4 text-mute">
          <p>{p("ആദ്യ പുസ്തകങ്ങൾ ഉടൻ വരും.", "The first books are coming soon.")}{" "}
            <Link href="/stories" className="font-semibold text-ink underline">{p("അതുവരെ കഥകൾ വായിക്കാം", "Read stories meanwhile")}</Link></p>
          {writer && <Link href="/write/books?new=1" className="btn btn-ink mt-3 min-h-11">{p("ആദ്യ പുസ്തകം നിങ്ങളുടേതാകട്ടെ", "Be the first: add your book")}</Link>}
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
          {books.map((b) => (
            <li key={b.id}>
              <Link href={`/store/${b.id}`} className="group block">
                <Cover title={b.title} writer={b.pen_name} genre={b.genre} url={b.cover_url} size="md" />
                <span className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="text-lg font-bold">{inr(b.price_paise)}</span>
                  {b.stock === 0 && <span className="text-xs font-semibold text-danger">{p("സ്റ്റോക്കില്ല", "Out of stock")}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
