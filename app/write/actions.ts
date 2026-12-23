"use server";
import { after } from "next/server";
import { notifyNewChapter } from "@/lib/push";
import { thumbOf } from "@/lib/cover-thumb";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { requireRole, slugify } from "@/lib/guard";
import { isDemoUser, DEMO_READ_ONLY, DEMO_READ_ONLY_ML } from "@/lib/demo-login";
import { getPick } from "@/lib/i18n/server";
import { GENRES } from "@/lib/genres";
import { DISTRICTS } from "@/lib/districts";
import { parseAvatar } from "@/lib/avatar";

/** Demo sessions may look at the desk but never change anything readers see. */
async function writer(back: string) {
  const s = await requireRole(["writer", "admin"]);
  if (isDemoUser(s.user)) redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent((await getPick())(DEMO_READ_ONLY_ML, DEMO_READ_ONLY))}`);
  return s;
}

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

export async function saveProfile(fd: FormData) {
  const { supabase, user } = await writer("/write");
  await supabase.from("writers").update({
    pen_name: str(fd, "pen_name", 60) || "Writer",
    bio: str(fd, "bio", 300),
    instagram: str(fd, "instagram", 40).replace(/^@/, "").replace(/[^A-Za-z0-9._]/g, "") || null,
    youtube: str(fd, "youtube", 60).replace(/^@/, "").replace(/[^A-Za-z0-9._-]/g, "") || null,
    payout_upi: str(fd, "payout_upi", 80) || null,
    genres: fd.getAll("genres").map(String).filter((g) => GENRES.some((x) => x.value === g)).slice(0, 3),
    district: DISTRICTS.some((d) => d.value === str(fd, "district", 40)) ? str(fd, "district", 40) : null,
    writing_since: (() => { const y = Number(str(fd, "writing_since", 4)); return Number.isInteger(y) && y >= 1950 && y <= new Date().getFullYear() ? y : null; })(),
  }).eq("id", user.id);
  revalidatePath("/write");
}

export async function createStory(fd: FormData) {
  const { supabase, user } = await writer("/write");
  const title = str(fd, "title", 120);
  if (!title) return;
  const slug = slugify(str(fd, "slug", 80)) || `story-${Date.now().toString(36)}`;
  const { data, error } = await supabase.from("stories").insert({ writer_id: user.id, title, slug }).select("id").single();
  if (error) redirect(`/write?error=${encodeURIComponent(error.message.includes("duplicate") ? (await getPick())("ആ വെബ് വിലാസം മറ്റൊരാൾ എടുത്തു. വേറൊന്ന് നോക്കൂ.", "That web address is taken. Try another.") : error.message)}`);
  redirect(`/write/${data!.id}`);
}

export async function saveStory(fd: FormData) {
  const id = Number(fd.get("id"));
  const { supabase } = await writer(`/write/${id}`);
  const slug = slugify(str(fd, "slug", 80));
  const { error } = await supabase.from("stories").update({
    title: str(fd, "title", 120), summary: str(fd, "summary", 1000), genre: str(fd, "genre", 40) || "Story",
    ...(slug ? { slug } : {}),
    status: fd.get("published") ? "published" : "draft", updated_at: new Date().toISOString(),
  }).eq("id", id);
  if (!error && fd.get("has_completed")) {
    // finished (0017): keep the first date it was marked, clear it when unticked
    const { data: cur } = await supabase.from("stories").select("completed_at").eq("id", id).maybeSingle();
    const want = !!fd.get("completed");
    if (want !== !!cur?.completed_at) await supabase.from("stories").update({ completed_at: want ? new Date().toISOString() : null }).eq("id", id);
  }
  if (error) redirect(`/write/${id}?error=${encodeURIComponent(error.message.includes("duplicate") ? (await getPick())("ആ വെബ് വിലാസം മറ്റൊരാൾ എടുത്തു.", "That web address is taken.") : error.message)}`);
  revalidatePath(`/write/${id}`);
  updateTag("home"); // shelves, trending and the story page show the new title / status at once
  redirect(`/write/${id}?saved=1`);
}

export async function saveChapter(fd: FormData) {
  const storyId = Number(fd.get("story_id"));
  const cid = String(fd.get("cid"));
  const { supabase } = await writer(`/write/${storyId}/${cid}`);
  const published = !!fd.get("published");
  const isPremium = !!fd.get("is_premium");
  // Early access ("members first"): a free, published chapter stays members-only for 3 or 7 days from now.
  // The database allows it only for writers with early access (0006 guard) and at most 30 days.
  const early = String(fd.get("early") ?? "keep");
  const membersUntil = isPremium || early === "off" ? null
    : published && (early === "3" || early === "7") ? new Date(Date.now() + Number(early) * 86_400_000).toISOString()
    : undefined;
  const row = {
    story_id: storyId, number: Math.max(1, Number(fd.get("number")) || 1), title: str(fd, "title", 120) || "Untitled",
    body: String(fd.get("body") ?? "").slice(0, 200_000), is_premium: isPremium,
    status: published ? "published" : "draft", updated_at: new Date().toISOString(),
    ...(membersUntil !== undefined ? { members_until: membersUntil } : {}),
  };
  const res = cid === "new"
    ? await supabase.from("chapters").insert({ ...row, published_at: published ? new Date().toISOString() : null }).select("id").single()
    : await supabase.from("chapters").update(row).eq("id", Number(cid)).select("id, published_at").single();
  if (res.error) {
    const m = res.error.message;
    const p = await getPick();
    const msg = m.includes("duplicate") ? p("ആ നമ്പറിൽ മറ്റൊരു ഭാഗം ഉണ്ട്.", "Another chapter already has that number.")
      : m.includes("early access is not on") ? p("നിങ്ങളുടെ അക്കൗണ്ടിൽ 'അംഗങ്ങൾക്ക് ആദ്യം' ഇതുവരെ ഓണല്ല. ഇതൾ ടീമിനോട് ചോദിക്കൂ.", "Early access is not on for your account yet. Ask the Ethaal team.")
      : m.includes("at most 30 days") ? p("'അംഗങ്ങൾക്ക് ആദ്യം' പരമാവധി 30 ദിവസം.", "Early access can last at most 30 days.") : m;
    redirect(`/write/${storyId}/${cid}?error=${encodeURIComponent(msg)}`);
  }
  const saved = res.data as { id: number; published_at?: string | null };
  if (published && cid !== "new" && !saved.published_at) await supabase.from("chapters").update({ published_at: new Date().toISOString() }).eq("id", saved.id);
  // first time this chapter goes out: tell the writer's followers (after the response, never slows the save)
  if (published && (cid === "new" || !saved.published_at)) after(() => notifyNewChapter(saved.id).then(() => undefined, () => undefined));
  revalidatePath(`/write/${storyId}`);
  updateTag("home"); // "new chapter" on home and in shelves
  redirect(`/write/${storyId}?saved=1`);
}

export async function deleteChapter(fd: FormData) {
  const storyId = Number(fd.get("story_id"));
  const { supabase } = await writer(`/write/${storyId}`);
  await supabase.from("chapters").delete().eq("id", Number(fd.get("cid")));
  revalidatePath(`/write/${storyId}`);
  updateTag("home");
  redirect(`/write/${storyId}`);
}

// ---------- covers (0009): the browser uploads to covers/<writer id>/, the server only links the file ----------
const coverBase = (writerId: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/covers/${writerId}/`;
const COVER_FILE = /^[A-Za-z0-9._-]+\.(webp|png|jpe?g)$/;

