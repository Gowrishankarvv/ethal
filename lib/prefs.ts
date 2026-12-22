/** Reader settings, kept in localStorage (private mode / blocked storage just falls back to defaults). */
export type Accent = "ithal" | "mashi" | "pacha" | "plum" | "kadal";
export const ACCENTS: Accent[] = ["ithal", "mashi", "pacha", "plum", "kadal"];
export type Prefs = { theme: "auto" | "paper" | "sepia" | "night" | "mint" | "bluenight"; size: 0 | 1 | 2 | 3 | 4; spacing: "normal" | "wide"; font: "serif" | "manjari" | "gayathri"; accent: Accent };
/** Members-only choices (Section 5). A reader whose membership ends goes back to the defaults. */
export const MEMBER_THEMES: Prefs["theme"][] = ["mint", "bluenight"];
export const MEMBER_FONTS: Prefs["font"][] = ["gayathri"];
export const DEFAULT_PREFS: Prefs = { theme: "auto", size: 2, spacing: "normal", font: "serif", accent: "ithal" };
export const PREFS_KEY = "thaal:prefs";
export const RECENT_KEY = "thaal:recent";

/** Runs in <head> before first paint so there is no flash of the wrong theme or size. Keep it tiny and dependency-free. */
export const PREFS_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem("${PREFS_KEY}")||"{}"),d=document.documentElement;d.dataset.theme=p.theme||"auto";d.dataset.size=String(p.size==null?2:p.size);d.dataset.spacing=p.spacing||"normal";d.dataset.font=p.font||"serif";d.dataset.accent=p.accent||"ithal"}catch(e){document.documentElement.dataset.theme="auto";document.documentElement.dataset.accent="ithal"};var h=document.documentElement;addEventListener("pointerdown",function(){h.dataset.input="pointer"},true);addEventListener("keydown",function(e){var k=e.key||"";if(k==="Tab"||k.indexOf("Arrow")===0)h.dataset.input="key"},true)})()`;

export function readPrefs(): Prefs {
  try {
    const p = { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") } as Prefs;
    return ACCENTS.includes(p.accent) ? p : { ...p, accent: "ithal" };
  } catch { return DEFAULT_PREFS; }
}

export function applyPrefs(p: Prefs) {
  const d = document.documentElement;
  d.dataset.theme = p.theme; d.dataset.size = String(p.size); d.dataset.spacing = p.spacing; d.dataset.font = p.font; d.dataset.accent = p.accent;
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* storage blocked: settings last for this page only */ }
}

export type Recent = { slug: string; n: number; title: string; story: string; writer: string; at: number };

/** Last chapter opened per story, newest first, max 10. */
export function readRecent(): Recent[] {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function saveRecent(r: Recent) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([r, ...readRecent().filter((x) => x.slug !== r.slug)].slice(0, 10))); } catch { /* ignore */ }
}
