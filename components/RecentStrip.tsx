import Link from "@/components/Link";
import Cover from "./Cover";
import type { StoryCardData } from "@/lib/catalog";
import { getT } from "@/lib/i18n/server";
import type { T } from "@/lib/i18n";

type Item = StoryCardData & { latest: { number: number; at: string } };
const ago = (iso: string, t: T) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? t("day.today") : d === 1 ? t("day.yesterday") : t("day.ago", { n: d });
};

/** "പുതിയ ഭാഗങ്ങൾ": stories with a new chapter, newest first. Scrolls sideways on phones. */
export default async function RecentStrip({ items }: { items: Item[] }) {
  const t = await getT();
  return (
    <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
      {items.map((s) => (
        <li key={s.id} className="w-32 shrink-0 snap-start sm:w-auto">
          <Link href={`/s/${s.slug}/${s.latest.number}`} className="group block rounded-md p-1">
            <Cover title={s.title} writer={s.writer?.pen_name} genre={s.genre} url={s.cover_url} size="sm" />
            <p className="mt-2 text-sm font-semibold text-accent">{t("chapter.n", { n: s.latest.number })}</p>
            <p className="text-sm text-mute">{ago(s.latest.at, t)}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
