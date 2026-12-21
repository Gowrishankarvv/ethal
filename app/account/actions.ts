"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, getSession } from "@/lib/supabase/server";
import { isDemoUser } from "@/lib/demo-login";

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
