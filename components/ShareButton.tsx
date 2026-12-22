"use client";
import { useState } from "react";
import { Share2, Check } from "lucide-react";

/** Share a page: the phone's share sheet where there is one, else WhatsApp + copy link. No tracking. */
export default function ShareButton({ path, text, label, copied, whatsapp }: { path: string; text: string; label: string; copied: string; whatsapp: string }) {
  const [done, setDone] = useState(false);
  const url = () => `${window.location.origin}${path}`;
  async function share() {
    const u = url();
    if (navigator.share) {
      try { await navigator.share({ title: text, text, url: u }); return; } catch { /* closed: fall through to copy */ }
    }
    try { await navigator.clipboard.writeText(u); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* no clipboard */ }
  }
  return (
    <span className="inline-flex flex-wrap gap-2">
      <button type="button" onClick={share} className="btn btn-line min-h-11 px-3 text-sm">
        {done ? <Check size={16} aria-hidden /> : <Share2 size={16} aria-hidden />} {done ? copied : label}
      </button>
      <a className="btn btn-line min-h-11 px-3 text-sm" target="_blank" rel="noopener"
        href={`https://wa.me/?text=${encodeURIComponent(text + " ")}`}
        onClick={(e) => { e.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(`${text} ${url()}`)}`; }}>
        {whatsapp}
      </a>
    </span>
  );
}
