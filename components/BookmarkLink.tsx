"use client";
import { useEffect, useState } from "react";
import Link from "@/components/Link";
import { useLang } from "@/lib/i18n/client";
import { bmKey } from "./PagedReader";

/** The ribbon left in a story (PagedReader, this device): a link straight back to that page. */
export default function BookmarkLink({ slug }: { slug: string }) {
  const en = useLang() === "en";
  const [bm, setBm] = useState<{ n: number; frac: number } | null>(null);
  useEffect(() => { try { setBm(JSON.parse(localStorage.getItem(bmKey(slug)) ?? "null")); } catch { /* none */ } }, [slug]);
  if (!bm || !Number.isFinite(bm.n)) return null;
  const frac = Math.min(1, Math.max(0, Number(bm.frac) || 0));
  return (
    <Link href={`/s/${slug}/${bm.n}${frac > 0 ? `?p=${frac.toFixed(3)}` : ""}`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm underline">
      <span aria-hidden className="inline-block h-4 w-[9px] bg-margin" style={{ clipPath: "polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)" }} />
      {en ? `Your bookmark: chapter ${bm.n}` : `നിങ്ങളുടെ അടയാളം: അധ്യായം ${bm.n}`}
    </Link>
  );
}
