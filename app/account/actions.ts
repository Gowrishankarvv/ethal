"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, getSession } from "@/lib/supabase/server";
import { isDemoUser } from "@/lib/demo-login";
import { cleanEmail, isEmail } from "@/lib/email";

export async function signOut() {
  const sb = await createClient();
  await sb.auth.signOut();
  redirect("/");
}
export async function saveName(fd: FormData) {
  const { supabase, user } = await getSession();
  if (!supabase || !user) redirect("/login");
  if (isDemoUser(user)) redirect("/account?error=demo");
  const name = String(fd.get("name") || "").trim().slice(0, 60);
  if (name) await supabase.from("profiles").update({ display_name: name }).eq("id", user.id);
  revalidatePath("/account");
}

/** Contact email (0013 profiles.contact_email): receipts and notices, never a login. Empty clears it. */
export async function saveContactEmail(fd: FormData) {
  const { supabase, user } = await getSession();
  if (!supabase || !user) redirect("/login?next=/account");
  if (isDemoUser(user)) redirect("/account?error=demo");
  const raw = String(fd.get("email") ?? "");
  if (raw.trim() && !isEmail(raw)) redirect("/account?error=email");
  const { error } = await supabase.from("profiles").update({ contact_email: raw.trim() ? cleanEmail(raw) : null }).eq("id", user.id);
  if (error) redirect("/account?error=email-save");
  revalidatePath("/account");
  redirect("/account?saved=email");
}
