import Link from "next/link";
import { SITE, paymentsReady, supabaseReady } from "@/lib/config";
import { getSession } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import PayButton from "./PayButton";

export default async function Membership({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const back = next?.startsWith("/") ? next : "/";
  const { user, memberUntil } = await getSession();
  const cfg = supabaseReady() ? await settings() : { price: 49, days: 30, platform: 30 };
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-4xl">അംഗത്വം <span className="text-xl font-normal text-mute">Membership</span></h1>
      <div className="margin ruled mt-6 bg-sheet py-[2.1rem] pr-6">
        <p className="ml text-3xl font-bold">₹{cfg.price} / {cfg.days} ദിവസം</p>
        <p>Every chapter of every story on {SITE.name}.</p>
        <p>{100 - cfg.platform}% of membership money is shared among writers, by how much members read each of them.</p>
        <p>No auto-renew. Pay again when you want another month.</p>
      </div>
      <div className="mt-8">
        {memberUntil ? (
          <p className="rounded-md bg-wash p-4">You are a member until <b>{new Date(memberUntil).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</b>. Paying again adds {cfg.days} more days. <PayButton label={`Add ${cfg.days} days for ₹${cfg.price}`} next={back} /></p>
        ) : !user ? (
          <Link href={`/login?next=${encodeURIComponent(`/membership?next=${back}`)}`} className="btn btn-red text-lg">Log in to join</Link>
        ) : !paymentsReady() ? (
          <p className="text-mute">Payments are not switched on yet.</p>
        ) : (
          <PayButton label={`Pay ₹${cfg.price}`} next={back} />
        )}
      </div>
    </section>
  );
}
