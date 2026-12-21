import Link from "next/link";
import { Search, UserRound } from "lucide-react";
import { SITE, areaHref } from "@/lib/config";
import { getSession } from "@/lib/supabase/server";
import { membershipPrice } from "@/lib/api";
import BottomNav from "./BottomNav";
import { isDemoUser } from "@/lib/demo-login";
import { headers } from "next/headers";

/**
 * Phones: one row (logo · Join · account) and a bottom tab bar. Desktop: logo, nav, search, Join, account.
 */
export default async function Header() {
  const [{ user, profile, memberUntil }, price, h] = await Promise.all([getSession(), membershipPrice(), headers()]);
  const adminArea = h.get("x-ithal-area") === "admin";
  const demo = isDemoUser(user);
  const showJoin = !demo && !memberUntil && profile?.role !== "admin" && profile?.role !== "writer";
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center gap-x-4 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 sm:py-5">
        <Link href={areaHref("main")} className="margin ml inline-flex min-h-11 shrink-0 items-center text-3xl font-bold leading-none" aria-label={`${SITE.name} home`}>{SITE.nameMl}</Link>
        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 text-[15px] sm:flex">
          <Link className="tab" href={areaHref("main", "/")}><span className="ml">കഥകൾ</span></Link>
          <Link className="tab" href={areaHref("main", "/writers")}><span className="ml">എഴുത്തുകാർ</span></Link>
          {(profile?.role === "writer" || profile?.role === "admin") && <a className="tab" href={areaHref("write")}><span className="ml">എഴുത്തുമേശ</span></a>}
          {profile?.role === "admin" && <a className="tab" href={areaHref("admin")}>Admin</a>}
        </nav>
        <span className="flex-1 sm:hidden" />
        <Link href={areaHref("main", "/search")} className="hidden min-h-11 min-w-11 items-center justify-center rounded-md text-mute hover:text-ink sm:inline-flex" aria-label="Search">
          <Search size={20} aria-hidden />
        </Link>
        {demo && <Link href="/account" title="Shared demo account: changes are not saved" className="inline-flex min-h-11 shrink-0 items-center"><span className="rounded-full border border-margin px-2.5 py-0.5 text-sm font-bold text-margin">Demo</span></Link>}
        {showJoin && <Link href="/membership" className="btn btn-red min-h-11 shrink-0 px-4 py-2 text-[15px]">Join ₹{price}</Link>}
        {user
          ? <Link href="/account" className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-md text-mute hover:text-ink" aria-label="Account"><UserRound size={22} aria-hidden /><span className="hidden sm:inline">Account</span></Link>
          : <Link href="/login" className="tab inline-flex min-h-11 shrink-0 items-center">Log in</Link>}
      </header>
      {!adminArea && <BottomNav loggedIn={!!user} writer={profile?.role === "writer" || profile?.role === "admin"} writeHref={areaHref("write")} />}
    </>
  );
}
