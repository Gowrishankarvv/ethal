"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { usePick } from "@/lib/i18n/client";

/**
 * Put the second way of logging in on THIS account, so WhatsApp and email both open the same membership.
 * Email: updateUser({ email }) → code/link to the new address → verifyOtp(type "email_change").
 * Phone: updateUser({ phone }) → WhatsApp code via the Send SMS hook → verifyOtp(type "phone_change").
 */
type Kind = "email" | "phone";

function friendly(code: string | undefined, message: string, kind: Kind, p: (ml: string, en: string) => string) {
  if (code === "email_exists" || code === "phone_exists" || /already (been )?registered|already exists/i.test(message))
    return kind === "email"
      ? p("ഈ ഇമെയിലിന് സ്വന്തമായി ഒരു ഇതൾ അക്കൗണ്ട് ഉണ്ട്. അതുവഴി ലോഗിൻ ചെയ്യൂ, അല്ലെങ്കിൽ ഞങ്ങൾക്ക് എഴുതൂ, രണ്ടും ഒന്നാക്കാം.", "This email already has its own Ithal account. Log in with it instead, or write to us and we will join the two accounts.")
      : p("ഈ നമ്പറിന് സ്വന്തമായി ഒരു ഇതൾ അക്കൗണ്ട് ഉണ്ട്. അതുവഴി ലോഗിൻ ചെയ്യൂ, അല്ലെങ്കിൽ ഞങ്ങൾക്ക് എഴുതൂ, രണ്ടും ഒന്നാക്കാം.", "This number already has its own Ithal account. Log in with it instead, or write to us and we will join the two accounts.");
  if (code === "otp_expired") return p("കോഡിന്റെ സമയം കഴിഞ്ഞു. പുതിയത് അയയ്ക്കൂ.", "That code has expired. Send a new one.");
  return message;
}

export default function LinkLogin({ kind, pending }: { kind: Kind; pending?: string | null }) {
  const p = usePick();
  const sb = supabaseBrowser();
  const [value, setValue] = useState("");
  const [target, setTarget] = useState(pending ?? "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const normalised = kind === "phone" ? "+91" + value.replace(/\D/g, "").slice(-10) : value.trim().toLowerCase();
  const valid = kind === "phone" ? value.replace(/\D/g, "").length >= 10 : /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim());

  async function send() {
    setBusy(true); setErr("");
    const { error } = kind === "email"
      ? await sb.auth.updateUser({ email: normalised }, { emailRedirectTo: `${location.origin}/auth/callback?next=/account` })
      : await sb.auth.updateUser({ phone: normalised });
    setBusy(false);
    if (error) return setErr(friendly(error.code, error.message, kind, p));
    setTarget(normalised);
  }
  async function verify() {
    setBusy(true); setErr("");
    const { error } = kind === "email"
      ? await sb.auth.verifyOtp({ email: target, token: code, type: "email_change" })
      : await sb.auth.verifyOtp({ phone: target, token: code, type: "phone_change" });
    setBusy(false);
    if (error) return setErr(friendly(error.code, error.message, kind, p));
    setDone(true);
    window.location.reload();
  }

  if (done) return <p className="rounded-md bg-wash p-3 text-sm">{p("ചേർത്തു. ഇനി രണ്ടു വഴിയും ലോഗിൻ ചെയ്യാം.", "Added. You can now log in either way.")}</p>;
  return (
    <div className="space-y-3">
      {!target ? (
        <>
          <label className="block"><span className="lbl">{kind === "email" ? p("ഇമെയിൽ ചേർക്കുക", "Add your email") : p("വാട്സ്ആപ്പ് നമ്പർ ചേർക്കുക", "Add your WhatsApp number")}</span>
            {kind === "phone" ? (
              <div className="flex gap-2"><span className="field w-20 text-center">+91</span>
                <input className="field" inputMode="tel" autoComplete="tel-national" value={value} onChange={(e) => setValue(e.target.value)} placeholder="98xxxxxxxx" /></div>
            ) : (
              <input className="field" type="email" autoComplete="email" value={value} onChange={(e) => setValue(e.target.value)} />
            )}
          </label>
          <button className="btn btn-line w-full" disabled={busy || !valid} onClick={send}>{busy ? p("അയയ്ക്കുന്നു…", "Sending…") : kind === "phone" ? p("വാട്സ്ആപ്പിൽ കോഡ് അയയ്ക്കുക", "Send code on WhatsApp") : p("കോഡ് അയയ്ക്കുക", "Send code")}</button>
        </>
      ) : (
        <>
          <p className="rounded-md bg-wash p-3 text-[15px]">
            {p(`${target}-ലേക്ക് കോഡ് അയച്ചു.`, `Code sent to ${target}.`)}{kind === "email" && p(" ആ ഇമെയിലിലെ ലിങ്കിൽ തൊട്ടാലും മതി.", " You can also tap the link in that email.")}
          </p>
          <label className="block"><span className="lbl">{p("6 അക്ക കോഡ്", "6-digit code")}</span>
            <input className="field text-center text-2xl tracking-[.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
          <button className="btn btn-ink w-full" disabled={busy || code.length < 6} onClick={verify}>{p("ഉറപ്പാക്കുക", "Confirm")}</button>
          <button className="min-h-11 w-full text-sm text-mute underline" onClick={() => { setTarget(""); setCode(""); setErr(""); }}>{kind === "email" ? p("മറ്റൊരു ഇമെയിൽ", "Use a different email") : p("മറ്റൊരു നമ്പർ", "Use a different number")}</button>
        </>
      )}
      {err && <p role="alert" className="rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{err}</p>}
    </div>
  );
}
