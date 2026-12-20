import { Search } from "lucide-react";

/** Plain GET form → /search?q=… (works without JavaScript). */
export default function SearchBox({ q = "", autoFocus = false }: { q?: string; autoFocus?: boolean }) {
  return (
    <form action="/search" role="search" className="relative">
      <label htmlFor="q" className="sr-only">Search stories and writers</label>
      <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
      <input id="q" name="q" type="search" defaultValue={q} autoFocus={autoFocus} enterKeyHint="search"
        placeholder="കഥ, എഴുത്തുകാർ… Search" className="field min-h-11 pl-9" />
    </form>
  );
}
