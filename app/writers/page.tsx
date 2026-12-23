import type { Metadata } from "next";
import { writersPage } from "@/lib/catalog";
import Heading from "@/components/Heading";
import WriterCard from "@/components/WriterCard";
import Pager from "@/components/Pager";
import { getLang } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Writers · Ethaal" : "എഴുത്തുകാർ · ഇതൾ" };
}

/** All writers, most followed first, 24 per page (fast at 700+ writers). */
export default async function Writers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const [{ writers, total, page, pages }] = await Promise.all([writersPage({ q, page: Number(sp.page) || 1 })]);
  const en = (await getLang()) === "en";
  const href = (n: number) => `/writers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;
  return (
    <section>
      <Heading as="h1" ml={`എഴുത്തുകാർ · ${total}`} en={`Writers · ${total}`}>
        <form action="/writers" role="search" className="w-full sm:w-72">
          <label htmlFor="wq" className="sr-only">{en ? "Search writers" : "എഴുത്തുകാരെ തിരയുക"}</label>
          <input id="wq" name="q" type="search" defaultValue={q} placeholder={en ? "Search by name…" : "പേര് തിരയുക…"} className="field min-h-11" enterKeyHint="search" />
        </form>
      </Heading>
      {writers.length
        ? <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{writers.map((w) => <li key={w.id}><WriterCard w={w} /></li>)}</ul>
        : <p className="mt-6 rounded-md bg-wash p-4 text-mute">{en ? "No writers found." : "ആരെയും കണ്ടില്ല."}</p>}
      <Pager page={page} pages={pages} href={href} />
    </section>
  );
}
