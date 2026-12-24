import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ROOT_DOMAIN, cookieOptions, supabaseReady, type Area } from "./lib/config";

const PROTECTED = ["/account", "/write", "/admin"];

function areaOf(host: string): Area {
  if (!ROOT_DOMAIN) return "main";
  if (host === `write.${ROOT_DOMAIN}`) return "write";
  if (host === `admin.${ROOT_DOMAIN}`) return "admin";
  return "main";
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const area = areaOf(host);

  // <domain>/admin → admin.<domain>/admin, <domain>/write → write.<domain>/write
  if (ROOT_DOMAIN && area === "main" && host.endsWith(ROOT_DOMAIN)) {
    const target = path.startsWith("/admin") ? "admin" : path.startsWith("/write") ? "write" : null;
    if (target) return NextResponse.redirect(`https://${target}.${ROOT_DOMAIN}${path}${request.nextUrl.search}`);
  }
  // admin.<domain>/ shows the admin page, write.<domain>/ shows the writer desk
  const rewriteTo = area !== "main" && path === "/" ? new URL(`/${area}${request.nextUrl.search}`, request.url) : null;
  const pass = () => (rewriteTo ? NextResponse.rewrite(rewriteTo, { request }) : NextResponse.next({ request }));
  const guardedPath = rewriteTo ? `/${area}` : path;
  // for server code: the page asked for (path + query) and the area. Set here, so a client cannot fake them.
  request.headers.set("x-ithal-url", path + request.nextUrl.search);
  request.headers.set("x-ithal-area", area);

  let response = pass();
  if (!supabaseReady()) {
    if (path.startsWith("/api/")) return NextResponse.json({ error: "Database not connected yet" }, { status: 503 });
    if (PROTECTED.some((p) => guardedPath.startsWith(p))) return new NextResponse("Ithal is not connected to its database yet.", { status: 503 });
    return response;
  }
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const code = request.nextUrl.searchParams.get("code");
  const guarded = PROTECTED.some((p) => guardedPath === p || guardedPath.startsWith(p + "/"));
  // Speed: a visitor with no login cookie has no session to refresh, and a background prefetch needs none either.
  // Skipping the call to Supabase here saves a network round trip on almost every request.
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  const isPrefetch = request.headers.get("next-router-prefetch") === "1" || request.headers.get("purpose") === "prefetch";
  if (!code && !guarded && (!hasSession || isPrefetch)) return response;
  if (code && path !== "/auth/callback") {
    const url = request.nextUrl.clone();
    url.searchParams.delete("code");
    const next = url.pathname + (url.search || "");
    url.pathname = "/auth/callback";
    url.search = `?code=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}`;
    return NextResponse.redirect(url);
  }
  const { data: { user } } = await supabase.auth.getUser();
  const isAdminLogin = guardedPath === "/admin/login";
  if (!user && !isAdminLogin && PROTECTED.some((p) => guardedPath === p || guardedPath.startsWith(p + "/"))) {
    const url = request.nextUrl.clone();
    // the admin console has its own login (password + 2FA); everything else uses the reader login
    url.pathname = guardedPath.startsWith("/admin") ? "/admin/login" : "/login";
    url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return response;
}

// Server-to-server webhooks (Razorpay, Supabase Send SMS hook) skip the proxy: no cookies, no redirects.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon|icon|icons/|manifest.webmanifest|sw.js|robots.txt|sitemap.xml|offline|api/payments/webhook|api/auth/sms-hook).*)"] };
