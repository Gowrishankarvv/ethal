"use server";
import { revalidatePath } from "next/cache";
import { adminClient, getSession } from "@/lib/supabase/server";
import { isDemoUser, DEMO_READ_ONLY, DEMO_READ_ONLY_ML } from "@/lib/demo-login";
import { getPick } from "@/lib/i18n/server";

/** Follow / unfollow a writer as the signed-in reader. RLS allows only rows where follower_id = auth.uid(). */
export async function setFollow(writerId: string, follow: boolean): Promise<{ ok: boolean; error?: string; login?: boolean }> {
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, login: true };
  if (isDemoUser(user)) return { ok: false, error: (await getPick())(DEMO_READ_ONLY_ML, DEMO_READ_ONLY) };
  if (!/^[0-9a-f-]{36}$/i.test(writerId)) return { ok: false, error: "bad writer" };
  if (writerId === user.id) return { ok: false, error: (await getPick())("സ്വയം പിന്തുടരാനാകില്ല.", "You cannot follow yourself.") };
  const { error } = follow
    ? await supabase.from("follows").upsert({ follower_id: user.id, writer_id: writerId }, { onConflict: "follower_id,writer_id", ignoreDuplicates: true })
    : await supabase.from("follows").delete().eq("follower_id", user.id).eq("writer_id", writerId);
  if (error) return { ok: false, error: (await getPick())("സേവ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not save. Try again.") };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** 1-5 stars for a story (needs 0005_reader.sql and NEXT_PUBLIC_RATINGS=1). RLS: own row, confirmed account, not own story. */
export async function rateStory(storyId: number, stars: number): Promise<{ ok: boolean; error?: string; login?: boolean }> {
  if (process.env.NEXT_PUBLIC_RATINGS !== "1") return { ok: false, error: (await getPick())("റേറ്റിംഗ് ഇതുവരെ ഓണല്ല.", "Ratings are not switched on yet.") };
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, login: true };
  if (isDemoUser(user)) return { ok: false, error: (await getPick())(DEMO_READ_ONLY_ML, DEMO_READ_ONLY) };
  if (!Number.isInteger(storyId) || !Number.isInteger(stars) || stars < 1 || stars > 5) return { ok: false, error: "bad rating" };
  const { error } = await supabase.from("ratings").upsert({ user_id: user.id, story_id: storyId, stars, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: (await getPick())("റേറ്റിംഗ് സേവ് ചെയ്യാനായില്ല.", "Could not save your rating.") };
  return { ok: true };
}

/** Theme, colour + language choice on the account, so it follows the reader to a new phone. Best effort: the browser copy already works. */
export async function saveUiPrefs(patch: { accent?: string; lang?: string; theme?: string }): Promise<void> {
  const { supabase, user, profile, memberUntil } = await getSession();
  if (!supabase || !user || isDemoUser(user)) return;
  const accent = ["ithal", "mashi", "pacha", "plum", "kadal"].includes(patch.accent ?? "") ? patch.accent : undefined;
  const lang = patch.lang === "en" || patch.lang === "ml" ? patch.lang : undefined;
  // mint / blue night are members' themes: not stored for anyone else
  const theme = ["auto", "paper", "sepia", "night"].includes(patch.theme ?? "") || (memberUntil && ["mint", "bluenight"].includes(patch.theme ?? "")) ? patch.theme : undefined;
  if (!accent && !lang && !theme) return;
  const next = { ...(profile?.reader_prefs ?? {}), ...(accent ? { accent } : {}), ...(lang ? { lang } : {}), ...(theme ? { theme } : {}) };
  await supabase.from("profiles").update({ reader_prefs: next }).eq("id", user.id);
}

// ---------- end of a chapter (0016): reactions, comments, reports ----------
type Res = { ok: boolean; error?: string; login?: boolean };
const KINDS = ["love", "sad", "wow", "laugh"] as const;

/** Set, change or clear (kind null) my reaction on a chapter. */
export async function reactToChapter(chapterId: number, kind: (typeof KINDS)[number] | null): Promise<Res> {
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, login: true };
  if (isDemoUser(user)) return { ok: false, error: (await getPick())(DEMO_READ_ONLY_ML, DEMO_READ_ONLY) };
  if (!Number.isInteger(chapterId) || (kind !== null && !KINDS.includes(kind))) return { ok: false, error: "bad input" };
  const { error } = await supabase.rpc("set_reaction", { p_chapter: chapterId, p_kind: kind });
  return error ? { ok: false, error: (await getPick())("സേവ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not save. Try again.") } : { ok: true };
}

