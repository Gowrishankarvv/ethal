"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { translate, type Key, type Lang, type T as TFn } from "./index";

const Ctx = createContext<Lang>("ml");
const SetCtx = createContext<(l: Lang) => void>(() => {});

/**
 * Set in the root layout from the server's language, so client parts render the same words (no flash).
 * The language switch changes it at once (every <L> and t() on the page flips), then the server catches up.
 */
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const [now, setNow] = useState(lang);
  useEffect(() => setNow(lang), [lang]);
  return <SetCtx.Provider value={setNow}><Ctx.Provider value={now}>{children}</Ctx.Provider></SetCtx.Provider>;
}
export const useLang = () => useContext(Ctx);
export const useSetLang = () => useContext(SetCtx);
export function useT(): TFn {
  const lang = useLang();
  return (key, vars) => translate(lang, key, vars);
}

/** A dictionary word, usable inside server or client components. */
export function T({ k, vars }: { k: Key; vars?: Record<string, string | number> }) {
  return <>{useT()(k, vars)}</>;
}

/** Page copy that lives next to its page: one language at a time (Section 8, option a). Malayalam text gets the Malayalam font. */
export function L({ ml, en, className }: { ml: React.ReactNode; en: React.ReactNode; className?: string }) {
  const lang = useLang();
  if (lang === "en") return className ? <span className={className}>{en}</span> : <>{en}</>;
  return <span className={`ml${className ? " " + className : ""}`}>{ml}</span>;
}

/** For client strings that are not JSX (attributes, messages): pick(ml, en). */
export function usePick() {
  const en = useLang() === "en";
  return (ml: string, enText: string) => (en ? enText : ml);
}
