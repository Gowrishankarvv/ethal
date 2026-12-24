import Link from "@/components/Link";
import { L } from "@/lib/i18n/client";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl py-8">
      <div className="margin ruled bg-sheet py-[2.1rem] pr-5">
        <p className="text-sm font-semibold text-accent">404</p>
        <h1 className="text-3xl"><L ml="ഈ ഇതൾ കൊഴിഞ്ഞുപോയി" en="This page has fallen away" /></h1>
        <p className="text-mute"><L ml="ഈ പേജ് ഇവിടെയില്ല. മാറ്റിയിരിക്കാം, അല്ലെങ്കിൽ വിലാസത്തിൽ തെറ്റുണ്ട്." en="This page is not here. It may have been moved, or the address has a typo." /></p>
        <div className="mt-[2.1rem] flex flex-wrap gap-3">
          <Link href="/" className="btn btn-ink"><L ml="കഥകളിലേക്ക്" en="Stories" /></Link>
          <Link href="/search" className="btn btn-line"><L ml="തിരയുക" en="Search" /></Link>
        </div>
      </div>
    </section>
  );
}
