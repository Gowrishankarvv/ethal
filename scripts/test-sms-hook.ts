/**
 * Calls the running /api/auth/sms-hook like Supabase would (signed with SEND_SMS_HOOK_SECRET from .env.local).
 * Run: npx tsx --env-file=.env.local scripts/test-sms-hook.ts [baseUrl]
 * Uses a fake number (+91 00000 0xxxx) so it never messages a real person. Prints no secrets or codes.
 *
 * Expected after 0002_otp_rate_limit.sql is applied and WhatsApp is NOT configured locally:
 *   unsigned → 401, bad body → 400, sends 1-3 → 503 "could not send" (limiter counted them), send 4 → 429.
 * Before the migration: signed sends → 503 "not available" (limiter missing, fails closed).
 */
import crypto from "node:crypto";

const base = process.argv[2] || "http://localhost:3000";
const secret = process.env.SEND_SMS_HOOK_SECRET || "";
const key = secret.replace(/^v1,/, "").replace(/^whsec_/, "");
if (!key) { console.error("SEND_SMS_HOOK_SECRET missing in .env.local"); process.exit(1); }

const phone = "9100000" + String(Math.floor(Math.random() * 1e5)).padStart(5, "0");

async function call(label: string, body: object, signed = true) {
  const raw = JSON.stringify(body);
  const id = `msg_${crypto.randomUUID()}`;
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = "v1," + crypto.createHmac("sha256", Buffer.from(key, "base64")).update(`${id}.${ts}.${raw}`).digest("base64");
  const res = await fetch(`${base}/api/auth/sms-hook`, {
    method: "POST",
    headers: { "content-type": "application/json", "webhook-id": id, "webhook-timestamp": ts, "webhook-signature": signed ? sig : "v1,bad" },
    body: raw,
  });
  const j = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  console.log(`${label.padEnd(16)} → ${res.status} ${j.error?.message ?? "ok"}`);
  return res.status;
}

const otp = () => String(crypto.randomInt(100000, 999999));
(async () => {
  await call("unsigned", { user: { phone }, sms: { otp: otp() } }, false);
  await call("bad body", { user: { phone: "" }, sms: { otp: "x" } });
  for (let i = 1; i <= 4; i++) await call(`send ${i}`, { user: { phone }, sms: { otp: otp() } });
})();
