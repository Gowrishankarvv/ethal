/**
 * One-time login link for an existing account, without sending any mail (e.g. when the email rate limit is hit).
 * Prints the link on this terminal only. It works once and expires with Supabase's OTP expiry (default 1 hour).
 * Run it yourself so the link goes straight to you:
 *   npx tsx --env-file=.env.local scripts/login-link.ts <email> [site] [next]
 *   e.g. ... scripts/login-link.ts you@example.com https://ethal-xi.vercel.app /admin
 * The link opens <site>/auth/callback?token_hash=…&type=magiclink&next=…, which signs in on that site.
 */
import { createClient } from "@supabase/supabase-js";

async function main() {
  const [email, site = "http://localhost:3000", next = "/"] = process.argv.slice(2);
  if (!email || !email.includes("@")) throw new Error("Usage: login-link.ts <email> [site] [next]");
  if (!/^https?:\/\/[^/]+$/.test(site)) throw new Error("site must look like https://example.com (no path)");
  if (!next.startsWith("/") || next.startsWith("//")) throw new Error("next must be a path like /admin");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase env missing. Run with --env-file=.env.local");
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // magiclink only for accounts that already exist: never creates a new user
  const { data, error } = await sb.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw new Error(`generateLink: ${error.message}`);
  const link = new URL("/auth/callback", site);
  link.searchParams.set("token_hash", data.properties.hashed_token);
  link.searchParams.set("type", "magiclink");
  link.searchParams.set("next", next);
  console.log(`One-time login link (works once, about 1 hour):\n\n${link}\n`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
