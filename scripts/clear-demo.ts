/**
 * Deletes demo users (email ending in @thaal.invalid). Their writers, stories, chapters, reads, follows,
 * payments and memberships go with them through ON DELETE CASCADE.
 * Real users (Agni, the admin, everyone else) are never touched; admin accounts are always skipped.
 *
 *   npx tsx --env-file=.env.local scripts/clear-demo.ts --scale --dry-run   only the 700 scale-test writers, list only
 *   npx tsx --env-file=.env.local scripts/clear-demo.ts --scale             same, then asks "yes" before deleting
 *   npx tsx --env-file=.env.local scripts/clear-demo.ts [--dry-run]         every @thaal.invalid account
 *
 * Ids go to the database in chunks of 100 so long lists never hit the URL length limit.
 */
import readline from "node:readline/promises";
import { writeFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DEMO_DOMAIN = "@thaal.invalid";
const SCALE = /^demo\.scale\d{3}@thaal\.invalid$/;
const CHUNK = 100;

function chunks<T>(xs: T[], n = CHUNK) {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
  return out;
}

/** Sum of an exact count over id chunks. */
async function countIn(sb: SupabaseClient, table: string, col: string, ids: (string | number)[], extra?: (q: any) => any) {
  let total = 0;
  for (const part of chunks(ids)) {
    let q = sb.from(table).select("*", { count: "exact", head: true }).in(col, part);
    if (extra) q = extra(q);
    const { count, error } = await q;
    if (error) throw new Error(`${table} count: ${error.message}`);
    total += count ?? 0;
  }
  return total;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase env missing. Run with --env-file=.env.local");
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const scaleOnly = process.argv.includes("--scale");
  const dry = process.argv.includes("--dry-run");

  const users: { id: string; email?: string }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < 200) break;
  }
  const demo = users.filter((u) => {
    const e = u.email?.toLowerCase() ?? "";
    return scaleOnly ? SCALE.test(e) : e.endsWith(DEMO_DOMAIN);
  });
  if (!demo.length) return console.log("No matching demo users found. Nothing to delete.");

  const profiles: { id: string; role: string; display_name: string | null }[] = [];
  for (const part of chunks(demo.map((u) => u.id))) {
    const { data, error } = await sb.from("profiles").select("id, role, display_name").in("id", part);
    if (error) throw new Error(`profiles: ${error.message}`);
    profiles.push(...(data ?? []));
  }
  const prof = new Map(profiles.map((p) => [p.id, p]));
  const targets = demo.filter((u) => prof.get(u.id)?.role !== "admin");
  const ids = targets.map((u) => u.id);

  const writers: { id: string; slug: string; pen_name: string }[] = [];
  for (const part of chunks(ids)) {
    const { data, error } = await sb.from("writers").select("id, slug, pen_name").in("id", part);
    if (error) throw new Error(`writers: ${error.message}`);
    writers.push(...(data ?? []));
  }
  const storyIds: number[] = [];
  for (const part of chunks(ids)) {
    const { data, error } = await sb.from("stories").select("id").in("writer_id", part);
    if (error) throw new Error(`stories: ${error.message}`);
    storyIds.push(...(data ?? []).map((s) => s.id as number));
  }
  const chapters = await countIn(sb, "chapters", "story_id", storyIds);
  const readsOn = await countIn(sb, "reads", "writer_id", ids);
  const readsBy = await countIn(sb, "reads", "user_id", ids);
  const payments = await countIn(sb, "payments", "user_id", ids);
  const followsOf = await countIn(sb, "follows", "writer_id", ids);

  // reads on these writers by real (non-demo) readers would be lost too: show them separately
  const demoIds = new Set(users.filter((u) => u.email?.toLowerCase().endsWith(DEMO_DOMAIN)).map((u) => u.id));
  let realReads = 0;
  for (const part of chunks(ids)) {
    const { data, error } = await sb.from("reads").select("user_id").in("writer_id", part);
    if (error) throw new Error(`reads: ${error.message}`);
    realReads += (data ?? []).filter((r) => !demoIds.has(r.user_id as string)).length;
  }

  const listFile = `${process.env.TMPDIR ?? "/tmp"}/thaal-clear-demo-list.txt`;
  const lines = targets.map((u) => {
    const w = writers.find((x) => x.id === u.id);
    return `${u.email}  ·  ${prof.get(u.id)?.role ?? "?"}  ·  ${w ? `${w.pen_name} (/w/${w.slug})` : prof.get(u.id)?.display_name ?? ""}`;
  });
  writeFileSync(listFile, lines.join("\n") + "\n");

  console.log(`Mode: ${scaleOnly ? "scale-test writers only (demo.scaleNNN@thaal.invalid)" : "every @thaal.invalid account"}`);
  console.log(`Accounts to delete : ${targets.length}  (writers ${writers.length})`);
  console.log(`Goes with them     : ${storyIds.length} stories, ${chapters} chapters, ${readsOn} reads on their chapters,`);
  console.log(`                     ${readsBy} reads made by them, ${followsOf} follows of them, ${payments} payments`);
  console.log(`Reads by real (non-demo) readers that would be lost: ${realReads}`);
  const show = lines.length > 12 ? [...lines.slice(0, 6), `  … ${lines.length - 12} more …`, ...lines.slice(-6)] : lines;
  for (const l of show) console.log(`  ${l}`);
  console.log(`Full list: ${listFile}`);
  const skipped = demo.length - targets.length;
  if (skipped) console.log(`(${skipped} demo-domain admin account(s) skipped)`);

  if (dry) return console.log("Dry run: nothing deleted.");
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question(`Type "yes" to delete these ${targets.length} accounts: `)).trim().toLowerCase();
  rl.close();
  if (answer !== "yes") return console.log("Cancelled. Nothing deleted.");

  let ok = 0, failed = 0;
  for (const u of targets) {
    const { error } = await sb.auth.admin.deleteUser(u.id);
    if (error) { failed++; console.log(`  failed ${u.email}: ${error.message}`); }
    else if (++ok % 50 === 0) console.log(`  deleted ${ok}/${targets.length}`);
  }
  console.log(`Done. Deleted ${ok}, failed ${failed}.`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
