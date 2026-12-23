"use server";
import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";

/* Home slider banners (0011 home_banners). Writes go through the admin's own session, so the table's
   is_admin() policies (aal2) check every change as well. Pictures are uploaded by the admin's browser into
   covers/banners/ (0009 storage rules); here we only accept a URL that points into that folder. */

const BASE = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/covers/banners/`;
const FILE = /^[A-Za-z0-9._-]{1,80}\.(webp|png|jpe?g)$/;
const KINDS = ["story", "book", "membership", "custom"] as const;
const back = (msg: string) => redirect(`/admin/banners?error=${encodeURIComponent(msg)}`);

const text = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
/** datetime-local from the form is India time */
const ist = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const d = new Date(`${v}:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
const okLink = (v: string) => v === "/" || /^\/[^/\\]/.test(v) || /^https:\/\/[^\s]+$/.test(v);

function done() {
  updateTag("home");
  revalidatePath("/");
  revalidatePath("/admin/banners");
}

/** The file name inside covers/banners/ for a URL of ours, else null. */
function ownFile(url: string | null) {
  if (!url || !url.startsWith(BASE())) return null;
  const f = url.slice(BASE().length);
  return FILE.test(f) ? f : null;
}

async function removeFile(url: string | null) {
  const f = ownFile(url);
  if (f) await adminClient().storage.from("covers").remove([`banners/${f}`]);
}

export async function saveBanner(fd: FormData) {
  const { supabase } = await requireRole(["admin"]);
  const id = Number(fd.get("id")) || null;
  const kind = String(fd.get("kind"));
  if (!(KINDS as readonly string[]).includes(kind)) back("Pick a banner type.");
  const title = text(fd, "title", 120);
  if (!title) back("Give a Malayalam title.");
  const link = text(fd, "link", 300);
  if (link && !okLink(link)) back("Link must start with / (a page on Ethaal) or https://.");
  const image = text(fd, "image_url", 400);
  if (image && !ownFile(image)) back("That picture is not in the banners folder. Upload it again.");
  const storyId = Number(fd.get("story_id")) || null;
  if (kind === "story" && !storyId && !link) back("A story banner needs a story (or a link).");
  const starts = ist(fd, "starts_at"), ends = ist(fd, "ends_at");
  if (starts && ends && ends <= starts) back("End must be after start.");
  const row = {
    kind, title, link, story_id: storyId, image_url: image, starts_at: starts, ends_at: ends,
    title_en: text(fd, "title_en", 120), subtitle: text(fd, "subtitle", 240), subtitle_en: text(fd, "subtitle_en", 240),
    button_label: text(fd, "button_label", 40), button_en: text(fd, "button_en", 40),
    effect: fd.get("effect") === "rain" ? "rain" : "none",
    active: fd.get("active") === "on",
    sort: Math.max(-1000, Math.min(1000, Math.round(Number(fd.get("sort")) || 0))),
  };
  let old: string | null = null;
  if (id) {
    const { data } = await supabase.from("home_banners").select("image_url").eq("id", id).maybeSingle();
    old = data?.image_url ?? null;
  }
  const { error } = id
    ? await supabase.from("home_banners").update({ ...row, updated_at: new Date().toISOString() }).eq("id", id)
    : await supabase.from("home_banners").insert(row);
  if (error) back(error.code === "42501" ? "Not allowed. Log in again with your 2FA code." : error.message);
  if (old && old !== image) await removeFile(old);
  done();
  redirect(`/admin/banners?ok=${id ? "saved" : "added"}`);
}

export async function toggleBanner(fd: FormData) {
  const { supabase } = await requireRole(["admin"]);
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  await supabase.from("home_banners").update({ active: fd.get("active") === "1", updated_at: new Date().toISOString() }).eq("id", id);
  done();
}

/** Move a banner one place up or down: renumbers the whole list 10, 20, 30… so ties never stick. */
export async function moveBanner(fd: FormData) {
  const { supabase } = await requireRole(["admin"]);
  const id = Number(fd.get("id"));
  const dir = fd.get("dir") === "up" ? -1 : 1;
  const { data } = await supabase.from("home_banners").select("id").order("sort").order("id");
  const ids = (data ?? []).map((r) => r.id as number);
  const i = ids.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(ids.map((bid, k) => supabase.from("home_banners").update({ sort: (k + 1) * 10 }).eq("id", bid)));
  done();
}

export async function deleteBanner(fd: FormData) {
  const { supabase } = await requireRole(["admin"]);
  const id = Number(fd.get("id"));
  if (!Number.isInteger(id)) return;
  const { data } = await supabase.from("home_banners").select("image_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("home_banners").delete().eq("id", id);
  if (error) back(error.message);
  await removeFile(data?.image_url ?? null);
  done();
  redirect("/admin/banners?ok=deleted");
}
