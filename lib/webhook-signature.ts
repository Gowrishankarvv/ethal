import crypto from "node:crypto";

/**
 * Standard Webhooks signature check (used by Supabase Auth hooks).
 * Signed content is `${webhook-id}.${webhook-timestamp}.${rawBody}`, HMAC-SHA256 with the base64 secret,
 * header `webhook-signature` holds one or more space-separated `v1,<base64sig>` values.
 * Supabase shows the secret as `v1,whsec_<base64>`; both that and the bare base64 are accepted.
 */
export function verifyStandardWebhook(
  raw: string,
  h: { id: string | null; timestamp: string | null; signature: string | null },
  secret: string | undefined,
  nowSeconds = Date.now() / 1000,
  toleranceSeconds = 300,
): boolean {
  const key = (secret || "").trim().replace(/^v1,/, "").replace(/^whsec_/, "");
  if (!key || !h.id || !h.timestamp || !h.signature) return false;
  const ts = Number(h.timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > toleranceSeconds) return false;
  const expected = crypto.createHmac("sha256", Buffer.from(key, "base64")).update(`${h.id}.${h.timestamp}.${raw}`).digest("base64");
  const want = Buffer.from(expected);
  return h.signature.split(" ").some((part) => {
    const [version, sig = ""] = part.split(",");
    if (version !== "v1") return false;
    const got = Buffer.from(sig);
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  });
}

/** Last 4 digits only, for logs. Never log a full phone number or an OTP. */
export const maskPhone = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length > 4 ? `…${d.slice(-4)}` : "…";
};
