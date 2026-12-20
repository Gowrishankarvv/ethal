"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error.digest ?? error.message); }, [error]);
  return (
    <section className="mx-auto max-w-xl py-8">
      <div className="margin ruled bg-sheet py-[2.1rem] pr-5">
        <p className="text-sm font-semibold text-margin">Error</p>
        <h1 className="text-3xl"><span className="ml">മഷി പടർന്നു</span></h1>
        <p className="text-mute">Something went wrong on our side. Try again; if it keeps happening, tell us.</p>
        {error.digest && <p className="text-xs text-mute">Ref: {error.digest}</p>}
        <div className="mt-[2.1rem] flex flex-wrap gap-3">
          <button onClick={reset} className="btn btn-ink"><span className="ml">വീണ്ടും ശ്രമിക്കുക</span>&nbsp;· Try again</button>
          <Link href="/" className="btn btn-line"><span className="ml">കഥകളിലേക്ക്</span></Link>
        </div>
      </div>
    </section>
  );
}
