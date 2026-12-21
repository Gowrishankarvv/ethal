"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Cover from "@/components/Cover";
import { usePick } from "@/lib/i18n/client";

export type Slide = {
  key: string; kick: string; title: string; meta?: string; line?: string; cta: string; href: string; note?: string;
  // right-hand picture: a story cover (title as HTML) or a plain image
  cover?: { title: string; writer?: string | null; genre?: string | null; url?: string | null };
  image?: string | null;
  tone: "night" | "plum" | "ember" | "teal"; rain?: boolean;
};

const TONES = {
  night: { bg: "linear-gradient(120deg,#121a33 0%,#263459 55%,#4a3a6b 100%)", c1: "#4b6fb8", c2: "#c2577a", dot: "#7fb2ff" },
  plum: { bg: "linear-gradient(120deg,#1a0f30 0%,#4a2463 55%,#9b3f6e 100%)", c1: "#8a4fd1", c2: "#f0a35e", dot: "#f3c6ff" },
  ember: { bg: "linear-gradient(120deg,#2a0f12 0%,#7a2a22 55%,#d1663b 100%)", c1: "#f0a35e", c2: "#d1453b", dot: "#ffc56b" },
  teal: { bg: "linear-gradient(120deg,#0f2a2a 0%,#1f5a55 55%,#4f9a7a 100%)", c1: "#5fc9a0", c2: "#f4c88a", dot: "#9ff0cf" },
} as const;

const EVERY = 6000;

/**
 * Home banner slider, no library. Autoplay every 6 s; pauses on hover, keyboard focus and touch; swipe, arrows and
 * progress bars move it. With prefers-reduced-motion there is no autoplay and no animation (globals.css).
 * Only the visible slide is reachable by keyboard and screen readers (the others are inert).
 */
export default function HomeSlider({ slides }: { slides: Slide[] }) {
  const p = usePick();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false); // reduced motion
  const touch = useRef<{ x: number; y: number } | null>(null);
  const n = slides.length;
  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setStill(mq.matches);
    set(); mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  useEffect(() => {
    if (n < 2 || paused || still) return;
    const t = setTimeout(() => go(i + 1), EVERY);
    return () => clearTimeout(t);
  }, [i, n, paused, still, go]);

  if (!n) return null;
  return (
    <section aria-roledescription="carousel" aria-label={p("പ്രധാന കഥകൾ", "Highlights")}
      className="home-slider relative h-[29rem] overflow-hidden rounded-[22px] bg-[#141a30] text-white sm:h-[25rem] sm:rounded-3xl"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false); }}
      onTouchStart={(e) => { setPaused(true); touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        const s = touch.current; touch.current = null; setPaused(false);
        if (!s) return;
        const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? i + 1 : i - 1);
      }}>
      {slides.map((s, k) => {
        const tone = TONES[s.tone];
        const on = k === i;
        return (
          <div key={s.key} role="group" aria-roledescription="slide" aria-label={`${k + 1} / ${n}`} aria-hidden={!on} inert={!on}
            className={`slide absolute inset-0 ${on ? "opacity-100" : "scale-[1.04] opacity-0"}`} style={{ background: tone.bg }}>
            <div className="blob left-[-80px] top-[-120px] size-[420px]" style={{ background: tone.c1 }} />
            <div className="blob b2 bottom-[-160px] right-[120px] size-[380px]" style={{ background: tone.c2 }} />
            {s.rain && <div className="rainfx" />}
            <div className="relative flex h-full flex-col-reverse justify-end gap-5 px-5 pb-16 pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-12 sm:pb-10 sm:pt-0 sm:pl-[4.5rem] sm:pr-16">
              <div className="min-w-0 max-w-[37.5rem] flex-1">
                <p className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 text-[0.8rem] font-bold backdrop-blur-sm">
                  <span className="size-[7px] rounded-full" style={{ background: tone.dot, boxShadow: `0 0 12px ${tone.dot}` }} />{s.kick}
                </p>
                <h2 translate={s.cover ? "no" : undefined} className="mt-3 line-clamp-2 text-[1.9rem] font-semibold leading-[1.2] [font-family:var(--font-read)] sm:mt-4 sm:text-[3.25rem] sm:leading-[1.15]">{s.title}</h2>
                {s.meta && <p className="mt-2 line-clamp-2 text-[0.9rem] text-white/75">{s.meta}</p>}
                {s.line && <p className="mt-3 hidden max-w-[32.5rem] text-[0.95rem] leading-[1.75] text-white/85 [font-family:var(--font-read)] sm:line-clamp-3 sm:block sm:text-base">{s.line}</p>}
                <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6">
                  <Link href={s.href} tabIndex={on ? 0 : -1} className="inline-flex min-h-12 items-center gap-2 rounded-[13px] bg-white px-6 text-[0.95rem] font-bold text-[#1e2b4a] shadow-[0_10px_24px_-10px_rgba(0,0,0,.5)] hover:bg-white/90">
                    {s.cta} <ArrowRight size={18} aria-hidden />
                  </Link>
                  {s.note && <span className="text-[0.8rem] text-white/70">{s.note}</span>}
                </div>
              </div>
              <div className="flt relative mx-auto w-24 shrink-0 sm:mx-0 sm:mr-10 sm:w-[12.5rem]">
                <div className="absolute inset-[20px_-20px_-30px] opacity-45 blur-[50px]" style={{ background: tone.dot }} />
                {s.cover
                  ? <div className="relative shadow-[0_30px_50px_-12px_rgba(0,0,0,.65)]"><Cover {...s.cover} size="lg" /></div>
                  /* eslint-disable-next-line @next/next/no-img-element */
                  : s.image && <img src={s.image} alt="" loading={k === 0 ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : "auto"} className="relative aspect-[2/3] w-full rounded-[4px_10px_10px_4px] object-cover shadow-[0_30px_50px_-12px_rgba(0,0,0,.65)]" />}
              </div>
            </div>
          </div>
        );
      })}
      {n > 1 && <>
        <div className="absolute bottom-6 left-5 flex items-center gap-1 sm:bottom-7 sm:left-[4.5rem]">
          {slides.map((s, k) => (
            <button key={s.key} type="button" onClick={() => go(k)} aria-label={`${s.kick} (${k + 1} / ${n})`} aria-current={k === i}
              className="flex h-11 items-center px-[3px]">
              <span className={`bar block h-[5px] overflow-hidden rounded-[3px] bg-white/30 transition-[width] duration-400 ${k === i ? "w-11" : "w-3.5"}`}>
                {k === i && <i key={`${i}-${paused}`} className={paused || still ? "[animation-play-state:paused]" : ""} style={still ? { width: "100%" } : undefined} />}
              </span>
            </button>
          ))}
        </div>
        <div className="absolute bottom-4 right-4 flex gap-2 sm:bottom-6 sm:right-6">
          {([[-1, ChevronLeft, p("മുമ്പത്തെ", "Previous")], [1, ChevronRight, p("അടുത്തത്", "Next")]] as const).map(([d, Icon, label]) => (
            <button key={d} type="button" onClick={() => go(i + d)} aria-label={label}
              className="flex size-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20">
              <Icon size={20} aria-hidden />
            </button>
          ))}
        </div>
      </>}
    </section>
  );
}
