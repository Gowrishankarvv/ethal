/** Brand. Change the name here once it is decided. */
export const SITE = {
  name: "Thaal",
  nameMl: "താൾ",
  tagline: "പുതിയ മലയാളം കഥകൾ, ഒരു താളിൽ നിന്ന് അടുത്തതിലേക്ക്",
  taglineEn: "New Malayalam stories, one page at a time",
};

/** True once Supabase keys are in .env.local. Until then the site runs on sample stories. */
export const supabaseReady = () =>
  !!process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("https://") &&
  (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length ?? 0) > 20;

export const paymentsReady = () => !!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && !!process.env.RAZORPAY_KEY_SECRET;

export const WRITER_COLS = "id, slug, pen_name, bio, avatar_url, instagram, active, followers_count, monetization_status";

/**
 * Separate addresses once a domain is set (NEXT_PUBLIC_ROOT_DOMAIN=thaal.in):
 * thaal.in = readers, write.thaal.in = writers, admin.thaal.in = super admin.
 * Without it (localhost), everything stays on one address with /write and /admin.
 */
export const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
export type Area = "main" | "write" | "admin";
export function areaHref(area: Area, path = "/") {
  if (!ROOT_DOMAIN) return area === "main" ? path : `/${area}${path === "/" ? "" : path}`;
  const host = area === "main" ? ROOT_DOMAIN : `${area}.${ROOT_DOMAIN}`;
  return `https://${host}${path}`;
}
/** Share the login across the three subdomains. */
export const cookieOptions = ROOT_DOMAIN ? { domain: `.${ROOT_DOMAIN}` } : undefined;
