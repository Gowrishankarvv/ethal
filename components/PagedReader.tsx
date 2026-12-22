"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CHAPTER_DONE_EVENT, READ_MODE_EVENT, readMode, type ReadMode } from "@/lib/readMode";

/**
 * Book mode for an open chapter: the text is laid out in columns one screen wide and turned like pages
 * (swipe right-to-left, tap the right/left edge, arrow keys). On wide screens two pages show side by side.
 * A chapter that fits one screen is shown as it is, with no pager and no empty box.
 * The mode is chosen in the Aa panel (lib/readMode). The end of the chapter stays hidden until the last page.
 */
export default function PagedReader({ children, className, en }: { children: ReactNode; className: string; en: boolean }) {
  const [mode, setMode] = useState<ReadMode | null>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [step, setStep] = useState(0);
  const [fits, setFits] = useState(false); // whole chapter on one screen: no fixed height, no pager
  const [boxH, setBoxH] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const vp = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const x0 = useRef<{ x: number; y: number } | null>(null);
  const p = (ml: string, e: string) => (en ? e : ml);

  useEffect(() => {
    setMode(readMode());
    const on = (e: Event) => { setMode((e as CustomEvent<ReadMode>).detail); setPage(0); setFits(false); };
    window.addEventListener(READ_MODE_EVENT, on);
    return () => window.removeEventListener(READ_MODE_EVENT, on);
  }, []);

  // the tallest the book may be: the screen less the header and the pager
  const maxH = () => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return Math.max(22 * rem, window.innerHeight - 12.5 * rem);
  };
  const measure = useCallback(() => {
    const b = box.current, v = vp.current, f = flow.current;
    if (!b || !v || !f) return;
    const h = maxH();
    setBoxH(h);
    if (fits) { if (b.offsetHeight > h + 2) setFits(false); return; } // grew (bigger text): back to pages
    const w = v.clientWidth;
    const spread = w >= 900;
    const gap = spread ? 64 : 40;
    f.style.columnGap = `${gap}px`;
    f.style.columnWidth = `${spread ? (w - gap) / 2 : w}px`;
    const s = w + gap;
    const n = Math.max(1, Math.ceil((f.scrollWidth + gap) / s - 0.01));
    if (n === 1) { setFits(true); setPages(1); setPage(0); return; }
    setStep((old) => { setPage((pg) => Math.min(n - 1, old ? Math.round((pg * old) / s) : pg)); return s; });
    setPages(n);
  }, [fits]);
  useLayoutEffect(() => {
    if (mode !== "page") return;
    measure();
    const ro = new ResizeObserver(() => requestAnimationFrame(measure));
    if (box.current) ro.observe(box.current);
    if (flow.current) ro.observe(flow.current);
    const mo = new MutationObserver(() => requestAnimationFrame(measure)); // text size / spacing / font changes on <html>
    mo.observe(document.documentElement, { attributes: true });
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => { ro.disconnect(); mo.disconnect(); window.removeEventListener("resize", measure); };
  }, [mode, measure]);

  // tell the chapter end when the reader has got to the end (scroll mode: the end simply sits below the text)
  const done = mode === "scroll" || (mode === "page" && (fits || page >= pages - 1));
  useEffect(() => {
    if (mode) window.dispatchEvent(new CustomEvent(CHAPTER_DONE_EVENT, { detail: done }));
  }, [mode, done]);

  const go = useCallback((d: number) => {
    setPage((pg) => {
      const n = pg + d;
      if (n < 0) return 0;
      if (n >= pages) { requestAnimationFrame(() => document.getElementById("chapter-end")?.scrollIntoView({ behavior: "smooth", block: "start" })); return pg; }
      return n;
    });
  }, [pages]);
  useEffect(() => {
    if (mode !== "page" || fits) return;
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [mode, fits, go]);

  if (mode !== "page" || fits) {
    return <div ref={mode === "page" ? box : undefined} id="chapter-text" translate="no" className={className}>
      {mode === "page" && <div ref={vp}><div ref={flow}>{children}</div></div>}
      {mode !== "page" && children}
    </div>;
  }

  const left = pages - 1 - page;
  return (
    <>
      <div ref={box} className={`${className} paged relative`} style={{ height: boxH ? `${boxH}px` : "calc(100svh - 12.5rem)", minHeight: "22rem" }}>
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
        <button type="button" onClick={() => go(-1)} disabled={page === 0} aria-label={p("മുൻ പേജ്", "Previous page")} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full text-lg disabled:opacity-30">‹</button>
        <span className="tabular-nums">{page + 1} / {pages}</span>
        <span className="h-1 flex-1 overflow-hidden rounded-full bg-wash"><span className="block h-full rounded-full bg-margin transition-[width] duration-300" style={{ width: `${((page + 1) / pages) * 100}%` }} /></span>
        <span className="sr-only sm:not-sr-only">{left ? p(`${left} പേജ് കൂടി`, `${left} more`) : p("അവസാന പേജ്", "Last page")}</span>
        <button type="button" onClick={() => go(1)} aria-label={p("അടുത്ത പേജ്", "Next page")} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full text-lg">›</button>
      </div>
    </>
  );
}
