import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl py-8">
      <div className="margin ruled bg-sheet py-[2.1rem] pr-5">
        <p className="text-sm font-semibold text-margin">404</p>
        <h1 className="text-3xl"><span className="ml">ഈ ഇതൾ കൊഴിഞ്ഞുപോയി</span></h1>
        <p className="text-mute">This page is not here. It may have been moved, or the address has a typo.</p>
        <div className="mt-[2.1rem] flex flex-wrap gap-3">
          <Link href="/" className="btn btn-ink"><span className="ml">കഥകളിലേക്ക്</span>&nbsp;· Stories</Link>
          <Link href="/search" className="btn btn-line"><span className="ml">തിരയുക</span>&nbsp;· Search</Link>
        </div>
      </div>
    </section>
  );
}
