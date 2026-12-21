import LoginForm from "./LoginForm";
import { safeNext } from "@/lib/safe-next";
import DemoLogin from "./DemoLogin";
import { demoOn } from "@/lib/demo-login";
import { supabaseReady } from "@/lib/config";
import { redirect } from "next/navigation";
import { getLang } from "@/lib/i18n/server";

/** Why a login link did not work, in words a reader understands. */
function linkError(code: string | undefined, en: boolean) {
  if (!code) return null;
  const pick = (ml: string, e: string) => (en ? e : ml);
  if (code === "demo_unavailable") return pick("ഡെമോ അക്കൗണ്ട് ഇപ്പോൾ ലഭ്യമല്ല. ഇമെയിൽ വഴി ലോഗിൻ ചെയ്യൂ.", "The demo account is not available right now. Log in with your email instead.");
  if (code === "otp_expired") return pick("ആ ലോഗിൻ ലിങ്കിന്റെ സമയം കഴിഞ്ഞു, അല്ലെങ്കിൽ ഉപയോഗിച്ചുകഴിഞ്ഞു. താഴെ പുതിയ കോഡ് ചോദിക്കൂ.", "That login link has expired or was already used. Ask for a new code below.");
  if (code.includes("verifier") || code === "bad_code_verifier")
    return pick("കോഡ് ചോദിച്ച അതേ ബ്രൗസറിൽ ലിങ്ക് തുറക്കൂ, അല്ലെങ്കിൽ 6 അക്ക കോഡ് ടൈപ്പ് ചെയ്യൂ.", "Open the login link in the same browser where you asked for it, or type the 6-digit code instead.");
  return pick("ആ ലോഗിൻ ലിങ്ക് പ്രവർത്തിച്ചില്ല. താഴെ പുതിയ കോഡ് ചോദിക്കൂ.", "That login link did not work. Ask for a new code below.");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  if (!supabaseReady()) redirect("/setup");
  const { next, error } = await searchParams;
  const en = (await getLang()) === "en";
  const msg = linkError(error, en);
  return (
    <section className="mx-auto max-w-md py-8">
      <h1 className="text-4xl">{en ? "Log in" : "ലോഗിൻ"}</h1>
      <p className="mt-2 text-mute">{en ? "We send a 6-digit code. No password." : "ഞങ്ങൾ 6 അക്ക കോഡ് അയയ്ക്കും. പാസ്‌വേഡ് വേണ്ട."}</p>
      {msg && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{msg}</p>}
      <LoginForm next={safeNext(next)} />
      {demoOn() && <DemoLogin />}
    </section>
  );
}
