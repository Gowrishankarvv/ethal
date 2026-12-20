"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole, slugify } from "@/lib/guard";

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

export async function saveProfile(fd: FormData) {
  const { supabase, user } = await requireRole(["writer", "admin"]);
  await supabase.from("writers").update({
    pen_name: str(fd, "pen_name", 60) || "Writer",
    bio: str(fd, "bio", 600),
    instagram: str(fd, "instagram", 40).replace(/^@/, "") || null,
    payout_upi: str(fd, "payout_upi", 80) || null,
  }).eq("id", user.id);
  revalidatePath("/write");
}

export async function createStory(fd: FormData) {
  const { supabase, user } = await requireRole(["writer", "admin"]);
  const title = str(fd, "title", 120);
  if (!title) return;
  const slug = slugify(str(fd, "slug", 80)) || `story-${Date.now().toString(36)}`;
  const { data, error } = await supabase.from("stories").insert({ writer_id: user.id, title, slug }).select("id").single();
  if (error) redirect(`/write?error=${encodeURIComponent(error.message.includes("duplicate") ? "That web address is taken. Try another." : error.message)}`);
  redirect(`/write/${data!.id}`);
}

export async function saveStory(fd: FormData) {
  const { supabase } = await requireRole(["writer", "admin"]);
  const id = Number(fd.get("id"));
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
  const { supabase } = await requireRole(["writer", "admin"]);
  const storyId = Number(fd.get("story_id"));
  const cid = String(fd.get("cid"));
  const published = !!fd.get("published");
  const row = {
    story_id: storyId, number: Math.max(1, Number(fd.get("number")) || 1), title: str(fd, "title", 120) || "Untitled",
    body: String(fd.get("body") ?? "").slice(0, 200_000), is_premium: !!fd.get("is_premium"),
    status: published ? "published" : "draft", updated_at: new Date().toISOString(),
  };
  const res = cid === "new"
    ? await supabase.from("chapters").insert({ ...row, published_at: published ? new Date().toISOString() : null }).select("id").single()
    : await supabase.from("chapters").update(row).eq("id", Number(cid)).select("id, published_at").single();
  if (res.error) redirect(`/write/${storyId}/${cid}?error=${encodeURIComponent(res.error.message.includes("duplicate") ? "Another chapter already has that number." : res.error.message)}`);
  const saved = res.data as { id: number; published_at?: string | null };
  if (published && cid !== "new" && !saved.published_at) await supabase.from("chapters").update({ published_at: new Date().toISOString() }).eq("id", saved.id);
  revalidatePath(`/write/${storyId}`);
  redirect(`/write/${storyId}?saved=1`);
}

export async function deleteChapter(fd: FormData) {
  const { supabase } = await requireRole(["writer", "admin"]);
  const storyId = Number(fd.get("story_id"));
  await supabase.from("chapters").delete().eq("id", Number(fd.get("cid")));
  redirect(`/write/${storyId}`);
}
