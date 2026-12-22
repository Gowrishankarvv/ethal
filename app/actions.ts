"use server";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/supabase/server";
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
