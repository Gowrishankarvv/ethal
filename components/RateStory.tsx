"use client";
import { useState, useTransition } from "react";
import { useT } from "@/lib/i18n/client";
import { usePathname, useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { rateStory } from "@/app/actions";

/** End-of-chapter stars. Shown only when ratings are switched on (NEXT_PUBLIC_RATINGS=1). */
export default function RateStory({ storyId, loggedIn }: { storyId: number; loggedIn: boolean }) {
  const [stars, setStars] = useState(0);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter(); const path = usePathname();
  const t = useT();
  const pick = (n: number) => {
    if (!loggedIn) return router.push(`/login?next=${encodeURIComponent(path)}`);
    setStars(n);
    start(async () => { const r = await rateStory(storyId, n); setMsg(r.ok ? t("rate.thanks") : r.error ?? ""); });
  };
  return (
    <div className="mt-8 text-center">
      <p className="font-bold">{t("rate.q")}</p>
      <div className="mt-1 inline-flex" role="radiogroup" aria-label={t("rate.label")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={stars === n} aria-label={t("rate.stars", { n })} disabled={pending}
            onClick={() => pick(n)} className="inline-flex min-h-11 min-w-11 items-center justify-center">
            <Star size={28} className={n <= stars ? "fill-amber-400 text-amber-500" : "text-mute"} />
          </button>
        ))}
      </div>
      {msg && <p role="status" className="text-sm text-mute">{msg}</p>}
    </div>
  );
}
