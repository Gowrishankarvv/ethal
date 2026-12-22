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
  // checkout prefill: the reader's own contact email (0013; older accounts: their login email) and login phone.
  // Sent only to this reader's own browser for Razorpay's form; never stored or logged here.
  const { data: c } = await s.supabase.from("profiles").select("contact_email").eq("id", s.user.id).maybeSingle<{ contact_email: string | null }>();
  const prefill = { email: c?.contact_email || s.user.email || undefined, contact: s.user.phone ? `+${s.user.phone}` : undefined };
  return NextResponse.json({ orderId: order.id, amount, keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID, name: SITE.name, description: `${days} days membership`, prefill });
}
