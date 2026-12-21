import type { Metadata } from "next";
import { writersPage } from "@/lib/catalog";
import Heading from "@/components/Heading";
import WriterCard from "@/components/WriterCard";
import Pager from "@/components/Pager";

export const metadata: Metadata = { title: "Writers · Ithal" };

/** All writers, most followed first, 24 per page (fast at 700+ writers). */
export default async function Writers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const { writers, total, page, pages } = await writersPage({ q, page: Number(sp.page) || 1 });
  const href = (n: number) => `/writers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;
  return (
    <section>
      <Heading as="h1" ml="എഴുത്തുകാർ" en={`Writers · ${total}`}>
        <form action="/writers" role="search" className="w-full sm:w-72">
          <label htmlFor="wq" className="sr-only">Search writers</label>
          <input id="wq" name="q" type="search" defaultValue={q} placeholder="പേര് തിരയുക… Search" className="field min-h-11" enterKeyHint="search" />
        </form>
      </Heading>
      {writers.length
        ? <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{writers.map((w) => <li key={w.id}><WriterCard w={w} /></li>)}</ul>
        : <p className="ml mt-6 rounded-md bg-wash p-4 text-mute">ആരെയും കണ്ടില്ല. No writers found.</p>}
      <Pager page={page} pages={pages} href={href} />
    </section>
  );
}
