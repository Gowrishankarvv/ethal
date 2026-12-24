"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/Link";
import { Check, Lock, Palette } from "lucide-react";
import { ACCENTS, applyPrefs, DEFAULT_PREFS, MEMBER_FONTS, MEMBER_THEMES, PREFS_EVENT, readPrefs, THEME_LIST, THEMES, type Accent, type Prefs } from "@/lib/prefs";
import { LANG_COOKIE, type Lang } from "@/lib/i18n";
import { useLang, useSetLang, useT } from "@/lib/i18n/client";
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

/** The saved settings, kept in step with every other picker on the page (applyPrefs fires PREFS_EVENT). */
export function usePrefs(): Prefs {
  const [p, setP] = useState<Prefs>(DEFAULT_PREFS);
  useEffect(() => {
    setP(readPrefs());
    const on = (e: Event) => setP((e as CustomEvent<Prefs>).detail);
    window.addEventListener(PREFS_EVENT, on);
    return () => window.removeEventListener(PREFS_EVENT, on);
  }, []);
  return p;
}

/**
 * The page theme (one setting for the whole site: header palette and reader "Aa" both use this).
 * Mint and Blue night are for members when the admin has them on; others see them locked.
 */
export function ThemePicker({ member = false, memberThemes = false, loggedIn = false, onPick }: { member?: boolean; memberThemes?: boolean; loggedIn?: boolean; onPick?: () => void }) {
  const t = useT();
  const en = useLang() === "en";
  const { theme } = usePrefs();
  const pick = (v: Prefs["theme"]) => {
    applyPrefs({ ...readPrefs(), theme: v });
    if (loggedIn) saveUiPrefs({ theme: v }).catch(() => {});
    onPick?.();
  };
  const tile = (on: boolean) => `flex min-h-11 items-center rounded-md p-1.5 text-xs ${on ? "ring-2 ring-ink" : "ring-1 ring-rule"}`;
  const free = THEME_LIST.filter((x) => !x.member);
  const extra = THEME_LIST.filter((x) => x.member);
  return (
    <div role="radiogroup" aria-label={t("rs.theme")}>
      <div className="grid grid-cols-4 gap-1.5">
        {free.map((x) => (
          <button key={x.v} role="radio" aria-checked={theme === x.v} onClick={() => pick(x.v)} className={`${tile(theme === x.v)} flex-col gap-1`}>
            <span className="h-6 w-6 rounded-full ring-1 ring-rule" style={{ background: x.sw }} />
            <span className="leading-tight">{en ? x.en : x.ml}</span>
          </button>
        ))}
      </div>
      {memberThemes && (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {extra.map((x) => member ? (
            <button key={x.v} role="radio" aria-checked={theme === x.v} onClick={() => pick(x.v)} className={`${tile(theme === x.v)} gap-2`}>
              <span className="h-6 w-6 shrink-0 rounded-full ring-1 ring-rule" style={{ background: x.sw }} />
              <span className="leading-tight">{en ? x.en : x.ml}</span>
            </button>
          ) : (
            <Link key={x.v} href="/membership" className={`${tile(false)} gap-2 text-mute`}>
              <span className="h-6 w-6 shrink-0 rounded-full opacity-60 ring-1 ring-rule" style={{ background: x.sw }} />
              <span className="leading-tight">{en ? x.en : x.ml}</span><Lock size={13} className="ml-auto" aria-label={t("members")} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * On every page: members' extras (Mint, Blue night, Gayathri) go back to the defaults when the admin has switched
 * them off, or for a logged-in reader who is not a member (membership ended). A logged-out visitor keeps the
 * device's choice, so a member's theme survives logging out and in again.
 */
export function ThemeGuard({ member, memberThemes, loggedIn }: { member: boolean; memberThemes: boolean; loggedIn: boolean }) {
  useEffect(() => {
    if (memberThemes && (member || !loggedIn)) return;
    const p = readPrefs();
    if (!MEMBER_THEMES.includes(p.theme) && !MEMBER_FONTS.includes(p.font)) return;
    applyPrefs({ ...p, theme: MEMBER_THEMES.includes(p.theme) ? DEFAULT_PREFS.theme : p.theme, font: MEMBER_FONTS.includes(p.font) ? DEFAULT_PREFS.font : p.font });
  }, [member, memberThemes, loggedIn]);
  return null;
}

/** Five accent colours. Changes only the accent; saved on this device and (logged in) on the account. */
export function ColourPicker({ loggedIn = false, onPick }: { loggedIn?: boolean; onPick?: () => void }) {
  const t = useT();
  const { accent } = usePrefs();
  const pick = (a: Accent) => {
    applyPrefs({ ...readPrefs(), accent: a });
    if (loggedIn) saveUiPrefs({ accent: a }).catch(() => {});
    onPick?.();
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
export function LangPicker({ loggedIn = false, onPick }: { loggedIn?: boolean; onPick?: () => void }) {
  const t = useT();
  const lang = useLang();
  const setLang = useSetLang();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [want, setWant] = useState<Lang | null>(null);
  const shown = pending && want ? want : lang;
  // Switch at once: client words flip now, the menu closes, and the server-rendered words follow in the background.
  const pick = (l: Lang) => {
    if (l === shown) { onPick?.(); return; }
    setWant(l);
    setLang(l);
    onPick?.();
    setLangCookie(l);
    try { localStorage.setItem("thaal:lang", l); } catch { /* storage blocked */ }
    // saving on the account must not hold up the switch: it runs alongside the refresh
    if (loggedIn) saveUiPrefs({ lang: l }).catch(() => {});
    start(() => router.refresh());
  };
  const seg = (on: boolean) => `min-h-11 flex-1 rounded-md px-2 text-[0.95rem] ${on ? "bg-ink font-bold text-on-ink" : "bg-wash text-ink"}`;
  const busy = (_l: Lang) => false;
  return (
    <div role="radiogroup" aria-label={t("prefs.lang")} aria-busy={pending} className="flex gap-1.5">
      <button role="radio" aria-checked={shown === "ml"} lang="ml" onClick={() => pick("ml")} className={`${seg(shown === "ml")} ml disabled:opacity-100`}>
        {busy("ml") ? "മാറ്റുന്നു…" : "മലയാളം"}</button>
      <button role="radio" aria-checked={shown === "en"} lang="en" onClick={() => pick("en")} className={`${seg(shown === "en")} disabled:opacity-100`}>
        {busy("en") ? "Switching…" : "English"}</button>
    </div>
  );
}

/** Header button: small panel with theme, colour and language (desktop and phones). */
export default function PrefsMenu({ loggedIn, member = false, memberThemes = false }: { loggedIn: boolean; member?: boolean; memberThemes?: boolean }) {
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
          className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100dvh-7rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-lg bg-sheet p-4 shadow-xl ring-1 ring-rule">
          <p className="text-sm text-mute">{t("rs.theme")}</p>
          <div className="mt-1"><ThemePicker member={member} memberThemes={memberThemes} loggedIn={loggedIn} onPick={() => setOpen(false)} /></div>
          <p className="mt-4 text-sm text-mute">{t("prefs.colour")}</p>
          <div className="mt-1"><ColourPicker loggedIn={loggedIn} onPick={() => setOpen(false)} /></div>
          <p className="mt-4 text-sm text-mute">{t("prefs.lang")}</p>
          <div className="mt-1"><LangPicker loggedIn={loggedIn} onPick={() => setOpen(false)} /></div>
        </div>
      )}
    </div>
  );
}

/** New device, logged in: take the account's saved theme/colour/language once if this device has none. */
export function PrefsSync({ accent, lang, theme }: { accent?: string | null; lang?: string | null; theme?: string | null }) {
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("thaal:prefs") || "{}");
      const patch: Partial<Prefs> = {};
      if (!raw.accent && accent && (ACCENTS as string[]).includes(accent)) patch.accent = accent as Accent;
      if (!raw.theme && theme && (THEMES as string[]).includes(theme)) patch.theme = theme as Prefs["theme"];
      if (patch.accent || patch.theme) applyPrefs({ ...readPrefs(), ...patch });
    } catch { /* storage blocked */ }
    if ((lang === "en" || lang === "ml") && !document.cookie.split("; ").some((c) => c.startsWith(`${LANG_COOKIE}=`))) {
      setLangCookie(lang); // the server already used the account's language for this page
    }
  }, [accent, lang, theme]);
  return null;
}
