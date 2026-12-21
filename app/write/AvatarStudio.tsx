"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageUp, Trash2 } from "lucide-react";
import { usePick } from "@/lib/i18n/client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Avatar } from "@/components/WriterCard";
import { setAvatar } from "./actions";

const OUT = 400; // saved size, square
const BOX = 240; // crop box on screen
const MAX = 1024 * 1024; // avatars bucket limit (0012)

/**
 * Optional profile picture: pick a photo, drag and zoom inside a square, save as 400 × 400 webp.
 * The browser uploads into avatars/<writer id>/ (0012 storage rules); the server action only links the file.
 * No picture: the letter circle, as before.
 */
export default function AvatarStudio({ userId, name, url, demo = false }: { userId: string; name: string; url: string | null; demo?: boolean }) {
  const tr = usePick();
  const router = useRouter();
  const [img, setImg] = useState<ImageBitmap | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  // draw the crop: the picture covers the square at zoom 1; offsets are in output pixels
  const draw = (c: HTMLCanvasElement, size: number) => {
    if (!img) return;
    const ctx = c.getContext("2d")!;
    const k = size / OUT;
    const s = (Math.max(OUT / img.width, OUT / img.height) * zoom);
    const w = img.width * s, h = img.height * s;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, ((OUT - w) / 2 + off.x) * k, ((OUT - h) / 2 + off.y) * k, w * k, h * k);
  };
  useEffect(() => { if (canvas.current) draw(canvas.current, OUT); });

  // keep the picture covering the square
  const clamp = (o: { x: number; y: number }, z = zoom) => {
    if (!img) return o;
    const s = Math.max(OUT / img.width, OUT / img.height) * z;
    const mx = Math.max(0, (img.width * s - OUT) / 2), my = Math.max(0, (img.height * s - OUT) / 2);
    return { x: Math.min(mx, Math.max(-mx, o.x)), y: Math.min(my, Math.max(-my, o.y)) };
  };

  async function pick(file: File | undefined) {
    setErr("");
    if (!file) return;
    if (!["image/webp", "image/png", "image/jpeg"].includes(file.type)) return setErr(tr("webp, png, jpeg ചിത്രം മാത്രം.", "Use a webp, png or jpeg picture."));
    if (file.size > 15 * MAX) return setErr(tr("ചിത്രം വളരെ വലുതാണ്.", "That picture is too large."));
    try { setImg(await createImageBitmap(file)); setZoom(1); setOff({ x: 0, y: 0 }); }
    catch { setErr(tr("ഈ ചിത്രം തുറക്കാനായില്ല.", "Could not open that picture.")); }
  }

  function save() {
    start(async () => {
      setErr("");
      try {
        const c = document.createElement("canvas");
        c.width = OUT; c.height = OUT; draw(c, OUT);
        let blob: Blob | null = null;
        for (const q of [0.88, 0.75, 0.6]) {
          blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", q));
          if (blob && blob.size <= MAX) break;
        }
        if (!blob || blob.size > MAX) throw new Error(tr("ചിത്രം 1 MB-ൽ കൂടുതലാണ്.", "The picture is over 1 MB."));
        const ext = blob.type === "image/webp" ? "webp" : "png";
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const sb = supabaseBrowser();
        const up = await sb.storage.from("avatars").upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
        if (up.error) throw new Error(up.error.message.includes("row-level security") || up.error.message.includes("not found")
          ? tr("ഈ അക്കൗണ്ടിൽ നിന്ന് ചിത്രം അപ്‌ലോഡ് ചെയ്യാനാകില്ല.", "You cannot upload a picture with this account.") : up.error.message);
        const e = await setAvatar(sb.storage.from("avatars").getPublicUrl(path).data.publicUrl);
        if (e) { await sb.storage.from("avatars").remove([path]); throw new Error(e); }
        setImg(null);
        router.refresh();
      } catch (e) { setErr(e instanceof Error ? e.message : tr("അപ്‌ലോഡ് പരാജയപ്പെട്ടു.", "Upload failed.")); }
    });
  }

  function remove() {
    start(async () => {
      const e = await setAvatar(null);
      if (e) setErr(e); else router.refresh();
    });
  }

  return (
    <div className="mt-3 rounded-md border border-rule bg-sheet p-4">
      <p className="lbl">{tr("പ്രൊഫൈൽ ചിത്രം (വേണമെങ്കിൽ)", "Profile picture (optional)")}</p>
      {img ? (
        <div className="mt-2 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
          <canvas ref={canvas} width={OUT} height={OUT} aria-label={tr("ചിത്രം നീക്കാൻ വലിക്കൂ", "Drag to move the picture")}
            className="touch-none cursor-grab rounded-full ring-1 ring-rule" style={{ width: BOX, height: BOX }}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }; }}
            onPointerMove={(e) => { const d = drag.current; if (!d) return; const k = OUT / BOX; setOff(clamp({ x: d.ox + (e.clientX - d.x) * k, y: d.oy + (e.clientY - d.y) * k })); }}
            onPointerUp={() => (drag.current = null)} />
          <div className="grid gap-3">
            <label className="text-sm">{tr("വലുപ്പം", "Zoom")}
              <input type="range" min={1} max={3} step={0.05} value={zoom} className="mt-1 block w-full max-w-60"
                onChange={(e) => { const z = Number(e.target.value); setZoom(z); setOff((o) => clamp(o, z)); }} /></label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={save} disabled={busy} className="btn btn-ink min-h-11">{busy ? tr("സേവ് ചെയ്യുന്നു…", "Saving…") : tr("ചിത്രം സേവ് ചെയ്യുക", "Save picture")}</button>
              <button type="button" onClick={() => setImg(null)} disabled={busy} className="btn btn-line min-h-11">{tr("റദ്ദാക്കുക", "Cancel")}</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <Avatar name={name} url={url} size={72} />
          {demo ? <span className="text-sm text-mute">{tr("ഡെമോ അക്കൗണ്ടിൽ ചിത്രം ചേർക്കാനാകില്ല.", "Demo account: adding a picture is off.")}</span> : <label className="btn btn-line min-h-11 cursor-pointer">
            <ImageUp size={18} aria-hidden /> {url ? tr("ചിത്രം മാറ്റുക", "Change picture") : tr("ചിത്രം ചേർക്കുക", "Add a picture")}
            <input type="file" accept="image/webp,image/png,image/jpeg" className="sr-only" disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>}
          {url && <button type="button" onClick={remove} disabled={busy} className="inline-flex min-h-11 items-center gap-1.5 text-sm text-danger underline"><Trash2 size={16} aria-hidden /> {tr("ചിത്രം നീക്കുക", "Remove picture")}</button>}
        </div>
      )}
      <p className="mt-2 text-xs text-mute">{tr("ചതുരത്തിൽ മുറിച്ച് 400 × 400 ആയി സേവ് ചെയ്യും. ചിത്രമില്ലെങ്കിൽ പേരിന്റെ ആദ്യാക്ഷരം കാണിക്കും.", "Cropped to a square and saved at 400 × 400. With no picture, the first letter of your name shows.")}</p>
      {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
    </div>
  );
}
