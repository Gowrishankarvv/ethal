import type { Metadata } from "next";
import Link from "@/components/Link";
import { L } from "@/lib/i18n/client";
import { getLang } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Bookstore · Ithaal" : "പുസ്തകക്കട · ഇതൾ" };
}

/** Placeholder until the print bookstore (Section 7) exists. */
export default function Store() {
  return (
    <section className="margin mx-auto mt-6 max-w-2xl py-6">
      <h1 className="text-3xl"><L ml="പുസ്തകക്കട" en="Bookstore" /></h1>
      <p className="mt-4 text-[1.0625rem] leading-relaxed text-ink/85">
        <L ml="എഴുത്തുകാർ നേരിട്ട് അയച്ചുതരുന്ന പ്രിന്റ് പുസ്തകങ്ങൾ ഇവിടെ ഉടൻ വരും." en="Printed books, sent to you by the writers themselves, are coming here soon." />
      </p>
      <Link href="/stories" className="btn btn-ink mt-6 min-h-11"><L ml="അതുവരെ കഥകൾ വായിക്കാം" en="Read stories meanwhile" /></Link>
    </section>
  );
}
