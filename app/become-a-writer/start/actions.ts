"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession, adminClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/guard";
import { GENRES } from "@/lib/genres";
import { DISTRICTS } from "@/lib/districts";
import { isDemoUser } from "@/lib/demo-login";
import { getPick } from "@/lib/i18n/server";

const BACK = "/become-a-writer/start";
const str = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);

/**
 * Self sign-up as a writer (0014). Runs with the service role after these checks:
 * logged in, not a demo account, role is still "reader", own-work box ticked, fields valid.
 * Admins and existing writers are sent to the desk; nothing about another account can be changed here.
 */
export async function becomeWriter(fd: FormData) {
  const p = await getPick();
  const fail = (ml: string, en: string): never => redirect(`${BACK}?error=${encodeURIComponent(p(ml, en))}`);
  const { user, profile } = await getSession();
  if (!user || !profile) redirect(`/login?next=${encodeURIComponent(BACK)}`);
  if (isDemoUser(user)) fail("ഡെമോ അക്കൗണ്ടിൽ എഴുത്തുകാരനാകാൻ കഴിയില്ല. സ്വന്തം ഫോൺ നമ്പർ വഴി ലോഗിൻ ചെയ്യൂ.", "A demo account can't become a writer. Log in with your own phone number.");
  if (profile.role !== "reader") redirect("/write");

  const pen = str(fd, "pen_name", 60);
  const bio = str(fd, "bio", 300);
  const district = str(fd, "district", 40);
  const genres = fd.getAll("genres").map(String).filter((g) => GENRES.some((x) => x.value === g));
  if (pen.length < 2) fail("തൂലികാനാമം കുറഞ്ഞത് 2 അക്ഷരം വേണം.", "Your pen name needs at least 2 letters.");
  if (genres.length < 1 || genres.length > 3) fail("എന്ത് എഴുതുന്നു എന്ന് 1 മുതൽ 3 വരെ തിരഞ്ഞെടുക്കൂ.", "Pick 1 to 3 kinds of writing.");
  if (district && !DISTRICTS.some((d) => d.value === district)) fail("ജില്ല ലിസ്റ്റിൽ നിന്ന് തിരഞ്ഞെടുക്കൂ.", "Pick a district from the list.");
  if (fd.get("own_work") !== "1") fail("എഴുതുന്നത് നിങ്ങളുടെ സ്വന്തം രചനകളാണെന്ന് ടിക്ക് ചെയ്യൂ.", "Tick the box to confirm you'll post only your own writing.");

  const a = adminClient();
  // web address: from the pen name if it has English letters, else w-<short id>; add a short suffix if taken
  const base = slugify(pen).slice(0, 32) || `w-${user.id.slice(0, 6)}`;
  let slug = base;
  for (let i = 0; i < 5; i++) {
    const { data: taken } = await a.from("writers").select("id").eq("slug", slug).maybeSingle();
    if (!taken || taken.id === user.id) break;
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const { error } = await a.from("writers").upsert({
    id: user.id, pen_name: pen, slug, bio, district: district || null, genres,
    active: true, joined_via: "self", originals_ack_at: new Date().toISOString(),
  });
  if (error) fail("ഇപ്പോൾ ചേർക്കാൻ കഴിഞ്ഞില്ല. ഒന്നുകൂടി ശ്രമിക്കൂ.", "Couldn't sign you up just now. Please try again.");
  // only a reader is promoted; an admin row is never touched here
  await a.from("profiles").update({ role: "writer" }).eq("id", user.id).eq("role", "reader");
  revalidatePath("/writers");
  redirect("/write?welcome=1");
}
