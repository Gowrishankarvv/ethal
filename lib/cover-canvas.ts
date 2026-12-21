"use client";
/**
 * Cover maker drawing (browser only): the same art as components/Cover.tsx (lib/cover-art.ts), drawn into an
 * 800 × 1200 canvas with the title in Manjari, so a writer can save it as their cover or download a PNG.
 */
import { coverArt, titleSize, INK, type CoverSpec, type MotifKey, type Palette, type TitleLayout } from "./cover-art";

export const W = 800, H = 1200;
export type Template = "top" | "bottom" | "band" | "minimal" | "frame" | "split";
export const TEMPLATES: { v: Template; ml: string; en: string }[] = [
  { v: "top", ml: "മുകളിൽ", en: "Title on top" },
  { v: "bottom", ml: "താഴെ", en: "Title below" },
  { v: "band", ml: "നടുവിൽ", en: "Middle band" },
  { v: "minimal", ml: "ലളിതം", en: "Plain" },
  { v: "frame", ml: "ചട്ടം", en: "Frame" },
  { v: "split", ml: "പകുതി", en: "Half block" },
];
export type MakerChoice = { template: Template; motif: MotifKey; palette: Palette; flip: boolean };

const artLayout: Record<Template, TitleLayout> = { top: "top", bottom: "bottom", band: "band", minimal: "top", frame: "top", split: "bottom" };

function svgFor(c: MakerChoice) {
  const spec: CoverSpec = { motif: c.motif, palette: c.palette, layout: artLayout[c.template], flip: c.flip, scale: 1, id: "mk" };
  let inner = coverArt(spec);
  if (c.template === "minimal") {
    const [a, b] = c.palette;
    inner = `<defs><linearGradient id="mkb" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
      `<linearGradient id="mks" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>` +
      `<rect width="200" height="300" fill="url(#mkb)"/><rect width="14" height="300" fill="url(#mks)"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="${W}" height="${H}" preserveAspectRatio="none">${inner}</svg>`;
}

function loadSvg(svg: string) {
  return new Promise<HTMLImageElement>((ok, bad) => {
    const img = new Image();
    img.onload = () => ok(img); img.onerror = bad;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

/** Break text into lines that fit `max` px; never cuts inside a word. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const last = lines.at(-1);
    if (last && ctx.measureText(`${last} ${word}`).width <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export async function drawCover(canvas: HTMLCanvasElement, c: MakerChoice, title: string, writer: string) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const t = title.trim() || "കഥയുടെ പേര്";
  await Promise.all([document.fonts.load(`700 60px Manjari`, t), document.fonts.load(`400 40px Manjari`, writer || "a")]);
  ctx.drawImage(await loadSvg(svgFor(c)), 0, 0, W, H);

  const light = c.palette[4] === "light";
  const ink = INK[c.palette[4]];
  const centred = c.template === "minimal" || c.template === "frame";
  const left = centred ? W * 0.1 : W * 0.13, right = W * (centred ? 0.9 : 0.92), max = right - left;

  // title size: as on the site, larger for the plain template; shrink until every word fits and ≤ 4 lines
  let px = (titleSize(t) / 100) * W * (c.template === "minimal" ? 1.25 : 1);
  let lines: string[] = [];
  for (let i = 0; i < 30; i++) {
    ctx.font = `700 ${px}px Manjari`;
    lines = wrap(ctx, t, max);
    if (lines.length <= 4 && lines.every((l) => ctx.measureText(l).width <= max)) break;
    px *= 0.93;
  }
  const lh = px * 1.28, wpx = W * 0.075, gap = writer ? W * 0.03 : 0;
  const blockH = lines.length * lh + (writer ? gap + wpx * 1.3 : 0);
  const top = { top: H * 0.11, frame: H * 0.13, bottom: H * 0.9 - blockH, split: H * 0.62 + (H * 0.38 - blockH) / 2, band: (H - blockH) / 2, minimal: (H - blockH) / 2 }[c.template];

  // backing so the text stays readable on any art
  const scrim = light ? "rgba(0,0,0,.38)" : "rgba(255,255,255,.5)";
  if (c.template === "split") {
    ctx.fillStyle = c.palette[1]; ctx.fillRect(0, H * 0.62, W, H * 0.38);
  } else if (c.template !== "minimal") {
    const y0 = c.template === "bottom" ? top - H * 0.12 : c.template === "band" ? top - H * 0.08 : 0;
    const y1 = c.template === "bottom" ? H : c.template === "band" ? top + blockH + H * 0.08 : top + blockH + H * 0.12;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    if (c.template === "band") { g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.22, scrim); g.addColorStop(0.78, scrim); g.addColorStop(1, "rgba(0,0,0,0)"); }
    else if (c.template === "bottom") { g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, scrim); }
    else { g.addColorStop(0, scrim); g.addColorStop(1, "rgba(0,0,0,0)"); }
    ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
  }
  if (c.template === "frame") {
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.85; ctx.lineWidth = 5;
    ctx.strokeRect(W * 0.1, H * 0.05, W * 0.84, H * 0.9); ctx.globalAlpha = 1;
  }

  ctx.fillStyle = ink; ctx.textBaseline = "top"; ctx.textAlign = centred ? "center" : "left";
  ctx.shadowColor = light ? "rgba(0,0,0,.45)" : "transparent"; ctx.shadowBlur = light ? 8 : 0; ctx.shadowOffsetY = light ? 2 : 0;
  const x = centred ? (left + right) / 2 : left;
  ctx.font = `700 ${px}px Manjari`;
  lines.forEach((l, i) => ctx.fillText(l, x, top + i * lh + (lh - px) / 2));
  if (writer) {
    ctx.font = `400 ${wpx}px Manjari`; ctx.globalAlpha = 0.9;
    const wl = wrap(ctx, writer, max)[0] ?? writer;
    ctx.fillText(wl, x, top + lines.length * lh + gap);
    ctx.globalAlpha = 1;
  }
  ctx.shadowColor = "transparent";
}

/** Canvas → image file under the 2 MB bucket limit: webp where the browser can, else jpeg. */
export async function canvasToFile(canvas: HTMLCanvasElement): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  const blob = (type: string, q: number) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q));
  for (const q of [0.86, 0.75, 0.62]) {
    const b = await blob("image/webp", q);
    if (b && b.type === "image/webp" && b.size <= 2_000_000) return { blob: b, ext: "webp" };
    if (b && b.type === "image/webp") continue;
    const j = await blob("image/jpeg", q + 0.04);
    if (j && j.size <= 2_000_000) return { blob: j, ext: "jpg" };
  }
  throw new Error("The cover image is too large.");
}
