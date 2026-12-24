import { redirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { storiesPage, type Tab } from "@/lib/catalog";
import { genreOf } from "@/lib/genres";
import GenreChips from "@/components/GenreChips";
import Heading from "@/components/Heading";
import { StoryGrid } from "@/components/StoryCard";
import SearchBox from "@/components/SearchBox";
import Pager from "@/components/Pager";
import { getLang } from "@/lib/i18n/server";

type SP = { tab?: string; genre?: string; page?: string };

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "All stories · Ithaal" : "എല്ലാ കഥകളും · ഇതൾ" };
}

/** The full catalogue (moved here from the old home page): new / popular, genre chips, search, pages. */
export default async function Stories({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const tab: Tab = sp.tab === "popular" ? "popular" : "new";
  const g = genreOf(sp.genre);
  const genre = g?.slug;
  const page = Math.max(1, Number(sp.page) || 1);
  const [list, lang] = await Promise.all([storiesPage({ tab, genre, page }), getLang()]);
  const en = lang === "en";
  const href = (p: Partial<SP>) => {
    const q = new URLSearchParams();
    const t = p.tab ?? tab, g = p.genre ?? genre ?? "", n = p.page ?? "1";
    if (t !== "new") q.set("tab", t);
    if (g) q.set("genre", g);
    if (n !== "1") q.set("page", n);
    const s = q.toString();
    return s ? `/stories?${s}` : "/stories";
  };
  // a page past the end (old link, fewer stories now): back to the first page
  if (page > 1 && !list.stories.length) redirect(href({ page: "1" }));
  return (
    <section className="mt-2">
      <Heading as="h1" ml={`${g ? g.ml : "എല്ലാ കഥകളും"} · ${list.total}`} en={`${g ? g.value : "All stories"} · ${list.total}`}>
        <div className="w-full sm:w-72"><SearchBox /></div>
      </Heading>
      <div className="mt-4 flex gap-1 border-b border-rule" role="tablist" aria-label={en ? "Sort" : "ക്രമം"}>
        {([["new", "പുതിയത്", "New"], ["popular", "ജനപ്രിയം", "Popular"]] as const).map(([t, ml, enL]) => (
          <Link key={t} role="tab" aria-selected={tab === t} href={href({ tab: t, page: "1" })}
            className={`-mb-px min-h-11 border-b-2 px-3 py-2 ${tab === t ? "border-margin font-bold text-ink" : "border-transparent text-mute"}`}>
            {en ? enL : ml}
          </Link>
        ))}
      </div>
      <div className="mt-3"><GenreChips current={genre ?? ""} /></div>
      <div className="mt-4"><StoryGrid stories={list.stories} /></div>
      <Pager page={list.page} pages={list.pages} href={(n) => href({ page: String(n) })} />
    </section>
  );
}
