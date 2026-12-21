import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabaseReady, paymentsReady } from "@/lib/config";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Setup", robots: { index: false, follow: false } };

// names only: the page shows whether a key is set (✓), never its value
const keys = [
  ["NEXT_PUBLIC_SUPABASE_URL", "Supabase project URL"], ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "Supabase publishable key"],
  ["SUPABASE_SERVICE_ROLE_KEY", "Supabase secret key"], ["NEXT_PUBLIC_RAZORPAY_KEY_ID", "Razorpay key id"],
  ["RAZORPAY_KEY_SECRET", "Razorpay key secret"], ["RAZORPAY_WEBHOOK_SECRET", "Razorpay webhook secret"],
];

/**
 * Setup status. In production only an admin sees it; everyone else gets a plain 404, so the key status
 * is never public. On localhost it stays open, because before the database is connected nobody can log in.
 */
export default async function Setup() {
  if (process.env.NODE_ENV === "production") {
    const s = await getSession();
    if (s.profile?.role !== "admin") notFound();
  }
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-4xl">Setup</h1>
      <p className="mt-2 text-mute">Database: {supabaseReady() ? "connected" : "not connected"} · Payments: {paymentsReady() ? "on" : "off"}</p>
      <ol className="mt-6 list-decimal space-y-2 pl-6">
        <li>Create a Supabase project and put its keys in <code>.env.local</code> (localhost) or Vercel environment variables (live).</li>
        <li>Open the Supabase SQL Editor and run the files in <code>supabase/migrations</code> one by one, in number order. Do not use the Supabase CLI to push or reset the database.</li>
        <li>Log in once, then make yourself admin in the Supabase SQL Editor (see README).</li>
        <li>Add Razorpay keys to switch on payments.</li>
      </ol>
      <ul className="mt-6 space-y-1 text-sm">{keys.map(([k, l]) => <li key={k}><code>{k}</code>: {l} {process.env[k] ? "✓" : "missing"}</li>)}</ul>
    </section>
  );
}
