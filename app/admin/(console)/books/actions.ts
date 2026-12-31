"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";

const NEXT: Record<string, string[]> = { paid: ["shipped", "cancelled"], shipped: ["delivered"] };

/** Admin moves a book order on: shipped (with tracking), delivered or cancelled. For demo writers and support cases. */
export async function setBookOrder(fd: FormData) {
  await requireRole(["admin"]);
  const id = Number(fd.get("id"));
  const to = String(fd.get("to"));
  const tracking = String(fd.get("tracking") ?? "").trim().slice(0, 80) || null;
  const admin = adminClient();
  const { data: o } = await admin.from("book_orders").select("status").eq("id", id).maybeSingle();
  if (!o || !NEXT[o.status]?.includes(to)) redirect("/admin/books?error=1");
  const patch: Record<string, unknown> = { status: to };
  if (to === "shipped") { patch.shipped_at = new Date().toISOString(); patch.tracking = tracking; }
  await admin.from("book_orders").update(patch).eq("id", id).eq("status", o!.status);
  revalidatePath("/admin/books");
  redirect("/admin/books?done=1");
}
