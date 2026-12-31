import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import Cover from "@/components/Cover";
import BuyBook from "./BuyBook";
import { paymentsReady, supabaseReady } from "@/lib/config";
import { getLang } from "@/lib/i18n/server";
import { BOOK_COLS, inr, type Book } from "@/lib/store";
import { adminClient, getSession } from "@/lib/supabase/server";

async function load(id: number) {
  if (!supabaseReady() || !Number.isFinite(id)) return null;
  const sb = adminClient();
  const { data: b } = await sb.from("books").select(BOOK_COLS).eq("id", id).eq("status", "live").maybeSingle<Book>();
  if (!b) return null;
  const [{ data: w }, { data: st }] = await Promise.all([
    sb.from("writers").select("pen_name, slug").eq("id", b.writer_id).maybeSingle<{ pen_name: string; slug: string }>(),
    b.story_id ? sb.from("stories").select("slug, title").eq("id", b.story_id).eq("status", "published").maybeSingle<{ slug: string; title: string }>() : Promise.resolve({ data: null }),
  ]);
  return { b, w, st };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await load(Number((await params).id));
  return { title: r ? `${r.b.title} · Ithaal` : "Ithaal" };
}

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const r = await load(Number((await params).id));
  if (!r) notFound();
  const { b, w, st } = r;
  const en = (await getLang()) === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  const { user } = await getSession();
  const own = user?.id === b.writer_id;
  return (
    <article className="mx-auto max-w-3xl">
      <div className="grid gap-6 sm:grid-cols-[13rem_1fr] sm:items-start">
        <div className="mx-auto w-40 sm:w-full"><Cover title={b.title} writer={w?.pen_name} genre={b.genre} url={b.cover_url} size="lg" priority /></div>
        <div className="min-w-0">
          <h1 translate="no" className="ml text-3xl">{b.title}</h1>
          {w && <p className="mt-1"><Link href={`/w/${w.slug}`} translate="no" className="ml text-mute underline">{w.pen_name}</Link></p>}
          <p className="mt-4 text-2xl font-bold">{inr(b.price_paise)}</p>
          <p className="text-sm text-mute">{b.shipping_paise ? p(`അയയ്ക്കാൻ ${inr(b.shipping_paise)} കൂടി`, `+ ${inr(b.shipping_paise)} shipping`) : p("ഷിപ്പിങ് സൗജന്യം", "Free shipping")}
            {b.pages ? ` · ${p(`${b.pages} പേജ്`, `${b.pages} pages`)}` : ""}</p>
          {b.description && <p className="ml mt-4 whitespace-pre-line text-[1.0625rem] leading-relaxed text-ink/85">{b.description}</p>}
          {st && <p className="mt-3 text-sm"><Link href={`/s/${st.slug}`} className="underline">{p("ഈ കഥ ഇതളിൽ വായിക്കാം", "Read this story on Ithaal")}</Link></p>}
          <div className="mt-6">
            {own ? <p className="rounded-md bg-wash p-3 text-sm">{p("ഇത് നിങ്ങളുടെ പുസ്തകമാണ്.", "This is your book.")} <Link href="/write/books" className="underline">{p("എഡിറ്റ് ചെയ്യാം", "Edit")}</Link></p>
              : b.stock === 0 ? <p className="font-semibold text-danger">{p("ഇപ്പോൾ സ്റ്റോക്കില്ല.", "Out of stock right now.")}</p>
              : !paymentsReady() ? <p className="text-mute">{p("പണമടയ്ക്കൽ ഇതുവരെ തുടങ്ങിയിട്ടില്ല.", "Payments are not switched on yet.")}</p>
              : !user ? <Link href={`/login?next=/store/${b.id}`} className="btn btn-red min-h-11">{p("വാങ്ങാൻ ലോഗിൻ ചെയ്യൂ", "Log in to buy")}</Link>
              : <BookBuyer b={b} />}
          </div>
          <p className="mt-4 text-xs text-mute">{p("എഴുത്തുകാരൻ നേരിട്ട് അയയ്ക്കും. 3–7 പ്രവൃത്തി ദിവസം.", "Posted by the writer. Usually 3–7 working days.")}{" "}
            <Link href="/shipping" className="underline">{p("ഷിപ്പിങ് നയം", "Shipping policy")}</Link></p>
        </div>
      </div>
    </article>
  );
}

function BookBuyer({ b }: { b: Book }) {
  return <BuyBook id={b.id} price={b.price_paise} shipping={b.shipping_paise} max={Math.min(10, b.stock)} />;
}
