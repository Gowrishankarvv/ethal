"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { usePick } from "@/lib/i18n/client";

/**
 * WhatsApp first, email as fallback (when NEXT_PUBLIC_PHONE_LOGIN=1). Phone codes go out through the
 * Supabase Send SMS hook → /api/auth/sms-hook → WhatsApp. With the flag off, email only.
 */
export default function LoginForm({ next }: { next: string }) {
  const sb = supabaseBrowser();
  const p = usePick();
  const phoneOn = process.env.NEXT_PUBLIC_PHONE_LOGIN === "1";
  const [mode, setMode] = useState<"phone" | "email">(phoneOn ? "phone" : "email");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const digits = phone.replace(/\D/g, "").slice(-10);
  const fullPhone = "+91" + digits;

  function switchTo(m: "phone" | "email") { setMode(m); setSent(false); setCode(""); setErr(""); }

  async function send() {
    setBusy(true); setErr("");
    const { error } = mode === "phone"
      ? await sb.auth.signInWithOtp({ phone: fullPhone })
      : await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    setBusy(false);
    if (error) setErr(error.message); else setSent(true);
  }
  async function verify() {
    setBusy(true); setErr("");
    const { error } = mode === "phone"
      ? await sb.auth.verifyOtp({ phone: fullPhone, token: code, type: "sms" })
      : await sb.auth.verifyOtp({ email, token: code, type: "email" });
    setBusy(false);
    if (error) setErr(error.message); else window.location.href = next;
  }

  return (
    <div className="mt-8 space-y-4">
      {!sent ? (
        <>
          {mode === "phone" ? (
            <label className="block"><span className="lbl">{p("വാട്സ്ആപ്പ് നമ്പർ", "WhatsApp number")}</span>
              <div className="flex gap-2"><span className="field w-20 text-center">+91</span>
                <input className="field" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98xxxxxxxx" /></div>
              <span className="mt-1 block text-sm text-mute">{p("വാട്സ്ആപ്പിൽ 6 അക്ക കോഡ് അയയ്ക്കും.", "We send a 6-digit code on WhatsApp.")}</span>
            </label>
          ) : (
            <label className="block"><span className="lbl">{p("ഇമെയിൽ", "Email")}</span>
              <input className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          )}
          <button className="btn btn-ink w-full" disabled={busy || (mode === "phone" ? digits.length < 10 : !email.includes("@"))} onClick={send}>
            {busy ? p("അയയ്ക്കുന്നു…", "Sending…") : mode === "phone" ? p("വാട്സ്ആപ്പിൽ കോഡ് അയയ്ക്കുക", "Send code on WhatsApp") : p("കോഡ് അയയ്ക്കുക", "Send code")}
          </button>
          {phoneOn && <button className="w-full text-sm text-mute underline" onClick={() => switchTo(mode === "phone" ? "email" : "phone")}>{mode === "phone" ? p("വാട്സ്ആപ്പ് ഇല്ലേ? ഇമെയിൽ ഉപയോഗിക്കൂ", "No WhatsApp? Use email instead") : p("വാട്സ്ആപ്പ് ഉപയോഗിക്കൂ", "Use WhatsApp instead")}</button>}
        </>
      ) : (
        <>
          <p className="rounded-md bg-wash p-3 text-[15px]">
            {mode === "phone" ? p(`${fullPhone}-ലേക്ക് വാട്സ്ആപ്പിൽ കോഡ് അയച്ചു.`, `Code sent on WhatsApp to ${fullPhone}.`) : p(`${email}-ലേക്ക് കോഡ് അയച്ചു. ഇമെയിലിലെ ലിങ്കിൽ തൊട്ടാലും മതി.`, `Code sent to ${email}. You can also tap the link in the email.`)}
          </p>
          <label className="block"><span className="lbl">{p("6 അക്ക കോഡ്", "6-digit code")}</span>
            <input className="field text-center text-2xl tracking-[.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
          <button className="btn btn-ink w-full" disabled={busy || code.length < 6} onClick={verify}>{p("ലോഗിൻ", "Log in")}</button>
          <button className="w-full text-sm text-mute underline" onClick={() => { setSent(false); setCode(""); }}>{mode === "phone" ? p("നമ്പർ മാറ്റുക", "Change number") : p("ഇമെയിൽ മാറ്റുക", "Change email")}</button>
        </>
      )}
      {err && (
        <div role="alert" className="rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">
          <p>{err}</p>
          {mode === "phone" && <button className="btn btn-line mt-3 w-full" onClick={() => switchTo("email")}>{p("ഇമെയിൽ വഴി ലോഗിൻ ചെയ്യൂ", "Log in with email instead")}</button>}
        </div>
      )}
    </div>
  );
}
