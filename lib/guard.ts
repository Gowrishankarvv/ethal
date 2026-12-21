import "server-only";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { safeAdminNext, safeNext } from "./safe-next";
import { getSession } from "./supabase/server";

/** The page that was asked for (set by proxy.ts), so login can send the person back to it. */
async function here() {
  return (await headers()).get("x-ithal-url");
}

export async function requireRole(roles: ("writer" | "admin")[]) {
  const s = await getSession();
  if (!s.user || !s.profile || !s.supabase) {
    const url = await here();
    redirect(roles.length === 1 && roles[0] === "admin"
      ? `/admin/login?next=${encodeURIComponent(safeAdminNext(url))}`
      : `/login?next=${encodeURIComponent(safeNext(url))}`);
  }
  if (!roles.includes(s.profile.role as "writer" | "admin")) redirect("/");
  // an admin acts as admin only after password/OTP + a 2FA code (aal2); the database checks the same (0007)
  if (s.profile.role === "admin" && !(await hasAal2(s.supabase))) redirect(`/admin/login?next=${encodeURIComponent(safeAdminNext(await here()))}`);
  return { ...s, user: s.user, profile: s.profile, supabase: s.supabase };
}

/** True when this session has passed 2FA. Read from the session token, no network call. */
export async function hasAal2(supabase: { auth: { mfa: { getAuthenticatorAssuranceLevel: () => Promise<{ data: { currentLevel: string | null } | null }> } } }) {
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.currentLevel === "aal2";
}

export const istMonth = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);

/** ₹1,23,456.00: Indian grouping, always 2 decimals. */
export const rupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
