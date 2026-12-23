import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/legal";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/write", "/admin", "/account", "/api/", "/auth", "/login", "/i/"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
