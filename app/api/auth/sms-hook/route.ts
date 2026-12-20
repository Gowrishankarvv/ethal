import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { adminClient } from "@/lib/supabase/server";
import { maskPhone, verifyStandardWebhook } from "@/lib/webhook-signature";
import { sendWhatsAppOtp } from "@/lib/whatsapp";

/**
 * Supabase Auth "Send SMS" hook: Supabase makes the code, we deliver it on WhatsApp (no SMS, no DLT).
 * Order: signature → rate limit (3 per 10 min, 10 per day per phone) → send.
 * The `message` goes back to the reader through Supabase, so it stays short and free of internals.
 */
const PER_10_MIN = 3;
const PER_DAY = 10;

const fail = (http_code: number, message: string) => NextResponse.json({ error: { http_code, message } }, { status: http_code });

export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.SEND_SMS_HOOK_SECRET;
  const ok = verifyStandardWebhook(raw, {
    id: req.headers.get("webhook-id"),
    timestamp: req.headers.get("webhook-timestamp"),
    signature: req.headers.get("webhook-signature"),
  }, secret);
  if (!ok) return fail(401, "Invalid signature");

  let phone = "", otp = "";
  try {
    const body = JSON.parse(raw);
    phone = String(body?.user?.phone ?? "").replace(/\D/g, "");
    otp = String(body?.sms?.otp ?? "");
  } catch { /* handled below */ }
  if (phone.length < 8 || !/^\d{4,10}$/.test(otp)) return fail(400, "Bad request");

  // phone stored only as a keyed hash
  const phoneHash = crypto.createHmac("sha256", secret!).update(phone).digest("hex");
  const { data: allowed, error } = await adminClient().rpc("otp_allow", { p_hash: phoneHash, p_per_10min: PER_10_MIN, p_per_day: PER_DAY });
  if (error) {
    // fail closed: never send unlimited paid messages if the limiter is missing (run 0002_otp_rate_limit.sql)
    console.error(`otp rate limit unavailable: ${error.code ?? ""} ${error.message.slice(0, 120)}`);
    return fail(503, "WhatsApp login is not available right now. Please use email.");
  }
  if (!allowed) {
    console.warn(`otp rate limited ${maskPhone(phone)}`);
    return fail(429, "Too many codes for this number. Try again in a few minutes, or use email.");
  }

  const sent = await sendWhatsAppOtp(phone, otp);
  if (!sent.ok) return fail(sent.reason === "not_configured" ? 503 : 502, "Could not send the WhatsApp code. Try again, or use email.");
  return NextResponse.json({});
}
