import "server-only";
import { unstable_cache } from "next/cache";
import { supabaseReady, WRITER_COLS } from "./config";
import { attachWriters, enrich, STORY_COLS, trendingRaw, type RankedStory } from "./catalog";
import { GENRES, genreOf } from "./genres";
import { isScene, type Scene } from "./scenes";
import { safeNext } from "./safe-next";
import { adminClient, getSession } from "./supabase/server";
import type { Story, Writer } from "./types";

/* Everything on the home page that is the same for every reader is cached for 60 s under the "home" tag;
   admin saves (banners, moods, spotlight) clear it at once with revalidateTag("home"). */
const HOME = { revalidate: 60, tags: ["home"] };

/** Stories ranked by distinct readers over the last `days` IST days (0011 trending_stories, counts only).
 *  While there are few reads, the list is topped up with the members'-reads ranking and then the newest stories. */
async function readersRank(days: number, limit: number): Promise<RankedStory[]> {
  if (!supabaseReady()) return [];
  const sb = adminClient();
  const { data: rk } = await sb.rpc("trending_stories", { p_days: days, p_limit: limit });
  const readers = new Map(((rk ?? []) as { story_id: number; readers: number }[]).map((r) => [Number(r.story_id), Number(r.readers)]));
  let ranked: RankedStory[] = [];
  if (readers.size) {
    const { data } = await sb.from("stories").select(STORY_COLS).eq("status", "published").in("id", [...readers.keys()]);
    const list = ((data ?? []) as Story[]).sort((a, b) => (readers.get(b.id) ?? 0) - (readers.get(a.id) ?? 0));
    ranked = await enrich(await attachWriters(list), readers);
  }
  if (ranked.length >= limit) return ranked.slice(0, limit);
  const have = new Set(ranked.map((s) => s.id));
  // top-up rows carry reads 0 so the page shows no count for them
  const more = (await trendingRaw(limit)).filter((s) => !have.has(s.id)).map((s) => ({ ...s, reads: 0 }));
  return [...ranked, ...more].slice(0, limit);
}
export const trendingNow = unstable_cache(() => readersRank(2, 12), ["home-now"], HOME);
export const topThisWeek = unstable_cache(() => readersRank(7, 10), ["home-week"], HOME);

/** Up to three genre shelves: the genres with at least four published stories, biggest first. */
export const genreShelves = unstable_cache(async () => {
  if (!supabaseReady()) return [];
  const sb = adminClient();
  const { data } = await sb.from("stories").select("genre").eq("status", "published").limit(5000);
  const count = new Map<string, number>();
  for (const r of data ?? []) { const g = genreOf(r.genre)?.value; if (g) count.set(g, (count.get(g) ?? 0) + 1); }
  const picks = GENRES.filter((g) => (count.get(g.value) ?? 0) >= 4).sort((a, b) => count.get(b.value)! - count.get(a.value)!).slice(0, 3);
  return Promise.all(picks.map(async (g) => {
    const { data: rows } = await sb.from("stories").select(STORY_COLS).eq("status", "published").eq("genre", g.value).order("updated_at", { ascending: false }).limit(12);
    return { genre: g, stories: await enrich(await attachWriters((rows ?? []) as Story[]), new Map()) };
  }));
}, ["home-genres"], HOME);

export type Mood = { ml: string; en: string; subMl: string; subEn: string; href: string; scene: Scene };
const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** settings.home_moods (JSON). Each mood: ml, en, sub_ml, sub_en, and either href (our own path) or genre. */
function parseMoods(raw: string | undefined): Mood[] {
  let list: unknown;
  try { list = JSON.parse(raw ?? "[]"); } catch { return []; }
  if (!Array.isArray(list)) return [];
  const fallback: Scene[] = ["rain", "bus", "moon", "letter", "kayal", "hills", "train", "vilakku"];
  return list.slice(0, 8).flatMap((m, i): Mood[] => {
    if (!m || typeof m !== "object") return [];
    const o = m as Record<string, unknown>;
    const ml = s(o.ml, 40); if (!ml) return [];
    const g = genreOf(s(o.genre, 40));
    const href = s(o.href, 200) ? safeNext(s(o.href, 200), "") : g ? `/genre/${g.slug}` : "";
    if (!href) return [];
    return [{ ml, en: s(o.en, 40) || ml, subMl: s(o.sub_ml, 60), subEn: s(o.sub_en, 60), href, scene: isScene(o.scene) ? o.scene : fallback[i % fallback.length] }];
  });
}

