import Link from "@/components/Link";
import Cover from "@/components/Cover";
import { genreName } from "@/lib/genres";
import type { RankedStory } from "@/lib/catalog";
import type { Lang } from "@/lib/i18n";

/** Shelf book: cover (title on the art) and below it title, writer, readers or chapters, genre. */
export default function BookCard({ s, lang, className = "w-[8.5rem] sm:w-40" }: { s: RankedStory; lang: Lang; className?: string }) {
  const en = lang === "en";
  const line = s.reads > 0
    ? (en ? `${s.reads} reader${s.reads === 1 ? "" : "s"}` : `${s.reads} പേർ വായിച്ചു`)
    : (en ? `${s.chapters} chapter${s.chapters === 1 ? "" : "s"}` : `${s.chapters} ഭാഗം`);
  return (
    <Link href={`/s/${s.slug}`} className={`home-card block ${className}`}>
      <span className="bk block"><Cover title={s.title} writer={s.writer?.pen_name} genre={s.genre} url={s.cover_url} /></span>
      <span translate="no" className="ml mt-3 block truncate text-[0.95rem] font-bold">{s.title}</span>
      {s.writer && <span translate="no" className="ml block truncate text-[0.82rem] text-mute">{s.writer.pen_name}</span>}
      <span className="mt-0.5 block truncate text-[0.75rem] text-mute">{line} · {genreName(s.genre, lang)}</span>
    </Link>
  );
}
