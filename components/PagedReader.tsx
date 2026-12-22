"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CHAPTER_DONE_EVENT, READ_MODE_EVENT, readMode, type ReadMode } from "@/lib/readMode";

type Turn = { dir: 1 | -1; t: number; anim: boolean }; // t: 0 = flat, 1 = turned over

/**
 * Book mode for an open chapter. The text is laid out in columns one screen wide; a page turns like paper:
 * the sheet lifts at its free edge and swings over the spine, following the finger while it drags, with the
 * shadow it casts on the page beneath. Tap the right/left edge or use the arrow keys for a full turn.
 * A chapter that fits one screen is shown as it is. The mode is chosen in the Aa panel (lib/readMode).
 */
export default function PagedReader({ children, className, en }: { children: ReactNode; className: string; en: boolean }) {
  const [mode, setMode] = useState<ReadMode | null>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [step, setStep] = useState(0);
  const [col, setCol] = useState({ w: 0, gap: 40 });
  const [fits, setFits] = useState(false);
  const [boxH, setBoxH] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const vp = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; w: number; on: boolean; dir: 1 | -1 | 0; lastX: number; lastT: number; v: number } | null>(null);
  const p = (ml: string, e: string) => (en ? e : ml);
  const DUR = 560;

  useEffect(() => {
    setMode(readMode());
    const on = (e: Event) => { setMode((e as CustomEvent<ReadMode>).detail); setPage(0); setFits(false); setTurn(null); };
    window.addEventListener(READ_MODE_EVENT, on);
    return () => window.removeEventListener(READ_MODE_EVENT, on);
  }, []);

  const maxH = () => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return Math.max(22 * rem, window.innerHeight - 12.5 * rem);
  };
  const measure = useCallback(() => {
    const b = box.current, v = vp.current, f = flow.current;
    if (!b || !v || !f) return;
    const h = maxH();
    setBoxH((old) => (Math.abs(old - h) < 1 ? old : h));
    if (fits) { if (b.offsetHeight > h + 2) setFits(false); return; }
    const w = v.clientWidth;
    const spread = w >= 900;
    const gap = spread ? 64 : 40;
    const cw = spread ? (w - gap) / 2 : w;
    f.style.columnGap = `${gap}px`;
    f.style.columnWidth = `${cw}px`;
    setCol((old) => (old.w === cw && old.gap === gap ? old : { w: cw, gap }));
    const s = w + gap;
    const n = Math.max(1, Math.ceil((f.scrollWidth + gap) / s - 0.01));
    // "fits" only when the text needs a single column: then the plain block is no taller than the box, and
    // the check above (fits -> taller than the box -> pages) can never flip back and forth
    const cols = Math.max(1, Math.ceil((f.scrollWidth + gap) / (cw + gap) - 0.01));
    if (cols === 1) { setFits(true); setPages(1); setPage(0); return; }
    setStep((old) => { setPage((pg) => Math.min(n - 1, old ? Math.round((pg * old) / s) : pg)); return s; });
    setPages(n);
  }, [fits]);
  useLayoutEffect(() => {
    if (mode !== "page") return;
    measure();
    const ro = new ResizeObserver(() => requestAnimationFrame(measure));
    if (box.current) ro.observe(box.current);
    if (flow.current) ro.observe(flow.current);
    const mo = new MutationObserver(() => requestAnimationFrame(measure));
    mo.observe(document.documentElement, { attributes: true });
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => { ro.disconnect(); mo.disconnect(); window.removeEventListener("resize", measure); };
  }, [mode, measure]);

  const done = mode === "scroll" || (mode === "page" && (fits || page >= pages - 1));
  useEffect(() => {
    if (mode) window.dispatchEvent(new CustomEvent(CHAPTER_DONE_EVENT, { detail: done }));
  }, [mode, done]);

  const still = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toEnd = () => requestAnimationFrame(() => document.getElementById("chapter-end")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  const canTurn = (dir: 1 | -1) => (dir === 1 ? page < pages - 1 : page > 0);

  // finish (or cancel) a turn: run t to 1 or 0 frame by frame (sheet, curl shading and shadow move together)
  const raf = useRef(0);
  const settle = useCallback((dir: 1 | -1, complete: boolean, from: number) => {
    cancelAnimationFrame(raf.current);
    if (still()) { setTurn(null); if (complete) setPage((pg) => pg + dir); return; }
    const to = complete ? 1 : 0;
    const dur = DUR * Math.max(0.35, Math.abs(to - from));
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3); // ease out
      setTurn({ dir, t: from + (to - from) * e, anim: true });
      if (k < 1) raf.current = requestAnimationFrame(tick);
      else { setTurn(null); if (complete) setPage((pg) => pg + dir); }
    };
    raf.current = requestAnimationFrame(tick);
  }, []);
  const go = useCallback((dir: 1 | -1) => {
    if (turn) return;
    if (!canTurn(dir)) { if (dir === 1) toEnd(); return; }
    settle(dir, true, 0);
  }, [turn, page, pages, settle]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    if (mode !== "page" || fits) return;
    const k = (e: KeyboardEvent) => {
      const el = e.target; if (el instanceof Element && el.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [mode, fits, go]);

  if (mode !== "page" || fits) {
    return <div ref={mode === "page" ? box : undefined} id="chapter-text" translate="no" className={className}>
      {mode === "page" ? <div ref={vp}><div ref={flow}>{children}</div></div> : children}
    </div>;
  }

  // what lies flat underneath, and what the turning sheet carries on its front
  const base = turn ? (turn.dir === 1 ? page + 1 : page) : page;
  const leafPage = turn ? (turn.dir === 1 ? page : page - 1) : page;
  // forward: the sheet goes from flat (0deg) to over the spine (-180deg); back: it comes from -180 to 0
  const prog = turn ? (turn.dir === 1 ? turn.t : 1 - turn.t) : 0;
  const lift = Math.sin(Math.PI * prog); // how far off the page it stands
  const edge = Math.max(0, Math.cos(Math.PI * prog) * 100); // where the sheet's free edge falls on the page beneath, in %
  const colStyle = { columnWidth: `${col.w}px`, columnGap: `${col.gap}px` };
  const left = pages - 1 - page;

  return (
    <>
      <div style={{ overflowX: "clip", overflowClipMargin: "1.5rem", perspective: "2600px", perspectiveOrigin: "50% 50%" }} className="-mx-1 px-1">
        <div ref={box} className={`${className} paged relative`} style={{ height: boxH ? `${boxH}px` : "calc(100svh - 12.5rem)", minHeight: "22rem", transformStyle: "preserve-3d" }}>
          <div ref={vp} className="relative h-full overflow-hidden"
            onPointerDown={(e) => {
              drag.current = { x: e.clientX, y: e.clientY, w: e.currentTarget.getBoundingClientRect().width, on: false, dir: 0, lastX: e.clientX, lastT: performance.now(), v: 0 };
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || turn?.anim) return;
              const dx = e.clientX - d.x, dy = e.clientY - d.y;
              if (!d.on) {
                if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
                const dir: 1 | -1 = dx < 0 ? 1 : -1;
                if (!canTurn(dir)) { d.dir = dir; return; }
                d.on = true; d.dir = dir;
                try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ok */ }
              }
              const now = performance.now();
              d.v = (e.clientX - d.lastX) / Math.max(1, now - d.lastT); d.lastX = e.clientX; d.lastT = now;
              const t = Math.min(1, Math.max(0, (d.dir === 1 ? -dx : dx) / (d.w * 0.85)));
              setTurn({ dir: d.dir as 1 | -1, t, anim: false });
            }}
            onPointerUp={(e) => {
              const d = drag.current; drag.current = null;
              if (!d) return;
              if (d.on && turn) {
                const fling = d.dir === 1 ? d.v < -0.45 : d.v > 0.45;
                settle(d.dir as 1 | -1, fling || turn.t > 0.35, turn.t);
                return;
              }
              const dx = e.clientX - d.x, dy = e.clientY - d.y;
              if (d.dir === 1 && Math.abs(dx) > 45) { toEnd(); return; } // swiped on the last page
              if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && !window.getSelection()?.toString()) {
                const r = e.currentTarget.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width;
                if (fx > 0.7) go(1); else if (fx < 0.3) go(-1);
              }
            }}
            onPointerCancel={() => { const d = drag.current; drag.current = null; if (d?.on && turn) settle(d.dir as 1 | -1, false, turn.t); }}
            style={{ touchAction: "pan-y" }}>
            <div id="chapter-text" ref={flow} translate="no" className="page-flow h-full"
              style={{ transform: `translate3d(${-base * step}px,0,0)` }}>{children}</div>
            {/* the shadow the lifted sheet throws on the page beneath */}
            {turn && <div aria-hidden className="pointer-events-none absolute inset-0"
              style={{ background: `linear-gradient(to right, transparent ${edge}%, rgb(0 0 0 / .42) ${edge}%, rgb(0 0 0 / .14) ${edge + 6}%, transparent ${edge + 18}%)`, opacity: lift }} />}
          </div>

          {turn && (
            <div aria-hidden className="pointer-events-none absolute inset-0 z-10"
              style={{ transformOrigin: "left center", transformStyle: "preserve-3d", transform: `rotateY(${-180 * prog}deg)` }}>
              {/* front of the sheet: the page being turned */}
              <div className={`${className} absolute inset-0 overflow-hidden`} style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", boxShadow: `${-8 * lift}px 0 ${24 * lift}px rgb(0 0 0 / ${0.25 * lift})` }}>
                <div className="relative h-full overflow-hidden">
                  <div className="h-full [column-fill:auto]" style={{ ...colStyle, transform: `translate3d(${-leafPage * step}px,0,0)` }}>{children}</div>
                </div>
                <div className="absolute inset-0" style={{ background: `linear-gradient(to left, rgb(0 0 0 / ${0.28 * lift}) 0%, rgb(255 255 255 / ${0.06 * lift}) 30%, transparent 60%)` }} />
              </div>
              {/* back of the sheet: plain paper */}
              <div className="absolute inset-0 bg-sheet" style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden",
                backgroundImage: `linear-gradient(to right, rgb(0 0 0 / ${0.3 * lift}) 0%, rgb(0 0 0 / .06) 40%, rgb(255 255 255 / .05) 100%)` }} />
            </div>
          )}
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
