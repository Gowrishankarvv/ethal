/**
 * Showcase bookstore: a printed edition of each finished showcase novel (writers sc-N), on sale in /store.
 * Run after 0019:  npx tsx --env-file=.env.local scripts/seed-books.ts [--dry-run]
 * Idempotent: one book per story (skips stories that already have one). Demo only: deleting the demo writers
 * (scripts/clear-demo.ts) deletes these books too. Don't buy them with real money.
 */
import { createClient } from "@supabase/supabase-js";

const dry = process.argv.includes("--dry-run");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
const sb = createClient(url, key, { auth: { persistSession: false } });

// stable "random" per story id, so a re-run gives the same prices
const pick = (id: number, xs: number[]) => xs[(id * 2654435761 >>> 0) % xs.length];

async function main() {
  const { data: stories, error } = await sb.from("stories").select("id, slug, title, summary, genre, writer_id, cover_url")
    .eq("status", "published").like("slug", "sc-%").order("id");
  if (error) throw new Error(`stories: ${error.message}`);
  const { data: done } = await sb.from("stories").select("id").not("completed_at", "is", null).like("slug", "sc-%");
  const finished = new Set((done ?? []).map((d) => d.id));
  const list = (stories ?? []).filter((s) => finished.size === 0 || finished.has(s.id));
  const { data: have, error: e2 } = await sb.from("books").select("story_id");
  if (e2) throw new Error(`books: ${e2.message} (has SQL 0019 been run?)`);
  const taken = new Set((have ?? []).map((b) => b.story_id));
  const rows = list.filter((s) => !taken.has(s.id)).map((s) => ({
    writer_id: s.writer_id, story_id: s.id, title: s.title, genre: s.genre, cover_url: s.cover_url,
    description: `${s.summary ?? ""}\n\nഇതളിൽ പ്രസിദ്ധീകരിച്ച നോവലിന്റെ അച്ചടിച്ച പതിപ്പ്. എഴുത്തുകാരൻ ഒപ്പിട്ട് അയയ്ക്കുന്നു.`.trim().slice(0, 2000),
    price_paise: pick(s.id, [14900, 19900, 24900, 29900, 34900]),
    shipping_paise: pick(s.id + 1, [0, 4000, 4000, 5000]),
    stock: pick(s.id + 2, [12, 20, 25, 40, 60]),
    pages: pick(s.id + 3, [128, 144, 176, 192, 224, 256]),
    status: "live",
  }));
  console.log(`Finished showcase stories: ${list.length}. Already have a book: ${list.length - rows.length}. New books: ${rows.length}.`);
  rows.forEach((r) => console.log(`  ${r.title} · ₹${r.price_paise / 100}${r.shipping_paise ? ` + ₹${r.shipping_paise / 100} shipping` : " · free shipping"} · ${r.stock} copies`));
  if (dry || !rows.length) return console.log(dry ? "Dry run: nothing written." : "Nothing to add.");
  const { error: e3 } = await sb.from("books").insert(rows);
  if (e3) throw new Error(`insert: ${e3.message}`);
  console.log(`Done. ${rows.length} books are in the store.`);
}
main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
