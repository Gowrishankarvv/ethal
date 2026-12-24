import type { Metadata } from "next";
import Link from "@/components/Link";
import Heading from "@/components/Heading";
import { L } from "@/lib/i18n/client";
import { getLang } from "@/lib/i18n/server";
import { getSession } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Become a writer · Ithaal" : "എഴുത്തുകാരാകാം · ഇതൾ" };
}

/** Public page for would-be writers: anyone logged in can sign up (0014), earnings need an application. */
export default async function BecomeAWriter() {
  const en = (await getLang()) === "en";
  const { user, profile } = await getSession();
  const steps = [
    ["എഴുതുക", "Write", "നിങ്ങളുടെ നോവലോ കഥകളോ കവിതകളോ അധ്യായങ്ങളായി പ്രസിദ്ധീകരിക്കാം. ആദ്യ അധ്യായങ്ങൾ എല്ലാവർക്കും സൗജന്യമായി വായിക്കാം.", "Publish your novel, stories or poems chapter by chapter. First chapters are free for everyone."],
    ["വായനക്കാർ", "Readers", "വായനക്കാർ നിങ്ങളെ പിന്തുടരും. ഓരോ പുതിയ അധ്യായവും അവർ ആദ്യം അറിയും.", "Readers follow you and hear first about every new chapter."],
    ["വരുമാനം", "Earnings", "അംഗത്വ വരുമാനത്തിന്റെ വലിയ പങ്ക്, അംഗങ്ങൾ ഓരോ എഴുത്തുകാരനെയും എത്ര വായിച്ചു എന്നതനുസരിച്ച് എല്ലാ മാസവും വീതിക്കുന്നു.", "A large share of membership money is split every month, by how much members read each writer."],
  ] as const;
  return (
    <section className="mx-auto max-w-3xl">
      <Heading as="h1" ml="എഴുത്തുകാരാകാം" en="Become a writer" />
      <ol className="mt-6 grid gap-4 sm:grid-cols-3">
        {steps.map(([ml, enT, text, textEn], i) => (
          <li key={enT} className="margin rounded-md bg-sheet py-4 pr-4 ring-1 ring-rule">
            <p className="text-sm font-semibold text-accent">{i + 1}</p>
            <p className="text-xl font-bold">{en ? enT : ml}</p>
            <p className="mt-2 text-[1.0625rem] leading-relaxed text-ink/85">{en ? textEn : text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 rounded-md bg-wash p-4">
        <p className="font-bold"><L ml="ആർക്കും എഴുതാം. സൗജന്യമായി, ഇന്നുതന്നെ." en="Anyone can write here. Free, starting today." /></p>
        <p className="mt-1 text-[0.95rem] text-mute"><L ml="വരുമാനത്തിന്: 100 ഫോളോവർ, 5 അധ്യായം കഴിഞ്ഞാൽ അപേക്ഷിക്കാം. എഴുത്തുകാർക്ക് അംഗത്വ വരുമാനത്തിന്റെ 70%." en="Earnings: apply once you have 100 followers and 5 chapters. Writers share 70% of membership money." /></p>
        {profile && profile.role !== "reader" ? (
          <Link href="/write" className="btn btn-ink mt-4 min-h-11"><L ml="എഴുത്തുകാരന്റെ ഡെസ്ക്" en="Go to your writer desk" /></Link>
        ) : (
          <Link href={user ? "/become-a-writer/start" : "/login?next=/become-a-writer/start"} className="btn btn-red mt-4 min-h-11"><L ml="എഴുതി തുടങ്ങാം" en="Start writing" /></Link>
        )}
      </div>
    </section>
  );
}
