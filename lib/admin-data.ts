import "server-only";
import { adminClient } from "./supabase/server";

/** Seeded demo payments (scripts/seed-demo.ts). */
export const isDemoOrder = (orderId: string | null | undefined) => !!orderId?.startsWith("demo_");

/**
 * Ids of demo accounts (@thaal.invalid). Admin pages only.
 * Reads the auth user list page by page; fine for beta. Demo accounts are removed before launch.
 */
export async function demoUserIds(): Promise<Set<string>> {
  const a = adminClient();
  const ids = new Set<string>();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await a.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) break;
    for (const u of data.users) if (u.email?.toLowerCase().endsWith("@thaal.invalid")) ids.add(u.id);
    if (data.users.length < 1000) break;
  }
  return ids;
}

/** YYYY-MM-DD in IST. */
export const istDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

/** Midnight IST of the given IST day, as a Date. */
export const istMidnight = (ymd: string) => new Date(`${ymd}T00:00:00+05:30`);

/** "2026-11" for the month before "2026-12". */
export function prevMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

export const monthLabel = (month: string) =>
  new Date(`${month}-15T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export const count = (n: number) => n.toLocaleString("en-IN");

/** "1 payment", "2 payments" (Indian digit grouping). */
export const plural = (n: number, one: string, many = one + "s") => `${count(n)} ${n === 1 ? one : many}`;

/** Membership payments started but not finished: status "created", older than 1 hour, newer than 7 days. */
export const stuckWindow = (now = new Date()) => ({ before: new Date(now.getTime() - 3_600_000).toISOString(), after: new Date(now.getTime() - 7 * 86_400_000).toISOString() });

/** The "Hide demo data" switch is on unless the URL says ?demo=1. */
export const showDemo = (sp: { demo?: string }) => sp.demo === "1";

export type ReportRow = { writer_id: string; pen_name: string; premium_reads: number; share_paise: number; paid_paise: number; monetized: boolean };

/** Fetch every row of a query, 1000 at a time (Supabase returns at most 1000 rows per request). */
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>, max = 100_000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** Split a list into chunks (for `.in()` filters that would make a URL too long). */
export const chunks = <T,>(xs: T[], n = 200) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
