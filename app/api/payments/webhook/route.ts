import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/server";
import { verifyWebhookSignature } from "@/lib/razorpay";

// Razorpay → us. Backup for when the browser closes before /verify. Idempotent.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") || ""))
    return NextResponse.json({ error: "bad signature" }, { status: 401 });
  const event = JSON.parse(raw);
  const pay = event.payload?.payment?.entity;
  const admin = adminClient();
  if ((event.event === "payment.captured" || event.event === "order.paid") && pay?.order_id)
  {
    // the order is either a membership or a book (0019); each function does nothing for an order that is not its own
    await admin.rpc("activate_membership", { p_order: pay.order_id, p_payment: pay.id });
    await admin.rpc("mark_book_order_paid", { p_order: pay.order_id, p_payment: pay.id });
  }
  else if (event.event === "payment.failed" && pay?.order_id)
  {
    await admin.from("payments").update({ status: "failed" }).eq("razorpay_order_id", pay.order_id).eq("status", "created");
    await admin.from("book_orders").update({ status: "failed" }).eq("razorpay_order_id", pay.order_id).eq("status", "created");
  }
  return NextResponse.json({ ok: true });
}
