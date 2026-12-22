"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { usePick } from "@/lib/i18n/client";
import OtpBoxes from "@/components/OtpBoxes";
import { otpError, useCountdown } from "@/lib/otp";
import { groupDigits, isValidIN, maskPhone, nationalDigits } from "@/lib/phone";

/**
 * Put a phone number on THIS account (old email accounts), so the next login can be by phone and the
 * membership, writer desk and everything else stay the same account.
 * updateUser({ phone }) → SMS code → verifyOtp(type "phone_change"). The number is shown masked only.
 */
export default function LinkLogin({ pending }: { pending?: string | null }) {
  const p = usePick();
  const sb = supabaseBrowser();
  const [raw, setRaw] = useState("");
  const [target, setTarget] = useState(pending ?? "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [bad, setBad] = useState(false);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const left = useCountdown(sentAt);
  const digits = nationalDigits(raw);
  const ok = isValidIN(digits);

  function friendly(e: { code?: string; status?: number; message?: string }, step: "send" | "verify") {
    if (e.code === "phone_exists" || /already (been )?registered|already exists/i.test(e.message ?? ""))
      return p("ഈ നമ്പറിന് സ്വന്തമായി വേറൊരു ഇതൾ അക്കൗണ്ട് ഉണ്ട്. ഞങ്ങൾക്ക് എഴുതൂ, രണ്ടും ഒന്നാക്കാം.", "This number already has its own Ithal account. Write to us and we will join the two accounts.");
    return otpError(e, p, step);
  }

  async function send(to = target || `+91${digits}`) {
    if (busy) return;
    setBusy(true); setErr(""); setBad(false);
    const { error } = await sb.auth.updateUser({ phone: to });
    setBusy(false);
    if (error) return setErr(friendly(error, "send"));
    setTarget(to); setCode(""); setSentAt(Date.now());
  }
  async function verify(token: string) {
    if (busy || token.length !== 6) return;
    setBusy(true); setErr(""); setBad(false);
    const { error } = await sb.auth.verifyOtp({ phone: target, token, type: "phone_change" });
    if (error) { setBusy(false); setBad(true); setCode(""); return setErr(friendly(error, "verify")); }
    window.location.reload();
  }

  const alert = err && <p role="alert" className="rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{err}</p>;
  if (!target) return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (ok) send(`+91${digits}`); }}>
      <label className="block"><span className="lbl">{p("മൊബൈൽ നമ്പർ", "Mobile number")}</span>
        <span className="flex">
          <span translate="no" aria-hidden className="field flex !w-auto shrink-0 items-center !rounded-r-none !border-r-0 bg-wash px-3 font-bold text-mute">+91</span>
          <input className="field min-w-0 !rounded-l-none tracking-wide" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16}
            value={raw} onChange={(e) => setRaw(e.target.value.replace(/[^\d\s+-]/g, ""))}
            onBlur={() => { if (isValidIN(nationalDigits(raw))) setRaw(groupDigits(nationalDigits(raw))); }} placeholder="98765 43210" />
        </span>
      </label>
      <button className="btn btn-red w-full" disabled={busy || !ok}>{busy ? p("അയയ്ക്കുന്നു…", "Sending…") : p("OTP അയയ്ക്കൂ", "Send OTP")}</button>
      {alert}
    </form>
  );
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); verify(code); }}>
      <p className="text-[15px]">{p("6 അക്ക കോഡ് SMS ആയി അയച്ചു: ", "We texted a 6-digit code to ")}<b translate="no" className="whitespace-nowrap">{maskPhone(target)}</b></p>
      <OtpBoxes label={p("കോഡ്", "Code")} value={code} invalid={bad} disabled={busy} autoFocus={!pending}
        onChange={(v) => { setCode(v); if (bad) { setBad(false); setErr(""); } }} onComplete={verify} />
      <button className="btn btn-ink w-full" disabled={busy || code.length < 6}>{p("ഉറപ്പാക്കുക", "Confirm")}</button>
      {alert}
      <div className="flex flex-wrap justify-between gap-x-4 text-sm">
        <button type="button" className="min-h-11 text-mute underline" onClick={() => { setTarget(""); setCode(""); setErr(""); setBad(false); }}>{p("മറ്റൊരു നമ്പർ", "Use a different number")}</button>
        {left > 0
          ? <span className="inline-flex min-h-11 items-center text-mute" aria-live="polite">{p(`${left} സെക്കൻഡ് കഴിഞ്ഞ് വീണ്ടും അയയ്ക്കാം`, `Send again in ${left}s`)}</span>
          : <button type="button" className="min-h-11 font-bold text-accent underline" disabled={busy} onClick={() => send()}>{p("കോഡ് വീണ്ടും അയയ്ക്കൂ", "Send the code again")}</button>}
      </div>
    </form>
  );
}
