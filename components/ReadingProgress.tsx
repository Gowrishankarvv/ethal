"use client";
import { useEffect, useRef } from "react";
import { saveRecent, type Recent } from "@/lib/prefs";

/**
 * Thin progress line at the top of the chapter page (how far through the chapter text you are), and remembers this
 * chapter as "continue reading" for the story. Updates via a ref + rAF, so scrolling never re-renders React.
 */
export default function ReadingProgress({ targetId, recent }: { targetId: string; recent?: Omit<Recent, "at"> }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (recent) saveRecent({ ...recent, at: Date.now() });
    const el = document.getElementById(targetId);
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const done = total <= 0 ? (r.top < window.innerHeight ? 1 : 0) : Math.min(1, Math.max(0, -r.top / total));
      if (bar.current) bar.current.style.transform = `scaleX(${done})`;
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); if (raf) cancelAnimationFrame(raf); };
  }, [targetId, recent?.slug, recent?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]">
      <div ref={bar} className="progress-bar h-full origin-left bg-margin" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}
