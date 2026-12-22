"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ImageUp, Palette as PaletteIcon, Shuffle } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PALETTES, motifFor, type MotifKey } from "@/lib/cover-art";
import { canvasToFile, drawCover, TEMPLATES, W, H, type MakerChoice } from "@/lib/cover-canvas";
import { setCover } from "../actions";
import { THUMB_H, THUMB_W, thumbOf } from "@/lib/cover-thumb";
import { usePick } from "@/lib/i18n/client";

const MOTIF_NAMES: { v: MotifKey; ml: string; en: string }[] = [
  { v: "novel", ml: "നോവൽ", en: "Novel" }, { v: "short", ml: "ചെറുകഥ", en: "Short story" }, { v: "romance", ml: "പ്രണയം", en: "Romance" }, { v: "thriller", ml: "ത്രില്ലർ", en: "Thriller" },
  { v: "horror", ml: "ഭയം", en: "Horror" }, { v: "poems", ml: "കവിത", en: "Poems" }, { v: "kids", ml: "കുട്ടികൾ", en: "Kids" },
];
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Cover for one story: upload a picture (cropped to 2:3, saved as 800 × 1200) or make one from our templates.
 * The browser uploads into covers/<writer id>/ (0009 storage rules); the server action only links the file.
 */
export default function CoverStudio({ storyId, folder, title, writer, genre, demo }: {
  storyId: number; folder: string; title: string; writer: string; genre: string; demo: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"upload" | "make">("make");
  const tr = usePick();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // ---------- maker ----------
  const startMotif = motifFor(genre);
  const [choice, setChoice] = useState<MakerChoice>({ template: "top", motif: startMotif, palette: PALETTES[startMotif][0], flip: false });
  const makerRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (tab === "make" && makerRef.current) drawCover(makerRef.current, choice, title, writer).catch(() => {}); }, [tab, choice, title, writer]);

  // ---------- upload + crop ----------
  const cropRef = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const drawCrop = useCallback(() => {
    const cv = cropRef.current; if (!cv || !img) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d")!;
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom;
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    // keep the picture covering the whole frame
    const mx = (dw - W) / 2, my = (dh - H) / 2;
    const x = Math.max(-mx, Math.min(mx, off.x)), y = Math.max(-my, Math.min(my, off.y));
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, (W - dw) / 2 + x, (H - dh) / 2 + y, dw, dh);
  }, [img, zoom, off]);
  useEffect(drawCrop, [drawCrop]);

  function pick(f: File | undefined) {
    setMsg(null);
    if (!f) return;
    if (!TYPES.includes(f.type)) return setMsg({ ok: false, text: tr("JPG, PNG അല്ലെങ്കിൽ WebP ചിത്രം ഉപയോഗിക്കൂ.", "Use a JPG, PNG or WebP picture.") });
    if (f.size > 15_000_000) return setMsg({ ok: false, text: tr("ചിത്രം 15 MB-ൽ കൂടുതലാണ്. ചെറുത് തിരഞ്ഞെടുക്കൂ.", "That picture is over 15 MB. Pick a smaller one.") });
    const url = URL.createObjectURL(f);
    const i = new Image();
    i.onload = () => { setImg(i); setZoom(1); setOff({ x: 0, y: 0 }); };
    i.onerror = () => setMsg({ ok: false, text: tr("ഈ ചിത്രം തുറക്കാനായില്ല.", "This picture could not be opened.") });
    i.src = url;
  }
  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY }; (e.target as Element).setPointerCapture(e.pointerId); };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current || !cropRef.current) return;
    const k = W / cropRef.current.getBoundingClientRect().width;
    const dx = (e.clientX - drag.current.x) * k, dy = (e.clientY - drag.current.y) * k;
    drag.current = { x: e.clientX, y: e.clientY };
    setOff((o) => ({ x: o.x + dx, y: o.y + dy }));
  };

  // ---------- save ----------
  async function save(canvas: HTMLCanvasElement | null) {
    if (!canvas) return;
    setBusy(true); setMsg(null);
    try {
      const { blob, ext } = await canvasToFile(canvas);
      // a 300 × 450 copy for grids and strips (lib/cover-thumb.ts); only when it comes out in the same format
      const small = document.createElement("canvas");
      small.width = THUMB_W; small.height = THUMB_H;
      const sctx = small.getContext("2d");
      if (sctx) { sctx.imageSmoothingQuality = "high"; sctx.drawImage(canvas, 0, 0, THUMB_W, THUMB_H); }
      const thumb = sctx ? await canvasToFile(small).catch(() => null) : null;
      const withThumb = thumb?.ext === ext;
      const path = `${folder}/${storyId}-${Date.now().toString(36)}${withThumb ? "-t" : ""}.${ext}`;
      const sb = supabaseBrowser();
      const up = await sb.storage.from("covers").upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (up.error) throw new Error(up.error.message.includes("row-level security") ? tr("ഈ അക്കൗണ്ടിൽ നിന്ന് കവർ അപ്‌ലോഡ് ചെയ്യാനാകില്ല.", "You cannot upload covers with this account.") : up.error.message);
      const smPath = withThumb ? thumbOf(path) : null;
      if (smPath && thumb) {
        const t = await sb.storage.from("covers").upload(smPath, thumb.blob, { contentType: thumb.blob.type, cacheControl: "31536000", upsert: false });
        // no small copy: the cover still works with the full file, but its name must not promise one
        if (t.error) { await sb.storage.from("covers").remove([path]); throw new Error(t.error.message); }
      }
      const err = await setCover(storyId, sb.storage.from("covers").getPublicUrl(path).data.publicUrl);
      if (err) { await sb.storage.from("covers").remove([path, ...(smPath ? [smPath] : [])]); throw new Error(err); }
      setMsg({ ok: true, text: tr("കവർ സേവ് ചെയ്തു.", "Cover saved.") });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : tr("കവർ സേവ് ചെയ്യാനായില്ല.", "Could not save the cover.") });
    } finally { setBusy(false); }
  }
  function downloadPng() {
    makerRef.current?.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = `${title.trim() || "cover"}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  }

  const tabCls = (on: boolean) => `inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 font-semibold ${on ? "bg-ink text-on-ink" : "bg-wash text-ink"}`;
  const pill = (on: boolean) => `min-h-11 rounded-md px-3 text-sm ${on ? "bg-ink font-bold text-on-ink" : "bg-sheet ring-1 ring-rule"}`;
  return (
    <div className="mt-3 rounded-lg bg-sheet p-3 ring-1 ring-rule sm:p-4">
      <div className="grid grid-cols-2 gap-2 sm:flex" role="tablist">
        <button role="tab" aria-selected={tab === "make"} className={tabCls(tab === "make")} onClick={() => setTab("make")}><PaletteIcon size={18} aria-hidden /> {tr("ഉണ്ടാക്കുക", "Make")}<span className="hidden sm:inline">{tr("", " a cover")}</span></button>
        <button role="tab" aria-selected={tab === "upload"} className={tabCls(tab === "upload")} onClick={() => setTab("upload")}><ImageUp size={18} aria-hidden /> {tr("അപ്‌ലോഡ്", "Upload")}<span className="hidden sm:inline">{tr("", " a picture")}</span></button>
      </div>
      {demo && <p className="mt-3 text-sm text-mute">{tr("ഡെമോ അക്കൗണ്ട്: കവർ ഉണ്ടാക്കി PNG ഡൗൺലോഡ് ചെയ്യാം, സേവ് ചെയ്യാനാകില്ല.", "Demo account: you can try the maker and download a PNG, but saving is off.")}</p>}

      {tab === "make" ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-[13rem_1fr]">
          <canvas ref={makerRef} width={W} height={H} className="mx-auto aspect-[2/3] w-44 rounded-[3px_8px_8px_3px] shadow-md sm:w-52" aria-label={tr("കവർ പ്രിവ്യൂ", "Cover preview")} />
          <div className="grid content-start gap-3">
            <fieldset><legend className="lbl">{tr("രൂപം", "Template")}</legend>
              <div className="flex flex-wrap gap-1.5">{TEMPLATES.map((t) => (
                <button key={t.v} type="button" aria-pressed={choice.template === t.v} className={pill(choice.template === t.v)} onClick={() => setChoice({ ...choice, template: t.v })}>
                  {tr(t.ml, t.en)}</button>))}</div></fieldset>
            <fieldset><legend className="lbl">{tr("ചിത്രം", "Picture")}</legend>
              <div className="flex flex-wrap gap-1.5">{MOTIF_NAMES.map((m) => (
                <button key={m.v} type="button" aria-pressed={choice.motif === m.v} className={pill(choice.motif === m.v)}
                  onClick={() => setChoice({ ...choice, motif: m.v, palette: PALETTES[m.v][0] })}>{tr(m.ml, m.en)}</button>))}
                <button type="button" className={pill(false)} onClick={() => setChoice({ ...choice, flip: !choice.flip })} aria-label={tr("ചിത്രം തിരിക്കുക", "Mirror the picture")}><Shuffle size={16} aria-hidden /></button>
              </div></fieldset>
            <fieldset><legend className="lbl">{tr("നിറങ്ങൾ", "Colours")}</legend>
              <div className="flex flex-wrap gap-2">{PALETTES[choice.motif].map((p, i) => (
                <button key={i} type="button" aria-pressed={choice.palette === p} aria-label={tr(`നിറം ${i + 1}`, `Colours ${i + 1}`)} onClick={() => setChoice({ ...choice, palette: p })}
                  className={`size-11 rounded-full ${choice.palette === p ? "ring-[3px] ring-ink ring-offset-2 ring-offset-sheet" : "ring-1 ring-rule"}`}
                  style={{ background: `linear-gradient(135deg, ${p[0]} 0 45%, ${p[2]} 45% 70%, ${p[1]} 70%)` }} />))}</div></fieldset>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy || demo} onClick={() => save(makerRef.current)} className="btn btn-ink min-h-11">{busy ? tr("സേവ് ചെയ്യുന്നു…", "Saving…") : tr("കവറാക്കുക", "Use as cover")}</button>
              <button type="button" onClick={downloadPng} className="btn btn-line min-h-11"><Download size={18} aria-hidden /> {tr("PNG ഡൗൺലോഡ്", "Download PNG")}</button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-[13rem_1fr]">
          {img ? (
            <canvas ref={cropRef} width={W} height={H} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)}
              className="mx-auto aspect-[2/3] w-44 cursor-grab touch-none rounded-[3px_8px_8px_3px] shadow-md sm:w-52" aria-label={tr("ചിത്രം നീക്കാൻ വലിക്കുക", "Drag to move the picture")} />
          ) : (
            <label className="mx-auto flex aspect-[2/3] w-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-rule p-3 text-center text-sm text-mute sm:w-52">
              <ImageUp size={28} aria-hidden /> {tr("ചിത്രം തിരഞ്ഞെടുക്കുക", "Choose a picture")}<span className="text-xs">JPG, PNG, WebP</span>
              <input type="file" accept={TYPES.join(",")} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            </label>
          )}
          <div className="grid content-start gap-3 text-sm">
            <p className="text-mute">{tr("പുസ്തക രൂപം 2:3. ചിത്രം നീക്കാൻ വലിക്കുക, വലുതാക്കാൻ സ്ലൈഡർ. 800 × 1200 ആയി (2 MB-ൽ താഴെ) സേവ് ആകും. നിങ്ങൾ ഉണ്ടാക്കിയതോ ഉപയോഗിക്കാൻ അവകാശമുള്ളതോ ആയ ചിത്രങ്ങൾ മാത്രം.", "Book shape 2:3. Drag the picture to move it, use the slider to zoom. It is saved as 800 × 1200 (under 2 MB). Use only pictures you made or have the right to use.")}</p>
            {img && <>
              <label><span className="lbl">{tr("വലുതാക്കുക", "Zoom")}</span>
                <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-[var(--color-ink)]" /></label>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy || demo} onClick={() => save(cropRef.current)} className="btn btn-ink min-h-11">{busy ? tr("സേവ് ചെയ്യുന്നു…", "Saving…") : tr("കവറാക്കുക", "Use as cover")}</button>
                <label className="btn btn-line min-h-11 cursor-pointer">{tr("മറ്റൊരു ചിത്രം", "Another picture")}
                  <input type="file" accept={TYPES.join(",")} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} /></label>
              </div>
            </>}
          </div>
        </div>
      )}
      {msg && <p role={msg.ok ? "status" : "alert"} className={`mt-3 rounded-md p-3 text-sm font-semibold ${msg.ok ? "bg-wash text-ok" : "bg-danger/10 text-danger"}`}>{msg.text}</p>}
    </div>
  );
}
