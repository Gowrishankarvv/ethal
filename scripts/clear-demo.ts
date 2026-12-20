/**
 * Deletes every demo user (email ending in @thaal.invalid). Their writers, stories, chapters, reads,
 * payments and memberships go with them through ON DELETE CASCADE.
 * Real users (Agni, the admin, everyone else) are never touched; admin accounts are always skipped.
 * Run: npx tsx --env-file=.env.local scripts/clear-demo.ts            (lists, then asks "yes")
 *      npx tsx --env-file=.env.local scripts/clear-demo.ts --dry-run  (lists only)
 */
import readline from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";

const DEMO_DOMAIN = "@thaal.invalid";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase env missing. Run with --env-file=.env.local");
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const users: { id: string; email?: string }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < 200) break;
  }
  const demo = users.filter((u) => u.email?.toLowerCase().endsWith(DEMO_DOMAIN));
  if (!demo.length) return console.log("No demo users found. Nothing to delete.");

  const { data: profiles } = await sb.from("profiles").select("id, role, display_name").in("id", demo.map((u) => u.id));
  const role = new Map((profiles ?? []).map((p) => [p.id, p]));
  const targets = demo.filter((u) => role.get(u.id)?.role !== "admin");
  const { count: stories } = await sb.from("stories").select("id", { count: "exact", head: true }).in("writer_id", targets.map((u) => u.id));
  const { count: payments } = await sb.from("payments").select("id", { count: "exact", head: true }).in("user_id", targets.map((u) => u.id));

  console.log(`These ${targets.length} demo accounts will be deleted (with ${stories ?? 0} stories and ${payments ?? 0} payments):`);
  for (const u of targets) console.log(`  ${u.email}  ·  ${role.get(u.id)?.role ?? "?"}  ·  ${role.get(u.id)?.display_name ?? ""}`);
  const skipped = demo.length - targets.length;
  if (skipped) console.log(`  (${skipped} demo-domain admin account(s) skipped)`);

  if (process.argv.includes("--dry-run")) return console.log("Dry run: nothing deleted.");
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question('Type "yes" to delete them: ')).trim().toLowerCase();
  rl.close();
  if (answer !== "yes") return console.log("Cancelled. Nothing deleted.");

  for (const u of targets) {
    const { error } = await sb.auth.admin.deleteUser(u.id);
    console.log(error ? `  failed ${u.email}: ${error.message}` : `  deleted ${u.email}`);
  }
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
