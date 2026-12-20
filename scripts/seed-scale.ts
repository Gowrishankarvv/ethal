/**
 * Scale-test data: 700 fake writers and 1,200 published stories (4 chapters each, 2 premium) on @thaal.invalid,
 * plus a spread of premium reads by the 3 demo readers so "most reads" sorting has something to sort.
 * Run AFTER scripts/seed-demo.ts:  npx tsx --env-file=.env.local scripts/seed-scale.ts
 * Idempotent (emails, slugs, (story, number), reads primary key). Remove with scripts/clear-demo.ts.
 */
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEMO_WRITERS } from "./demo-content";

const WRITERS = 700;
const STORIES = 1200; // writers 1..500 get 2 stories, 501..700 get 1
const DAY = 86_400_000;
const MARK = "(മാതൃക അധ്യായം)";
const GENRES = ["Novel", "Short story", "Poems", "Thriller", "Romance", "Horror", "Kids"];
const W1 = ["മഴ", "കടൽ", "നിലാവ്", "പുഴ", "കാറ്റ്", "തീവണ്ടി", "രാത്രി", "കത്ത്", "ഓർമ്മ", "മലമുകൾ", "ഇടവഴി", "വിളക്ക്"];
const W2 = ["പറഞ്ഞ കഥ", "ബാക്കിവെച്ചത്", "വഴികൾ", "രഹസ്യം", "പാട്ട്", "തീരം", "കാത്തിരിപ്പ്", "നിഴൽ", "വീട്", "യാത്ര"];
const PARAS = DEMO_WRITERS.flatMap((w) => w.stories.flatMap((s) => s.chapters.map((c) => c.paras)));
const pad = (n: number) => String(n).padStart(3, "0");

const sb: SupabaseClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const must = <T,>(r: { data: T; error: { message: string } | null }, what: string) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
};
// deterministic pseudo-random so re-runs produce the same data
const rnd = (seed: number) => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };

async function pool<T>(items: T[], size: number, fn: (t: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) await fn(items[i++]); }));
}

async function main() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Run with --env-file=.env.local");
  const t0 = Date.now();
  const known = new Map<string, string>();
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    data.users.forEach((u) => u.email && known.set(u.email.toLowerCase(), u.id));
    if (data.users.length < 1000) break;
  }

  // 1. users (10 at a time)
  const nums = Array.from({ length: WRITERS }, (_, i) => i + 1);
  let created = 0;
  await pool(nums, 10, async (n) => {
    const email = `demo.scale${pad(n)}@thaal.invalid`;
    if (known.has(email)) return;
    const { data, error } = await sb.auth.admin.createUser({
      email, email_confirm: true, password: crypto.randomBytes(24).toString("base64url"),
      user_metadata: { full_name: `ഡെമോ എഴുത്തുകാർ ${n}`, demo: true },
    });
    if (error || !data.user) throw new Error(`createUser ${email}: ${error?.message}`);
    known.set(email, data.user.id); created++;
  });
  const ids = nums.map((n) => known.get(`demo.scale${pad(n)}@thaal.invalid`)!);

  // 2. profiles + writers (batched)
  for (let i = 0; i < ids.length; i += 200) {
    const part = ids.slice(i, i + 200);
    must(await sb.from("profiles").update({ role: "writer" }).in("id", part), "profiles");
    must(await sb.from("writers").upsert(part.map((id, k) => {
      const n = i + k + 1;
      return { id, slug: `demo-s${pad(n)}`, pen_name: `ഡെമോ എഴുത്തുകാർ ${n}`, bio: "(ഡെമോ) സ്കെയിൽ ടെസ്റ്റിനുള്ള എഴുത്തുകാർ.", active: true };
    })), "writers");
  }

  // 3. stories
  const now = Date.now();
  const stories: Record<string, unknown>[] = [];
  let sn = 0;
  for (let w = 1; w <= WRITERS && sn < STORIES; w++) {
    for (let k = 0; k < (w <= 500 ? 2 : 1) && sn < STORIES; k++) {
      sn++;
      const ago = Math.floor(rnd(sn) * 60);
      stories.push({
        writer_id: ids[w - 1], slug: `demo-s${pad(w)}-${k + 1}`,
        title: `${W1[sn % W1.length]} ${W2[(sn * 7) % W2.length]} ${sn}`,
        summary: "(ഡെമോ) സ്കെയിൽ ടെസ്റ്റിനുള്ള ഒരു മാതൃകാ കഥ. ഹോം, തിരയൽ, അഡ്മിൻ പേജുകളുടെ വേഗം നോക്കാൻ.",
        genre: GENRES[sn % GENRES.length], status: "published",
        created_at: new Date(now - (ago + 20) * DAY).toISOString(), updated_at: new Date(now - ago * DAY).toISOString(),
      });
    }
  }
  const storyIds: number[] = [];
  for (let i = 0; i < stories.length; i += 200) {
    const rows = must(await sb.from("stories").upsert(stories.slice(i, i + 200), { onConflict: "slug" }).select("id"), "stories") as { id: number }[];
    storyIds.push(...rows.map((r) => r.id));
  }

  // 4. chapters (4 per story)
  const chapters: Record<string, unknown>[] = [];
  storyIds.forEach((sid, si) => {
    const ago = Math.floor(rnd(si + 1) * 60);
    for (let n = 1; n <= 4; n++) {
      const paras = PARAS[(si * 4 + n) % PARAS.length];
      chapters.push({
        story_id: sid, number: n, title: `അധ്യായം ${n}`, body: [MARK, ...paras].join("\n\n"),
        is_premium: n >= 3, status: "published",
        published_at: new Date(now - Math.max(ago + 20 - n * 4, 0) * DAY).toISOString(),
      });
    }
  });
  const premium: { id: number; story_id: number }[] = [];
  for (let i = 0; i < chapters.length; i += 400) {
    const rows = must(await sb.from("chapters").upsert(chapters.slice(i, i + 400), { onConflict: "story_id,number" }).select("id, story_id, is_premium"), "chapters") as { id: number; story_id: number; is_premium: boolean }[];
    premium.push(...rows.filter((r) => r.is_premium));
  }

  // 5. reads: 3 demo readers read a skewed set of premium chapters (a few popular stories, a long tail)
  const month = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(new Date()).slice(0, 7);
  const readers = [1, 2, 3].map((n) => known.get(`demo.reader${n}@thaal.invalid`)).filter(Boolean) as string[];
  const storyWriter = new Map(stories.map((s, i) => [storyIds[i], s.writer_id as string]));
  const reads: Record<string, unknown>[] = [];
  premium.forEach((c, i) => readers.forEach((u, r) => {
    if (rnd(i * 3 + r + 7) < 0.6 / (1 + (i % 50))) reads.push({ user_id: u, chapter_id: c.id, writer_id: storyWriter.get(c.story_id), month });
  }));
  for (let i = 0; i < reads.length; i += 500)
    must(await sb.from("reads").upsert(reads.slice(i, i + 500), { onConflict: "user_id,chapter_id,month", ignoreDuplicates: true }), "reads");

  console.log(`Scale data ready in ${Math.round((Date.now() - t0) / 1000)} s. New users ${created}; writers ${ids.length}, stories ${storyIds.length}, chapters ${chapters.length}, premium reads added ${reads.length}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
