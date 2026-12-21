import "server-only";
import { supabaseReady, WRITER_COLS } from "./config";
import { DEMO_CHAPTERS, DEMO_STORIES, DEMO_WRITERS } from "./demo";
import { adminClient, getSession } from "./supabase/server";
import type { ChapterIndex, Story, Writer } from "./types";

const STORY_COLS = "id, slug, writer_id, title, summary, genre, cover_url, status";

export async function listStories(): Promise<{ stories: Story[]; writers: Writer[] }> {
  if (!supabaseReady()) return { stories: DEMO_STORIES, writers: DEMO_WRITERS };
  const sb = adminClient();
  const [{ data: stories }, { data: writers }] = await Promise.all([
    sb.from("stories").select(STORY_COLS).eq("status", "published").order("updated_at", { ascending: false }).limit(60),
    sb.from("writers").select(WRITER_COLS).eq("active", true).order("created_at"),
  ]);
  return { stories: (stories ?? []) as Story[], writers: (writers ?? []) as Writer[] };
}

export async function getWriter(slug: string) {
  if (!supabaseReady()) {
    const writer = DEMO_WRITERS.find((w) => w.slug === slug) ?? null;
    return { writer, stories: DEMO_STORIES.filter((s) => s.writer_id === writer?.id) };
  }
  const sb = adminClient();
  const { data: writer } = await sb.from("writers").select(WRITER_COLS).eq("slug", slug).eq("active", true).maybeSingle<Writer>();
  if (!writer) return { writer: null, stories: [] };
  const { data: stories } = await sb.from("stories").select(STORY_COLS).eq("writer_id", writer.id).eq("status", "published").order("created_at");
  return { writer, stories: (stories ?? []) as Story[] };
}

export async function getStory(slug: string) {
  if (!supabaseReady()) {
    const story = DEMO_STORIES.find((s) => s.slug === slug) ?? null;
    if (!story) return null;
    return {
      story,
      writer: DEMO_WRITERS.find((w) => w.id === story.writer_id)!,
      chapters: DEMO_CHAPTERS.filter((c) => c.story_id === story.id).map(({ body: _b, ...c }) => c),
    };
  }
  const sb = adminClient();
  const { data: story } = await sb.from("stories").select(STORY_COLS).eq("slug", slug).eq("status", "published").maybeSingle<Story>();
  if (!story) return null;
  const [{ data: writer }, { data: chapters }] = await Promise.all([
    sb.from("writers").select(WRITER_COLS).eq("id", story.writer_id).single<Writer>(),
    tableOfContents(sb, story.id),
  ]);
  return { story, writer: writer!, chapters: (chapters ?? []) as ChapterIndex[] };
}

/**
 * A story's published chapters without their text: public.chapter_index(p_story_id), a function since 0008.
 * TEMPORARY fallback to the old view of the same name until 0008 has been run; remove after that.
 */
async function tableOfContents(sb: ReturnType<typeof adminClient>, storyId: number) {
  const r = await sb.rpc("chapter_index", { p_story_id: storyId });
  if (!r.error) return { data: r.data as ChapterIndex[] };
  const v = await sb.from("chapter_index").select("id, story_id, number, title, is_premium, published_at, members_until").eq("story_id", storyId).order("number");
  return { data: (v.data ?? []) as ChapterIndex[] };
}

/**
 * The chapter text, read with the reader's own session so the database's own rule decides
 * whether a premium chapter is visible. A member's premium read is counted for the writer's share.
 */
export async function getChapter(storySlug: string, n: number) {
  const s = await getStory(storySlug);
  if (!s) return null;
  const meta = s.chapters.find((c) => c.number === n);
  if (!meta) return null;

  if (!supabaseReady()) {
    const c = DEMO_CHAPTERS.find((x) => x.id === meta.id)!;
    return { ...s, chapter: meta, body: c.is_premium ? null : c.body, locked: c.is_premium, loggedIn: false, member: false };
  }

  const session = await getSession();
  const sb = session.supabase!;
  const { data } = await sb.from("chapters").select("body").eq("id", meta.id).maybeSingle();
  const locked = !data;
  // members' reads of premium chapters, and of free chapters during early access, count for the writer's share
  if (!locked && (meta.is_premium || earlyNow(meta)) && session.user && session.memberUntil && session.user.id !== s.story.writer_id) {
    await adminClient().rpc("record_read", { p_user: session.user.id, p_chapter: meta.id });
  }
  return { ...s, chapter: meta, body: data?.body ?? null, locked, loggedIn: !!session.user, member: !!session.memberUntil };
}

/** True while a free chapter is still members-only (early access, 0006). */
export const earlyNow = (c: { is_premium: boolean; members_until?: string | null }) =>
  !c.is_premium && !!c.members_until && new Date(c.members_until) > new Date();
