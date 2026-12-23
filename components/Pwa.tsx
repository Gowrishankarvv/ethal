"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/client";
import { readRecent } from "@/lib/prefs";
import { Download, Share, X } from "lucide-react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const DISMISS = "thaal:install-dismissed";

/**
 * Registers the service worker (production only) and offers "install the app":
 * Android/desktop Chrome → the browser's install prompt; iPhone Safari → short "Share → Add to Home Screen" help.
 * Only after the reader has opened a chapter; hidden for 30 days after dismiss; never inside the installed app.
 */
export default function Pwa() {
  const [bip, setBip] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);
  const path = usePathname();
  const t = useT();
  const card = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  // phones: the floating card waits until the reader has scrolled past the first screen (never over the mood cards)
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!show || past) return;
    const on = () => { if (window.scrollY > window.innerHeight) setPast(true); };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [show, past]);
  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setRoom(Math.ceil(el.getBoundingClientRect().height) + 16));
    ro.observe(el);
    return () => ro.disconnect();
  }, [show, path]);

  useEffect(() => {
    // after the page has loaded (never competes with first paint); root scope; sw.js itself never from HTTP cache
    let onLoad: (() => void) | undefined;
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production" && window.isSecureContext) {
      const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch((e) => console.warn("Offline support is not available in this browser:", e instanceof Error ? e.message : e));
      if (document.readyState === "complete") register();
      else { onLoad = register; window.addEventListener("load", onLoad, { once: true }); }
    }
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    let dismissed = false;
    try { dismissed = Date.now() - Number(localStorage.getItem(DISMISS) || 0) < 30 * 86_400_000; } catch {}
    // ask only readers who have already read something here, never on the first visit
    const keep = (e: Event) => { e.preventDefault(); (window as { __ithBip?: Event }).__ithBip = e; window.dispatchEvent(new Event("ith-bip")); };
    if (standalone || dismissed || readRecent().length === 0) {
      if (!standalone) window.addEventListener("beforeinstallprompt", keep);
      return () => { window.removeEventListener("beforeinstallprompt", keep); if (onLoad) window.removeEventListener("load", onLoad); };
    }
    const onBip = (e: Event) => { e.preventDefault(); setBip(e as BIP); setShow(true); (window as { __ithBip?: Event }).__ithBip = e; window.dispatchEvent(new Event("ith-bip")); };
    window.addEventListener("beforeinstallprompt", onBip);
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
    if (isIos) { setIos(true); setShow(true); }
    return () => { window.removeEventListener("beforeinstallprompt", onBip); if (onLoad) window.removeEventListener("load", onLoad); };
  }, []);

  const close = () => { setShow(false); try { localStorage.setItem(DISMISS, String(Date.now())); } catch {} };
  // not over the reading page, the login flow or the admin/writer tools
  if (!show || /^\/(s\/[^/]+\/\d+|login|admin|write|membership)/.test(path)) return null;
  // Mobile: a floating card above the bottom nav; a spacer after the footer, as tall as the card, adds room at the end
  // of the page, so the card never hides anything for good. Desktop: no floating; a plain card after the footer (covers nothing).
  return (
    <>
    <div aria-hidden className="sm:hidden" style={{ height: past ? room : 0 }} />
    <div ref={card} role="region" aria-label={t("pwa.region")}
      className={`fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md items-center gap-2 rounded-lg bg-sheet py-1.5 pl-3 pr-1 shadow-lg ring-1 ring-rule sm:static sm:mx-auto sm:mb-8 sm:flex sm:w-fit sm:gap-3 sm:p-3 sm:shadow-none ${past ? "flex" : "hidden"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={40} height={40} className="hidden rounded-lg sm:block" />
      <div className="min-w-0 flex-1 text-sm">
        {/* phones: one line (title, or the iPhone how-to); desktop: title + a second line */}
        <p className={`truncate font-bold ${ios ? "max-sm:hidden" : ""}`}>{t("pwa.title")}</p>
        {ios
          ? <p className="text-mute max-sm:line-clamp-2 max-sm:text-[13px] max-sm:leading-snug max-sm:text-ink"><Share size={14} className="inline align-[-2px]" aria-hidden /> {t("pwa.ios")}</p>
          : <p className="hidden text-mute sm:block">{t("pwa.android")}</p>}
      </div>
      {!ios && bip && (
        <button className="btn btn-ink min-h-10 shrink-0 px-3 py-1 text-sm" onClick={async () => { await bip.prompt(); await bip.userChoice; close(); }}>
          <Download size={16} aria-hidden /> {t("pwa.install")}
        </button>
      )}
      <button onClick={close} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center text-mute" aria-label={t("pwa.later")}><X size={18} /></button>
    </div>
    </>
  );
}
