"use server";
import { cookies } from "next/headers";
import { createHmac } from "node:crypto";
import { redirect } from "next/navigation";
import { adminClient, createClient, getSession } from "@/lib/supabase/server";
import { isDemoUser } from "@/lib/demo-login";
import { cleanEmail, isEmail } from "@/lib/email";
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

/**
 * After a code is verified: does this account still need a name? Only a brand-new account does: the sign-up
 * trigger names phone accounts "Reader" (no email to take a name from), and name_set marks that the reader
 * has answered once. Old email accounts already have a name, so they are never asked.
 */
export async function needsName(): Promise<boolean> {
  const { user, profile } = await getSession();
  if (!user || !profile || isDemoUser(user)) return false;
  return !user.user_metadata?.name_set && profile.display_name === "Reader";
}

/**
 * The name screen (once): saves the name and the contact email (0013 profiles.contact_email: receipts and notices,
 * never a login, never in auth.users.email) and marks the account so it is never asked again.
 * Before 0013 is run the email column is missing: the name is still saved, so login never gets stuck.
 */
export async function saveFirstName(rawName: string, rawEmail: string): Promise<{ ok: boolean; error?: "empty" | "long" | "email" | "login" | "save" }> {
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, error: "login" };
  if (isDemoUser(user)) return { ok: true };
  const name = String(rawName ?? "").replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  if (!name) return { ok: false, error: "empty" };
  if ([...name].length > 40) return { ok: false, error: "long" };
  if (!isEmail(rawEmail)) return { ok: false, error: "email" };
  let { error } = await supabase.from("profiles").update({ display_name: name, contact_email: cleanEmail(rawEmail) }).eq("id", user.id);
  if (error?.code === "42703" || error?.code === "PGRST204") ({ error } = await supabase.from("profiles").update({ display_name: name }).eq("id", user.id));
  if (error) return { ok: false, error: "save" };
  await supabase.auth.updateUser({ data: { name_set: true } });
  // came from a friend's invite (/i/<code>)? both get 7 days (0016 claim_referral checks the rest). Best effort.
  const jar = await cookies();
  const ref = jar.get("ith_ref")?.value;
  if (ref && /^[0-9a-f]{8,12}$/.test(ref)) {
    await supabase.rpc("claim_referral", { p_code: ref });
    jar.delete("ith_ref");
  }
  return { ok: true };
}
