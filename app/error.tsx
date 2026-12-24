"use client";
import Link from "@/components/Link";
import { useEffect } from "react";
import { L } from "@/lib/i18n/client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error.digest ?? error.message); }, [error]);
  return (
    <section className="mx-auto max-w-xl py-8">
      <div className="margin ruled bg-sheet py-[2.1rem] pr-5">
        <p className="text-sm font-semibold text-accent"><L ml="പിശക്" en="Error" /></p>
        <h1 className="text-3xl"><L ml="മഷി പടർന്നു" en="The ink has smudged" /></h1>
        <p className="text-mute"><L ml="ഞങ്ങളുടെ ഭാഗത്ത് എന്തോ പിഴച്ചു. വീണ്ടും ശ്രമിക്കൂ; തുടർന്നാൽ ഞങ്ങളെ അറിയിക്കൂ." en="Something went wrong on our side. Try again; if it keeps happening, tell us." /></p>
        {error.digest && <p className="text-xs text-mute">Ref: {error.digest}</p>}
        <div className="mt-[2.1rem] flex flex-wrap gap-3">
          <button onClick={reset} className="btn btn-ink"><L ml="വീണ്ടും ശ്രമിക്കുക" en="Try again" /></button>
          <Link href="/" className="btn btn-line"><L ml="കഥകളിലേക്ക്" en="Stories" /></Link>
        </div>
      </div>
    </section>
  );
}
