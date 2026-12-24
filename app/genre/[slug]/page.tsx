import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { storiesPage, type Tab } from "@/lib/catalog";
import { GENRES, genreOf } from "@/lib/genres";
import Heading from "@/components/Heading";
import GenreChips from "@/components/GenreChips";
import { StoryGrid } from "@/components/StoryCard";
import Pager from "@/components/Pager";
import { getLang } from "@/lib/i18n/server";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = genreOf((await params).slug);
  const en = (await getLang()) === "en";
  return { title: g ? (en ? `${g.value} · Ithaal` : `${g.ml} · ഇതൾ`) : "Ithaal" };
}

/** One genre: New / Popular, 24 per page. */
export default async function GenrePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string; page?: string }> }) {
  const { slug } = await params;
  const g = GENRES.find((x) => x.slug === slug);
  if (!g) notFound();
  const sp = await searchParams;
  const tab: Tab = sp.tab === "popular" ? "popular" : "new";
  const [list, lang] = await Promise.all([storiesPage({ tab, genre: g.slug, page: Number(sp.page) || 1 }), getLang()]);
  const href = (t: Tab, n = 1) => `/genre/${g.slug}?${new URLSearchParams({ ...(t !== "new" ? { tab: t } : {}), ...(n > 1 ? { page: String(n) } : {}) })}`;
  return (
    <section>
      <Heading as="h1" ml={`${g.ml} · ${list.total}`} en={`${g.value} · ${list.total}`} />
      <div className="mt-4"><GenreChips current={g.slug} /></div>
      <div className="mt-3 flex gap-1 border-b border-rule" role="tablist" aria-label={lang === "en" ? "Sort" : "ക്രമം"}>
        {([["new", "പുതിയത്", "New"], ["popular", "ജനപ്രിയം", "Popular"]] as const).map(([t, ml, en]) => (
          <Link key={t} role="tab" aria-selected={tab === t} href={href(t)}
            className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-3 ${tab === t ? "border-margin font-bold text-ink" : "border-transparent text-mute"}`}>
            {lang === "en" ? en : ml}
          </Link>
        ))}
      </div>
      <div className="mt-4"><StoryGrid stories={list.stories} /></div>
      <Pager page={list.page} pages={list.pages} href={(n) => href(tab, n)} />
    </section>
  );
}
