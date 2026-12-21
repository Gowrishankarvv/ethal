"use server";
import { createHmac } from "node:crypto";
import { redirect } from "next/navigation";
import { adminClient, createClient } from "@/lib/supabase/server";
import { DEMO_ACCOUNTS, DEMO_DOMAIN, demoOn, type DemoKind } from "@/lib/demo-login";

/**
 * The demo accounts' password: derived on the server from the service key, never stored, shown or sent anywhere.
 * (Magic links are limited to one per account per minute, so two visitors clicking at once would fail.)
 */
const demoPassword = (email: string) =>
  createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").update(`ithal-demo:${email}`).digest("base64url");

/**
 * Signs in to one of the fixed demo accounts. Only when NEXT_PUBLIC_DEMO_LOGIN=1, only the three listed
 * emails (all @thaal.invalid), never an admin.
 */
export async function demoLogin(fd: FormData) {
  if (!demoOn() || !process.env.SUPABASE_SERVICE_ROLE_KEY) redirect("/login");
  const kind = String(fd.get("kind")) as DemoKind;
  const acc = Object.hasOwn(DEMO_ACCOUNTS, kind) ? DEMO_ACCOUNTS[kind] : null;
  if (!acc || !acc.email.endsWith(DEMO_DOMAIN)) redirect("/login");

  const sb = await createClient();
  await sb.auth.signOut({ scope: "local" });
  const password = demoPassword(acc.email);
  let { data, error } = await sb.auth.signInWithPassword({ email: acc.email, password });
  if (error) {
    // first use (or the key changed): set the derived password on the demo account, then try once more
    const admin = adminClient();
    const id = await findUserId(acc.email);
    if (!id) redirect("/login?error=demo_unavailable");
    const { data: prof } = await admin.from("profiles").select("role").eq("id", id).single();
    if (!prof || prof.role === "admin") redirect("/login?error=demo_unavailable");
    const { error: setErr } = await admin.auth.admin.updateUserById(id, { password });
    if (setErr) redirect("/login?error=demo_unavailable");
    ({ data, error } = await sb.auth.signInWithPassword({ email: acc.email, password }));
  }
  if (error || !data.user) redirect("/login?error=demo_unavailable");
  // never let the demo buttons open an admin session, even if a role was changed later
  const { data: me } = await adminClient().from("profiles").select("role").eq("id", data.user.id).single();
  if (me?.role === "admin") { await sb.auth.signOut({ scope: "local" }); redirect("/login?error=demo_unavailable"); }
  redirect(acc.next);
}

async function findUserId(email: string) {
  const admin = adminClient();
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u.id;
    if (data.users.length < 200) return null;
  }
  return null;
}
