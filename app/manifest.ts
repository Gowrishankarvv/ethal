import type { MetadataRoute } from "next";
import { SITE } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.nameMl} · ${SITE.name}`,
    short_name: SITE.nameMl,
    description: SITE.taglineEn,
    lang: "ml",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    background_color: "#fbfbf8",
    theme_color: "#fbfbf8",
    categories: ["books", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
