"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/supabase/server";
import { isDemoUser, DEMO_READ_ONLY } from "@/lib/demo-login";

/** Follow / unfollow a writer as the signed-in reader. RLS allows only rows where follower_id = auth.uid(). */
export async function setFollow(writerId: string, follow: boolean): Promise<{ ok: boolean; error?: string; login?: boolean }> {
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, login: true };
  if (isDemoUser(user)) return { ok: false, error: DEMO_READ_ONLY };
  if (!/^[0-9a-f-]{36}$/i.test(writerId)) return { ok: false, error: "bad writer" };
  if (writerId === user.id) return { ok: false, error: "You cannot follow yourself." };
  const { error } = follow
    ? await supabase.from("follows").upsert({ follower_id: user.id, writer_id: writerId }, { onConflict: "follower_id,writer_id", ignoreDuplicates: true })
    : await supabase.from("follows").delete().eq("follower_id", user.id).eq("writer_id", writerId);
  if (error) return { ok: false, error: "Could not save. Try again." };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** 1-5 stars for a story (needs 0005_reader.sql and NEXT_PUBLIC_RATINGS=1). RLS: own row, confirmed account, not own story. */
export async function rateStory(storyId: number, stars: number): Promise<{ ok: boolean; error?: string; login?: boolean }> {
  if (process.env.NEXT_PUBLIC_RATINGS !== "1") return { ok: false, error: "Ratings are not switched on yet." };
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, login: true };
  if (isDemoUser(user)) return { ok: false, error: DEMO_READ_ONLY };
  if (!Number.isInteger(storyId) || !Number.isInteger(stars) || stars < 1 || stars > 5) return { ok: false, error: "bad rating" };
  const { error } = await supabase.from("ratings").upsert({ user_id: user.id, story_id: storyId, stars, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: "Could not save your rating." };
  return { ok: true };
}
