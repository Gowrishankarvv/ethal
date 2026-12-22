import { NextResponse, type NextRequest } from "next/server";

/** Invite link /i/<code>: remember the code for 30 days, then show the home page. Claimed on the new reader's name screen. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const res = NextResponse.redirect(new URL("/?invited=1", req.url));
  if (/^[0-9a-f]{8,12}$/.test(code)) {
    res.cookies.set("ith_ref", code, { maxAge: 60 * 60 * 24 * 30, httpOnly: true, sameSite: "lax", secure: true, path: "/" });
  }
  return res;
}
