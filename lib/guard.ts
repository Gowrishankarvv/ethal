import "server-only";
import { redirect } from "next/navigation";
import { getSession } from "./supabase/server";

export async function requireRole(roles: ("writer" | "admin")[]) {
  const s = await getSession();
  if (!s.user || !s.profile || !s.supabase) redirect("/login");
  if (!roles.includes(s.profile.role as "writer" | "admin")) redirect("/");
  return { ...s, user: s.user, profile: s.profile, supabase: s.supabase };
}

export const istMonth = (d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(d).slice(0, 7);

export const rupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
