import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { SITE, paymentsReady, supabaseReady } from "@/lib/config";
import { getSession } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import PayButton from "./PayButton";

export default async function Membership({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const back = next?.startsWith("/") ? next : "/";
  const { user, memberUntil } = await getSession();
  const cfg = supabaseReady() ? await settings() : { price: 49, days: 30, platform: 30, earlyAccess: true, memberThemes: true };
  // free vs member, only rows for features that are switched on in admin settings
  const rows: { ml: string; en: string; free: boolean | string; member: boolean | string }[] = [
    { ml: "സൗജന്യ അധ്യായങ്ങൾ", en: "Free chapters", free: true, member: true },
    { ml: "അംഗങ്ങൾക്കുള്ള അധ്യായങ്ങൾ", en: "Members-only chapters", free: false, member: true },
    ...(cfg.earlyAccess ? [{ ml: "പുതിയ അധ്യായങ്ങൾ ആദ്യം", en: "New chapters first (early access)", free: "Later", member: true }] : []),
    { ml: "വായനാ ക്രമീകരണം", en: "Text size, spacing, light and night", free: true, member: true },
    ...(cfg.memberThemes ? [{ ml: "പ്രത്യേക നിറങ്ങളും അക്ഷരവും", en: "2 extra themes + 1 extra font", free: false, member: true }] : []),
    { ml: "എഴുത്തുകാർക്ക് പങ്ക്", en: "Your reading pays the writer", free: false, member: true },
  ];
  const mark = (v: boolean | string) => typeof v === "string" ? <span className="text-sm text-mute">{v}</span>
    : v ? <Check size={20} className="mx-auto text-ok" aria-label="Yes" /> : <Minus size={20} className="mx-auto text-mute" aria-label="No" />;
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-4xl">അംഗത്വം <span className="text-xl font-normal text-mute">Membership</span></h1>
      <div className="margin ruled mt-6 bg-sheet py-[2.1rem] pr-6">
        <p className="ml text-3xl font-bold">₹{cfg.price} / {cfg.days} ദിവസം</p>
        <p>Every chapter of every story on {SITE.name}.</p>
        <p>{100 - cfg.platform}% of membership money is shared among writers, by how much members read each of them.</p>
        <p>No auto-renew. Pay again when you want another month.</p>
      </div>
      <table className="mt-6 w-full border-collapse overflow-hidden rounded-md bg-sheet text-left ring-1 ring-rule">
        <caption className="sr-only">Free reader compared with member</caption>
        <thead><tr className="border-b border-rule bg-wash">
          <th scope="col" className="p-3 font-semibold text-mute">&nbsp;</th>
          <th scope="col" className="w-20 p-3 text-center text-sm font-semibold sm:w-28"><span className="ml block">സൗജന്യം</span><span className="text-mute">Free</span></th>
          <th scope="col" className="w-20 p-3 text-center text-sm font-semibold sm:w-28"><span className="ml block text-margin">അംഗം</span><span className="text-mute">Member</span></th>
        </tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.en} className="border-b border-rule last:border-0">
              <th scope="row" className="p-3 font-normal"><span className="ml block font-semibold">{r.ml}</span><span className="text-sm text-mute">{r.en}</span></th>
              <td className="p-3 text-center">{mark(r.free)}</td>
              <td className="p-3 text-center">{mark(r.member)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-8">
        {memberUntil ? (
          <p className="rounded-md bg-wash p-4">You are a member until <b>{new Date(memberUntil).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</b>. Paying again adds {cfg.days} more days. <PayButton label={`Add ${cfg.days} days for ₹${cfg.price}`} next={back} /></p>
        ) : !user ? (
          <Link href={`/login?next=${encodeURIComponent(`/membership?next=${back}`)}`} className="btn btn-red text-lg">Log in to join</Link>
        ) : !paymentsReady() ? (
          <p className="text-mute">Payments are not switched on yet.</p>
        ) : (
          <PayButton label={`Pay ₹${cfg.price}`} next={back} />
        )}
      </div>
    </section>
  );
}
