import { ml, type Key } from "./ml";
import { en } from "./en";

export type Lang = "ml" | "en";
export type { Key };
export const LANG_COOKIE = "thaal_lang";
export const DICT: Record<Lang, Record<Key, string>> = { ml, en };

/** "{n} കഥകൾ" + { n: 3 } → "3 കഥകൾ". Unknown keys fall back to Malayalam, then to the key itself. */
export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>) {
  let s: string = DICT[lang][key] ?? ml[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
export const langOf = (v: string | null | undefined): Lang => (v === "en" ? "en" : "ml");
export type T = (key: Key, vars?: Record<string, string | number>) => string;
