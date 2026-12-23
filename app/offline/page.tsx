import type { Metadata } from "next";

export const metadata: Metadata = { title: "Offline · Ithaal" };
export const dynamic = "force-static";

/** Shown by the service worker when the phone has no connection. Static: no data, no login. */
export default function Offline() {
  return (
    <section className="mx-auto max-w-xl py-8">
      <div className="margin ruled bg-sheet py-[2.1rem] pr-5">
        <h1 className="text-3xl"><span className="ml">ഇന്റർനെറ്റ് ഇല്ല</span></h1>
        <p className="text-mute">You are offline. Connect to the internet and this page will load again.</p>
        <p className="mt-[2.1rem]"><a href="/" className="btn btn-ink min-h-11"><span className="ml">വീണ്ടും ശ്രമിക്കുക</span>&nbsp;· Try again</a></p>
      </div>
    </section>
  );
}
