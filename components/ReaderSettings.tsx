"use client";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import { BookOpen, Lock, Minus, Plus, ScrollText, X } from "lucide-react";
import { readMode, setReadMode, type ReadMode } from "@/lib/readMode";
import { useLang, useT } from "@/lib/i18n/client";
import { ColourPicker, ThemePicker, usePrefs } from "./PrefsSwitch";
import { applyPrefs, DEFAULT_PREFS, readPrefs, type Prefs } from "@/lib/prefs";

/**
 * "Aa" button + panel on the chapter page. Size, spacing and the basic themes are free for everyone
 * (accessibility); two extra themes and one extra font are for members when the admin has them on.
 */
export default function ReaderSettings({ member = false, memberThemes = false, loggedIn = false }: { member?: boolean; memberThemes?: boolean; loggedIn?: boolean }) {
  const tr = useT();
  const en = useLang() === "en";
  const [open, setOpen] = useState(false);
  const p = usePrefs();
  const panel = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<ReadMode>("scroll");
  useEffect(() => { setMode(readMode()); }, []);
  const pick = (m: ReadMode) => { setMode(m); setReadMode(m); };
  // members' extras going back to the defaults (membership ended) is done on every page by ThemeGuard in the header
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const out = (e: PointerEvent) => panel.current && !panel.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", esc); window.addEventListener("pointerdown", out);
    return () => { window.removeEventListener("keydown", esc); window.removeEventListener("pointerdown", out); };
  }, [open]);
  // merge with what is saved now: theme and colour pickers below write on their own
  const set = (patch: Partial<Prefs>) => applyPrefs({ ...readPrefs(), ...patch });
  const seg = (on: boolean) => `min-h-11 flex-1 rounded-md px-2 text-[0.95rem] ${on ? "bg-ink font-bold text-on-ink" : "bg-wash text-ink"}`;

  return (
    <div ref={panel} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="reader-settings"
        className="btn btn-line min-h-11 min-w-11 px-3 [font-family:var(--font-read)] text-lg" aria-label={tr("rs.title")}>Aa</button>
      {open && (
        <div id="reader-settings" role="dialog" aria-label={tr("rs.title")}
          className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100dvh-7rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-lg bg-sheet p-4 shadow-xl ring-1 ring-rule">
          <div className="flex items-center justify-between">
            <p className="font-bold">{tr("rs.title")}</p>
            <button onClick={() => setOpen(false)} className="inline-flex min-h-11 min-w-11 items-center justify-center text-mute" aria-label={tr("close")}><X size={20} /></button>
          </div>

          <p className="mt-2 text-sm text-mute">{en ? "Reading" : "വായന"}</p>
          <div className="mt-1 flex gap-1.5">
            <button className={`${seg(mode === "page")} inline-flex items-center justify-center gap-1.5`} aria-pressed={mode === "page"} onClick={() => pick("page")}><BookOpen size={16} aria-hidden /> {en ? "Pages" : "പേജ്"}</button>
            <button className={`${seg(mode === "scroll")} inline-flex items-center justify-center gap-1.5`} aria-pressed={mode === "scroll"} onClick={() => pick("scroll")}><ScrollText size={16} aria-hidden /> {en ? "Scroll" : "സ്ക്രോൾ"}</button>
          </div>

          <p className="mt-4 text-sm text-mute">{tr("rs.size")}</p>
          <div className="mt-1 flex items-center gap-2">
            <button className="btn btn-line min-h-11 min-w-11 px-0" disabled={p.size === 0} onClick={() => set({ size: (p.size - 1) as Prefs["size"] })} aria-label={tr("rs.smaller")}><Minus size={18} /></button>
            <div className="flex flex-1 justify-center gap-1.5" aria-label={tr("rs.sizeOf", { n: p.size + 1 })}>
              {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-2 w-2 rounded-full ${i <= p.size ? "bg-ink" : "bg-rule"}`} />)}
            </div>
            <button className="btn btn-line min-h-11 min-w-11 px-0" disabled={p.size === 4} onClick={() => set({ size: (p.size + 1) as Prefs["size"] })} aria-label={tr("rs.bigger")}><Plus size={18} /></button>
          </div>

          <p className="mt-4 text-sm text-mute">{tr("rs.theme")}</p>
          <div className="mt-1"><ThemePicker member={member} memberThemes={memberThemes} loggedIn={loggedIn} /></div>

          <p className="mt-4 text-sm text-mute">{tr("rs.spacing")}</p>
          <div className="mt-1 flex gap-1.5">
            <button className={seg(p.spacing === "normal")} aria-pressed={p.spacing === "normal"} onClick={() => set({ spacing: "normal" })}>{tr("rs.normal")}</button>
            <button className={seg(p.spacing === "wide")} aria-pressed={p.spacing === "wide"} onClick={() => set({ spacing: "wide" })}>{tr("rs.wide")}</button>
          </div>

          <p className="mt-4 text-sm text-mute">{tr("rs.font")}</p>
          <div className="mt-1 flex gap-1.5">
            <button className={`${seg(p.font === "serif")} [font-family:var(--font-read)]`} aria-pressed={p.font === "serif"} onClick={() => set({ font: "serif" })}>നോട്ടോ സെരിഫ്</button>
            <button className={`${seg(p.font === "manjari")} [font-family:var(--font-ml)]`} aria-pressed={p.font === "manjari"} onClick={() => set({ font: "manjari" })}>മഞ്ജരി</button>
          </div>
          {memberThemes && (member
            ? <button className={`${seg(p.font === "gayathri")} mt-1.5 w-full [font-family:Gayathri]`} aria-pressed={p.font === "gayathri"} onClick={() => set({ font: "gayathri" })}>ഗായത്രി</button>
            : <Link href="/membership" className="mt-1.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-wash px-2 text-[0.95rem] text-mute [font-family:Gayathri]">ഗായത്രി <Lock size={13} aria-label={tr("members")} /></Link>)}
          {memberThemes && !member && <p className="mt-2 text-xs text-mute"><Lock size={11} className="inline" aria-hidden /> {tr("rs.membersNote")}</p>}
          <p className="mt-4 text-sm text-mute">{tr("prefs.colour")}</p>
          <p className="text-xs text-mute">{en ? "Buttons, links and the margin line." : "ബട്ടണുകൾ, ലിങ്കുകൾ, മാർജിൻ വര."}</p>
          <div className="mt-1"><ColourPicker loggedIn={loggedIn} /></div>
          <button onClick={() => set({ ...DEFAULT_PREFS, accent: readPrefs().accent })} className="mt-3 min-h-11 w-full text-sm text-mute underline">{tr("rs.reset")}</button>
        </div>
      )}
    </div>
  );
}
