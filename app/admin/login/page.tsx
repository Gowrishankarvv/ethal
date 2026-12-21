import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { hasAal2 } from "@/lib/guard";
import { supabaseReady } from "@/lib/config";
import AdminLoginForm from "./AdminLoginForm";
import { safeAdminNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Admin login", robots: { index: false, follow: false } };

/** Super admin login: password + authenticator code. Not linked from the reader site. */
export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeAdminNext((await searchParams).next);
  if (!supabaseReady()) redirect("/setup");
  const { supabase, user, profile } = await getSession();
  const admin = !!user && profile?.role === "admin";
  if (admin && supabase && (await hasAal2(supabase))) redirect(next);
  return (
    <section className="mx-auto max-w-sm py-8">
      <p className="text-sm font-semibold text-mute">Admin Console</p>
      <h1 className="text-3xl">Admin login</h1>
      <p className="mt-1 text-sm text-mute">Password, then a code from your authenticator app.</p>
      <AdminLoginForm start={admin ? "second" : "password"} next={next} />
    </section>
  );
}
