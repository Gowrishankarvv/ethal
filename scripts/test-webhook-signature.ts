/**
 * Checks lib/webhook-signature.ts (Supabase Send SMS hook signatures). Run: npx tsx scripts/test-webhook-signature.ts
 */
import crypto from "node:crypto";
import { maskPhone, verifyStandardWebhook } from "../lib/webhook-signature";

const keyB64 = crypto.randomBytes(32).toString("base64");
const secret = `v1,whsec_${keyB64}`;
const raw = JSON.stringify({ user: { phone: "919876543210" }, sms: { otp: "123456" } });
const id = "msg_test";
const now = Math.floor(Date.now() / 1000);
const sign = (ts: number, body = raw, key = keyB64) =>
  "v1," + crypto.createHmac("sha256", Buffer.from(key, "base64")).update(`${id}.${ts}.${body}`).digest("base64");

const otherKey = crypto.randomBytes(32).toString("base64");
const cases: [string, boolean, boolean][] = [
  ["valid signature", verifyStandardWebhook(raw, { id, timestamp: String(now), signature: sign(now) }, secret), true],
  ["valid, bare base64 secret", verifyStandardWebhook(raw, { id, timestamp: String(now), signature: sign(now) }, keyB64), true],
  ["valid among several signatures", verifyStandardWebhook(raw, { id, timestamp: String(now), signature: `v1,AAAA ${sign(now)}` }, secret), true],
  ["body changed", verifyStandardWebhook(raw.replace("123456", "000000"), { id, timestamp: String(now), signature: sign(now) }, secret), false],
  ["wrong secret", verifyStandardWebhook(raw, { id, timestamp: String(now), signature: sign(now, raw, otherKey) }, secret), false],
  ["timestamp 10 min old", verifyStandardWebhook(raw, { id, timestamp: String(now - 600), signature: sign(now - 600) }, secret), false],
  ["missing headers", verifyStandardWebhook(raw, { id: null, timestamp: String(now), signature: sign(now) }, secret), false],
  ["no secret configured", verifyStandardWebhook(raw, { id, timestamp: String(now), signature: sign(now) }, ""), false],
  ["mask keeps last 4", maskPhone("+91 98765 43210") === "…3210", true],
];
let failed = 0;
for (const [name, got, want] of cases) {
  const pass = got === want;
  if (!pass) failed++;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
}
process.exit(failed ? 1 : 0);