/** Remove the old cover file if it was one of ours (best effort: a leftover file is harmless). */
async function dropOldCover(supabase: Awaited<ReturnType<typeof writer>>["supabase"], writerId: string, oldUrl: string | null) {
  const base = coverBase(writerId);
  if (!oldUrl?.startsWith(base)) return;
  const file = `${writerId}/${oldUrl.slice(base.length)}`;
  await supabase.storage.from("covers").remove([file, ...(thumbOf(file) ? [thumbOf(file)!] : [])]);
}

/** Link an uploaded cover to a story. Returns an error message, or null when saved. */
export async function setCover(storyId: number, url: string): Promise<string | null> {
  const s = await requireRole(["writer", "admin"]);
  if (isDemoUser(s.user)) return DEMO_READ_ONLY;
  const { data: story } = await s.supabase.from("stories").select("id, writer_id, cover_url").eq("id", storyId).maybeSingle();
  if (!story) return (await getPick())("കഥ കണ്ടില്ല.", "Story not found.");
  const base = coverBase(story.writer_id);
  if (!url.startsWith(base) || !COVER_FILE.test(url.slice(base.length))) return (await getPick())("ഈ കവർ ഫയൽ നിങ്ങളുടെ ഫോൾഡറിൽ ഇല്ല.", "That cover file is not in your covers folder.");
  const { error } = await s.supabase.from("stories").update({ cover_url: url, updated_at: new Date().toISOString() }).eq("id", storyId);
  if (error) return error.message;
  if (story.cover_url !== url) await dropOldCover(s.supabase, story.writer_id, story.cover_url);
  revalidatePath(`/write/${storyId}`); revalidatePath("/", "layout"); updateTag("home");
  return null;
}

