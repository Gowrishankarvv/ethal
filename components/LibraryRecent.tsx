"use client";
import Link from "@/components/Link";
import { useEffect, useState } from "react";
import { readRecent, type Recent } from "@/lib/prefs";
import { usePick } from "@/lib/i18n/client";

/** Library: what this phone has been reading, newest first, each with one tap to carry on. */
export default function LibraryRecent() {
  const p = usePick();
  const [list, setList] = useState<Recent[] | null>(null);
  useEffect(() => setList(readRecent()), []);
  if (list === null) return <div className="mt-3 h-24 animate-pulse rounded-md bg-wash" aria-hidden />;
  if (!list.length) return (
    <p className="mt-3 rounded-md bg-wash p-4 text-mute">
      {p("വായിച്ചു തുടങ്ങുന്ന കഥകൾ ഇവിടെ വരും.", "Stories you start reading show up here.")}{" "}
      <Link href="/stories" className="font-semibold text-ink underline">{p("കഥകൾ കാണാം", "Find a story")}</Link>
    </p>
  );
  return (
    <ul className="mt-3 divide-y divide-rule border-y border-rule">
      {list.map((r) => (
        <li key={r.slug} className="flex items-center gap-3 py-3">
          <Link href={`/s/${r.slug}`} className="min-w-0 flex-1">
            <span translate="no" className="ml line-clamp-1 block font-bold leading-snug">{r.story}</span>
            <span translate="no" className="ml line-clamp-1 block text-sm text-mute">{r.n}. {r.title} · {r.writer}</span>
          </Link>
          <Link href={`/s/${r.slug}/${r.n}`} className="btn btn-ink min-h-10 shrink-0 px-4 text-sm">{p("വായിക്കൂ", "Read")}</Link>
        </li>
      ))}
    </ul>
  );
}
