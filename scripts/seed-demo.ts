/**
 * Demo data: 5 writers × 2 stories × 4 chapters, 3 paying readers with premium reads.
 * Run: npx tsx --env-file=.env.local scripts/seed-demo.ts
 * Idempotent: users are found by email, stories by slug, chapters by (story, number),
 * payments by order id, reads by their primary key. Never prints keys or passwords.
 * Remove everything with scripts/clear-demo.ts.
 */
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEMO_READS, DEMO_WRITERS } from "./demo-content";

const DEMO_DOMAIN = "@thaal.invalid";
const MARK = "(മാതൃക അധ്യായം)";
const DAY = 86_400_000;

function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing. Run with --env-file=.env.local");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function must<T>(res: { data: T; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

async function allUsers(sb: SupabaseClient) {
  const out: { id: string; email?: string }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    out.push(...data.users);
    if (data.users.length < 200) return out;
  }
}

/** Find by email or create with a random password nobody sees (demo users never log in with it). */
async function ensureUser(sb: SupabaseClient, known: Map<string, string>, email: string, fullName: string) {
  const found = known.get(email);
  if (found) return { id: found, created: false };
  const { data, error } = await sb.auth.admin.createUser({
    email, email_confirm: true, password: crypto.randomBytes(24).toString("base64url"),
    user_metadata: { full_name: fullName, demo: true },
  });
  if (error || !data.user) throw new Error(`createUser ${email}: ${error?.message}`);
  known.set(email, data.user.id);
  return { id: data.user.id, created: true };
}

async function main() {
  const sb = client();
  const known = new Map((await allUsers(sb)).filter((u) => u.email).map((u) => [u.email!.toLowerCase(), u.id]));
  const now = Date.now();
  const count = { usersCreated: 0, writers: 0, stories: 0, chapters: 0, readers: 0, payments: 0 };

  // premium chapter ids per writer, in reading order, for the reads below
  const premiumByWriter: { writerId: string; chapterIds: number[] }[] = [];

  for (const w of DEMO_WRITERS) {
    const email = `demo.writer${w.n}${DEMO_DOMAIN}`;
    const u = await ensureUser(sb, known, email, w.pen_name);
    if (u.created) count.usersCreated++;
    // profile row comes from the on_auth_user_created trigger; the role change is allowed for the service role
    must(await sb.from("profiles").update({ role: "writer", display_name: w.pen_name }).eq("id", u.id), "profile");
    must(await sb.from("writers").upsert({ id: u.id, slug: `demo-${w.n}`, pen_name: w.pen_name, bio: w.bio, avatar_url: null, active: true }), "writer");
    count.writers++;

    const premium: number[] = [];
    for (const [si, s] of w.stories.entries()) {
      // spread first publication over the last 30 days; chapters 4-5 days apart, newest ≥ 1 day ago
      const startAgo = 29 - (w.n - 1) * 3 - si;
      const story = must(
        await sb.from("stories").upsert(
          { writer_id: u.id, slug: s.slug, title: s.title, summary: s.summary, genre: s.genre, status: "published",
            created_at: new Date(now - startAgo * DAY).toISOString(), updated_at: new Date(now - (startAgo - 15) * DAY).toISOString() },
          { onConflict: "slug" },
        ).select("id").single(),
        `story ${s.slug}`,
      ) as { id: number };
      count.stories++;

      const rows = s.chapters.map((c, i) => ({
        story_id: story.id, number: i + 1, title: c.title,
        body: [MARK, ...c.paras].join("\n\n"),
        is_premium: i >= 2, status: "published",
        published_at: new Date(now - (startAgo - i * 5) * DAY - (w.n * 37 + i * 11) * 60_000).toISOString(),
        updated_at: new Date(now - (startAgo - i * 5) * DAY).toISOString(),
      }));
      const saved = must(
        await sb.from("chapters").upsert(rows, { onConflict: "story_id,number" }).select("id, number, is_premium").order("number"),
        `chapters ${s.slug}`,
      ) as { id: number; number: number; is_premium: boolean }[];
      count.chapters += saved.length;
      premium.push(...saved.filter((c) => c.is_premium).map((c) => c.id));
    }
    premiumByWriter.push({ writerId: u.id, chapterIds: premium });
  }

  // readers: membership + one paid ₹49 payment this month + premium reads
  for (const [ri, plan] of DEMO_READS.entries()) {
    const n = ri + 1;
    const email = `demo.reader${n}${DEMO_DOMAIN}`;
    const u = await ensureUser(sb, known, email, `Demo Reader ${n}`);
    if (u.created) count.usersCreated++;
    must(await sb.from("profiles").update({ display_name: `Demo Reader ${n}` }).eq("id", u.id), "reader profile");
    must(await sb.from("memberships").upsert({ user_id: u.id, ends_at: new Date(now + 30 * DAY).toISOString(), updated_at: new Date(now).toISOString() }), "membership");
    count.readers++;

    // ignoreDuplicates keeps the first paid_at, so a re-run does not move a payment into another month
    must(await sb.from("payments").upsert(
      { user_id: u.id, amount_paise: 4900, days: 30, razorpay_order_id: `demo_order_${n}`, razorpay_payment_id: `demo_pay_${n}`,
        status: "paid", created_at: new Date(now - n * 3_600_000).toISOString(), paid_at: new Date(now - n * 3_600_000).toISOString() },
      { onConflict: "razorpay_order_id", ignoreDuplicates: true },
    ), "payment");
    count.payments++;

    for (const [wi, howMany] of plan.entries()) {
      for (const chapterId of premiumByWriter[wi].chapterIds.slice(0, howMany)) {
        must(await sb.rpc("record_read", { p_user: u.id, p_chapter: chapterId }), "record_read");
      }
    }
  }

  // summary from the tables (this IST month)
  const month = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(new Date()).slice(0, 7);
  const reads = must(await sb.from("reads").select("writer_id").eq("month", month), "reads") as { writer_id: string }[];
  const perWriter = DEMO_WRITERS.map((w, i) => `${w.pen_name} (demo-${w.n}): ${reads.filter((r) => r.writer_id === premiumByWriter[i].writerId).length}`);
  console.log(`Demo data ready. New users this run: ${count.usersCreated}`);
  console.log(`Writers ${count.writers}, stories ${count.stories}, chapters ${count.chapters}, readers ${count.readers}, demo payments ${count.payments}`);
  console.log(`Premium reads in ${month}: ${perWriter.join(", ")}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
