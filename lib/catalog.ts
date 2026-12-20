import "server-only";
import { supabaseReady, WRITER_COLS } from "./config";
import { DEMO_STORIES, DEMO_WRITERS } from "./demo";
import { genreOf } from "./genres";
import { istMonth } from "./guard";
import { adminClient, getSession } from "./supabase/server";
import type { Story, Writer } from "./types";

/**
 * Public reading catalog, paginated on the server so it stays fast at 700 writers / 1000+ stories.
 * Only published stories and active writers; payout fields are never selected.
 */
export const PAGE_SIZE = 24;
const STORY_COLS = "id, slug, writer_id, title, summary, genre, cover_url, status, updated_at, featured_at";

export type Tab = "new" | "popular";
export type StoryCardData = Story & { writer: Pick<Writer, "slug" | "pen_name"> | null; reads?: number };

/** Stories of this month ordered by member reads (server-only RPC). */
async function popularIds() {
  const { data } = await adminClient().rpc("story_month_reads", { p_month: istMonth() });
  return ((data ?? []) as { story_id: number; reads: number }[]).sort((a, b) => b.reads - a.reads);
}

async function attachWriters(stories: Story[]): Promise<StoryCardData[]> {
  const ids = [...new Set(stories.map((s) => s.writer_id))];
  if (!ids.length) return [];
  const { data } = await adminClient().from("writers").select("id, slug, pen_name").in("id", ids);
  const by = new Map((data ?? []).map((w) => [w.id, w]));
  return stories.map((s) => ({ ...s, writer: by.get(s.writer_id) ?? null }));
}

export async function storiesPage(opts: { tab?: Tab; genre?: string; q?: string; page?: number }) {
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const genre = genreOf(opts.genre)?.value;
  const q = (opts.q ?? "").trim().slice(0, 60);
  if (!supabaseReady()) {
    const list = DEMO_STORIES.filter((s) => (!genre || s.genre === genre) && (!q || s.title.includes(q)));
    return { stories: list.map((s) => ({ ...s, writer: DEMO_WRITERS.find((w) => w.id === s.writer_id) ?? null })), total: list.length, page, pages: 1 };
  }
  const sb = adminClient();
  const from = (page - 1) * PAGE_SIZE;

  // writer-name matches for search (pen names), so "ശ്രീ" finds ശ്രീനില's stories too
  let writerIds: string[] = [];
  if (q) {
    const { data } = await sb.from("writers").select("id").eq("active", true).ilike("pen_name", `%${q}%`).limit(50);
    writerIds = (data ?? []).map((w) => w.id);
  }
  const base = () => {
    let query = sb.from("stories").select(STORY_COLS, { count: "exact" }).eq("status", "published");
    if (genre) query = query.eq("genre", genre);
    if (q) {
      const safe = q.replace(/[,()*%]/g, " ");
      query = query.or([`title.ilike.*${safe}*`, writerIds.length ? `writer_id.in.(${writerIds.join(",")})` : ""].filter(Boolean).join(","));
    }
    return query;
  };

  if (opts.tab === "popular" && !q) {
    // rank by reads this month, then the rest by recency
    // reads ranking and the published list are independent: fetch both at once (one round trip, not two)
    const [ranked, { data: all, count }] = await Promise.all([
      popularIds(),
      sb.from("stories").select("id, slug, writer_id, title, summary, genre, cover_url, status, updated_at", { count: "exact" }).eq("status", "published")
        .match(genre ? { genre } : {}).order("updated_at", { ascending: false }).range(0, 1999),
    ]);
    const pos = new Map(ranked.map((r, i) => [r.story_id, i]));
    const reads = new Map(ranked.map((r) => [r.story_id, r.reads]));
    const sorted = ((all ?? []) as Story[]).sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9));
    const slice = sorted.slice(from, from + PAGE_SIZE).map((s) => ({ ...s, reads: reads.get(s.id) ?? 0 }));
    const withW = await attachWriters(slice);
    return { stories: withW, total: count ?? sorted.length, page, pages: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)) };
  }

  const { data, count } = await base().order("updated_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
  return { stories: await attachWriters((data ?? []) as Story[]), total: count ?? 0, page, pages: Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE)) };
}

export async function featuredStories(limit = 6) {
  if (!supabaseReady()) return [];
  const { data } = await adminClient().from("stories").select(STORY_COLS).eq("status", "published")
    .not("featured_at", "is", null).order("featured_at", { ascending: false }).limit(limit);
  return attachWriters((data ?? []) as Story[]);
}

export type WriterCardData = Writer & { followers_count: number; monetization_status: string; stories_count: number };

export async function writersPage(opts: { q?: string; page?: number; perPage?: number }) {
  const per = opts.perPage ?? PAGE_SIZE;
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  if (!supabaseReady()) return { writers: DEMO_WRITERS.map((w) => ({ ...w, followers_count: 0, monetization_status: "none", stories_count: DEMO_STORIES.filter((s) => s.writer_id === w.id).length })), total: DEMO_WRITERS.length, page, pages: 1 };
  let query = adminClient().from("writers").select(`${WRITER_COLS}, followers_count, monetization_status`, { count: "exact" }).eq("active", true);
  const q = (opts.q ?? "").trim().slice(0, 60);
  if (q) query = query.ilike("pen_name", `%${q}%`);
  const { data, count } = await query.order("followers_count", { ascending: false }).order("created_at").range((page - 1) * per, page * per - 1);
  // published story count per writer on this page (one small query, not one per writer)
  const ids = (data ?? []).map((w) => w.id);
  const counts = new Map<string, number>();
  if (ids.length) {
    const { data: rows } = await adminClient().from("stories").select("writer_id").eq("status", "published").in("writer_id", ids).limit(5000);
    (rows ?? []).forEach((r) => counts.set(r.writer_id, (counts.get(r.writer_id) ?? 0) + 1));
  }
  return { writers: (data ?? []).map((w) => ({ ...w, stories_count: counts.get(w.id) ?? 0 })) as WriterCardData[], total: count ?? 0, page, pages: Math.max(1, Math.ceil((count ?? 0) / per)) };
}

/** Writer ids the signed-in reader follows (empty when logged out). */
export async function myFollows(): Promise<Set<string>> {
  if (!supabaseReady()) return new Set();
  const { supabase, user } = await getSession();
  if (!user || !supabase) return new Set();
  const { data } = await supabase.from("follows").select("writer_id").eq("follower_id", user.id).limit(1000);
  return new Set((data ?? []).map((f) => f.writer_id));
}
