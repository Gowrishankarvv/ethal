import "server-only";
import { unstable_cache } from "next/cache";
import { supabaseReady, WRITER_COLS } from "./config";
import { GENRES, genreOf } from "./genres";
import { istMonth } from "./guard";
import { adminClient, getSession } from "./supabase/server";
import type { Story, Writer } from "./types";

/**
 * Public reading catalog, paginated on the server so it stays fast at 700 writers / 1000+ stories.
 * Only published stories and active writers; payout fields are never selected.
 */
const PAGE_SIZE = 24;
export const STORY_COLS = "id, slug, writer_id, title, summary, genre, cover_url, status, updated_at, featured_at";

export type Tab = "new" | "popular";
export type StoryCardData = Story & { writer: Pick<Writer, "slug" | "pen_name"> | null; reads?: number; completed?: boolean };

/** Ids of finished stories (0017). Best effort: before 0017 is run this returns an empty set. */
export async function completedIds(ids: number[]): Promise<Set<number>> {
  if (!ids.length) return new Set();
  const { data, error } = await adminClient().from("stories").select("id").in("id", ids).not("completed_at", "is", null);
  return error ? new Set() : new Set((data ?? []).map((r) => r.id as number));
}

/** Stories of this month ordered by member reads (server-only RPC). */
async function popularIds() {
  const { data } = await adminClient().rpc("story_month_reads", { p_month: istMonth() });
  return ((data ?? []) as { story_id: number; reads: number }[]).sort((a, b) => b.reads - a.reads);
}

export async function attachWriters(stories: Story[]): Promise<StoryCardData[]> {
  const ids = [...new Set(stories.map((s) => s.writer_id))];
  if (!ids.length) return [];
  const [{ data }, done] = await Promise.all([
    adminClient().from("writers").select("id, slug, pen_name").in("id", ids),
    completedIds(stories.map((s) => s.id)),
  ]);
  const by = new Map((data ?? []).map((w) => [w.id, w]));
  return stories.map((s) => ({ ...s, writer: by.get(s.writer_id) ?? null, completed: done.has(s.id) }));
}

