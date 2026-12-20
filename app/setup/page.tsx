import { supabaseReady, paymentsReady } from "@/lib/config";
const keys = [
  ["NEXT_PUBLIC_SUPABASE_URL", "Supabase project URL"], ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "Supabase publishable key"],
  ["SUPABASE_SERVICE_ROLE_KEY", "Supabase secret key"], ["NEXT_PUBLIC_RAZORPAY_KEY_ID", "Razorpay key id"],
  ["RAZORPAY_KEY_SECRET", "Razorpay key secret"], ["RAZORPAY_WEBHOOK_SECRET", "Razorpay webhook secret"],
];
export default function Setup() {
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-4xl">Setup</h1>
      <p className="mt-2 text-mute">Database: {supabaseReady() ? "connected" : "not connected"} · Payments: {paymentsReady() ? "on" : "off"}</p>
      <ol className="mt-6 list-decimal space-y-2 pl-6">
        <li>Create a Supabase project and copy its keys into <code>.env.local</code>.</li>
        <li>Run <code>npx supabase db push</code> to create the tables.</li>
        <li>Log in once, then make yourself admin in the Supabase SQL editor (see README).</li>
        <li>Add Razorpay keys to switch on payments.</li>
      </ol>
      <ul className="mt-6 space-y-1 text-sm">{keys.map(([k, l]) => <li key={k}><code>{k}</code>: {l} {process.env[k] ? "✓" : ""}</li>)}</ul>
    </section>
  );
}
