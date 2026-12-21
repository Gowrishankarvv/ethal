import type { Metadata, Viewport } from "next";
import "@fontsource-variable/source-serif-4/opsz.css";
import "@fontsource/hanken-grotesk/400.css";
import "@fontsource/hanken-grotesk/600.css";
import "@fontsource/hanken-grotesk/700.css";
import "@fontsource/manjari/400.css";
import "@fontsource/manjari/700.css";
import "@fontsource/noto-serif-malayalam/400.css";
import "@fontsource/noto-serif-malayalam/500.css";
// members' extra reading font: the file downloads only when a member picks it
import "@fontsource/gayathri/400.css";
import "./globals.css";
import { SITE } from "@/lib/config";
import Header from "@/components/Header";
import { PREFS_SCRIPT } from "@/lib/prefs";
import Pwa from "@/components/Pwa";
import { getLang } from "@/lib/i18n/server";
import { LangProvider, L } from "@/lib/i18n/client";

export const metadata: Metadata = {
  title: `${SITE.name}: ${SITE.taglineEn}`,
  description: "Read new Malayalam novels and stories from independent writers. First chapters free, one small monthly membership opens everything.",
  appleWebApp: { capable: true, title: SITE.nameMl, statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#fbfbf8" }, { media: "(prefers-color-scheme: dark)", color: "#12161d" }],
  width: "device-width", initialScale: 1, viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} data-theme="auto" data-accent="ithal" suppressHydrationWarning>
      <head>
        {/* reader settings (theme, text size) before first paint: no flash */}
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body className="min-h-dvh" suppressHydrationWarning>
        <LangProvider lang={lang}>
        <Header />
        <main className="mx-auto w-full min-w-0 max-w-6xl px-4 pb-16 sm:px-6">{children}</main>
        <footer className="mx-auto max-w-6xl border-t border-rule px-4 pb-28 pt-8 text-sm text-mute sm:px-6 sm:pb-8">
          <p><L ml={`${SITE.nameMl} · ${SITE.tagline}`} en={`${SITE.name} · ${SITE.taglineEn}`} /></p>
          <p className="mt-1"><a className="underline" href="/write"><L ml="എഴുത്തുകാർക്ക്" en="For writers" /></a></p>
        </footer>
        <Pwa />
        </LangProvider>
      </body>
    </html>
  );
}
