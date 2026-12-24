import Link from "@/components/Link";
import BookCard from "./BookCard";
import type { RankedStory } from "@/lib/catalog";
import type { Lang } from "@/lib/i18n";

/** A titled horizontal row of books with a "see all" link. Hidden when empty. */
export default function Shelf({ title, sub, more, moreLabel, stories, lang }: {
  title: string; sub?: string; more: string; moreLabel: string; stories: RankedStory[]; lang: Lang;
}) {
  if (!stories.length) return null;
  return (
    <section className="mt-10 sm:mt-14">
      <div className="mb-3 flex items-end justify-between gap-4 sm:mb-4">
        <div className="min-w-0">
          <h2 className="home-h">{title}</h2>
          {sub && <p className="mt-1 text-sm text-mute">{sub}</p>}
        </div>
        <Link href={more} className="inline-flex min-h-11 shrink-0 items-center text-sm font-bold hover:text-accent">{moreLabel} →</Link>
      </div>
      <ul className="home-row -mx-4 px-4 sm:mx-0 sm:px-1">
        {stories.map((s) => <li key={s.id}><BookCard s={s} lang={lang} /></li>)}
      </ul>
    </section>
  );
}
