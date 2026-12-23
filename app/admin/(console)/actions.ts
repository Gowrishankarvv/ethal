"use server";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { requireRole, slugify } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { maskPhone, toE164 } from "@/lib/phone";
import { DEMO_DOMAIN } from "@/lib/demo-login";

export async function addWriter(fd: FormData) {
  await requireRole(["admin"]);
  // phone (+91, how readers log in now) or the email of an older account; never echoed back in a URL or a log
  const who = String(fd.get("who") ?? fd.get("email") ?? "").trim().toLowerCase();
  const email = who.includes("@") ? who : null;
  const phone = email ? null : toE164(who)?.slice(1) ?? null; // Supabase keeps phones without the "+"
  if (!email && !phone) redirect(`/admin/writers?error=${encodeURIComponent("Give the writer's 10-digit mobile number (or the email of an older account).")}`);
  const pen = String(fd.get("pen_name") || "").trim().slice(0, 60);
  const slug = slugify(String(fd.get("slug") || pen));
  const a = adminClient();
  // find the account: the writer must have logged in once
  let uid: string | null = null;
  for (let page = 1; page <= 20 && !uid; page++) {
    const { data } = await a.auth.admin.listUsers({ page, perPage: 200 });
    uid = data.users.find((u) => (email ? u.email?.toLowerCase() === email : u.phone === phone))?.id ?? null;
    if (data.users.length < 200) break;
  }
  if (!uid) redirect(`/admin/writers?error=${encodeURIComponent("No account with that number or email. Ask the writer to log in once first.")}`);
  if (!slug) redirect(`/admin/writers?error=${encodeURIComponent("Give a web address in English letters.")}`);
  await a.from("profiles").update({ role: "writer" }).eq("id", uid).neq("role", "admin");
  const { error } = await a.from("writers").upsert({ id: uid, pen_name: pen || "Writer", slug, active: true });
  if (error) redirect(`/admin/writers?error=${encodeURIComponent(error.message.includes("duplicate") ? "That web address is taken." : error.message)}`);
  revalidatePath("/admin/writers");
  redirect("/admin/writers?ok=writer");
}

