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
    if (!r.ok) {
      setBusy(false);
      // the API answers in English; say it in the reader's language for the cases we know
      if (r.status === 401) { window.location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`; return; }
      if (r.status === 403) return setErr(pick("ഡെമോ അക്കൗണ്ടിൽ പണമടയ്ക്കൽ ഇല്ല. പണമടയ്ക്കാൻ സ്വന്തം അക്കൗണ്ടിൽ ലോഗിൻ ചെയ്യൂ.", "Demo account: payments are off. Log in with your own account to pay."));
      if (r.status === 503) return setErr(pick("പണമടയ്ക്കൽ ഇപ്പോൾ ലഭ്യമല്ല. കുറച്ചു കഴിഞ്ഞ് ശ്രമിക്കൂ.", "Payments are not available right now. Try again later."));
      return setErr(pick("പണമടയ്ക്കൽ തുടങ്ങാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not start payment. Try again."));
    }
    new window.Razorpay!({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: o.name, description: o.description,
      theme: { color: "#1e2b4a" },
      ...(o.prefill ? { prefill: o.prefill } : {}),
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
