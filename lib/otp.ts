"use client";
import { useEffect, useState } from "react";

type Pick = (ml: string, en: string) => string;
const RESEND_SECONDS = 60;

/** Supabase auth errors in words a reader understands. Never echoes the number back. */
export function otpError(e: { code?: string; status?: number; message?: string }, p: Pick, step: "send" | "verify") {
  const code = e.code ?? "";
  const msg = e.message ?? "";
  if (code === "otp_expired" || (step === "verify" && /expired|invalid/i.test(msg)))
    return p("ഈ കോഡ് ശരിയല്ല, അല്ലെങ്കിൽ സമയം കഴിഞ്ഞു. വീണ്ടും നോക്കൂ, അല്ലെങ്കിൽ പുതിയ കോഡ് ചോദിക്കൂ.", "That code is wrong or has expired. Try again, or ask for a new code.");
  if (e.status === 429 || /rate_limit/.test(code))
    return p("കുറച്ചധികം ശ്രമങ്ങളായി. ഒരു മിനിറ്റ് കഴിഞ്ഞ് വീണ്ടും നോക്കൂ.", "Too many tries. Wait a minute and try again.");
  if (code === "otp_disabled" || code === "signup_disabled" || /signups? not allowed/i.test(msg))
    return p("ഈ ഇമെയിലിൽ ഇതൾ അക്കൗണ്ട് ഇല്ല. ഫോൺ നമ്പർ വഴി ലോഗിൻ ചെയ്യൂ.", "There is no Ithaal account with this email. Log in with your phone number instead.");
  if (/phone_provider_disabled|sms_send_failed|provider/i.test(`${code} ${msg}`))
    return p("ഇപ്പോൾ കോഡ് അയയ്ക്കാനാകുന്നില്ല. കുറച്ചു കഴിഞ്ഞ് നോക്കൂ.", "We cannot send codes right now. Please try again a little later.");
  return p("എന്തോ പ്രശ്നം. ഇന്റർനെറ്റ് നോക്കി വീണ്ടും ശ്രമിക്കൂ.", "Something went wrong. Check your connection and try again.");
}

/** Counts down from the moment a code was sent; 0 = may send again. */
export function useCountdown(sentAt: number | null, seconds = RESEND_SECONDS) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!sentAt) return;
    const tick = () => setLeft(Math.max(0, seconds - Math.floor((Date.now() - sentAt) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [sentAt, seconds]);
  return left;
}
