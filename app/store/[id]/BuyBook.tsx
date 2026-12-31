"use client";
import { useEffect, useState } from "react";
import { usePick } from "@/lib/i18n/client";

declare global { interface Window { Razorpay?: new (o: object) => { open: () => void } } }
const inr = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const ADDR_KEY = "ith_ship_addr";
type Addr = { name: string; phone: string; address: string; city: string; state: string; pin: string };
const EMPTY: Addr = { name: "", phone: "", address: "", city: "", state: "Kerala", pin: "" };

function loadCheckout() {
  return new Promise<boolean>((ok) => {
    if (window.Razorpay) return ok(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => ok(true); s.onerror = () => ok(false);
    document.body.appendChild(s);
  });
}

/** Buy a printed book: copies, delivery address (kept on this phone for next time), then Razorpay. */
export default function BuyBook({ id, price, shipping, max }: { id: number; price: number; shipping: number; max: number }) {
  const p = usePick();
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [a, setA] = useState<Addr>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ field?: keyof Addr; msg: string } | null>(null);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(ADDR_KEY) || "null"); if (v) setA({ ...EMPTY, ...v }); } catch { /* none */ } }, []);
  const total = price * qty + shipping;
  const LBL: Record<keyof Addr, [string, string]> = {
    name: ["പേര്", "Name"], phone: ["ഫോൺ (10 അക്കം)", "Phone (10 digits)"], address: ["വീട്ടുപേര്, സ്ഥലം, പോസ്റ്റ്", "House, street, post office"],
    city: ["നഗരം / ജില്ല", "Town / district"], state: ["സംസ്ഥാനം", "State"], pin: ["പിൻകോഡ്", "PIN code"],
  };
  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    if (!(await loadCheckout())) { setBusy(false); return setErr({ msg: p("പണമടയ്ക്കൽ വിൻഡോ തുറക്കാനായില്ല. ഇന്റർനെറ്റ് നോക്കൂ.", "Could not load the payment window. Check your connection.") }); }
    const r = await fetch("/api/store/order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bookId: id, qty, address: a }) });
    const o = await r.json().catch(() => ({}));
    if (!r.ok) {
      setBusy(false);
      if (r.status === 401) { window.location.href = `/login?next=${encodeURIComponent(location.pathname)}`; return; }
      if (o.error === "address") return setErr({ field: o.field, msg: p(`${LBL[o.field as keyof Addr]?.[0] ?? "വിലാസം"} ശരിയാക്കൂ.`, `Check the ${LBL[o.field as keyof Addr]?.[1].toLowerCase() ?? "address"}.`) });
      if (o.error === "stock") return setErr({ msg: p(`${o.left} കോപ്പി മാത്രം ബാക്കി.`, `Only ${o.left} left.`) });
      return setErr({ msg: p("ഓർഡർ തുടങ്ങാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not start the order. Try again.") });
    }
    try { localStorage.setItem(ADDR_KEY, JSON.stringify(a)); } catch { /* ok */ }
    new window.Razorpay!({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: "INR", name: o.name, description: o.description,
      theme: { color: "#1e2b4a" }, prefill: o.prefill,
      handler: async (resp: Record<string, string>) => {
        const v = await fetch("/api/store/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resp) });
        if (v.ok) window.location.href = "/store/orders?paid=1";
        else { setBusy(false); setErr({ msg: p("പണം കിട്ടി, പക്ഷേ ഉറപ്പായില്ല. എന്റെ ഓർഡറുകളിൽ ഒരു മിനിറ്റ് കഴിഞ്ഞ് നോക്കൂ.", "Payment received but not confirmed yet. Check My orders in a minute.") }); }
      },
      modal: { ondismiss: () => setBusy(false) },
    }).open();
  }
  if (!open) return <button type="button" className="btn btn-red min-h-11 text-lg" onClick={() => setOpen(true)}>{p("വാങ്ങാം", "Buy")}</button>;
  return (
    <form onSubmit={pay} className="rounded-md bg-wash p-4" noValidate>
      <label className="flex items-center gap-3"><span className="text-sm text-mute">{p("കോപ്പി", "Copies")}</span>
        <select value={qty} onChange={(e) => setQty(Number(e.target.value))} className="field w-20">{Array.from({ length: max }, (_, i) => <option key={i + 1}>{i + 1}</option>)}</select></label>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {(Object.keys(LBL) as (keyof Addr)[]).map((k) => (
          <label key={k} className={k === "address" ? "sm:col-span-2" : undefined}><span className="lbl">{p(...LBL[k])}</span>
            <input className="field" value={a[k]} onChange={(e) => setA({ ...a, [k]: e.target.value })} aria-invalid={err?.field === k || undefined}
              autoComplete={{ name: "name", phone: "tel", address: "street-address", city: "address-level2", state: "address-level1", pin: "postal-code" }[k]}
              inputMode={k === "phone" || k === "pin" ? "numeric" : undefined} required /></label>
        ))}
      </div>
      <p className="mt-4 text-sm text-mute">{p("ആകെ", "Total")}: <b className="text-lg text-ink">{inr(total)}</b>{shipping ? ` (${p("ഷിപ്പിങ് ഉൾപ്പെടെ", "incl. shipping")})` : ""}</p>
      <button className="btn btn-red mt-3 min-h-11 w-full text-lg" disabled={busy}>{busy ? p("തുറക്കുന്നു…", "Opening…") : p(`${inr(total)} അടയ്ക്കുക`, `Pay ${inr(total)}`)}</button>
      <p role="alert" aria-live="polite" className="mt-2 text-sm font-semibold text-danger">{err?.msg}</p>
    </form>
  );
}
