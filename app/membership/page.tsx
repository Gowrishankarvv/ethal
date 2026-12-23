import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { SITE, paymentsReady, supabaseReady } from "@/lib/config";
import { getSession } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import PayButton from "./PayButton";
import { L } from "@/lib/i18n/client";
import { getLang } from "@/lib/i18n/server";
import { safeNext } from "@/lib/safe-next";

export default async function Membership({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const back = safeNext(next);
  const [{ user, memberUntil }, lang] = await Promise.all([getSession(), getLang()]);
  const en = lang === "en";
  const cfg = supabaseReady() ? await settings() : { price: 49, days: 30, platform: 30, earlyAccess: true, memberThemes: true };
  // free vs member, only rows for features that are switched on in admin settings
  const rows: { ml: string; en: string; free: boolean | string; member: boolean | string }[] = [
    { ml: "സൗജന്യ അധ്യായങ്ങൾ", en: "Free chapters", free: true, member: true },
    { ml: "അംഗങ്ങൾക്കുള്ള അധ്യായങ്ങൾ", en: "Members-only chapters", free: false, member: true },
    ...(cfg.earlyAccess ? [{ ml: "പുതിയ അധ്യായങ്ങൾ ആദ്യം", en: "New chapters first (early access)", free: en ? "Later" : "പിന്നീട്", member: true }] : []),
    { ml: "വായനാ ക്രമീകരണം", en: "Text size, spacing, light and night", free: true, member: true },
    ...(cfg.memberThemes ? [{ ml: "പ്രത്യേക നിറങ്ങളും അക്ഷരവും", en: "2 extra themes + 1 extra font", free: false, member: true }] : []),
    { ml: "എഴുത്തുകാർക്ക് പങ്ക്", en: "Your reading pays the writer", free: false, member: true },
  ];
  const mark = (v: boolean | string) => typeof v === "string" ? <span className="text-sm text-mute">{v}</span>
    : v ? <Check size={20} className="mx-auto text-ok" aria-label={en ? "Yes" : "ഉണ്ട്"} /> : <Minus size={20} className="mx-auto text-mute" aria-label={en ? "No" : "ഇല്ല"} />;
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-4xl"><L ml="അംഗത്വം" en="Membership" /></h1>
      <div className="margin ruled mt-6 bg-sheet py-[2.1rem] pr-6">
        <p className="text-3xl font-bold"><L ml={`₹${cfg.price} / ${cfg.days} ദിവസം`} en={`₹${cfg.price} / ${cfg.days} days`} /></p>
        <p><L ml={`${SITE.nameMl}-ലെ എല്ലാ കഥകളുടെയും എല്ലാ ഭാഗങ്ങളും.`} en={`Every chapter of every story on ${SITE.name}.`} /></p>
        <p><L ml={`അംഗത്വ തുകയുടെ ${100 - cfg.platform}% എഴുത്തുകാർക്ക്, അംഗങ്ങൾ ഓരോരുത്തരെയും എത്ര വായിച്ചു എന്നതനുസരിച്ച്.`} en={`${100 - cfg.platform}% of membership money is shared among writers, by how much members read each of them.`} /></p>
        <p><L ml="ഓട്ടോ-റിന്യൂ ഇല്ല. അടുത്ത മാസം വേണമെങ്കിൽ വീണ്ടും പണമടയ്ക്കുക." en="No auto-renew. Pay again when you want another month." /></p>
      </div>
      <table className="mt-6 w-full border-collapse overflow-hidden rounded-md bg-sheet text-left ring-1 ring-rule">
        <caption className="sr-only"><L ml="സൗജന്യ വായനക്കാരും അംഗവും" en="Free reader compared with member" /></caption>
        <thead><tr className="border-b border-rule bg-wash">
          <th scope="col" className="p-3 font-semibold text-mute">&nbsp;</th>
          <th scope="col" className="w-20 p-3 text-center text-sm font-semibold sm:w-28"><L ml="സൗജന്യം" en="Free" /></th>
          <th scope="col" className="w-20 p-3 text-center text-sm font-semibold sm:w-28"><L ml="അംഗം" en="Member" className="text-accent" /></th>
        </tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.en} className="border-b border-rule last:border-0">
              <th scope="row" className="p-3 font-normal"><span className="font-semibold">{en ? r.en : r.ml}</span></th>
              <td className="p-3 text-center">{mark(r.free)}</td>
              <td className="p-3 text-center">{mark(r.member)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-8">
        {memberUntil ? (
          <p className="rounded-md bg-wash p-4">
            <L ml="നിങ്ങൾ അംഗമാണ്, ഈ തീയതി വരെ:" en="You are a member until" /> <b>{new Date(memberUntil).toLocaleDateString(en ? "en-IN" : "ml-IN", { day: "numeric", month: "long", year: "numeric" })}</b>.{" "}
            <L ml={`വീണ്ടും പണമടച്ചാൽ ${cfg.days} ദിവസം കൂടി കിട്ടും.`} en={`Paying again adds ${cfg.days} more days.`} />{" "}
            <PayButton label={en ? `Add ${cfg.days} days for ₹${cfg.price}` : `₹${cfg.price}-ന് ${cfg.days} ദിവസം കൂടി`} next={back} /></p>
        ) : !user ? (
          <Link href={`/login?next=${encodeURIComponent(`/membership?next=${back}`)}`} className="btn btn-red text-lg"><L ml="ചേരാൻ ലോഗിൻ ചെയ്യൂ" en="Log in to join" /></Link>
        ) : !paymentsReady() ? (
          <p className="text-mute"><L ml="പണമടയ്ക്കൽ ഇതുവരെ തുടങ്ങിയിട്ടില്ല." en="Payments are not switched on yet." /></p>
        ) : (
          <PayButton label={en ? `Pay ₹${cfg.price}` : `₹${cfg.price} അടയ്ക്കുക`} next={back} />
        )}
      </div>
      <p className="mt-4 text-sm text-mute">
        <L ml="പണമടയ്ക്കുമ്പോൾ ഞങ്ങളുടെ" en="By paying you agree to our" />{" "}
        <Link className="underline" href="/terms"><L ml="നിബന്ധനകളും" en="Terms" /></Link>{" "}<L ml="" en="and" />{" "}
        <Link className="underline" href="/refunds"><L ml="റീഫണ്ട് നയവും" en="Refund policy" /></Link>
        <L ml=" അംഗീകരിക്കുന്നു. അംഗത്വം തനിയെ പുതുക്കില്ല." en=". Membership does not renew by itself." />
      </p>
    </section>
  );
}
