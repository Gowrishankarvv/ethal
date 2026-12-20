import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/");

export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  const code = url.searchParams.get("code");

  // Supabase sends ?error=...&error_code=... when a link is expired or already used
  let failed = url.searchParams.get("error_code") || url.searchParams.get("error");
  if (!failed && code) {
    const { error } = await (await createClient()).auth.exchangeCodeForSession(code);
    if (error) failed = error.code || "exchange_failed";
  } else if (!failed) failed = "no_code";

  if (failed) {
    const back = new URL("/login", url.origin);
    back.searchParams.set("error", failed);
    if (next !== "/") back.searchParams.set("next", next);
    return NextResponse.redirect(back);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
