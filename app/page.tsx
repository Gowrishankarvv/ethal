import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SITE } from "@/lib/config";
import { featuredStories, recentlyUpdated, storiesPage, trending, writersPage, type Tab } from "@/lib/catalog";
import { genreOf } from "@/lib/genres";
import GenreChips from "@/components/GenreChips";
import Trending from "@/components/Trending";
import RecentStrip from "@/components/RecentStrip";
import { membershipPrice } from "@/lib/api";
import Heading from "@/components/Heading";
import { StoryGrid } from "@/components/StoryCard";
import WriterCard from "@/components/WriterCard";
import SearchBox from "@/components/SearchBox";
import Pager from "@/components/Pager";
import SampleNote from "@/components/SampleNote";
import ContinueReading from "@/components/ContinueReading";

type SP = { tab?: string; genre?: string; page?: string };

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const tab: Tab = sp.tab === "popular" ? "popular" : "new";
  const genre = genreOf(sp.genre)?.slug;
  const page = Math.max(1, Number(sp.page) || 1);
  const top = page === 1 && !genre;
  const [list, featured, writers, price, hot, fresh] = await Promise.all([
    storiesPage({ tab, genre, page }),
    page === 1 && !genre ? featuredStories(6) : Promise.resolve([]),
    page === 1 ? writersPage({ perPage: 12 }) : Promise.resolve(null),
    membershipPrice(),
    top ? trending(10) : Promise.resolve([]),
    top ? recentlyUpdated(12) : Promise.resolve([]),
  ]);
  const href = (p: Partial<SP>) => {
    const q = new URLSearchParams();
    const t = p.tab ?? tab, g = p.genre ?? genre ?? "", n = p.page ?? "1";
    if (t !== "new") q.set("tab", t);
    if (g) q.set("genre", g);
    if (n !== "1") q.set("page", n);
    const s = q.toString();
    return (s ? `/?${s}` : "/") + "#stories";
  };

  return (
    <>
      <SampleNote />
      {page === 1 && (
        <section className="margin mt-2 py-4 sm:py-8">
          <h1 className="ml max-w-3xl text-[2rem] leading-[1.35] sm:text-5xl sm:leading-[1.3]">{SITE.tagline}</h1>
          <p className="mt-2 text-[0.95rem] text-mute">{SITE.taglineEn}</p>
          <p className="ml mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-ink/85">
            പുതിയ മലയാളം എഴുത്തുകാരുടെ നോവലുകളും കഥകളും. ആദ്യ അധ്യായങ്ങൾ സൗജന്യം. മാസം ₹{price}-ന് എല്ലാം വായിക്കാം, പണത്തിന്റെ വലിയ പങ്ക് നിങ്ങൾ വായിക്കുന്ന എഴുത്തുകാർക്ക്.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="#stories" className="btn btn-ink min-h-11"><span className="ml">വായിച്ചു തുടങ്ങാം</span><span className="text-sm font-normal opacity-80">Start reading</span></Link>
            <Link href="/become-a-writer" className="btn btn-line min-h-11"><span className="ml">എഴുത്തുകാരാകാം</span><span className="text-sm font-normal text-mute">Become a writer</span></Link>
          </div>
        </section>
      )}

      {page === 1 && !genre && <ContinueReading />}

      {featured.length > 0 && (
        <section className="mt-10">
          <Heading ml="തിരഞ്ഞെടുത്തവ" en="Featured" />
          <div className="mt-4"><StoryGrid stories={featured} /></div>
        </section>
      )}

      {hot.length > 0 && (
        <section className="mt-10">
          <Heading ml="ട്രെൻഡിങ്" en="Trending this month" />
          <div className="mt-2"><Trending stories={hot} /></div>
        </section>
      )}

      {fresh.length > 0 && (
        <section className="mt-10">
          <Heading ml="പുതിയ ഭാഗങ്ങൾ" en="New chapters" />
          <div className="mt-4"><RecentStrip items={fresh} /></div>
        </section>
      )}

      <section id="stories" className="mt-10 scroll-mt-4">
        <Heading ml="കഥകൾ" en={`Stories · ${list.total}`}>
          <div className="w-full sm:w-72"><SearchBox /></div>
        </Heading>
        <div className="mt-4 flex gap-1 border-b border-rule" role="tablist" aria-label="Sort">
          {([["new", "പുതിയത്", "New"], ["popular", "ജനപ്രിയം", "Popular"]] as const).map(([t, ml, en]) => (
            <Link key={t} role="tab" aria-selected={tab === t} href={href({ tab: t, page: "1" })}
              className={`-mb-px min-h-11 border-b-2 px-3 py-2 ${tab === t ? "border-margin font-bold text-ink" : "border-transparent text-mute"}`}>
              <span className="ml">{ml}</span> <span className="text-sm font-normal">{en}</span>
            </Link>
          ))}
        </div>
        <div className="mt-3"><GenreChips current={genre ?? ""} /></div>
        <div className="mt-4"><StoryGrid stories={list.stories} /></div>
        <Pager page={list.page} pages={list.pages} href={(n) => href({ page: String(n) })} />
      </section>

      {writers && writers.writers.length > 0 && (
        <section className="mt-14">
          <Heading ml="എഴുത്തുകാർ" en="Writers">
            <Link href="/writers" className="inline-flex min-h-11 items-center gap-1 text-[0.95rem] font-semibold underline-offset-4 hover:underline">
              <span className="ml">എല്ലാവരും</span> · All <ArrowRight size={16} aria-hidden />
            </Link>
          </Heading>
          <ul className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
            {writers.writers.map((w) => <li key={w.id} className="w-36 shrink-0 snap-start sm:w-auto"><WriterCard w={w} /></li>)}
          </ul>
        </section>
      )}
    </>
  );
}