export async function storiesPage(opts: { tab?: Tab; genre?: string; q?: string; page?: number }) {
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const genre = genreOf(opts.genre)?.value;
  const q = (opts.q ?? "").trim().slice(0, 60);
  if (!supabaseReady()) return { stories: [], total: 0, page, pages: 1 };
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
      const g = GENRES.find((x) => x.ml === q || x.value.toLowerCase() === q.toLowerCase() || x.slug === q.toLowerCase());
      const slugQ = q.toLowerCase().replace(/[^a-z0-9-]/g, "");
      query = query.or([`title.ilike.*${safe}*`, slugQ.length >= 2 ? `slug.ilike.*${slugQ}*` : "", g ? `genre.eq.${g.value}` : "",
        writerIds.length ? `writer_id.in.(${writerIds.join(",")})` : ""].filter(Boolean).join(","));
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

async function featuredRaw(limit: number) {
  if (!supabaseReady()) return [];
  const { data } = await adminClient().from("stories").select(STORY_COLS).eq("status", "published")
    .not("featured_at", "is", null).order("featured_at", { ascending: false }).limit(limit);
  return attachWriters((data ?? []) as Story[]);
}

export type WriterCardData = Writer & { followers_count: number; monetization_status: string; stories_count: number };

export async function writersPage(opts: { q?: string; page?: number; perPage?: number }) {
  const per = opts.perPage ?? PAGE_SIZE;
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  if (!supabaseReady()) return { writers: [], total: 0, page, pages: 1 };
  // only writers with at least one published story: an empty profile is noise for readers
  const { data: pub } = await adminClient().from("stories").select("writer_id").eq("status", "published").limit(10000);
  const withStories = [...new Set((pub ?? []).map((r) => r.writer_id as string))];
  if (!withStories.length) return { writers: [], total: 0, page, pages: 1 };
  let query = adminClient().from("writers").select(`${WRITER_COLS}, followers_count, monetization_status`, { count: "exact" }).eq("active", true).in("id", withStories);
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

export const ratingsOn = () => process.env.NEXT_PUBLIC_RATINGS === "1";
/** Minutes to read at ~200 words a minute (Malayalam words are long; this is a gentle estimate). */
// Malayalam words are long (one word often carries what English says in three): about 90 a minute, not 200
export const WORDS_PER_MIN = 90;
export const readingMinutes = (text: string) => Math.max(1, Math.round(text.trim().split(/\s+/).filter(Boolean).length / WORDS_PER_MIN));

export type RankedStory = StoryCardData & { chapters: number; minutes: number; reads: number; rating: { avg: number; n: number } | null };

/** Word counts per published chapter. Uses chapters.words (0005_reader.sql); before that migration, counts the body here. */
async function chapterWords(ids: number[]): Promise<{ story_id: number; words: number }[]> {
  const sb = adminClient();
  const fast = await sb.from("chapters").select("story_id, words").in("story_id", ids).eq("status", "published").limit(5000);
  if (!fast.error) return (fast.data ?? []).map((c) => ({ story_id: c.story_id, words: Number(c.words) || 0 }));
  const { data } = await sb.from("chapters").select("story_id, body").in("story_id", ids).eq("status", "published").limit(2000);
  return (data ?? []).map((c) => ({ story_id: c.story_id, words: String(c.body ?? "").trim().split(/\s+/).filter(Boolean).length }));
}

/** Adds chapter count, total reading time and (when ratings are switched on) the average rating. */
export async function enrich(stories: StoryCardData[], reads: Map<number, number>): Promise<RankedStory[]> {
  if (!stories.length) return [];
  const sb = adminClient();
  const ids = stories.map((s) => s.id);
  const [ch, rated] = await Promise.all([
    chapterWords(ids),
    ratingsOn() ? sb.rpc("story_rating_stats", { p_ids: ids }) : Promise.resolve({ data: null }),
  ]);
  const count = new Map<number, number>(), words = new Map<number, number>();
  // body length is used only to count words; the text never leaves the server
  for (const c of ch) { count.set(c.story_id, (count.get(c.story_id) ?? 0) + 1); words.set(c.story_id, (words.get(c.story_id) ?? 0) + c.words); }
  const rating = new Map(((rated.data ?? []) as { story_id: number; avg_stars: number; n: number }[]).map((r) => [Number(r.story_id), { avg: Number(r.avg_stars), n: Number(r.n) }]));
  return stories.map((s) => ({ ...s, chapters: count.get(s.id) ?? 0, minutes: Math.max(1, Math.round((words.get(s.id) ?? 0) / WORDS_PER_MIN)), reads: reads.get(s.id) ?? 0, rating: rating.get(s.id) ?? null }));
}

/** Top 10 by members' reads this month; topped up with the newest stories when there are fewer. */
export async function trendingRaw(limit: number): Promise<RankedStory[]> {
  if (!supabaseReady()) return [];
  const sb = adminClient();
  const ranked = (await popularIds()).slice(0, 50);
  const reads = new Map(ranked.map((r) => [Number(r.story_id), Number(r.reads)]));
  const { data } = ranked.length
    ? await sb.from("stories").select(STORY_COLS).eq("status", "published").in("id", ranked.map((r) => r.story_id))
    : { data: [] };
  let list = ((data ?? []) as Story[]).sort((a, b) => (reads.get(b.id) ?? 0) - (reads.get(a.id) ?? 0)).slice(0, limit);
  if (list.length < limit) {
    const { data: more } = await sb.from("stories").select(STORY_COLS).eq("status", "published").order("updated_at", { ascending: false }).limit(limit * 2);
    const have = new Set(list.map((s) => s.id));
    list = [...list, ...((more ?? []) as Story[]).filter((s) => !have.has(s.id))].slice(0, limit);
  }
  return enrich(await attachWriters(list), reads);
}

/** Stories with a newly published chapter, newest first ("പുതിയ ഭാഗങ്ങൾ"). */
async function recentlyUpdatedRaw(limit: number) {
  if (!supabaseReady()) return [];
  const sb = adminClient();
  const { data: ch } = await sb.from("chapters").select("story_id, number, published_at").eq("status", "published")
    .not("published_at", "is", null).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(limit * 6);
  const latest = new Map<number, { number: number; at: string }>();
  for (const c of ch ?? []) if (!latest.has(c.story_id)) latest.set(c.story_id, { number: c.number, at: c.published_at! });
  const ids = [...latest.keys()].slice(0, limit * 2);
  if (!ids.length) return [];
  const { data } = await sb.from("stories").select(STORY_COLS).eq("status", "published").in("id", ids);
  const list = ((data ?? []) as Story[]).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)).slice(0, limit);
  return (await attachWriters(list)).map((s) => ({ ...s, latest: latest.get(s.id)! }));
}

/* Home sections are the same for every reader: cache them for 60 s (admin changes clear the "home" tag at once). */
const HOME = { revalidate: 60, tags: ["home"] };
export const trending = unstable_cache(async (limit: number = 10) => trendingRaw(limit), ["home-trending"], HOME);
export const recentlyUpdated = unstable_cache(async (limit: number = 12) => recentlyUpdatedRaw(limit), ["home-recent"], HOME);
export const featuredStories = unstable_cache(async (limit: number = 6) => featuredRaw(limit), ["home-featured"], HOME);

/**
 * "Read next" after the last chapter: the writer's other stories first, then finished stories of the same type,
 * then the newest of that type, then anything new. Never the story just read.
 */
export async function readNext(story: { id: number; writer_id: string; genre: string }, limit = 6): Promise<StoryCardData[]> {
  if (!supabaseReady()) return [];
  const sb = adminClient();
  const [own, same, fresh] = await Promise.all([
    sb.from("stories").select(STORY_COLS).eq("status", "published").eq("writer_id", story.writer_id).neq("id", story.id).order("updated_at", { ascending: false }).limit(limit),
    sb.from("stories").select(STORY_COLS).eq("status", "published").eq("genre", story.genre).neq("id", story.id).order("updated_at", { ascending: false }).limit(limit * 3),
    sb.from("stories").select(STORY_COLS).eq("status", "published").neq("id", story.id).order("updated_at", { ascending: false }).limit(limit * 2),
  ]);
  const sameRows = (same.data ?? []) as Story[];
  const done = await completedIds(sameRows.map((s) => s.id));
  const sameSorted = [...sameRows.filter((s) => done.has(s.id)), ...sameRows.filter((s) => !done.has(s.id))];
  const seen = new Set<number>();
  const pick: Story[] = [];
  for (const s of [...((own.data ?? []) as Story[]), ...sameSorted, ...((fresh.data ?? []) as Story[])]) {
    if (pick.length >= limit) break;
    if (!seen.has(s.id)) { seen.add(s.id); pick.push(s); }
  }
  return attachWriters(pick);
}
