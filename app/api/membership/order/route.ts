import { NextResponse } from "next/server";
import { fail, requireUser, settings } from "@/lib/api";
import { razorpay } from "@/lib/razorpay";
import { SITE, paymentsReady } from "@/lib/config";
import { isDemoUser } from "@/lib/demo-login";

export async function POST() {
  if (!paymentsReady()) return fail(503, "Payments are not switched on yet");
  const s = await requireUser();
  if ("error" in s) return s.error;
  if (isDemoUser(s.user)) return fail(403, "Demo account: payments are off. Log in with your own account to pay.");
  const { price, days } = await settings();
  const amount = Math.round(price * 100);
  const order = await razorpay().orders.create({ amount, currency: "INR", receipt: `m_${Date.now()}`, notes: { user_id: s.user.id, days: String(days) } });
  const { error } = await s.admin.from("payments").insert({ user_id: s.user.id, amount_paise: amount, days, razorpay_order_id: order.id });
  if (error) return fail(500, error.message);
  return NextResponse.json({ orderId: order.id, amount, keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, name: SITE.name, description: `${days} days membership` });
}
