/**
 * Showcase demo: 24 writers from scripts/showcase/roster.ts and every story that has text in scripts/showcase/text/.
 * Run after 0014-0017:  npx tsx --env-file=.env.local scripts/seed-showcase.ts [--dry-run]
 * Idempotent: users by email (demo.showcaseNN@thaal.invalid), stories by slug, chapters by (story, number).
 * No fake reads, follows, ratings or payments. Remove with scripts/clear-demo.ts (every @thaal.invalid account).
 */
import crypto from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ROSTER } from "./showcase/roster";
import { randomAvatar, type AvatarCfg } from "../lib/avatar";
import { DISTRICTS } from "../lib/districts";

type Text = { chapters: { title: string; paras: string[] }[] };
const DOMAIN = "@thaal.invalid";
const MARK = "(മാതൃക അധ്യായം)";
const DAY = 86_400_000;
const FREE = 3; // chapters 1-3 free, later ones for members
const dry = process.argv.includes("--dry-run");

const must = <T,>(r: { data: T; error: { message: string } | null }, what: string) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
};
// writers whose stories speak as a man or a woman get an avatar that matches; the rest stay random
const LOOK: Record<number, "m" | "f"> = { 1: "m", 2: "f", 4: "m", 5: "m", 7: "f", 9: "f", 10: "f", 11: "m", 12: "f", 13: "m", 15: "f", 16: "f", 18: "m", 20: "m", 21: "m", 22: "m", 24: "f" };
const GREY = new Set([15]); // the 74-year-old grandmother
function avatarFor(n: number): AvatarCfg {
  const rnd = seeded(n);
  const a0 = randomAvatar(rnd);
  const a = GREY.has(n) ? { ...a0, hc: 3 } : a0;
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)];
  if (LOOK[n] === "m") return { ...a, hair: pick(["crop", "side", "wave", "curly", "recede"] as const), bindi: false, ear: "none", cloth: pick(["collar", "tee", "kurta"] as const), face: pick(["none", "mous", "stub", "beard"] as const) };
  if (LOOK[n] === "f") {
    const hair = pick(["long", "bun", "braid", "bob", "hijab"] as const);
    return { ...a, hair, face: "none", bindi: hair === "hijab" ? false : a.bindi, cloth: pick(["saree", "dupatta", "kurta", "collar"] as const) };
  }
  return a;
}
// same avatar on every run
const seeded = (n: number) => { let s = n * 7919; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

async function loadText(slug: string): Promise<Text | null> {
  const file = path.join(import.meta.dirname, "showcase", "text", `${slug}.ts`);
  if (!existsSync(file)) return null;
  const mod = await import(pathToFileURL(file).href);
  const t = (mod.default ?? mod.TEXT) as Text;
  if (!t?.chapters?.length) return null;
  for (const [i, c] of t.chapters.entries()) {
    if (!c.title || !c.paras?.length || c.paras.some((p) => !p.trim())) throw new Error(`${slug}: chapter ${i + 1} is empty`);
  }
  return t;
}

async function main() {
  // check every text file first, so a bad file stops the run before anything is written
  const plan: { w: (typeof ROSTER)[number]; stories: { s: (typeof ROSTER)[number]["stories"][number]; t: Text }[] }[] = [];
  let words = 0, chapters = 0;
  for (const w of ROSTER) {
    const stories = [];
    for (const s of w.stories) {
      const t = await loadText(s.slug);
      if (!t) continue;
      stories.push({ s, t });
      chapters += t.chapters.length;
      words += t.chapters.reduce((a, c) => a + c.paras.join(" ").split(/\s+/).length, 0);
    }
    plan.push({ w, stories });
  }
  const storyCount = plan.reduce((a, p) => a + p.stories.length, 0);
  console.log(`Showcase: ${ROSTER.length} writers, ${storyCount} stories with text, ${chapters} chapters, ~${words} words.`);
  if (dry) {
    for (const p of plan) console.log(`  ${p.w.pen}: ${p.stories.map((x) => `${x.s.title} (${x.t.chapters.length})`).join(", ") || "no text yet"}`);
    return console.log("Dry run: nothing written.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase env missing. Run with --env-file=.env.local");
  const sb: SupabaseClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const known = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    for (const u of data.users) if (u.email) known.set(u.email.toLowerCase(), u.id);
    if (data.users.length < 200) break;
  }

  const now = Date.now();
  let made = 0, done = 0;
  for (const { w, stories } of plan) {
    if (!stories.length) continue; // a writer shows up once they have something to read
    const email = `demo.showcase${String(w.n).padStart(2, "0")}${DOMAIN}`;
    let id = known.get(email);
    if (!id) {
      const { data, error } = await sb.auth.admin.createUser({
        email, email_confirm: true, password: crypto.randomBytes(24).toString("base64url"), user_metadata: { full_name: w.pen, demo: true },
      });
      if (error || !data.user) throw new Error(`createUser ${email}: ${error?.message}`);
      id = data.user.id; made++;
    }
    must(await sb.from("profiles").update({ role: "writer", display_name: w.pen }).eq("id", id), "profile");
    const district = DISTRICTS.find((d) => d.value.toLowerCase() === w.district.toLowerCase())?.value ?? null;
    must(await sb.from("writers").upsert({
      id, slug: `sc-${w.n}`, pen_name: w.pen, bio: w.bio, avatar_url: null, active: true,
      avatar_cfg: avatarFor(w.n), // ours to set: these are demo writers
      district, genres: w.genres.slice(0, 3), writing_since: w.since, joined_via: "self",
    }), `writer ${w.pen}`);

    for (const [si, { s, t }] of stories.entries()) {
      // spread over the last ~90 days; chapters a few days apart, the newest at least a day old
      const n = t.chapters.length;
      const startAgo = 20 + ((w.n * 13 + si * 29) % 70) + n * 3;
      const story = must(await sb.from("stories").upsert({
        writer_id: id, slug: s.slug, title: s.title, summary: s.summary, genre: s.genre, status: "published",
        created_at: new Date(now - startAgo * DAY).toISOString(), updated_at: new Date(now - (startAgo - n * 3) * DAY).toISOString(),
      }, { onConflict: "slug" }).select("id").single(), `story ${s.slug}`) as { id: number };
      const rows = t.chapters.map((c, i) => ({
        story_id: story.id, number: i + 1, title: c.title, body: [MARK, ...c.paras].join("\n\n"),
        is_premium: n >= 6 && i >= FREE, status: "published",
        published_at: new Date(now - (startAgo - i * 3) * DAY - ((w.n * 37 + i * 11) % 600) * 60_000).toISOString(),
        updated_at: new Date(now - (startAgo - i * 3) * DAY).toISOString(),
      }));
      must(await sb.from("chapters").upsert(rows, { onConflict: "story_id,number" }), `chapters ${s.slug}`);
      // finished (0017): best effort, so a database without 0017 still gets the stories
      if (s.done && n >= 10) {
        const { error } = await sb.from("stories").update({ completed_at: new Date(now - (startAgo - n * 3) * DAY).toISOString() }).eq("id", story.id);
        if (!error) done++;
      }
    }
    console.log(`  ${w.pen}: ${stories.length} stories`);
  }
  console.log(`Done. New demo users: ${made}. Marked finished: ${done}.`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
