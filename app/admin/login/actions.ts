"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeAdminNext } from "@/lib/safe-next";
import { adminClient, createClient, getSession } from "@/lib/supabase/server";

/**
 * Super admin login: email + password (Supabase Auth), then a 6-digit code from an authenticator app (TOTP).
 * First login enrolls the app with a QR code. 5 failed tries for one email or one IP in 15 minutes locks the
 * login for 15 minutes. Every attempt is logged in admin_login_attempts (0007): time, email, IP, step, result.
 */
export type AdminLoginState = {
  step: "password" | "enroll" | "mfa";
  error?: string;
  qr?: string;      // data: URL of the QR image (from Supabase)
  secret?: string;  // the same key as text, for typing into the app by hand
  factorId?: string;
};

const LIMIT = 5;
const WINDOW_MIN = 15;
const GENERIC = "Email or password is wrong.";

async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown").slice(0, 64);
}

/** null = fine; otherwise a message. Fails closed if the log table is missing (0007 not run). */
async function lockMessage(email: string, ip: string) {
  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  // a plain select (not a HEAD count): a missing table must come back as an error, so the login fails closed
  const { data, error } = await adminClient().from("admin_login_attempts").select("id")
    .eq("ok", false).gte("at", since).or(`email.eq.${JSON.stringify(email)},ip.eq.${JSON.stringify(ip)}`).limit(LIMIT);
  if (error || !data) return "Admin login is not ready: the database update 0007_admin_auth.sql has not been run.";
  return data.length >= LIMIT ? `Too many wrong tries. Admin login is locked for ${WINDOW_MIN} minutes.` : null;
}

async function log(email: string, ip: string, step: AdminLoginState["step"], ok: boolean, reason?: string) {
  await adminClient().from("admin_login_attempts").insert({ email, ip, step, ok, reason: reason ?? null });
}

type Sb = Awaited<ReturnType<typeof createClient>>;

/** After the password: ask for the code, or set up the authenticator app the first time. */
async function secondStep(sb: Sb): Promise<AdminLoginState> {
  const { data, error } = await sb.auth.mfa.listFactors();
  if (error) return { step: "password", error: "Could not read 2-step settings. Try again." };
  const verified = data.totp.find((f) => f.status === "verified");
  if (verified) return { step: "mfa", factorId: verified.id };
  // remove half-finished set-ups, then start a fresh one
  for (const f of data.all.filter((f) => f.factor_type === "totp" && f.status !== "verified")) await sb.auth.mfa.unenroll({ factorId: f.id });
  const en = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `Ethaal admin ${new Date().toISOString().slice(0, 10)}` });
  if (en.error) return { step: "password", error: "Could not start 2-step set-up. Is MFA (TOTP) switched on in Supabase Auth?" };
  return { step: "enroll", qr: en.data.totp.qr_code, secret: en.data.totp.secret, factorId: en.data.id };
}

async function isAdmin(userId: string) {
  const { data } = await adminClient().from("profiles").select("role").eq("id", userId).single();
  return data?.role === "admin";
}

export async function adminPassword(_: AdminLoginState, fd: FormData): Promise<AdminLoginState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(fd.get("password") ?? "").slice(0, 200);
  if (!email || !password) return { step: "password", error: "Type your email and password." };
  const ip = await clientIp();
  const locked = await lockMessage(email, ip);
  if (locked) return { step: "password", error: locked };

  const sb = await createClient();
  await sb.auth.signOut({ scope: "local" });
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    await log(email, ip, "password", false, error?.code ?? "no user");
    return { step: "password", error: GENERIC };
  }
  if (!(await isAdmin(data.user.id))) {
    await sb.auth.signOut({ scope: "local" });
    await log(email, ip, "password", false, "not admin");
    return { step: "password", error: "This account is not allowed here." };
  }
  await log(email, ip, "password", true);
  return secondStep(sb);
}

/** The page calls this when an admin is already signed in (password or email code) but has no 2FA yet. */
export async function adminSecondStep(): Promise<AdminLoginState> {
  const { supabase, user } = await getSession();
  if (!supabase || !user || !(await isAdmin(user.id))) return { step: "password" };
  return secondStep(supabase);
}

export async function adminVerify(prev: AdminLoginState, fd: FormData): Promise<AdminLoginState> {
  const code = String(fd.get("code") ?? "").replace(/\s/g, "");
  const factorId = String(fd.get("factorId") ?? "");
  const { supabase, user } = await getSession();
  if (!supabase || !user || !(await isAdmin(user.id))) return { step: "password", error: "Log in again." };
  const email = (user.email ?? "").toLowerCase();
  const ip = await clientIp();
  const locked = await lockMessage(email, ip);
  if (locked) return { ...prev, error: locked };
  if (!/^\d{6}$/.test(code)) return { ...prev, error: "Type the 6-digit code from your authenticator app." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) {
    await log(email, ip, prev.step === "enroll" ? "enroll" : "mfa", false, error.code ?? "bad code");
    return { ...prev, error: "That code did not work. Wait for a new code and try again." };
  }
  await log(email, ip, prev.step === "enroll" ? "enroll" : "mfa", true);
  redirect(safeAdminNext(String(fd.get("next") ?? "")));
}
