"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { usePick } from "@/lib/i18n/client";
import OtpBoxes from "@/components/OtpBoxes";
import { groupDigits, isValidIN, maskPhone, nationalDigits } from "@/lib/phone";
import { needsName, saveFirstName } from "./actions";
import { otpError, useCountdown } from "@/lib/otp";

/**
 * Login in three screens: phone number → 6-digit code → (new accounts only, once) a name.
 * via="email" is the old-accounts path: email code for existing accounts only (no new email sign-ups).
 * The number stays in this component's state: never in the URL, storage or logs.
 */
export default function LoginForm({ next, via, emailLink = true }: { next: string; via: "phone" | "email"; emailLink?: boolean }) {
  const sb = supabaseBrowser();
  const p = usePick();
  const email = via === "email";
  const [step, setStep] = useState<"id" | "code" | "name">("id");
  const [raw, setRaw] = useState("");
  const [mail, setMail] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [bad, setBad] = useState(false);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const left = useCountdown(sentAt);
  const heading = useRef<HTMLHeadingElement>(null);

  const digits = nationalDigits(raw);
  const phoneOk = isValidIN(digits);
  const e164 = `+91${digits}`;
  const mailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.trim());
  // a typed 10-digit number that cannot be a mobile, or more digits than a number has: say so before sending
  const phoneHint = !email && ((digits.length === 10 && !phoneOk) || digits.length > 10);

  useEffect(() => { if (step !== "id") heading.current?.focus(); }, [step]);

  async function send() {
    if (busy || (email ? !mailOk : !phoneOk)) return;
    setBusy(true); setErr(""); setBad(false);
    const { error } = email
      ? await sb.auth.signInWithOtp({ email: mail.trim().toLowerCase(), options: { shouldCreateUser: false, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } })
      : await sb.auth.signInWithOtp({ phone: e164 });
    setBusy(false);
    if (error) return setErr(otpError(error, p, "send"));
    setCode(""); setSentAt(Date.now()); setStep("code");
  }

  async function verify(token: string) {
    if (busy || token.length !== 6) return;
    setBusy(true); setErr(""); setBad(false);
    const { error } = email
      ? await sb.auth.verifyOtp({ email: mail.trim().toLowerCase(), token, type: "email" })
      : await sb.auth.verifyOtp({ phone: e164, token, type: "sms" });
    if (error) { setBusy(false); setBad(true); setCode(""); return setErr(otpError(error, p, "verify")); }
    const ask = await needsName().catch(() => false);
    if (ask) { setBusy(false); setStep("name"); return; }
    window.location.assign(next);
  }

  async function saveName() {
    if (busy) return;
    setBusy(true); setErr("");
    const r = await saveFirstName(name).catch(() => ({ ok: false, error: "save" as const }));
    if (r.ok) return window.location.assign(next);
    setBusy(false);
    setErr(r.error === "empty" ? p("ഒരു പേര് എഴുതൂ.", "Please write a name.")
      : r.error === "long" ? p("പേര് 40 അക്ഷരത്തിൽ കുറവായിരിക്കണം.", "Please keep the name under 40 letters.")
      : p("സേവ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not save. Please try again."));
  }

  const alert = err && <p role="alert" className="rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{err}</p>;
  const h1 = "text-4xl outline-none";

  if (step === "name") return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); saveName(); }}>
      <h1 ref={heading} tabIndex={-1} className={h1}>{p("നിങ്ങളെ എന്ത് വിളിക്കണം?", "What should we call you?")}</h1>
      <p className="text-mute">{p("ഒരിക്കൽ മാത്രം. പിന്നീട് അക്കൗണ്ടിൽ മാറ്റാം.", "Just once. You can change it later in Account.")}</p>
      <label className="block"><span className="lbl">{p("പേര്", "Name")}</span>
        <input className="field text-lg" autoFocus autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={p("ഉദാ: അനു", "e.g. Anu")} /></label>
      <button className="btn btn-red min-h-12 w-full text-lg" disabled={busy || !name.trim()}>{busy ? p("സേവ് ചെയ്യുന്നു…", "Saving…") : p("തുടരാം", "Continue")}</button>
      {alert}
    </form>
  );

  if (step === "code") return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); verify(code); }}>
      <button type="button" onClick={() => { setStep("id"); setErr(""); setBad(false); setCode(""); }}
        className="-ml-1 inline-flex min-h-11 items-center gap-1.5 text-sm text-mute hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> {email ? p("ഇമെയിൽ മാറ്റുക", "Change email") : p("നമ്പർ മാറ്റുക", "Change number")}
      </button>
      <h1 ref={heading} tabIndex={-1} className={h1}>{p("കോഡ് നൽകൂ", "Enter the code")}</h1>
      <p className="text-mute">
        {email
          ? p(`${mail.trim()}-ലേക്ക് 6 അക്ക കോഡ് അയച്ചു.`, `We sent a 6-digit code to ${mail.trim()}.`)
          : <>{p("6 അക്ക കോഡ് SMS ആയി അയച്ചു: ", "We texted a 6-digit code to ")}<b translate="no" className="whitespace-nowrap text-ink">{maskPhone(e164)}</b></>}
      </p>
      <OtpBoxes label={p("കോഡ്", "Code")} value={code} invalid={bad} disabled={busy}
        onChange={(v) => { setCode(v); if (bad) { setBad(false); setErr(""); } }} onComplete={verify} />
      <button className="btn btn-ink min-h-12 w-full" disabled={busy || code.length < 6}>{busy ? p("നോക്കുന്നു…", "Checking…") : p("ലോഗിൻ", "Log in")}</button>
      {alert}
      <p className="text-center text-sm text-mute" aria-live="polite">
        {left > 0
          ? p(`കോഡ് വന്നില്ലേ? ${left} സെക്കൻഡ് കഴിഞ്ഞ് വീണ്ടും അയയ്ക്കാം`, `Didn't get it? Send again in ${left}s`)
          : <button type="button" className="min-h-11 font-bold text-accent underline" disabled={busy} onClick={send}>{p("കോഡ് വീണ്ടും അയയ്ക്കൂ", "Send the code again")}</button>}
      </p>
    </form>
  );

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <h1 className="text-4xl">{email ? p("ഇമെയിൽ വഴി ലോഗിൻ", "Log in with email") : p("ലോഗിൻ", "Log in")}</h1>
      <p className="text-mute">{email
        ? p("പഴയ ഇമെയിൽ അക്കൗണ്ടുകൾക്ക് മാത്രം. ലോഗിൻ ചെയ്ത ശേഷം ഫോൺ നമ്പർ ചേർക്കൂ.", "For older email accounts only. Add your phone number after you log in.")
        : p("ഫോൺ നമ്പർ മതി. പാസ്‌വേഡ് വേണ്ട.", "Just your phone number. No password.")}</p>
      {email ? (
        <label className="block"><span className="lbl">{p("ഇമെയിൽ", "Email")}</span>
          <input className="field text-lg" type="email" autoComplete="email" autoFocus value={mail} onChange={(e) => setMail(e.target.value)} /></label>
      ) : (
        <label className="block"><span className="lbl">{p("മൊബൈൽ നമ്പർ", "Mobile number")}</span>
          <span className="flex">
            <span translate="no" aria-hidden className="field flex !w-auto shrink-0 items-center !rounded-r-none !border-r-0 bg-wash px-3 text-lg font-bold text-mute">+91</span>
            <input className="field min-w-0 !rounded-l-none text-lg tracking-wide" type="tel" inputMode="tel" autoComplete="tel-national" autoFocus
              aria-describedby="phone-help" aria-invalid={phoneHint || undefined} maxLength={16}
              value={raw} onChange={(e) => setRaw(e.target.value.replace(/[^\d\s+-]/g, ""))}
              onBlur={() => { if (isValidIN(nationalDigits(raw))) setRaw(groupDigits(nationalDigits(raw))); }}
              placeholder="98765 43210" />
          </span>
          <span id="phone-help" className={`mt-1.5 block text-sm ${phoneHint ? "font-semibold text-danger" : "text-mute"}`}>
            {phoneHint ? p("10 അക്ക മൊബൈൽ നമ്പർ നൽകൂ (6, 7, 8, 9-ൽ തുടങ്ങുന്നത്).", "Enter a 10-digit mobile number (starting 6, 7, 8 or 9).")
              : p("6 അക്ക കോഡ് SMS ആയി വരും.", "We'll text you a 6-digit code.")}
          </span>
        </label>
      )}
      <button className="btn btn-red min-h-12 w-full text-lg" disabled={busy || (email ? !mailOk : !phoneOk)}>
        {busy ? p("അയയ്ക്കുന്നു…", "Sending…") : email ? p("കോഡ് അയയ്ക്കൂ", "Send code") : p("OTP അയയ്ക്കൂ", "Send OTP")}
      </button>
      {alert}
      <p className="text-center text-sm">
        {email
          ? <Link className="inline-flex min-h-11 items-center text-mute underline" href={`/login?next=${encodeURIComponent(next)}`}>{p("ഫോൺ നമ്പർ വഴി ലോഗിൻ", "Log in with your phone number")}</Link>
          : emailLink && <Link className="inline-flex min-h-11 items-center text-mute underline" href={`/login?via=email&next=${encodeURIComponent(next)}`}>{p("പഴയ ഇമെയിൽ അക്കൗണ്ട്?", "Older email account?")}</Link>}
      </p>
    </form>
  );
}
