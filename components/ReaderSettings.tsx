"use client";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { applyPrefs, DEFAULT_PREFS, readPrefs, type Prefs } from "@/lib/prefs";

const THEMES: { v: Prefs["theme"]; ml: string; en: string; sw: string }[] = [
  { v: "auto", ml: "ഫോൺ പോലെ", en: "Auto", sw: "linear-gradient(135deg,#fbfbf8 50%,#12161d 50%)" },
  { v: "paper", ml: "താൾ", en: "Paper", sw: "#fbfbf8" },
  { v: "sepia", ml: "പഴയ താൾ", en: "Sepia", sw: "#f4ecd8" },
  { v: "night", ml: "രാത്രി", en: "Night", sw: "#12161d" },
];

/** "Aa" button + panel on the chapter page. Free for everyone (accessibility). */
export default function ReaderSettings() {
  const [open, setOpen] = useState(false);
  const [p, setP] = useState<Prefs>(DEFAULT_PREFS);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setP(readPrefs()), []);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const out = (e: PointerEvent) => panel.current && !panel.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", esc); window.addEventListener("pointerdown", out);
    return () => { window.removeEventListener("keydown", esc); window.removeEventListener("pointerdown", out); };
  }, [open]);
  const set = (patch: Partial<Prefs>) => { const n = { ...p, ...patch }; setP(n); applyPrefs(n); };
  const seg = (on: boolean) => `min-h-11 flex-1 rounded-md px-2 text-[0.95rem] ${on ? "bg-ink font-bold text-on-ink" : "bg-wash text-ink"}`;

  return (
    <div ref={panel} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="reader-settings"
        className="btn btn-line min-h-11 min-w-11 px-3 [font-family:var(--font-read)] text-lg" aria-label="Reading settings">Aa</button>
      {open && (
        <div id="reader-settings" role="dialog" aria-label="Reading settings"
          className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg bg-sheet p-4 shadow-xl ring-1 ring-rule">
          <div className="flex items-center justify-between">
            <p className="ml font-bold">വായനാ ക്രമീകരണം</p>
            <button onClick={() => setOpen(false)} className="inline-flex min-h-11 min-w-11 items-center justify-center text-mute" aria-label="Close"><X size={20} /></button>
          </div>

          <p className="mt-2 text-sm text-mute"><span className="ml">അക്ഷര വലുപ്പം</span> · Text size</p>
          <div className="mt-1 flex items-center gap-2">
            <button className="btn btn-line min-h-11 min-w-11 px-0" disabled={p.size === 0} onClick={() => set({ size: (p.size - 1) as Prefs["size"] })} aria-label="Smaller text"><Minus size={18} /></button>
            <div className="flex flex-1 justify-center gap-1.5" aria-label={`Size ${p.size + 1} of 5`}>
              {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-2 w-2 rounded-full ${i <= p.size ? "bg-ink" : "bg-rule"}`} />)}
            </div>
            <button className="btn btn-line min-h-11 min-w-11 px-0" disabled={p.size === 4} onClick={() => set({ size: (p.size + 1) as Prefs["size"] })} aria-label="Bigger text"><Plus size={18} /></button>
          </div>

          <p className="mt-4 text-sm text-mute"><span className="ml">നിറം</span> · Theme</p>
          <div className="mt-1 grid grid-cols-4 gap-1.5">
            {THEMES.map((t) => (
              <button key={t.v} onClick={() => set({ theme: t.v })} aria-pressed={p.theme === t.v}
                className={`flex min-h-11 flex-col items-center gap-1 rounded-md p-1.5 text-xs ${p.theme === t.v ? "ring-2 ring-ink" : "ring-1 ring-rule"}`}>
                <span className="h-6 w-6 rounded-full ring-1 ring-rule" style={{ background: t.sw }} />
                <span className="ml leading-tight">{t.ml}</span>
              </button>
            ))}
          </div>

          <p className="mt-4 text-sm text-mute"><span className="ml">വരി അകലം</span> · Line spacing</p>
          <div className="mt-1 flex gap-1.5">
            <button className={seg(p.spacing === "normal")} aria-pressed={p.spacing === "normal"} onClick={() => set({ spacing: "normal" })}><span className="ml">സാധാരണ</span></button>
            <button className={seg(p.spacing === "wide")} aria-pressed={p.spacing === "wide"} onClick={() => set({ spacing: "wide" })}><span className="ml">വിശാലം</span></button>
          </div>

          <p className="mt-4 text-sm text-mute"><span className="ml">അക്ഷരം</span> · Font</p>
          <div className="mt-1 flex gap-1.5">
            <button className={`${seg(p.font === "serif")} [font-family:var(--font-read)]`} aria-pressed={p.font === "serif"} onClick={() => set({ font: "serif" })}>നോട്ടോ സെരിഫ്</button>
            <button className={`${seg(p.font === "manjari")} [font-family:var(--font-ml)]`} aria-pressed={p.font === "manjari"} onClick={() => set({ font: "manjari" })}>മഞ്ജരി</button>
          </div>
          <button onClick={() => set(DEFAULT_PREFS)} className="mt-3 min-h-11 w-full text-sm text-mute underline">Reset</button>
        </div>
      )}
    </div>
  );
}
