import type { Metadata } from "next";
import Link from "@/components/Link";
import { storiesPage, writersPage } from "@/lib/catalog";
import Heading from "@/components/Heading";
import SearchBox from "@/components/SearchBox";
import { StoryGrid } from "@/components/StoryCard";
import WriterCard from "@/components/WriterCard";
import Pager from "@/components/Pager";
import { L } from "@/lib/i18n/client";
import { getLang } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Search · Ithaal" : "തിരയുക · ഇതൾ" };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const page = Math.max(1, Number(sp.page) || 1);
  const [stories, writers] = q
    ? await Promise.all([storiesPage({ q, page }), page === 1 ? writersPage({ q, perPage: 6 }) : Promise.resolve(null)])
    : [null, null];
  return (
    <section>
      <Heading as="h1" ml="തിരയുക" en="Search" />
      <div className="mt-4 max-w-xl"><SearchBox q={q} autoFocus={!q} /></div>
      {!q && <p className="mt-6 text-mute"><L ml="കഥയുടെ പേരോ എഴുത്തുകാരുടെ പേരോ ടൈപ്പ് ചെയ്യൂ." en="Type a story title or a writer’s name." /></p>}
      {writers && writers.writers.length > 0 && (
        <div className="mt-8">
          <Heading ml={`എഴുത്തുകാർ · ${writers.total}`} en={`Writers · ${writers.total}`} as="h2" />
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{writers.writers.map((w) => <li key={w.id}><WriterCard w={w} /></li>)}</ul>
        </div>
      )}
      {stories && (
        <div className="mt-8">
          <Heading ml={`കഥകൾ · ${stories.total}`} en={`Stories · ${stories.total}`} as="h2" />
          <div className="mt-3"><StoryGrid stories={stories.stories} empty={(await getLang()) === "en" ? `Nothing found for "${q}".` : `"${q}" എന്നതിന് ഒന്നും കിട്ടിയില്ല.`} /></div>
          <Pager page={stories.page} pages={stories.pages} href={(n) => `/search?q=${encodeURIComponent(q)}&page=${n}`} />
        </div>
      )}
      {q && <p className="mt-10 text-sm text-mute"><Link className="underline" href="/">← <L ml="എല്ലാ കഥകളും" en="All stories" /></Link></p>}
    </section>
  );
}
