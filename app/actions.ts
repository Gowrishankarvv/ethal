"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/supabase/server";

/** Follow / unfollow a writer as the signed-in reader. RLS allows only rows where follower_id = auth.uid(). */
export async function setFollow(writerId: string, follow: boolean): Promise<{ ok: boolean; error?: string; login?: boolean }> {
  const { supabase, user } = await getSession();
  if (!supabase || !user) return { ok: false, login: true };
  if (!/^[0-9a-f-]{36}$/i.test(writerId)) return { ok: false, error: "bad writer" };
  if (writerId === user.id) return { ok: false, error: "You cannot follow yourself." };
  const { error } = follow
    ? await supabase.from("follows").upsert({ follower_id: user.id, writer_id: writerId }, { onConflict: "follower_id,writer_id", ignoreDuplicates: true })
    : await supabase.from("follows").delete().eq("follower_id", user.id).eq("writer_id", writerId);
  if (error) return { ok: false, error: "Could not save. Try again." };
  revalidatePath("/", "layout");
  return { ok: true };
}
