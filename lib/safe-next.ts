/**
 * Where to go after login. Only a path on this site (with its query string), never another host:
 * "/admin/orders?status=stuck" is kept; "//evil.com", "/\evil.com", "https://evil.com", control characters fall back.
 */
export function safeNext(next: string | null | undefined, fallback = "/"): string {
  if (!next || next.length > 2000) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\") || /[\u0000-\u001f\u007f]/.test(next)) return fallback;
  try {
    const base = "http://same.invalid";
    const u = new URL(next, base);
    if (u.origin !== base) return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}

/** After admin login: only Admin Console pages (and never the login page itself). */
export function safeAdminNext(next: string | null | undefined): string {
  const n = safeNext(next, "/admin");
  return (n === "/admin" || n.startsWith("/admin/") || n.startsWith("/admin?")) && !n.startsWith("/admin/login") ? n : "/admin";
}
