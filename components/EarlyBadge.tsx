import { Lock, Sparkles } from "lucide-react";
import { getLang, getT } from "@/lib/i18n/server";

export const shortDate = (iso: string, lang: "ml" | "en" = "en") =>
  new Date(iso).toLocaleDateString(lang === "ml" ? "ml-IN" : "en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Early access mark in a table of contents: members read it now, everyone else from the date. */
export default async function EarlyBadge({ until, member }: { until: string; member: boolean }) {
  const [lang, t] = await Promise.all([getLang(), getT()]);
  const date = shortDate(until, lang);
  return member ? (
    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-ok" title={t("early.title", { date })}>
      <Sparkles size={14} aria-hidden /><span>{t("early.badge")}</span>
    </span>
  ) : (
    <span className="inline-flex shrink-0 flex-col items-end text-sm leading-tight text-accent">
      <span className="inline-flex items-center gap-1"><Lock size={14} aria-hidden /><span>{t("early.badge")}</span></span>
      <span className="text-xs text-mute">{t("early.free", { date })}</span>
    </span>
  );
}
