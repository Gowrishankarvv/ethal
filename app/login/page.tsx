import LoginForm from "./LoginForm";
import { safeNext } from "@/lib/safe-next";
import DemoLogin from "./DemoLogin";
import { demoOn } from "@/lib/demo-login";
import { getLang } from "@/lib/i18n/server";

/** Why a login link did not work, in words a reader understands. */
function linkError(code: string | undefined, en: boolean) {
  if (!code) return null;
  const pick = (ml: string, e: string) => (en ? e : ml);
  if (code === "demo_unavailable") return pick("ഡെമോ അക്കൗണ്ട് ഇപ്പോൾ ലഭ്യമല്ല. ഫോൺ നമ്പർ വഴി ലോഗിൻ ചെയ്യൂ.", "The demo account is not available right now. Log in with your phone number instead.");
  if (code === "otp_expired") return pick("ആ ലോഗിൻ ലിങ്കിന്റെ സമയം കഴിഞ്ഞു, അല്ലെങ്കിൽ ഉപയോഗിച്ചുകഴിഞ്ഞു. താഴെ പുതിയ കോഡ് ചോദിക്കൂ.", "That login link has expired or was already used. Ask for a new code below.");
  if (code.includes("verifier") || code === "bad_code_verifier")
    return pick("കോഡ് ചോദിച്ച അതേ ബ്രൗസറിൽ ലിങ്ക് തുറക്കൂ, അല്ലെങ്കിൽ 6 അക്ക കോഡ് ടൈപ്പ് ചെയ്യൂ.", "Open the login link in the same browser where you asked for it, or type the 6-digit code instead.");
  return pick("ആ ലോഗിൻ ലിങ്ക് പ്രവർത്തിച്ചില്ല. താഴെ പുതിയ കോഡ് ചോദിക്കൂ.", "That login link did not work. Ask for a new code below.");
}

/** Old email accounts can still log in by email code until everyone has added a phone; then set NEXT_PUBLIC_EMAIL_LOGIN=0. */
const emailLogin = process.env.NEXT_PUBLIC_EMAIL_LOGIN !== "0";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; via?: string }> }) {
  const { next, error, via } = await searchParams;
  const en = (await getLang()) === "en";
  const msg = linkError(error, en);
  return (
    <section className="mx-auto max-w-md py-8">
      {msg && <p role="alert" className="mb-6 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{msg}</p>}
      <LoginForm next={safeNext(next)} via={emailLogin && via === "email" ? "email" : "phone"} emailLink={emailLogin} />
      {demoOn() && <DemoLogin />}
    </section>
  );
}