export type CommentRow = { id: number; body: string; created_at: string; name: string; mine: boolean; can_hide: boolean };

/** A page of visible comments, newest first (anyone may read). */
export async function loadComments(chapterId: number, before: number | null = null): Promise<CommentRow[]> {
  if (!Number.isInteger(chapterId)) return [];
  const { supabase } = await getSession();
  if (!supabase) return [];
  const { data } = await supabase.rpc("chapter_comments", { p_chapter: chapterId, p_limit: 20, p_before: before });
  return (data ?? []) as CommentRow[];
}

export async function addComment(chapterId: number, body: string): Promise<Res & { row?: CommentRow }> {
  const { supabase, user, profile } = await getSession();
  const tr = await getPick();
  if (!supabase || !user) return { ok: false, login: true };
  if (isDemoUser(user)) return { ok: false, error: tr(DEMO_READ_ONLY_ML, DEMO_READ_ONLY) };
  const text = String(body ?? "").trim().slice(0, 1000);
  if (!text || !Number.isInteger(chapterId)) return { ok: false, error: tr("എന്തെങ്കിലും എഴുതൂ.", "Write something first.") };
  const { data, error } = await supabase.rpc("add_comment", { p_chapter: chapterId, p_body: text });
  if (error) return { ok: false, error: error.message.includes("too many") ? tr("ഇന്നത്തേക്ക് ഇത്രയും മതി. നാളെ വീണ്ടും എഴുതാം.", "That's enough for today. Write again tomorrow.") : tr("അഭിപ്രായം സേവ് ആയില്ല.", "Could not post your comment.") };
  return { ok: true, row: { id: Number(data), body: text, created_at: new Date().toISOString(), name: profile?.display_name || "Reader", mine: true, can_hide: false } };
}

export async function removeComment(id: number): Promise<Res> {
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, login: true };
  if (!Number.isInteger(id)) return { ok: false };
  const { error } = await supabase.rpc("remove_comment", { p_id: id });
  return { ok: !error };
}

export async function reportComment(id: number): Promise<Res> {
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, login: true };
  if (isDemoUser(user) || !Number.isInteger(id)) return { ok: false };
  const { error } = await supabase.rpc("report_comment", { p_id: id, p_reason: "" });
  return { ok: !error };
}

/** My invite link code (null when logged out). */
export async function myInviteCode(): Promise<string | null> {
  const { supabase, user } = await getSession();
  if (!supabase || !user || isDemoUser(user)) return null;
  const { data } = await supabase.rpc("my_ref_code");
  return (data as string | null) ?? null;
}

/**
 * Turn on new-chapter notifications on this device: store the browser's push subscription for the signed-in reader
 * (service role, after these checks) and follow the writer, so their next chapter reaches this phone.
 */
export async function savePush(sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }, writerId?: string): Promise<{ ok: boolean; error?: string; login?: boolean }> {
  const { user } = await getSession();
  if (!user) return { ok: false, login: true };
  if (isDemoUser(user)) return { ok: false, error: (await getPick())(DEMO_READ_ONLY_ML, DEMO_READ_ONLY) };
  const endpoint = String(sub?.endpoint ?? ""), p256dh = String(sub?.keys?.p256dh ?? ""), auth = String(sub?.keys?.auth ?? "");
  if (!/^https:\/\/[^\s]{10,990}$/.test(endpoint) || !/^[A-Za-z0-9_-]{40,200}$/.test(p256dh) || !/^[A-Za-z0-9_-]{10,100}$/.test(auth)) return { ok: false, error: "bad subscription" };
  const { error } = await adminClient().from("push_subscriptions").upsert({ endpoint, user_id: user.id, p256dh, auth }, { onConflict: "endpoint" });
  if (error) return { ok: false, error: (await getPick())("ഇപ്പോൾ ഓൺ ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not turn it on. Try again.") };
  if (writerId && writerId !== user.id) await setFollow(writerId, true);
  return { ok: true };
}