export async function removeCover(fd: FormData) {
  const storyId = Number(fd.get("id"));
  const { supabase } = await writer(`/write/${storyId}`);
  const { data: story } = await supabase.from("stories").select("writer_id, cover_url").eq("id", storyId).maybeSingle();
  if (!story) return;
  await supabase.from("stories").update({ cover_url: null, updated_at: new Date().toISOString() }).eq("id", storyId);
  await dropOldCover(supabase, story.writer_id, story.cover_url);
  revalidatePath(`/write/${storyId}`); revalidatePath("/", "layout"); updateTag("home");
  redirect(`/write/${storyId}?saved=cover`);
}

// ---------- profile picture (0012): the browser uploads to avatars/<writer id>/, the server only links the file ----------
const avatarBase = (writerId: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${writerId}/`;
const AVATAR_FILE = /^[A-Za-z0-9._-]+\.(webp|png|jpe?g)$/;

/** Link an uploaded picture (or null to remove it). Deletes the old file. Returns an error message, or null when saved. */
export async function setAvatar(url: string | null): Promise<string | null> {
  const s = await requireRole(["writer", "admin"]);
  const tr = await getPick();
  if (isDemoUser(s.user)) return tr(DEMO_READ_ONLY_ML, DEMO_READ_ONLY);
  const base = avatarBase(s.user.id);
  if (url !== null && (!url.startsWith(base) || !AVATAR_FILE.test(url.slice(base.length))))
    return tr("ഈ ചിത്രം നിങ്ങളുടെ ഫോൾഡറിൽ ഇല്ല.", "That picture is not in your folder.");
  const { data: me } = await s.supabase.from("writers").select("avatar_url, slug").eq("id", s.user.id).maybeSingle();
  if (!me) return tr("എഴുത്തുകാരുടെ പ്രൊഫൈൽ കണ്ടില്ല.", "Writer profile not found.");
  const { error } = await s.supabase.from("writers").update({ avatar_url: url }).eq("id", s.user.id);
  if (error) return tr("ചിത്രം സേവ് ആയില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not save the picture. Try again.");
  const old = me.avatar_url as string | null;
  if (old && old !== url && old.startsWith(base)) await s.supabase.storage.from("avatars").remove([`${s.user.id}/${old.slice(base.length)}`]);
  revalidatePath("/write");
  revalidatePath(`/w/${me.slug}`);
  revalidatePath("/writers");
  updateTag("home");
  return null;
}

// ---------- built avatar (0015): a small validated JSON; saving it replaces any photo ----------
export async function saveAvatarCfg(raw: string): Promise<string | null> {
  const s = await requireRole(["writer", "admin"]);
  const tr = await getPick();
  if (isDemoUser(s.user)) return tr(DEMO_READ_ONLY_ML, DEMO_READ_ONLY);
  const cfg = parseAvatar(raw);
  if (!cfg) return tr("അവതാർ സേവ് ആയില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not save the avatar. Try again.");
  const { data: me } = await s.supabase.from("writers").select("avatar_url, slug").eq("id", s.user.id).maybeSingle();
  if (!me) return tr("എഴുത്തുകാരുടെ പ്രൊഫൈൽ കണ്ടില്ല.", "Writer profile not found.");
  const { error } = await s.supabase.from("writers").update({ avatar_cfg: cfg, avatar_url: null }).eq("id", s.user.id);
  if (error) return tr("അവതാർ സേവ് ആയില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not save the avatar. Try again.");
  const base = avatarBase(s.user.id);
  const old = me.avatar_url as string | null;
  if (old && old.startsWith(base)) await s.supabase.storage.from("avatars").remove([`${s.user.id}/${old.slice(base.length)}`]);
  revalidatePath("/write");
  revalidatePath(`/w/${me.slug}`);
  revalidatePath("/writers");
  updateTag("home");
  return null;
}
