import Link from "@/components/Link";
import { Star } from "lucide-react";
import Cover from "./Cover";
import type { RankedStory } from "@/lib/catalog";
import { getT } from "@/lib/i18n/server";

/** Numbered top 10: rank, small cover, title, writer, chapters · minutes · reads · rating. Two columns on desktop. */
export default async function Trending({ stories }: { stories: RankedStory[] }) {
  const t = await getT();
  return (
    <ol className="grid gap-x-8 sm:grid-cols-2">
      {stories.map((s, i) => (
        <li key={s.id} className="border-b border-rule">
          <Link href={`/s/${s.slug}`} className="group flex items-center gap-3 py-3">
            <span className="w-11 shrink-0 text-center text-3xl font-bold tabular-nums text-accent [font-family:var(--font-display)]">{i + 1}</span>
            <span className="w-14 shrink-0"><Cover title={s.title} genre={s.genre} url={s.cover_url} size="xs" /></span>
            <span className="min-w-0 flex-1">
              <span translate="no" className="ml line-clamp-2 block text-[1.05rem] font-bold leading-snug group-hover:underline group-hover:decoration-margin group-hover:underline-offset-4">{s.title}</span>
              <span translate="no" className="ml block text-[0.95rem] text-ink/80">{s.writer?.pen_name}</span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-mute">
                <span>{t("chapters.n", { n: s.chapters })}</span>
                <span>· {t("minutes.n", { n: s.minutes })}</span>
                {s.reads > 0 && <span>· {t("reads.n", { n: s.reads })}</span>}
                {s.rating && <span className="inline-flex items-center gap-0.5">· <Star size={13} aria-hidden className="fill-amber-400 text-amber-500" /> {s.rating.avg.toFixed(1)}</span>}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
