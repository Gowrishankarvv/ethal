import Link from "@/components/Link";
import { GENRES } from "@/lib/genres";
import { getLang, getT } from "@/lib/i18n/server";

/** Genre chips: horizontal scroll on phones, wrap on desktop. `current` = genre slug, or "" for all. */
export default async function GenreChips({ current = "" }: { current?: string }) {
  const [lang, t] = await Promise.all([getLang(), getT()]);
  return (
    <nav aria-label={t("genres.label")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      <Link href="/stories" aria-current={!current ? "page" : undefined} className={`chip ${!current ? "chip-on" : ""}`}>{t("genres.all")}</Link>
      {GENRES.map((g) => (
        <Link key={g.slug} href={`/genre/${g.slug}`} aria-current={current === g.slug ? "page" : undefined}
          className={`chip ${current === g.slug ? "chip-on" : ""}`}>{lang === "en" ? g.value : g.ml}</Link>
      ))}
    </nav>
  );
}
