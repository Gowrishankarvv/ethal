import type { Metadata } from "next";
import Link from "next/link";
import Heading from "@/components/Heading";

export const metadata: Metadata = { title: "Become a writer · Ithal" };

/** Public page for would-be writers. Online application comes with the writer-invite work (Stage 2). */
export default function BecomeAWriter() {
  const steps = [
    ["എഴുതുക", "Write", "നിങ്ങളുടെ നോവലോ കഥകളോ കവിതകളോ അധ്യായങ്ങളായി പ്രസിദ്ധീകരിക്കാം. ആദ്യ അധ്യായങ്ങൾ എല്ലാവർക്കും സൗജന്യമായി വായിക്കാം."],
    ["വായനക്കാർ", "Readers", "വായനക്കാർ നിങ്ങളെ പിന്തുടരും. ഓരോ പുതിയ അധ്യായവും അവർ ആദ്യം അറിയും."],
    ["വരുമാനം", "Earnings", "അംഗത്വ വരുമാനത്തിന്റെ വലിയ പങ്ക്, അംഗങ്ങൾ ഓരോ എഴുത്തുകാരനെയും എത്ര വായിച്ചു എന്നതനുസരിച്ച് എല്ലാ മാസവും വീതിക്കുന്നു."],
  ] as const;
  return (
    <section className="mx-auto max-w-3xl">
      <Heading as="h1" ml="എഴുത്തുകാരാകാം" en="Become a writer" />
      <ol className="mt-6 grid gap-4 sm:grid-cols-3">
        {steps.map(([ml, en, text], i) => (
          <li key={en} className="margin rounded-md bg-sheet py-4 pr-4 ring-1 ring-rule">
            <p className="text-sm font-semibold text-margin">{i + 1}</p>
            <p className="ml text-xl font-bold">{ml} <span className="text-sm font-normal text-mute [font-family:var(--font-sans)]">{en}</span></p>
            <p className="ml mt-2 text-[1.0625rem] leading-relaxed text-ink/85">{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 rounded-md bg-wash p-4">
        <p className="ml font-bold">ഇപ്പോൾ ഞങ്ങൾ എഴുത്തുകാരെ ക്ഷണിച്ചാണ് ചേർക്കുന്നത്.</p>
        <p className="mt-1 text-[0.95rem] text-mute">Writers join by invitation for now; online applications open soon. Log in once so we can invite you.</p>
        <Link href="/login?next=/account" className="btn btn-ink mt-4 min-h-11"><span className="ml">ലോഗിൻ ചെയ്യുക</span> · Log in</Link>
      </div>
    </section>
  );
}
