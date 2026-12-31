import Link from "@/components/Link";
import type { ReactNode } from "react";
import { LEGAL } from "@/lib/legal";

const LINKS = [["/terms", "Terms"], ["/privacy", "Privacy"], ["/refunds", "Refunds"], ["/shipping", "Shipping"], ["/contact", "Contact"]] as const;

/** Shared frame for the legal pages. The English text is the binding version; `ml` is a short Malayalam summary. */
export default function LegalPage({ title, ml, en, current, children }: { title: string; ml: ReactNode; en: boolean; current: string; children: ReactNode }) {
  return (
    <article className="legal mx-auto max-w-2xl">
      <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className={href === current ? "font-semibold text-ink" : "text-mute underline"} aria-current={href === current ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      <h1 className="mt-6 text-3xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-mute">{LEGAL.company} · Last updated {LEGAL.updated}</p>
      {!en && <div className="mt-6 rounded-md bg-wash p-4 text-[1.0625rem] leading-relaxed">{ml}<p className="mt-2 text-sm text-mute">ഇംഗ്ലീഷിലുള്ള വിവരണമാണ് ഔദ്യോഗികം.</p></div>}
      <div className="mt-6 space-y-4 text-[1.0625rem] leading-relaxed text-ink/90 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1 [&_a]:underline">
        {children}
      </div>
    </article>
  );
}
