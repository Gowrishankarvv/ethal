import type { MetadataRoute } from "next";
import { supabaseReady } from "@/lib/config";
import { siteUrl } from "@/lib/legal";
import { adminClient } from "@/lib/supabase/server";

export const revalidate = 3600;

/** Public pages, every published story and every active writer. Only public columns are read. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const fixed = ["", "/stories", "/writers", "/membership", "/become-a-writer", "/terms", "/privacy", "/refunds", "/contact"]
    .map((p) => ({ url: `${base}${p}`, changeFrequency: (p ? "weekly" : "daily") as "weekly" | "daily", priority: p ? 0.5 : 1 }));
  if (!supabaseReady()) return fixed;
  const sb = adminClient();
  const [{ data: stories }, { data: writers }] = await Promise.all([
    sb.from("stories").select("slug, updated_at").eq("status", "published").order("updated_at", { ascending: false }).limit(5000),
    sb.from("writers").select("slug").eq("active", true).limit(5000),
  ]);
  return [
    ...fixed,
    ...(stories ?? []).map((s) => ({ url: `${base}/s/${s.slug}`, lastModified: s.updated_at ? new Date(s.updated_at) : undefined, priority: 0.8 })),
    ...(writers ?? []).map((w) => ({ url: `${base}/w/${w.slug}`, priority: 0.6 })),
  ];
}
