"use client";
import { useEffect, useState } from "react";
import { Bell, BellRing, Download, Share } from "lucide-react";
import { savePush } from "@/app/actions";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const ON = "ith_push_on";
const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
const toBytes = (b64u: string) => Uint8Array.from(atob(b64u.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64u.length % 4)) % 4)), (c) => c.charCodeAt(0));

/**
 * End of the last chapter: "tell me when the next one is out". Turning it on follows the writer and stores this
 * device's push subscription. iPhones get push only from the installed app, so Safari first shows how to install;
 * Android/desktop Chrome can install with one tap here too.
 */
export default function NotifyCard({ writerId, writer, loggedIn, loginHref, en, finished }: {
  writerId: string; writer: string; loggedIn: boolean; loginHref: string; en: boolean; finished: boolean;
}) {
  const p = (ml: string, e: string) => (en ? e : ml);
  const [state, setState] = useState<"hidden" | "ios" | "ask" | "on" | "denied">("hidden");
  const [bip, setBip] = useState<BIP | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!KEY) return; // push is not set up on this deployment
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const pushable = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    if (ios && !standalone) return setState("ios");
    if (!pushable) return;
    if (Notification.permission === "denied") return setState("denied");
    let on = false;
    try { on = Notification.permission === "granted" && localStorage.getItem(ON) === "1"; } catch { /* ok */ }
    setState(on ? "on" : "ask");
    if (!standalone) {
      const take = () => setBip(((window as { __ithBip?: Event }).__ithBip as BIP) ?? null);
      take();
      window.addEventListener("ith-bip", take);
      return () => window.removeEventListener("ith-bip", take);
    }
  }, []);

  async function turnOn() {
    if (!loggedIn) { window.location.href = loginHref; return; }
    setBusy(true); setMsg("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setState(perm === "denied" ? "denied" : "ask"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(KEY) }));
      const r = await savePush(sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } }, writerId);
      if (r.login) { window.location.href = loginHref; return; }
      if (!r.ok) { setMsg(r.error ?? ""); return; }
      try { localStorage.setItem(ON, "1"); } catch { /* ok */ }
      setState("on");
    } catch {
      setMsg(p("ഈ ബ്രൗസറിൽ ഇപ്പോൾ ഓൺ ചെയ്യാനായില്ല.", "Could not turn it on in this browser."));
    } finally { setBusy(false); }
  }

  if (state === "hidden") return null;
  const lead = finished
    ? p(`${writer}-ന്റെ അടുത്ത കഥ വരുമ്പോൾ ഫോണിൽ അറിയാം.`, `Hear on your phone when ${writer}'s next story is out.`)
    : p("അടുത്ത അധ്യായം വരുമ്പോൾ ഫോണിൽ അറിയാം.", "Hear on your phone when the next chapter is out.");
  return (
    <section aria-label={p("അറിയിപ്പുകൾ", "Notifications")} className="mt-6 rounded-[16px] bg-sheet/70 p-4 ring-1 ring-rule">
      {state === "on" ? (
        <p className="flex items-center gap-2 text-sm"><BellRing size={18} className="text-margin" aria-hidden /> {p("അറിയിപ്പുകൾ ഓണാണ്. പുതിയ അധ്യായം വരുമ്പോൾ ഈ ഫോണിൽ വരും.", "Notifications are on. New chapters will reach this phone.")}</p>
      ) : state === "ios" ? (
        <>
          <p className="flex items-center gap-2 font-semibold"><Bell size={18} aria-hidden /> {lead}</p>
          <p className="mt-1 text-sm text-mute">{p("ഐഫോണിൽ ഇതിന് ആദ്യം ഇതൾ ആപ്പ് ആക്കണം:", "On iPhone, first add Ithaal as an app:")}</p>
          <ol className="mt-2 grid gap-1 text-sm">
            <li>1. {p("താഴെയുള്ള", "Tap")} <Share size={15} className="inline align-[-2px]" aria-label="Share" /> {p("ബട്ടൺ തൊടൂ", "below")}</li>
            <li>2. {p("“Add to Home Screen” തിരഞ്ഞെടുക്കൂ", "Choose “Add to Home Screen”")}</li>
            <li>3. {p("ഹോം സ്ക്രീനിലെ ഇതൾ തുറന്ന് ഇവിടെ വീണ്ടും വരൂ", "Open Ithaal from the home screen and come back here")}</li>
          </ol>
        </>
      ) : state === "denied" ? (
        <p className="text-sm text-mute">{p("ഈ ബ്രൗസറിൽ അറിയിപ്പുകൾ തടഞ്ഞിരിക്കുന്നു. ബ്രൗസറിന്റെ സൈറ്റ് സെറ്റിംഗ്സിൽ നിന്ന് അനുവദിക്കാം.", "Notifications are blocked for this site. You can allow them in the browser's site settings.")}</p>
      ) : (
        <>
          <p className="flex items-center gap-2 font-semibold"><Bell size={18} aria-hidden /> {lead}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={turnOn} className="btn btn-ink min-h-11 flex-1">{p("അറിയിപ്പ് ഓൺ ചെയ്യാം", "Turn on notifications")}</button>
            {bip && <button type="button" onClick={async () => { await bip.prompt(); await bip.userChoice; setBip(null); }} className="btn btn-line min-h-11"><Download size={16} aria-hidden /> {p("ആപ്പ് ആക്കാം", "Install app")}</button>}
          </div>
          {!loggedIn && <p className="mt-2 text-xs text-mute">{p("ലോഗിൻ ചെയ്യേണ്ടിവരും.", "You will be asked to log in.")}</p>}
          <p role="status" className="mt-2 text-sm text-danger">{msg}</p>
        </>
      )}
    </section>
  );
}
