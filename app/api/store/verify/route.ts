import { NextResponse } from "next/server";
import { fail, requireUser } from "@/lib/api";
import { verifyCheckoutSignature } from "@/lib/razorpay";

export async function POST(req: Request) {
  const s = await requireUser();
  if ("error" in s) return s.error;
  const b = await req.json().catch(() => ({}));
  const orderId = String(b.razorpay_order_id || ""), paymentId = String(b.razorpay_payment_id || ""), sig = String(b.razorpay_signature || "");
  if (!verifyCheckoutSignature(orderId, paymentId, sig)) return fail(400, "Payment could not be verified");
  const { data: o } = await s.admin.from("book_orders").select("id, buyer_id").eq("razorpay_order_id", orderId).maybeSingle();
  if (!o || o.buyer_id !== s.user.id) return fail(404, "Order not found");
  const { error } = await s.admin.rpc("mark_book_order_paid", { p_order: orderId, p_payment: paymentId });
  if (error) return fail(500, error.message);
  return NextResponse.json({ ok: true, id: o.id });
}
