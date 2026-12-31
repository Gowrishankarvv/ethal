import Link from "@/components/Link";
import { Search, UserRound } from "lucide-react";
import { SITE, areaHref } from "@/lib/config";
import { getSession } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import { supabaseReady } from "@/lib/config";
import BottomNav from "./BottomNav";
import { isDemoUser } from "@/lib/demo-login";
import { headers } from "next/headers";
import { getT } from "@/lib/i18n/server";
import PrefsMenu, { PrefsSync, ThemeGuard } from "./PrefsSwitch";

/**
 * Phones: one row (logo · Join · account) and a bottom tab bar. Desktop: logo, nav, search, Join, account.
 */
export default async function Header() {
  const [{ user, profile, memberUntil }, cfg, h, t] = await Promise.all([
    getSession(), supabaseReady() ? settings() : Promise.resolve({ price: 49, memberThemes: true }), headers(), getT()]);
  const price = cfg.price;
  const adminArea = h.get("x-ithal-area") === "admin";
  const demo = isDemoUser(user);
  const showJoin = !demo && !memberUntil && profile?.role !== "admin" && profile?.role !== "writer";
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center gap-x-1 px-4 pb-3 sm:gap-x-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 sm:py-5">
        <Link href={areaHref("main")} translate="no" className="margin ml inline-flex min-h-11 shrink-0 items-center text-[1.7rem] font-bold leading-none sm:text-3xl" aria-label={t("nav.home", { name: SITE.name })}>{SITE.nameMl}</Link>
        <nav aria-label={t("nav.main")} className="hidden flex-1 items-center gap-1 text-[15px] sm:flex">
          <Link className="tab" href={areaHref("main", "/")}>{t("nav.stories")}</Link>
          <Link className="tab" href={areaHref("main", "/writers")}>{t("nav.writers")}</Link>
          <Link className="tab" href={areaHref("main", "/library")}>{t("nav.library")}</Link>
          <Link className="tab" href={areaHref("main", "/store")}>{t("nav.bookstore")}</Link>
          {(profile?.role === "writer" || profile?.role === "admin") && <a className="tab" href={areaHref("write")}>{t("nav.desk")}</a>}
          {profile?.role === "admin" && <a className="tab" href={areaHref("admin")}>Admin</a>}
        </nav>
        <span className="flex-1 sm:hidden" />
        <Link href={areaHref("main", "/search")} className={`min-h-11 min-w-11 items-center justify-center rounded-md text-mute hover:text-ink ${adminArea ? "hidden" : "inline-flex"}`} aria-label={t("nav.search")}>
          <Search size={20} aria-hidden />
        </Link>
        {demo && <Link href="/account" title={t("demo.title")} className="inline-flex min-h-11 shrink-0 items-center"><span className="rounded-full border border-margin px-2.5 py-0.5 text-sm font-bold text-accent">{t("demo.badge")}</span></Link>}
        {showJoin && <Link href="/membership" className="btn btn-red min-h-11 shrink-0 px-3 py-2 text-sm sm:px-4 sm:text-[15px]">{t("join.price", { price })}</Link>}
        {/* very narrow phones: colour + language stay on /account */}
        {!adminArea && <span className="contents max-[340px]:hidden"><PrefsMenu loggedIn={!!user} member={!!memberUntil} memberThemes={cfg.memberThemes} /></span>}
        {user
          ? <Link href="/account" className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-md text-mute hover:text-ink" aria-label={t("nav.account")}><UserRound size={22} aria-hidden /><span className="hidden sm:inline">{t("nav.account")}</span></Link>
          : <Link href="/login" className={`tab min-h-11 shrink-0 items-center ${adminArea ? "inline-flex" : "hidden sm:inline-flex"}`}>{t("nav.login")}</Link>}
      </header>
      {user && <PrefsSync accent={profile?.reader_prefs?.accent} lang={profile?.reader_prefs?.lang} theme={profile?.reader_prefs?.theme} />}
      <ThemeGuard member={!!memberUntil} memberThemes={cfg.memberThemes} loggedIn={!!user} />
      {!adminArea && <BottomNav loggedIn={!!user} writer={profile?.role === "writer" || profile?.role === "admin"} writeHref={areaHref("write")} />}
    </>
  );
}
