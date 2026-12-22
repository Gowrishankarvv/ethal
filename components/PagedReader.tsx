"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, ScrollText } from "lucide-react";

const KEY = "ith_read_mode"; // "page" | "scroll", per device

/**
 * Book mode for an open chapter: the text is laid out in columns one screen wide and turned like pages
 * (swipe right-to-left, tap the right/left edge, arrow keys). On wide screens two pages show side by side.
 * Scroll mode is the old long page. After the last page, the next turn brings the end of the chapter into view.
 */
export default function PagedReader({ children, className, en }: { children: ReactNode; className: string; en: boolean }) {
  const [mode, setMode] = useState<"page" | "scroll" | null>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [step, setStep] = useState(0);
  const vp = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const x0 = useRef<{ x: number; y: number } | null>(null);
  const p = (ml: string, e: string) => (en ? e : ml);

  useEffect(() => {
    let m: string | null = null;
    try { m = localStorage.getItem(KEY); } catch { /* private mode */ }
    setMode(m === "page" || m === "scroll" ? m : matchMedia("(pointer: coarse)").matches ? "page" : "scroll");
  }, []);
  const choose = (m: "page" | "scroll") => { setMode(m); setPage(0); try { localStorage.setItem(KEY, m); } catch { /* ok */ } };

  // measure: columns as wide as the viewport (or half of it on wide screens); keep the reader on the same spot
  const measure = useCallback(() => {
    const v = vp.current, f = flow.current;
    if (!v || !f) return;
    const w = v.clientWidth;
    const spread = w >= 900;
    const gap = spread ? 64 : 40;
    f.style.columnGap = `${gap}px`;
    f.style.columnWidth = `${spread ? (w - gap) / 2 : w}px`;
    const s = w + gap;
    const n = Math.max(1, Math.ceil((f.scrollWidth + gap) / s - 0.01));
    setStep((old) => { setPage((pg) => Math.min(n - 1, old ? Math.round((pg * old) / s) : pg)); return s; });
    setPages(n);
  }, []);
  useLayoutEffect(() => {
    if (mode !== "page") return;
    measure();
    const ro = new ResizeObserver(measure);
    if (vp.current) ro.observe(vp.current);
    if (flow.current) ro.observe(flow.current);
    const mo = new MutationObserver(() => requestAnimationFrame(measure)); // text size / spacing / font changes on <html>
    mo.observe(document.documentElement, { attributes: true });
    document.fonts?.ready.then(measure);
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [mode, measure]);

  const go = useCallback((d: number) => {
    setPage((pg) => {
      const n = pg + d;
      if (n < 0) return 0;
      if (n >= pages) { document.getElementById("chapter-end")?.scrollIntoView({ behavior: "smooth", block: "start" }); return pg; }
      return n;
    });
  }, [pages]);
  useEffect(() => {
    if (mode !== "page") return;
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [mode, go]);

  const toggle = (
    <div className="mb-3 flex justify-end">
      <div role="group" aria-label={p("വായനാ രീതി", "Reading mode")} className="inline-flex rounded-full bg-wash p-1 ring-1 ring-rule">
        <button type="button" aria-pressed={mode === "page"} onClick={() => choose("page")} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm ${mode === "page" ? "bg-ink text-on-ink" : ""}`}><BookOpen size={15} aria-hidden /> {p("പേജ്", "Pages")}</button>
        <button type="button" aria-pressed={mode === "scroll"} onClick={() => choose("scroll")} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm ${mode === "scroll" ? "bg-ink text-on-ink" : ""}`}><ScrollText size={15} aria-hidden /> {p("സ്ക്രോൾ", "Scroll")}</button>
      </div>
    </div>
  );

  if (mode !== "page") return <>{mode && toggle}<div id="chapter-text" translate="no" className={className}>{children}</div></>;

  const left = pages - 1 - page;
  return (
    <>
      {toggle}
      <div className={`${className} paged relative`} style={{ height: "calc(100svh - 12.5rem)", minHeight: "22rem" }}>
        <div ref={vp} className="relative h-full overflow-hidden"
          onPointerDown={(e) => { x0.current = { x: e.clientX, y: e.clientY }; }}
          onPointerUp={(e) => {
            const s = x0.current; x0.current = null;
            if (!s) return;
            const dx = e.clientX - s.x, dy = e.clientY - s.y;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { go(dx < 0 ? 1 : -1); return; }
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && !window.getSelection()?.toString()) {
              const r = e.currentTarget.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width;
              if (fx > 0.7) go(1); else if (fx < 0.3) go(-1);
            }
          }}
          style={{ touchAction: "pan-y" }}>
          <div id="chapter-text" ref={flow} translate="no" className="page-flow h-full"
            style={{ transform: `translate3d(${-page * step}px,0,0)` }}>{children}</div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-3 text-sm text-mute" aria-live="polite">
        <button type="button" onClick={() => go(-1)} disabled={page === 0} aria-label={p("മുൻ പേജ്", "Previous page")} className="btn btn-line min-h-10 px-3 disabled:opacity-40">‹</button>
        <span className="tabular-nums">{page + 1} / {pages}</span>
        <span className="h-1 flex-1 overflow-hidden rounded-full bg-wash"><span className="block h-full rounded-full bg-margin transition-[width] duration-300" style={{ width: `${((page + 1) / pages) * 100}%` }} /></span>
        <span>{left ? p(`${left} പേജ് കൂടി`, `${left} more`) : p("അധ്യായം തീർന്നു", "End of chapter")}</span>
        <button type="button" onClick={() => go(1)} aria-label={p("അടുത്ത പേജ്", "Next page")} className="btn btn-line min-h-10 px-3">›</button>
      </div>
    </>
  );
}
