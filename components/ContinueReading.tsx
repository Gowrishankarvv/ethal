"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { readRecent, type Recent } from "@/lib/prefs";
import { useT } from "@/lib/i18n/client";

/** Home: "continue reading" strip from this device's history. Story page: one button when the story was started. */
export default function ContinueReading({ slug }: { slug?: string }) {
  const [list, setList] = useState<Recent[]>([]);
  const t = useT();
  useEffect(() => setList(readRecent()), []);
  if (slug) {
    const r = list.find((x) => x.slug === slug);
    if (!r || r.n <= 1) return null;
    return (
      <Link href={`/s/${r.slug}/${r.n}`} className="btn btn-line mt-3 min-h-11">
        <BookOpen size={18} aria-hidden /> {t("continue")} · {t("chapter.n", { n: r.n })}
      </Link>
    );
  }
  if (!list.length) return null;
  return (
    <section className="mt-8" aria-labelledby="continue-h">
      <h2 id="continue-h" className="text-2xl">{t("continue")}</h2>
      <ul className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {list.slice(0, 6).map((r) => (
          <li key={r.slug} className="w-60 shrink-0">
            <Link href={`/s/${r.slug}/${r.n}`} className="margin block h-full rounded-md bg-sheet py-3 pr-3 ring-1 ring-rule hover:ring-ink">
              <span translate="no" className="ml line-clamp-2 block font-bold leading-snug">{r.story}</span>
              <span translate="no" className="ml mt-1 line-clamp-1 block text-sm text-mute">{r.n}. {r.title}</span>
              <span translate="no" className="ml block text-sm text-mute">{r.writer}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
