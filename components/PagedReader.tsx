"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CHAPTER_DONE_EVENT, READ_MODE_EVENT, readMode, type ReadMode } from "@/lib/readMode";

type Turn = { dir: 1 | -1; t: number; anim: boolean }; // t: 0 = flat, 1 = turned over

/**
 * Book mode for an open chapter. The text is laid out in columns one screen wide; a page turns like paper:
 * the sheet lifts at its free edge and swings over the spine, following the finger while it drags, with the
 * shadow it casts on the page beneath. Tap the right/left edge or use the arrow keys for a full turn.
 * A chapter that fits one screen is shown as it is. The mode is chosen in the Aa panel (lib/readMode).
 */
export type BookInfo = { slug: string; n: number; story: string; chapter: string; nextHref?: string };
const posKey = (b: BookInfo) => `ith_pos:${b.slug}:${b.n}`; // where the reader stopped in this chapter (0..1)
export const bmKey = (slug: string) => `ith_bm:${slug}`;     // the ribbon: one per story, { n, frac }
const store = { get(k: string) { try { return localStorage.getItem(k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* ok */ } }, del(k: string) { try { localStorage.removeItem(k); } catch { /* ok */ } } };

export default function PagedReader({ children, className, en, book }: { children: ReactNode; className: string; en: boolean; book?: BookInfo }) {
  const [mode, setMode] = useState<ReadMode | null>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [step, setStep] = useState(0);
  const [col, setCol] = useState({ w: 0, gap: 40 });
  const [fits, setFits] = useState(false);
  const [boxH, setBoxH] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [cols, setCols] = useState(1);          // columns in all; equals pages on a phone, about twice on a wide spread
  const [note, setNote] = useState(false);      // "carrying on from page N" for a few seconds
  const [bm, setBm] = useState<{ n: number; frac: number } | null>(null);
  const restored = useRef(false);
  const router = useRouter();
  const vhRef = useRef({ w: 0, h: 0 });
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
    // a page fills the screen, less the slim bar below it (the first turn brings the page up to the top)
    // measured once per width: on phones the browser bar comes and goes while scrolling, and the page must not reflow with it
    if (vhRef.current.w !== window.innerWidth) vhRef.current = { w: window.innerWidth, h: Math.max(window.innerHeight, window.visualViewport?.height ?? 0) };
    return Math.max(22 * rem, vhRef.current.h - 4.25 * rem);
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
    setCols(cols);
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

  // carry on where the reader stopped: a ?p= link from the story page's ribbon first, then this device's last page
  useEffect(() => {
    if (!book || mode !== "page" || fits || pages < 2 || restored.current) return;
    restored.current = true;
    const q = Number(new URLSearchParams(window.location.search).get("p"));
    const frac = q > 0 && q <= 1 ? q : Number(store.get(posKey(book)) ?? 0);
    const to = Math.min(pages - 1, Math.max(0, Math.round(frac * (pages - 1))));
    if (to > 0 && to < pages - 1) { setPage(to); setNote(true); setTimeout(() => setNote(false), 6000); }
  }, [book, mode, fits, pages]);
  useEffect(() => {
    if (!book || !restored.current || pages < 2) return;
    if (page >= pages - 1) store.del(posKey(book)); else store.set(posKey(book), String(page / (pages - 1)));
  }, [book, page, pages]);
  useEffect(() => {
    if (!book) return;
    try { setBm(JSON.parse(store.get(bmKey(book.slug)) ?? "null")); } catch { setBm(null); }
  }, [book]);
  const marked = !!book && !!bm && bm.n === book.n && Math.round(bm.frac * Math.max(1, pages - 1)) === page;
  const toggleMark = () => {
    if (!book) return;
    if (marked) { store.del(bmKey(book.slug)); setBm(null); return; }
    const v = { n: book.n, frac: pages > 1 ? page / (pages - 1) : 0, at: Date.now() };
    store.set(bmKey(book.slug), JSON.stringify(v)); setBm(v);
  };

  useEffect(() => { if (book?.nextHref && pages > 1 && page >= pages - 1) router.prefetch(book.nextHref); }, [book, page, pages, router]);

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
  // like holding a book: once reading starts, the page sits at the top of the screen with its number in view
  const alignPage = () => {
    const b = box.current;
    if (!b) return;
    const top = b.getBoundingClientRect().top;
    if (Math.abs(top - 8) > 24) window.scrollBy({ top: top - 8, behavior: still() ? "auto" : "smooth" });
  };
  const go = useCallback((dir: 1 | -1) => {
    if (turn) return;
    if (!canTurn(dir)) { if (dir === 1) { if (book?.nextHref) router.push(book.nextHref); else toEnd(); } return; }
    alignPage();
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
    return <div ref={mode === "page" ? box : undefined} id="chapter-text" translate="no" className={`${className} book-text`}>
      {mode === "page" ? <div ref={vp}><div ref={flow} className="book-text">{children}</div></div> : children}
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
  const spread = cols > pages;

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
                alignPage();
                settle(d.dir as 1 | -1, fling || turn.t > 0.35, turn.t);
                return;
              }
              const dx = e.clientX - d.x, dy = e.clientY - d.y;
              if (d.dir === 1 && Math.abs(dx) > 45) { if (book?.nextHref) router.push(book.nextHref); else toEnd(); return; } // swiped on the last page
              if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && !window.getSelection()?.toString()) {
                const r = e.currentTarget.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width;
                if (fx > 0.7) go(1); else if (fx < 0.3) go(-1);
              }
            }}
            onPointerCancel={() => { const d = drag.current; drag.current = null; if (d?.on && turn) settle(d.dir as 1 | -1, false, turn.t); }}
            style={{ touchAction: "pan-y" }}>
            <div id="chapter-text" ref={flow} translate="no" className="page-flow book-text h-full"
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
                  <div className="book-text h-full [column-fill:auto]" style={{ ...colStyle, transform: `translate3d(${-leafPage * step}px,0,0)` }}>{children}</div>
                </div>
                <div className="absolute inset-0" style={{ background: `linear-gradient(to left, rgb(0 0 0 / ${0.28 * lift}) 0%, rgb(255 255 255 / ${0.06 * lift}) 30%, transparent 60%)` }} />
              </div>
              {/* back of the sheet: plain paper */}
              <div className="absolute inset-0 bg-sheet" style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden",
                backgroundImage: `linear-gradient(to right, rgb(0 0 0 / ${0.3 * lift}) 0%, rgb(0 0 0 / .06) 40%, rgb(255 255 255 / .05) 100%)` }} />
            </div>
          )}

          {/* the book around the text: running header, page numbers, the edges of the pages read and still to read */}
          {book && <>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[.55rem] z-[5] flex gap-16 pl-7 pr-12 text-[.72rem] text-mute sm:pr-14">
              {spread
                ? <><span translate="no" className="ml flex-1 truncate">{book.story}</span><span translate="no" className="ml flex-1 truncate text-right">{book.chapter}</span></>
                : base > 0 && <span translate="no" className="ml truncate">{book.story}</span>}
            </div>
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[.5rem] z-[5] flex pl-7 pr-4 text-[.78rem] tabular-nums text-mute sm:pr-6">
              {spread
                ? <><span className="flex-1 text-center">{2 * base + 1}</span><span className="flex-1 text-center">{2 * base + 2 <= cols ? 2 * base + 2 : ""}</span></>
                : <span className="flex-1 text-center">{base + 1}</span>}
            </div>
            <span aria-hidden className="pointer-events-none absolute -right-[1px] bottom-2 top-2 z-[1] rounded-r-sm" style={{ width: `${Math.min(9, (pages - 1 - page) * 1.5)}px`, transform: "translateX(100%)", background: "repeating-linear-gradient(to right, var(--color-rule) 0 1px, var(--color-sheet) 1px 2.5px)" }} />
            <span aria-hidden className="pointer-events-none absolute -left-[1px] bottom-2 top-2 z-[1] rounded-l-sm" style={{ width: `${Math.min(9, page * 1.5)}px`, transform: "translateX(-100%)", background: "repeating-linear-gradient(to left, var(--color-rule) 0 1px, var(--color-sheet) 1px 2.5px)" }} />
            <button type="button" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={toggleMark}
              aria-pressed={marked} aria-label={marked ? p("അടയാളം മാറ്റുക", "Remove bookmark") : p("ഈ പേജ് അടയാളപ്പെടുത്തുക", "Bookmark this page")}
              className="absolute -top-[3px] right-3 z-20 flex h-12 w-9 justify-center sm:right-5">
              <span className={`block w-[15px] transition-[height,background-color] duration-300 ${marked ? "h-10 bg-margin" : "h-6 bg-rule"}`}
                style={{ clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }} />
            </button>
          </>}
        </div>
      </div>
      <div className="mt-2 flex items-center gap-3 text-sm text-mute" aria-live="polite">
        <button type="button" onClick={() => go(-1)} disabled={page === 0} aria-label={p("മുൻ പേജ്", "Previous page")} className="hidden min-h-10 min-w-10 items-center justify-center rounded-full text-lg disabled:opacity-30 sm:inline-flex">‹</button>
        {note ? <span className="flex-1">{p(`പേജ് ${page + 1}-ൽ നിന്ന് തുടരുന്നു · `, `Carrying on from page ${page + 1} · `)}<button type="button" className="underline" onClick={() => { setPage(0); setNote(false); }}>{p("ആദ്യം മുതൽ", "From the start")}</button></span> : <>
        <span className="h-1 flex-1 overflow-hidden rounded-full bg-wash"><span className="block h-full rounded-full bg-margin transition-[width] duration-300" style={{ width: `${((page + 1) / pages) * 100}%` }} /></span>
        <span className="tabular-nums">{left ? p(`${left} പേജ് കൂടി`, `${left} more`) : book?.nextHref ? p("സ്വൈപ്പ് ചെയ്യൂ → അടുത്ത ഭാഗം", "Swipe → next chapter") : p("അവസാന പേജ്", "Last page")}</span></>}
        <button type="button" onClick={() => go(1)} aria-label={p("അടുത്ത പേജ്", "Next page")} className="hidden min-h-10 min-w-10 items-center justify-center rounded-full text-lg sm:inline-flex">›</button>
      </div>
    </>
  );
}
