"use server";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { requireRole, slugify } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";

export async function addWriter(fd: FormData) {
  await requireRole(["admin"]);
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const pen = String(fd.get("pen_name") || "").trim().slice(0, 60);
  const slug = slugify(String(fd.get("slug") || pen));
  const a = adminClient();
  // find the account: the writer must have logged in once
  let uid: string | null = null;
  for (let page = 1; page <= 20 && !uid; page++) {
    const { data } = await a.auth.admin.listUsers({ page, perPage: 200 });
    uid = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }
  if (!uid) redirect(`/admin/writers?error=${encodeURIComponent("No account with that email. Ask the writer to log in once first.")}`);
  if (!slug) redirect(`/admin/writers?error=${encodeURIComponent("Give a web address in English letters.")}`);
  await a.from("profiles").update({ role: "writer" }).eq("id", uid).neq("role", "admin");
  const { error } = await a.from("writers").upsert({ id: uid, pen_name: pen || "Writer", slug, active: true });
  if (error) redirect(`/admin/writers?error=${encodeURIComponent(error.message.includes("duplicate") ? "That web address is taken." : error.message)}`);
  revalidatePath("/admin/writers");
  redirect("/admin/writers?ok=writer");
}

export async function setWriterActive(fd: FormData) {
  await requireRole(["admin"]);
  await adminClient().from("writers").update({ active: fd.get("active") === "1" }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/writers");
}

export async function saveSettings(fd: FormData) {
  await requireRole(["admin"]);
  const a = adminClient();
  const price = Math.max(1, Math.round(Number(fd.get("price")) || 49));
  const days = Math.max(1, Math.round(Number(fd.get("days")) || 30));
  const pct = Math.min(100, Math.max(0, Math.round(Number(fd.get("platform")) || 0)));
  const whole = (k: string, d: number, max: number) => { const n = Math.round(Number(fd.get(k))); return Number.isFinite(n) && fd.get(k) !== "" ? Math.min(max, Math.max(0, n)) : d; };
  await a.from("settings").upsert([
    { key: "monetize_min_followers", value: String(whole("minFollowers", 100, 1_000_000)) },
    { key: "monetize_min_chapters", value: String(whole("minChapters", 5, 10_000)) },
    { key: "monetize_min_days", value: String(whole("minDays", 30, 3650)) },
    { key: "pf_early_access", value: fd.get("earlyAccess") ? "1" : "0" },
    { key: "pf_member_themes", value: fd.get("memberThemes") ? "1" : "0" },
    { key: "membership_price_inr", value: String(price) },
    { key: "membership_days", value: String(days) },
    { key: "platform_percent", value: String(pct) },
  ]);
  revalidatePath("/admin/settings");
  revalidatePath("/write");
  revalidatePath("/", "layout");
  redirect("/admin/settings?ok=settings");
}

export async function markPaid(fd: FormData) {
  await requireRole(["admin"]);
  const writer_id = String(fd.get("writer_id")), month = String(fd.get("month"));
  const amount_paise = Math.round(Number(fd.get("amount")) * 100);
  if (!/^\d{4}-\d{2}$/.test(month) || !(amount_paise > 0)) return;
  await adminClient().from("payouts").upsert({ writer_id, month, amount_paise, reference: String(fd.get("reference") || "").slice(0, 120) || null, paid_at: new Date().toISOString() }, { onConflict: "writer_id,month" });
  revalidatePath("/admin");
}

/** Content moderation from /admin/content: publish/unpublish and feature/unfeature a story. */
export async function setStoryFlag(fd: FormData) {
  await requireRole(["admin"]);
  const id = Number(fd.get("id"));
  const what = String(fd.get("what"));
  if (!Number.isInteger(id)) return;
  const patch =
    what === "unpublish" ? { status: "draft" } :
    what === "publish" ? { status: "published" } :
    what === "feature" ? { featured_at: new Date().toISOString() } :
    what === "unfeature" ? { featured_at: null } : null;
  if (!patch) return;
  await adminClient().from("stories").update(patch).eq("id", id);
  revalidatePath("/admin/content");
  updateTag("home"); // featured / trending on home change at once
  revalidatePath("/");
}

/** Early access ("members first") for one writer. Admin only; monetized writers have it anyway (0006). */
export async function setWriterEarlyAccess(fd: FormData) {
  await requireRole(["admin"]);
  const id = String(fd.get("id"));
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  await adminClient().from("writers").update({ early_access_enabled: fd.get("on") === "1" }).eq("id", id);
  revalidatePath("/admin/writers");
}
