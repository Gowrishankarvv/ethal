import type { Metadata } from "next";
import Link from "next/link";
import Heading from "@/components/Heading";
import { L } from "@/lib/i18n/client";
import { getLang } from "@/lib/i18n/server";
import { getSession } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Become a writer · Ithal" : "എഴുത്തുകാരാകാം · ഇതൾ" };
}

/** Public page for would-be writers. Online application comes with the writer-invite work (Stage 2). */
export default async function BecomeAWriter() {
  const en = (await getLang()) === "en";
  const { user } = await getSession();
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
        <p className="font-bold"><L ml="ഇപ്പോൾ ഞങ്ങൾ എഴുത്തുകാരെ ക്ഷണിച്ചാണ് ചേർക്കുന്നത്." en="Writers join by invitation for now." /></p>
        {user ? (
          <p className="mt-1 text-[0.95rem] text-mute"><L ml="നിങ്ങൾ ലോഗിൻ ചെയ്തിട്ടുണ്ട്. ഓൺലൈൻ അപേക്ഷ ഉടൻ വരും; അതുവരെ ഞങ്ങൾ ക്ഷണിക്കുമ്പോൾ അറിയിക്കാം." en="You're logged in. Online applications open soon; until then we'll let you know when we invite you." /></p>
        ) : (
          <>
            <p className="mt-1 text-[0.95rem] text-mute"><L ml="ഓൺലൈൻ അപേക്ഷ ഉടൻ വരും. ക്ഷണിക്കാൻ ഒരിക്കൽ ലോഗിൻ ചെയ്യൂ." en="Online applications open soon. Log in once so we can invite you." /></p>
            <Link href="/login?next=/become-a-writer" className="btn btn-ink mt-4 min-h-11"><L ml="ലോഗിൻ ചെയ്യുക" en="Log in" /></Link>
          </>
        )}
      </div>
    </section>
  );
}
