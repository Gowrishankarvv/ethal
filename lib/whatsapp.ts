import "server-only";
import { maskPhone } from "./webhook-signature";

/**
 * Sends a login code with an approved WhatsApp "Authentication" template (Meta Cloud API, copy-code button).
 * Adapted from the BSTY project. Never logs the code or the full phone number.
 */
export async function sendWhatsAppOtp(phone: string, code: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  const token = process.env.WHATSAPP_TOKEN;
  const numberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !numberId) return { ok: false, reason: "not_configured" };

  const to = phone.replace(/\D/g, "");
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${numberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      // Supabase waits only a few seconds for a hook
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: process.env.WHATSAPP_TEMPLATE_NAME || "thaal_otp",
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [
            { type: "body", parameters: [{ type: "text", text: code }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
          ],
        },
      }),
    });
    if (res.ok) return { ok: true };
    // Meta's error body can echo the number; keep only its code/type
    const j = (await res.json().catch(() => null)) as { error?: { code?: number; type?: string } } | null;
    console.error(`whatsapp send failed ${res.status} code=${j?.error?.code ?? "?"} type=${j?.error?.type ?? "?"} to=${maskPhone(to)}`);
    return { ok: false, reason: `meta_${res.status}` };
  } catch (e) {
    console.error(`whatsapp send error ${e instanceof Error ? e.name : "unknown"} to=${maskPhone(to)}`);
    return { ok: false, reason: "network" };
  }
}
