"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { isDemoUser } from "@/lib/demo-login";
import { GENRES } from "@/lib/genres";

const rupeesToPaise = (v: FormDataEntryValue | null) => Math.round(Number(String(v ?? "").replace(/[^\d.]/g, "")) * 100);

/** Create or edit one of the writer's own books. Writes go through the service role after the owner check. */
export async function saveBook(fd: FormData) {
  const { user } = await requireRole(["writer", "admin"]);
  if (isDemoUser(user)) redirect("/write/books?error=demo");
  const admin = adminClient();
  const id = Number(fd.get("id")) || null;
  const title = String(fd.get("title") ?? "").trim().slice(0, 120);
  const description = String(fd.get("description") ?? "").trim().slice(0, 2000);
  const genre = GENRES.some((g) => g.value === fd.get("genre")) ? String(fd.get("genre")) : "Novel";
  const price = rupeesToPaise(fd.get("price"));
  const shipping = rupeesToPaise(fd.get("shipping")) || 0;
  const stock = Math.max(0, Math.min(100000, Math.floor(Number(fd.get("stock")) || 0)));
  const pages = Math.floor(Number(fd.get("pages")) || 0) || null;
  const storyId = Number(fd.get("story_id")) || null;
  const status = ["draft", "live", "hidden"].includes(String(fd.get("status"))) ? String(fd.get("status")) : "draft";
  const back = (e: string) => redirect(`/write/books?${id ? `id=${id}&` : "new=1&"}error=${e}`);
  if (!title) back("title");
  if (!(price >= 1000 && price <= 1000000)) back("price");
  if (shipping < 0 || shipping > 50000) back("shipping");
  // a linked story must be the writer's own
  if (storyId) {
    const { data: st } = await admin.from("stories").select("writer_id").eq("id", storyId).maybeSingle();
    if (st?.writer_id !== user.id) back("story");
  }
  const row = { title, description, genre, price_paise: price, shipping_paise: shipping, stock, pages, story_id: storyId, status, updated_at: new Date().toISOString() };
  if (id) {
    const { data: own } = await admin.from("books").select("writer_id").eq("id", id).maybeSingle();
    if (own?.writer_id !== user.id) redirect("/write/books");
    const { error } = await admin.from("books").update(row).eq("id", id);
    if (error) back("save");
  } else {
    const { error } = await admin.from("books").insert({ ...row, writer_id: user.id });
    if (error) back("save");
  }
  revalidatePath("/write/books"); revalidatePath("/store");
  redirect("/write/books?saved=1");
}

/** The writer has posted the book: mark it shipped, with an optional tracking number. */
export async function shipOrder(fd: FormData) {
  const { user } = await requireRole(["writer", "admin"]);
  if (isDemoUser(user)) redirect("/write/books?error=demo");
  const admin = adminClient();
  const id = Number(fd.get("order_id"));
  const tracking = String(fd.get("tracking") ?? "").trim().slice(0, 80) || null;
  const { data: o } = await admin.from("book_orders").select("writer_id, status").eq("id", id).maybeSingle();
  if (o?.writer_id !== user.id || o.status !== "paid") redirect("/write/books");
  await admin.from("book_orders").update({ status: "shipped", tracking, shipped_at: new Date().toISOString() }).eq("id", id).eq("status", "paid");
  revalidatePath("/write/books");
  redirect("/write/books?shipped=1");
}
