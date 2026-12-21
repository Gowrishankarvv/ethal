"use client";
import { useState } from "react";
import { usePick } from "@/lib/i18n/client";

declare global { interface Window { Razorpay?: new (o: object) => { open: () => void } } }

function loadCheckout() {
  return new Promise<boolean>((ok) => {
    if (window.Razorpay) return ok(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => ok(true);
    s.onerror = () => ok(false);
    document.body.appendChild(s);
  });
}

export default function PayButton({ label, next }: { label: string; next: string }) {
  const pick = usePick();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function pay() {
    setBusy(true); setErr("");
    if (!(await loadCheckout())) { setBusy(false); return setErr(pick("പണമടയ്ക്കൽ വിൻഡോ തുറക്കാനായില്ല. ഇന്റർനെറ്റ് നോക്കൂ.", "Could not load the payment window. Check your connection.")); }
    const r = await fetch("/api/membership/order", { method: "POST" });
    const o = await r.json();
    if (!r.ok) { setBusy(false); return setErr(o.error || pick("പണമടയ്ക്കൽ തുടങ്ങാനായില്ല", "Could not start payment")); }
    new window.Razorpay!({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: o.name, description: o.description,
      theme: { color: "#1e2b4a" },
      handler: async (resp: Record<string, string>) => {
        const v = await fetch("/api/membership/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
        if (v.ok) window.location.href = next; else { setBusy(false); setErr(pick("പണം കിട്ടി, പക്ഷേ ഉറപ്പായില്ല. ഒരു മിനിറ്റ് കഴിഞ്ഞ് റിഫ്രഷ് ചെയ്യൂ.", "Payment received but not confirmed yet. Refresh in a minute.")); }
      },
      modal: { ondismiss: () => setBusy(false) },
    }).open();
  }
  return (
    <span className="inline-block">
      <button className="btn btn-red text-lg" disabled={busy} onClick={pay}>{busy ? pick("തുറക്കുന്നു…", "Opening…") : label}</button>
      {err && <span role="alert" className="mt-2 block text-sm font-semibold text-danger">{err}</span>}
    </span>
  );
}
