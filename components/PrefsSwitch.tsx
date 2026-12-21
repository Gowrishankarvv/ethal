"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Palette } from "lucide-react";
import { ACCENTS, applyPrefs, readPrefs, type Accent } from "@/lib/prefs";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";
import { useLang, useT } from "@/lib/i18n/client";
import { ROOT_DOMAIN } from "@/lib/config";
import { saveUiPrefs } from "@/app/actions";

/** Swatch colours (light mode line colour; plum shows its gold partner too). */
const SWATCH: Record<Accent, string> = {
  ithal: "#d1453b",
  mashi: "#2f5bd3",
  pacha: "#2f7a5a",
  plum: "linear-gradient(135deg,#6b2d5c 55%,#c9a227 55%)",
  kadal: "#0f766e",
};

export function setLangCookie(lang: Lang) {
  const domain = ROOT_DOMAIN ? `; domain=.${ROOT_DOMAIN}` : "";
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax${domain}`;
}

/** Five accent colours. Changes only the accent; saved on this device and (logged in) on the account. */
export function ColourPicker({ loggedIn = false }: { loggedIn?: boolean }) {
  const t = useT();
  const [accent, setAccent] = useState<Accent>("ithal");
  useEffect(() => setAccent(readPrefs().accent), []);
  const pick = (a: Accent) => {
    setAccent(a);
    applyPrefs({ ...readPrefs(), accent: a });
    if (loggedIn) saveUiPrefs({ accent: a }).catch(() => {});
  };
  return (
    <div role="radiogroup" aria-label={t("prefs.colour")} className="grid grid-cols-5 gap-1.5">
      {ACCENTS.map((a) => (
        <button key={a} role="radio" aria-checked={accent === a} onClick={() => pick(a)}
          className={`flex min-h-11 flex-col items-center gap-1 rounded-md p-1.5 text-xs ${accent === a ? "ring-2 ring-ink" : "ring-1 ring-rule"}`}>
          <span className="relative h-6 w-6 rounded-full" style={{ background: SWATCH[a] }}>
            {accent === a && <Check size={14} strokeWidth={3} className="absolute inset-0 m-auto text-white" aria-hidden />}
          </span>
          <span className="leading-tight">{t(`accent.${a}`)}</span>
        </button>
      ))}
    </div>
  );
}

/** മലയാളം / English. The cookie lets the server render the right language at once; the page then refreshes. */
export function LangPicker({ loggedIn = false }: { loggedIn?: boolean }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [pending, start] = useTransition();
  const pick = (l: Lang) => {
    if (l === lang) return;
    setLangCookie(l);
    try { localStorage.setItem("thaal:lang", l); } catch { /* storage blocked */ }
    start(async () => {
      if (loggedIn) await saveUiPrefs({ lang: l }).catch(() => {});
      router.refresh();
    });
  };
  const seg = (on: boolean) => `min-h-11 flex-1 rounded-md px-2 text-[0.95rem] ${on ? "bg-ink font-bold text-on-ink" : "bg-wash text-ink"}`;
  return (
    <div role="radiogroup" aria-label={t("prefs.lang")} aria-busy={pending} className="flex gap-1.5">
      <button role="radio" aria-checked={lang === "ml"} lang="ml" onClick={() => pick("ml")} className={`${seg(lang === "ml")} ml`}>മലയാളം</button>
      <button role="radio" aria-checked={lang === "en"} lang="en" onClick={() => pick("en")} className={seg(lang === "en")}>English</button>
    </div>
  );
}

/** Header button: small panel with colour + language (desktop and phones). */
export default function PrefsMenu({ loggedIn }: { loggedIn: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const out = (e: PointerEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", esc); window.addEventListener("pointerdown", out);
    return () => { window.removeEventListener("keydown", esc); window.removeEventListener("pointerdown", out); };
  }, [open]);
  return (
    <div ref={box} className="relative shrink-0">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="prefs-menu" aria-label={t("prefs.title")}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-mute hover:text-ink">
        <Palette size={20} aria-hidden />
      </button>
      {open && (
        <div id="prefs-menu" role="dialog" aria-label={t("prefs.title")}
          className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg bg-sheet p-4 shadow-xl ring-1 ring-rule">
          <p className="text-sm text-mute">{t("prefs.colour")}</p>
          <div className="mt-1"><ColourPicker loggedIn={loggedIn} /></div>
          <p className="mt-4 text-sm text-mute">{t("prefs.lang")}</p>
          <div className="mt-1"><LangPicker loggedIn={loggedIn} /></div>
        </div>
      )}
    </div>
  );
}

/** New device, logged in: take the account's saved colour/language once if this device has none. */
export function PrefsSync({ accent, lang }: { accent?: string | null; lang?: string | null }) {
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("thaal:prefs") || "{}");
      if (!raw.accent && accent && (ACCENTS as string[]).includes(accent)) applyPrefs({ ...readPrefs(), accent: accent as Accent });
    } catch { /* storage blocked */ }
    if ((lang === "en" || lang === "ml") && !document.cookie.split("; ").some((c) => c.startsWith(`${LANG_COOKIE}=`))) {
      setLangCookie(lang); // the server already used the account's language for this page
    }
  }, [accent, lang]);
  return null;
}
