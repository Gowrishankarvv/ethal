import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

// one-time email links verified by hash (Supabase "token_hash" links, e.g. from auth.admin.generateLink)
const OTP_TYPES: EmailOtpType[] = ["magiclink", "email", "signup", "invite", "recovery", "email_change"];

const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/");

export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  // Supabase sends ?error=...&error_code=... when a link is expired or already used
  let failed = url.searchParams.get("error_code") || url.searchParams.get("error");
  if (!failed && code) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(code);
    if (error) failed = error.code || "exchange_failed";
  } else if (!failed && tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await (await createClient()).auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) failed = error.code || "verify_failed";
  } else if (!failed) failed = "no_code";

  if (failed) {
    const back = new URL("/login", url.origin);
    back.searchParams.set("error", failed);
    if (next !== "/") back.searchParams.set("next", next);
    return NextResponse.redirect(back);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
