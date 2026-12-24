"use client";
import Link from "@/components/Link";
import { useEffect, useState } from "react";
import { readRecent, type Recent } from "@/lib/prefs";
import { usePick } from "@/lib/i18n/client";

/** "Continue reading" for readers who are not logged in: this device's last chapter (localStorage). */
export default function LocalContinue() {
  const [r, setR] = useState<Recent | null>(null);
  const p = usePick();
  useEffect(() => setR(readRecent()[0] ?? null), []);
  if (!r) return null;
  return (
    <Link href={`/s/${r.slug}/${r.n}`} className="flex min-h-[5.5rem] items-center gap-4 rounded-[18px] bg-sheet px-5 py-3 ring-1 ring-rule hover:ring-ink">
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-mute">{p("തുടർന്ന് വായിക്കാം", "Continue reading")}</span>
        <span translate="no" className="ml mt-0.5 block truncate text-[1.05rem] font-bold">{r.story}</span>
        <span className="block truncate text-sm text-mute">{p(`ഭാഗം ${r.n}`, `Chapter ${r.n}`)} · <span translate="no">{r.title}</span></span>
      </span>
    </Link>
  );
}