/** Self-joined writer looked at by an admin (0014 reviewed_at). Hiding is the separate setWriterActive. */
export async function markWriterReviewed(fd: FormData) {
  await requireRole(["admin"]);
  await adminClient().from("writers").update({ reviewed_at: new Date().toISOString() }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/writers");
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Record the total paid to a writer for a month (manual UPI, Stage 3 phase A).
 * More than the writer's real share (demo data left out) needs a reason; without one the admin is sent back to a prompt.
 */
export async function markPaid(fd: FormData) {
  const { supabase } = await requireRole(["admin"]);
  const writer_id = String(fd.get("writer_id") ?? ""), month = String(fd.get("month") ?? "");
  const amount_paise = Math.round(Number(fd.get("amount")) * 100);
  const reference = String(fd.get("reference") || "").trim().slice(0, 120) || null;
  const reason = String(fd.get("reason") || "").trim().slice(0, 300) || null;
  const keep = new URLSearchParams({ month });
  for (const k of ["q", "page", "demo"]) { const v = String(fd.get(k) || ""); if (/^[\p{L}\p{N} ._-]{1,60}$/u.test(v)) keep.set(k, v); }
  const back = (extra: Record<string, string>) => `/admin/payouts?${new URLSearchParams({ ...Object.fromEntries(keep), ...extra })}`;

  if (!UUID.test(writer_id) || !/^\d{4}-\d{2}$/.test(month)) redirect(back({ error: "Bad request." }));
  if (!(amount_paise > 0) || amount_paise > 10_000_000) redirect(back({ error: "Enter an amount between ₹0.01 and ₹1,00,000.00." }));
  const { data: rep, error } = await supabase.rpc("month_report", { p_month: month });
  if (error) redirect(back({ error: "Could not read the month report. Is migration 0010 applied?" }));
  const row = (rep ?? []).find((r: { writer_id: string }) => r.writer_id === writer_id) as { share_paise: number } | undefined;
  if (!row) redirect(back({ error: "Writer not found." }));
  if (amount_paise > Number(row.share_paise) && !reason)
    redirect(back({ over: writer_id, amt: String(amount_paise), ...(reference ? { ref: reference } : {}) }) + "#over");

  const { error: e2 } = await adminClient().from("payouts").upsert(
    { writer_id, month, amount_paise, reference, reason: amount_paise > Number(row.share_paise) ? reason : null, paid_at: new Date().toISOString() },
    { onConflict: "writer_id,month" });
  if (e2) redirect(back({ error: e2.message }));
  revalidatePath("/admin");
  revalidatePath("/admin/payouts");
  redirect(back({ ok: "paid" }));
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

const SCENE_KEYS = ["kayal", "rain", "vilakku", "bus", "train", "letter", "moon", "hills"];
const GENRE_KEYS = ["Novel", "Short story", "Thriller", "Romance", "Horror", "Poems", "Kids"];

/** Home page settings (0011): mood cards and the writer spotlight, stored as JSON in settings. */
export async function saveHomeSettings(fd: FormData) {
  await requireRole(["admin"]);
  const t = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
  const moods = [];
  for (let i = 0; i < 8; i++) {
    const ml = t(`m${i}_ml`, 40);
    if (!ml) continue;
    const genre = t(`m${i}_genre`, 40), href = t(`m${i}_href`, 200), scene = t(`m${i}_scene`, 20);
    if (href && !(/^\/[^/\\]/.test(href))) redirect(`/admin/settings?error=${encodeURIComponent(`Mood ${i + 1}: link must start with / (a page on Ithaal).`)}`);
    if (!href && !GENRE_KEYS.includes(genre)) redirect(`/admin/settings?error=${encodeURIComponent(`Mood ${i + 1}: pick a genre or give a link.`)}`);
    moods.push({ ml, en: t(`m${i}_en`, 40) || ml, sub_ml: t(`m${i}_sub_ml`, 60), sub_en: t(`m${i}_sub_en`, 60),
      ...(href ? { href } : { genre }), ...(SCENE_KEYS.includes(scene) ? { scene } : {}) });
  }
  const writer = t("spot_writer", 40);
  if (writer && !UUID.test(writer)) redirect(`/admin/settings?error=${encodeURIComponent("Pick a writer from the list.")}`);
  const spotlight = writer ? { writer_id: writer, note_ml: t("spot_note_ml", 240), note_en: t("spot_note_en", 240) } : {};
  const { error } = await adminClient().from("settings").upsert([
    { key: "home_moods", value: JSON.stringify(moods) },
    { key: "home_spotlight", value: JSON.stringify(spotlight) },
  ]);
  if (error) redirect(`/admin/settings?error=${encodeURIComponent(error.message)}`);
  updateTag("home");
  revalidatePath("/");
  redirect("/admin/settings?ok=home");
}

/** Remove a writer's profile picture (0012). Service role: clears the column and deletes the file from avatars/<id>/. */
export async function removeWriterAvatar(fd: FormData) {
  await requireRole(["admin"]);
  const id = String(fd.get("id"));
  if (!UUID.test(id)) return;
  const a = adminClient();
  const { data } = await a.from("writers").select("avatar_url, slug").eq("id", id).maybeSingle();
  await a.from("writers").update({ avatar_url: null }).eq("id", id);
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${id}/`;
  const url = data?.avatar_url as string | null;
  if (url?.startsWith(base)) await a.storage.from("avatars").remove([`${id}/${url.slice(base.length)}`]);
  revalidatePath("/admin/writers");
  revalidatePath(`/admin/writers/${id}`);
  if (data?.slug) revalidatePath(`/w/${data.slug}`);
  revalidatePath("/writers");
  updateTag("home");
}

/**
 * Set (or change) the login phone of an account, for older email accounts now that login is phone OTP only.
 * Refused when another account already has the number. Logged in admin_actions (0013) with the number masked;
 * nothing is changed if the log cannot be written. The number never goes into a URL or a server log.
 */
export async function setUserPhone(fd: FormData) {
  const s = await requireRole(["admin"]);
  const id = String(fd.get("id") ?? "");
  const back = String(fd.get("back") ?? "/admin/users").startsWith("/admin/users") ? String(fd.get("back")) : "/admin/users";
  const fail: (m: string) => never = (m) => redirect(`${back}${back.includes("?") ? "&" : "?"}error=${encodeURIComponent(m)}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) fail("Unknown account.");
  const e164 = toE164(String(fd.get("phone") ?? ""));
  if (!e164) fail("Give a 10-digit Indian mobile number (starting 6, 7, 8 or 9).");
  const digits = e164!.slice(1); // Supabase keeps phones without the "+"
  const a = adminClient();
  const { data: target, error: getErr } = await a.auth.admin.getUserById(id);
  if (getErr || !target?.user) fail("Unknown account.");
  if (target!.user.email?.toLowerCase().endsWith(DEMO_DOMAIN)) fail("Demo accounts cannot get a phone number.");
  if (target!.user.phone === digits) fail("This account already has that number.");
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await a.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail("Could not check the number. Try again.");
    if (data.users.some((u) => u.phone === digits && u.id !== id)) fail("Another account already uses that number. Nothing was changed.");
    if (data.users.length < 200) break;
  }
  // log first: no log, no change
  const { error: logErr } = await a.from("admin_actions").insert({ admin_id: s.user.id, action: "set_phone", target_user: id, detail: `${maskPhone(target!.user.phone) || "none"} -> ${maskPhone(digits)}` });
  if (logErr) fail("Could not write the admin log. Run 0013_contact_email.sql in the SQL Editor first.");
  const { error } = await a.auth.admin.updateUserById(id, { phone: e164!, phone_confirm: true });
  if (error) {
    await a.from("admin_actions").insert({ admin_id: s.user.id, action: "set_phone", target_user: id, detail: "failed, nothing changed" });
    fail(/already|exists|registered/i.test(error.message) ? "Another account already uses that number. Nothing was changed." : "Could not set the number. Nothing was changed.");
  }
  revalidatePath("/admin/users");
  redirect(`${back}${back.includes("?") ? "&" : "?"}ok=phone`);
}
