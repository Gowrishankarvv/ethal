"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole, slugify } from "@/lib/guard";
import { isDemoUser, DEMO_READ_ONLY } from "@/lib/demo-login";

/** Demo sessions may look at the desk but never change anything readers see. */
async function writer(back: string) {
  const s = await requireRole(["writer", "admin"]);
  if (isDemoUser(s.user)) redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent(DEMO_READ_ONLY)}`);
  return s;
}

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

export async function saveProfile(fd: FormData) {
  const { supabase, user } = await writer("/write");
  await supabase.from("writers").update({
    pen_name: str(fd, "pen_name", 60) || "Writer",
    bio: str(fd, "bio", 600),
    instagram: str(fd, "instagram", 40).replace(/^@/, "") || null,
    payout_upi: str(fd, "payout_upi", 80) || null,
  }).eq("id", user.id);
  revalidatePath("/write");
}

export async function createStory(fd: FormData) {
  const { supabase, user } = await writer("/write");
  const title = str(fd, "title", 120);
  if (!title) return;
  const slug = slugify(str(fd, "slug", 80)) || `story-${Date.now().toString(36)}`;
  const { data, error } = await supabase.from("stories").insert({ writer_id: user.id, title, slug }).select("id").single();
  if (error) redirect(`/write?error=${encodeURIComponent(error.message.includes("duplicate") ? "That web address is taken. Try another." : error.message)}`);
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
  if (error) redirect(`/write/${id}?error=${encodeURIComponent(error.message.includes("duplicate") ? "That web address is taken." : error.message)}`);
  revalidatePath(`/write/${id}`);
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
    const msg = m.includes("duplicate") ? "Another chapter already has that number."
      : m.includes("early access is not on") ? "Early access is not on for your account yet. Ask the Ithal team."
      : m.includes("at most 30 days") ? "Early access can last at most 30 days." : m;
    redirect(`/write/${storyId}/${cid}?error=${encodeURIComponent(msg)}`);
  }
  const saved = res.data as { id: number; published_at?: string | null };
  if (published && cid !== "new" && !saved.published_at) await supabase.from("chapters").update({ published_at: new Date().toISOString() }).eq("id", saved.id);
  revalidatePath(`/write/${storyId}`);
  redirect(`/write/${storyId}?saved=1`);
}

export async function deleteChapter(fd: FormData) {
  const storyId = Number(fd.get("story_id"));
  const { supabase } = await writer(`/write/${storyId}`);
  await supabase.from("chapters").delete().eq("id", Number(fd.get("cid")));
  redirect(`/write/${storyId}`);
}
