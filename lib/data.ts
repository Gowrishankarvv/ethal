import "server-only";
import { WRITER_COLS } from "./config";
import { adminClient, getSession } from "./supabase/server";
import type { ChapterIndex, Story, Writer } from "./types";

const STORY_COLS = "id, slug, writer_id, title, summary, genre, cover_url, status";

export async function getWriter(slug: string) {
  const sb = adminClient();
  const { data: writer } = await sb.from("writers").select(`${WRITER_COLS}, district, genres, youtube, writing_since`).eq("slug", slug).eq("active", true).maybeSingle<Writer>();
  if (!writer) return { writer: null, stories: [] };
  const { data: stories } = await sb.from("stories").select(STORY_COLS).eq("writer_id", writer.id).eq("status", "published").order("created_at");
  return { writer, stories: (stories ?? []) as Story[] };
}

export async function getStory(slug: string) {
  const sb = adminClient();
  const { data: story } = await sb.from("stories").select(STORY_COLS).eq("slug", slug).eq("status", "published").maybeSingle<Story>();
  if (!story) return null;
  const [{ data: writer }, { data: chapters }] = await Promise.all([
    sb.from("writers").select(WRITER_COLS).eq("id", story.writer_id).single<Writer>(),
    tableOfContents(sb, story.id),
  ]);
  // finished? (0017) separate and best effort, so the page works before 0017 is run
  const { data: fin, error: finErr } = await sb.from("stories").select("completed_at").eq("id", story.id).maybeSingle();
  const completed = !finErr && !!(fin as { completed_at?: string | null } | null)?.completed_at;
  return { story, writer: writer!, chapters: (chapters ?? []) as ChapterIndex[], completed };
}

/** A story's published chapters without their text: public.chapter_index(p_story_id), a function since 0008. */
async function tableOfContents(sb: ReturnType<typeof adminClient>, storyId: number) {
  const { data } = await sb.rpc("chapter_index", { p_story_id: storyId });
  return { data: (data ?? []) as ChapterIndex[] };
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

  const session = await getSession();
  const sb = session.supabase!;
  const { data } = await sb.from("chapters").select("body").eq("id", meta.id).maybeSingle();
  const locked = !data;
  // members' reads of premium chapters, and of free chapters during early access, count for the writer's share
  if (!locked && session.user) {
    const uid = session.user.id;
    await Promise.all([
      // money: members' reads of premium / early-access chapters (month_report)
      (meta.is_premium || earlyNow(meta)) && session.memberUntil && uid !== s.story.writer_id
        ? adminClient().rpc("record_read", { p_user: uid, p_chapter: meta.id }) : null,
      // trending, Top 10, streak only (0011; skips demo accounts and the writer's own story)
      adminClient().rpc("record_daily_read", { p_user: uid, p_chapter: meta.id }),
      // "continue reading" on every device (0011; the reader's own session)
      sb.rpc("save_progress", { p_chapter: meta.id }),
    ]);
  }
  return { ...s, chapter: meta, body: data?.body ?? null, locked, loggedIn: !!session.user, member: !!session.memberUntil };
}

/** True while a free chapter is still members-only (early access, 0006). */
export const earlyNow = (c: { is_premium: boolean; members_until?: string | null }) =>
  !c.is_premium && !!c.members_until && new Date(c.members_until) > new Date();