export type Spotlight = { writer: Writer; storiesCount: number; noteMl: string; noteEn: string };

/** Moods and the writer spotlight from settings (0011). */
export const homeSettings = unstable_cache(async (): Promise<{ moods: Mood[]; spotlight: Spotlight | null }> => {
  if (!supabaseReady()) return { moods: [], spotlight: null };
  const sb = adminClient();
  const { data } = await sb.from("settings").select("key, value").in("key", ["home_moods", "home_spotlight"]);
  const by = new Map((data ?? []).map((r) => [r.key, r.value as string]));
  let spotlight: Spotlight | null = null;
  try {
    const sp = JSON.parse(by.get("home_spotlight") ?? "{}") as Record<string, unknown>;
    const id = s(sp.writer_id, 40);
    if (/^[0-9a-f-]{36}$/i.test(id)) {
      const [{ data: w }, { count }] = await Promise.all([
        sb.from("writers").select(WRITER_COLS).eq("id", id).eq("active", true).maybeSingle<Writer>(),
        sb.from("stories").select("id", { count: "exact", head: true }).eq("writer_id", id).eq("status", "published"),
      ]);
      if (w) spotlight = { writer: w, storiesCount: count ?? 0, noteMl: s(sp.note_ml, 240) || w.bio, noteEn: s(sp.note_en, 240) || s(sp.note_ml, 240) || w.bio };
    }
  } catch { /* bad JSON: no spotlight */ }
  return { moods: parseMoods(by.get("home_moods")), spotlight };
}, ["home-settings"], HOME);

export type Banner = {
  id: number; kind: string; title: string; subtitle: string | null; title_en: string | null; subtitle_en: string | null;
  button_label: string | null; button_en: string | null; link: string | null; image_url: string | null;
  story_id: number | null; effect: string; sort: number;
};

/** Live slider banners (0011 home_banners: active, inside their start/end window), in admin order. */
export const liveBanners = unstable_cache(async () => {
  if (!supabaseReady()) return [];
  const { data } = await adminClient().from("home_banners")
    .select("id, kind, title, subtitle, title_en, subtitle_en, button_label, button_en, link, image_url, story_id, effect, sort, starts_at, ends_at")
    .eq("active", true).order("sort").order("id").limit(50);
  // inside the start/end window (cached for 60 s, so a banner can start or end up to a minute late)
  const now = Date.now();
  const list = ((data ?? []) as (Banner & { starts_at: string | null; ends_at: string | null })[])
    .filter((b) => (!b.starts_at || Date.parse(b.starts_at) <= now) && (!b.ends_at || Date.parse(b.ends_at) > now)).slice(0, 8);
  const ids = list.map((b) => b.story_id).filter((x): x is number => !!x);
  const stories = ids.length ? await attachWriters(((await adminClient().from("stories").select(STORY_COLS).eq("status", "published").in("id", ids)).data ?? []) as Story[]) : [];
  return list.map((b) => ({ ...b, story: stories.find((x) => x.id === b.story_id) ?? null }));
}, ["home-banners"], HOME);

/** The signed-in reader's last story (0011 reading_progress) and reading streak. Not cached: per reader. */
export async function readerCorner() {
  const { supabase, user, memberUntil } = await getSession();
  const member = !!memberUntil;
  if (!user || !supabase) return { last: null, streak: 0, member, loggedIn: false };
  const [{ data: p }, { data: st }] = await Promise.all([
    supabase.from("reading_progress").select("story_id, chapter_number").order("updated_at", { ascending: false }).limit(1),
    supabase.rpc("my_streak"),
  ]);
  const streak = Number((st as { current_days: number }[] | null)?.[0]?.current_days ?? 0);
  const row = p?.[0];
  if (!row) return { last: null, streak, member, loggedIn: true };
  const sb = adminClient();
  const [{ data: story }, { data: toc }] = await Promise.all([
    sb.from("stories").select(STORY_COLS).eq("id", row.story_id).eq("status", "published").maybeSingle<Story>(),
    sb.rpc("chapter_index", { p_story_id: row.story_id }),
  ]);
  if (!story) return { last: null, streak, member, loggedIn: true };
  const [withW] = await attachWriters([story]);
  return { last: { story: withW, n: Number(row.chapter_number), total: (toc ?? []).length }, streak, member, loggedIn: true };
}
