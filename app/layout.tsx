import Link from "@/components/Link";
import type { Metadata, Viewport } from "next";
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
        {/* the interface font every page paints with first (fonts are declared in globals.css). Only 400: on slow
            networks a second 62 KB preload held back the first-screen pictures; bold loads when used (font-display: swap) */}
        <link rel="preload" href="/fonts/manjari-ml-400.v1.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {lang === "en" && <link rel="preload" href="/fonts/manjari-latin-400.v1.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />}
      </head>
      <body className="min-h-dvh" suppressHydrationWarning>
        <LangProvider lang={lang}>
        {/* keyboard users: first Tab stop jumps over the header */}
        <a href="#main" className="sr-only z-[60] rounded-md bg-ink px-4 py-3 font-bold text-on-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-3"><L ml="ഉള്ളടക്കത്തിലേക്ക് പോകൂ" en="Skip to content" /></a>
        <Header />
        <main id="main" tabIndex={-1} className="mx-auto outline-none w-full min-w-0 max-w-6xl px-4 pb-16 sm:px-6">{children}</main>
        <footer className="mx-auto max-w-6xl border-t border-rule px-4 pb-28 pt-8 text-sm text-mute sm:px-6 sm:pb-8">
          <p><L ml={`${SITE.nameMl} · ${SITE.tagline}`} en={`${SITE.name} · ${SITE.taglineEn}`} /></p>
          <p className="mt-1"><Link className="underline" href="/write"><L ml="എഴുത്തുകാർക്ക്" en="For writers" /></Link></p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Link href="/terms"><L ml="നിബന്ധനകൾ" en="Terms" /></Link>
            <Link href="/privacy"><L ml="സ്വകാര്യത" en="Privacy" /></Link>
            <Link href="/refunds"><L ml="റീഫണ്ട്" en="Refunds" /></Link>
            <Link href="/shipping"><L ml="ഷിപ്പിങ്" en="Shipping" /></Link>
            <Link href="/contact"><L ml="ബന്ധപ്പെടുക" en="Contact" /></Link>
            <span>© {new Date().getFullYear()} IGORAZA PRIVATE LIMITED</span>
          </p>
        </footer>
        <Pwa />
        </LangProvider>
      </body>
    </html>
  );
}
