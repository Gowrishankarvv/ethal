"use client";
import { useState } from "react";
import { canvasToFile } from "@/lib/cover-canvas";
import { supabaseBrowser } from "@/lib/supabase/client";

const MAX = 2 * 1024 * 1024;

/**
 * Banner picture: the admin's browser crops the middle to 2:3, saves 600 × 900 (webp), uploads it to
 * covers/banners/ and puts the URL in a hidden field. The server checks the URL points into that folder.
 */
export default function BannerImage({ initial }: { initial: string | null }) {
  const [url, setUrl] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function pick(file: File | undefined) {
    setErr("");
    if (!file) return;
    if (!["image/webp", "image/png", "image/jpeg"].includes(file.type)) return setErr("Use a webp, png or jpeg picture.");
    if (file.size > 8 * MAX) return setErr("Picture is too large (max 16 MB before resizing).");
    setBusy(true);
    try {
      const bmp = await createImageBitmap(file);
      const c = document.createElement("canvas");
      c.width = 600; c.height = 900;
      const want = 2 / 3, have = bmp.width / bmp.height;
      const sw = have > want ? bmp.height * want : bmp.width, sh = have > want ? bmp.height : bmp.width / want;
      c.getContext("2d")!.drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, 600, 900);
      const { blob, ext } = await canvasToFile(c);
      if (blob.size > MAX) throw new Error("Picture is over 2 MB after resizing.");
      const path = `banners/${crypto.randomUUID()}.${ext}`;
      const sb = supabaseBrowser();
      const up = await sb.storage.from("covers").upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (up.error) throw new Error(up.error.message.includes("row-level security") ? "Upload not allowed. Log in again with your 2FA code." : up.error.message);
      setUrl(sb.storage.from("covers").getPublicUrl(path).data.publicUrl);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-start gap-4">
      <input type="hidden" name="image_url" value={url} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="Banner picture" className="aspect-[2/3] w-20 rounded object-cover ring-1 ring-rule" />
        : <span className="flex aspect-[2/3] w-20 items-center justify-center rounded bg-wash p-1 text-center text-xs text-mute">Story cover or painted scene</span>}
      <div className="grid gap-2 text-sm">
        <label className="btn btn-line min-h-11 w-fit cursor-pointer">
          {busy ? "Uploading…" : url ? "Replace picture" : "Upload picture"}
          <input type="file" accept="image/webp,image/png,image/jpeg" className="sr-only" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {url && <button type="button" className="min-h-11 w-fit text-danger underline" onClick={() => setUrl("")}>Remove picture</button>}
        <span className="text-mute">Cropped to 2:3 (600 × 900). Max 2 MB.</span>
        {err && <span role="alert" className="text-danger">{err}</span>}
      </div>
    </div>
  );
}
