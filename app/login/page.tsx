import LoginForm from "./LoginForm";
import DemoLogin from "./DemoLogin";
import { demoOn } from "@/lib/demo-login";
import { supabaseReady } from "@/lib/config";
import { redirect } from "next/navigation";

/** Why a login link did not work, in words a reader understands. */
function linkError(code?: string) {
  if (!code) return null;
  if (code === "demo_unavailable") return "The demo account is not available right now. Log in with your email instead.";
  if (code === "otp_expired") return "That login link has expired or was already used. Ask for a new code below.";
  if (code.includes("verifier") || code === "bad_code_verifier")
    return "Open the login link in the same browser where you asked for it, or type the 6-digit code instead.";
  return "That login link did not work. Ask for a new code below.";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  if (!supabaseReady()) redirect("/setup");
  const { next, error } = await searchParams;
  const msg = linkError(error);
  return (
    <section className="mx-auto max-w-md py-8">
      <h1 className="text-4xl">Log in</h1>
      <p className="mt-2 text-mute">We send a 6-digit code. No password.</p>
      {msg && <p role="alert" className="mt-4 rounded-md bg-margin/10 p-3 text-sm font-semibold text-margin">{msg}</p>}
      <LoginForm next={next && next.startsWith("/") && !next.startsWith("//") ? next : "/"} />
      {demoOn() && <DemoLogin />}
    </section>
  );
}
