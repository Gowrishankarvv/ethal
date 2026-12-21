import { Search } from "lucide-react";
import { getT } from "@/lib/i18n/server";

/** Plain GET form → /search?q=… (works without JavaScript). */
export default async function SearchBox({ q = "", autoFocus = false }: { q?: string; autoFocus?: boolean }) {
  const t = await getT();
  return (
    <form action="/search" role="search" className="relative">
      <label htmlFor="q" className="sr-only">{t("search.label")}</label>
      <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
      <input id="q" name="q" type="search" defaultValue={q} autoFocus={autoFocus} enterKeyHint="search"
        placeholder={t("search.placeholder")} className="field min-h-11 pl-9" />
    </form>
  );
}
