/**
 * Generated book covers, v2. Pure functions, no React, so the same art serves the server-rendered <Cover>,
 * the writer's Cover maker (live preview + PNG export) and tests.
 *
 * A cover = genre motif (original SVG drawing) + palette + title layout + motif variant, all picked from a
 * hash of title and writer, so a story always gets the same cover and covers in one genre look different.
 * The art never contains user text: titles are drawn by the caller (HTML in <Cover>, canvas in the maker).
 * Box: 200 × 300 (2:3 book).
 */
import { genreOf } from "./genres";

export type Ink = "light" | "dark";
/** [top colour, bottom colour, motif main, motif accent, text ink] */
export type Palette = readonly [string, string, string, string, Ink];
export type TitleLayout = "top" | "bottom" | "band";
export type MotifKey = "romance" | "thriller" | "poems" | "horror" | "novel" | "kids" | "short";

export const PALETTES: Record<MotifKey, readonly Palette[]> = {
  romance: [
    ["#7a1f3d", "#b8304f", "#ffd1dc", "#f7a8b8", "light"],
    ["#4a1942", "#93306a", "#ffc6e0", "#ff8fab", "light"],
    ["#8c2f39", "#3d0c11", "#ffb4a2", "#e5989b", "light"],
    ["#5b2a86", "#a23b63", "#ffd6e8", "#f49cbb", "light"],
    ["#7f1d1d", "#a64a0a", "#fde68a", "#fca5a5", "light"],
    ["#2d1b4e", "#7e3460", "#f9c6d3", "#c98bb9", "light"],
    ["#fde2e4", "#f8c8d8", "#c9184a", "#ff8fa3", "dark"],
    ["#9d174d", "#4c0519", "#fecdd3", "#fb7185", "light"],
    ["#ffe5d9", "#ffcad4", "#d6336c", "#f08080", "dark"],
  ],
  thriller: [
    ["#0b132b", "#1c2541", "#f4d35e", "#5bc0be", "light"],
    ["#0f2027", "#2c5364", "#ffd166", "#e0e1dd", "light"],
    ["#1b1b2f", "#162447", "#e43f5a", "#f6f6f6", "light"],
    ["#10002b", "#3c096c", "#ffd60a", "#c77dff", "light"],
    ["#0d1b2a", "#34495f", "#f2a541", "#e0e1dd", "light"],
    ["#212529", "#41464b", "#ffbe0b", "#ced4da", "light"],
    ["#03045e", "#025f92", "#ffd166", "#caf0f8", "light"],
    ["#2b2d42", "#6e0601", "#ef233c", "#edf2f4", "light"],
    ["#e9ecef", "#b8c0c8", "#1d3557", "#e63946", "dark"],
  ],
  poems: [
    ["#3a5a40", "#4a6d4a", "#dad7cd", "#a3b18a", "light"],
    ["#5f0f40", "#9a031e", "#fb8b24", "#f6c28b", "light"],
    ["#283618", "#55602f", "#fefae0", "#dda15e", "light"],
    ["#fefae0", "#f5e3bd", "#bc6c25", "#606c38", "dark"],
    ["#22223b", "#4a4e69", "#f2e9e4", "#c9ada7", "light"],
    ["#5a3720", "#8c4727", "#ffe8d6", "#f4a261", "light"],
    ["#1d3557", "#3a6886", "#f1faee", "#a8dadc", "light"],
    ["#f1e4d1", "#e6d0ad", "#8a5a2b", "#4f772d", "dark"],
    ["#4a1c40", "#6e3486", "#f8e1b5", "#e9c46a", "light"],
  ],
  horror: [
    ["#3a1a38", "#0b0b0b", "#050505", "#ee4540", "light"],
    ["#26382a", "#050a05", "#020402", "#c3f73a", "light"],
    ["#4a1b1e", "#0d0d0d", "#000000", "#ffba08", "light"],
    ["#1f2f52", "#000000", "#000000", "#e5e5e5", "light"],
    ["#3b2358", "#08060d", "#000000", "#b8f2e6", "light"],
    ["#4a4e69", "#111111", "#0a0a0a", "#f94144", "light"],
    ["#4d0000", "#000000", "#000000", "#ff4d4d", "light"],
    ["#34421f", "#000000", "#000000", "#fefae0", "light"],
  ],
  novel: [
    ["#1e3a5f", "#3d5a80", "#ee6c4d", "#e0fbfc", "light"],
    ["#3d405b", "#5c3d2e", "#f2cc8f", "#e07a5f", "light"],
    ["#1b4332", "#2d6a4f", "#d8f3dc", "#f4a261", "light"],
    ["#432818", "#8a4f25", "#ffe6a7", "#bb9457", "light"],
    ["#003049", "#264653", "#fcbf49", "#f77f00", "light"],
    ["#590d22", "#800f2f", "#ffccd5", "#ff8fa3", "light"],
    ["#edf6f9", "#ffddd2", "#006d77", "#e29578", "dark"],
    ["#2b2d42", "#3a506b", "#f4a261", "#e9c46a", "light"],
    ["#f6f1e9", "#e9dcc9", "#3d5a80", "#c1121f", "dark"],
  ],
  kids: [
    ["#3a0ca3", "#7209b7", "#ffd60a", "#f72585", "light"],
    ["#023e8a", "#026aa7", "#ffd166", "#ffffff", "light"],
    ["#a4133c", "#5a0c8f", "#ffd60a", "#ffffff", "light"],
    ["#fff3b0", "#ffd6a5", "#e76f51", "#2a9d8f", "dark"],
    ["#1b4332", "#2d6a4f", "#ffd60a", "#95d5b2", "light"],
    ["#5a189a", "#8a3fd1", "#ffea00", "#ffb3c6", "light"],
    ["#caf0f8", "#ade8f4", "#f77f00", "#023e8a", "dark"],
    ["#14213d", "#3c096c", "#fca311", "#e5e5e5", "light"],
  ],
  short: [
    ["#6f1d1b", "#432818", "#ffe6a7", "#bb9457", "light"],
    ["#283d3b", "#1a5f64", "#edddd4", "#c44536", "light"],
    ["#3d348b", "#2b2d42", "#f7b801", "#f18701", "light"],
    ["#f4f1de", "#e9d8a6", "#3d405b", "#e07a5f", "dark"],
    ["#354f52", "#2f3e46", "#cad2c5", "#f4a261", "light"],
    ["#6b4530", "#8a5a3b", "#ede0d4", "#e6ccb2", "light"],
    ["#1a535c", "#0b3c49", "#ffe66d", "#ff6b6b", "light"],
    ["#fdf0d5", "#f3d5b5", "#780000", "#003049", "dark"],
  ],
};

const MOTIF_OF: Record<string, MotifKey> = {
  Novel: "novel", "Short story": "short", Thriller: "thriller", Romance: "romance", Horror: "horror", Poems: "poems", Kids: "kids",
};
export const motifFor = (genre?: string | null): MotifKey => MOTIF_OF[genreOf(genre)?.value ?? ""] ?? "novel";

/** FNV-1a, 32 bit: stable across server and browser. */
export function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

export type CoverSpec = { motif: MotifKey; palette: Palette; layout: TitleLayout; flip: boolean; scale: number; id: string };
const LAYOUTS: TitleLayout[] = ["top", "bottom", "band"];
const SCALES = [0.92, 1, 1.08];

/** The cover a story gets automatically. Cover maker passes explicit choices instead. */
export function pickCover(title: string, writer: string | null | undefined, genre: string | null | undefined): CoverSpec {
  const motif = motifFor(genre);
  const h = hash(`${title}\u0000${writer ?? ""}`);
  const pals = PALETTES[motif];
  return {
    motif, palette: pals[h % pals.length], layout: LAYOUTS[(h >>> 8) % 3], flip: ((h >>> 12) & 1) === 1,
    scale: SCALES[(h >>> 14) % 3], id: `cv${h.toString(36)}`,
  };
}

// ---------- motifs: drawn in a 200 × 170 box ----------
const drop = (x: number, y: number, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0C2.6 4.4 4 7 4 9.2A4 4 0 0 1-4 9.2C-4 7-2.6 4.4 0 0Z"/>`;
const star5 = (cx: number, cy: number, r: number) => {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  });
  return `<polygon points="${p.join(" ")}"/>`;
};
const sparkle = (x: number, y: number, r: number) => `<path transform="translate(${x} ${y})" d="M0 ${-r}Q${r * 0.15} ${-r * 0.15} ${r} 0Q${r * 0.15} ${r * 0.15} 0 ${r}Q${-r * 0.15} ${r * 0.15} ${-r} 0Q${-r * 0.15} ${-r * 0.15} 0 ${-r}Z"/>`;
const flower = (cx: number, cy: number, s: number, m1: string, m2: string) =>
  `<g transform="translate(${cx} ${cy}) scale(${s})">${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse rx="11" ry="24" cy="-20" transform="rotate(${a})" fill="${m1}" opacity=".92"/>`).join("")}<circle r="10" fill="${m2}"/><circle r="4" fill="${m1}" opacity=".7"/></g>`;
const pine = (x: number, base: number, h: number) => {
  const w = h * 0.42;
  return `<rect x="${x - 2}" y="${base - h * 0.18}" width="4" height="${h * 0.18}"/>` +
    [0, 0.28, 0.52].map((t, i) => `<polygon points="${x},${base - h + t * h * 0.9} ${x - w * (0.6 + i * 0.2)},${base - h * 0.16 - (0.52 - t) * h * 0.55} ${x + w * (0.6 + i * 0.2)},${base - h * 0.16 - (0.52 - t) * h * 0.55}"/>`).join("");
};

export const MOTIFS: Record<MotifKey, (m1: string, m2: string) => string> = {
  // പ്രണയം: a flower in the rain
  romance: (m1, m2) =>
    `<g fill="${m2}" opacity=".55">${[[20, 18], [48, 50], [30, 92], [172, 24], [150, 60], [182, 110], [70, 14], [96, 40], [12, 130], [190, 150]].map(([x, y], i) => drop(x, y, i % 3 ? 1 : 1.4)).join("")}</g>` +
    `<path d="M118 112C116 135 108 152 104 170" stroke="${m1}" stroke-width="3" fill="none" opacity=".8"/>` +
    `<ellipse cx="96" cy="146" rx="14" ry="6" transform="rotate(-35 96 146)" fill="${m1}" opacity=".7"/>` +
    flower(118, 84, 1, m1, m2) + flower(58, 128, 0.55, m2, m1),
  // ത്രില്ലർ: lighthouse, beam and moon over the sea
  thriller: (m1, m2) =>
    `<path d="M178 14A20 20 0 1 0 178 54A15 15 0 1 1 178 14Z" fill="${m2}" opacity=".9"/>` +
    `<polygon points="62,66 200,22 200,62" fill="${m1}" opacity=".22"/><polygon points="58,66 0,40 0,78" fill="${m1}" opacity=".14"/>` +
    `<polygon points="50,150 74,150 69,78 55,78" fill="${m2}"/>` +
    `<path d="M53.6 96H70.3L71 106H53Z M52.3 120H71.9L72.6 130H51.6Z" fill="#000" opacity=".28"/>` +
    `<rect x="54" y="62" width="16" height="16" rx="2" fill="${m1}"/><polygon points="51,62 62,50 73,62" fill="${m2}"/>` +
    `<path d="M0 150Q25 140 50 148T100 146T150 150T200 146V170H0Z" fill="${m2}" opacity=".18"/>` +
    `<path d="M0 158Q30 150 60 158T120 156T200 158V170H0Z" fill="#000" opacity=".35"/>` +
    `<path d="M36 152Q46 140 60 146Q74 140 86 152Z" fill="#000" opacity=".45"/>`,
  // കവിത: a leaf and a feather
  poems: (m1, m2) =>
    `<path d="M22 160C20 96 74 48 128 40C124 104 84 150 22 160Z" fill="${m1}" opacity=".9"/>` +
    `<path d="M22 160Q72 106 128 40" stroke="${m2}" stroke-width="2" fill="none"/>` +
    `<path d="M48 132L40 112M66 112L58 90M84 92L80 72M58 126L76 128M76 106L96 106M94 84L110 80" stroke="${m2}" stroke-width="1.4" opacity=".8"/>` +
    `<path d="M178 18C150 46 136 92 132 150C150 112 176 70 178 18Z" fill="${m2}" opacity=".85"/>` +
    `<path d="M178 18C160 60 144 104 128 166" stroke="${m1}" stroke-width="2" fill="none"/>` +
    `<path d="M168 44L156 48M162 66L148 72M156 88L142 96M150 110L138 118" stroke="${m1}" stroke-width="1.2" opacity=".7"/>`,
  // ഹൊറർ: dark forest, moon, eyes in the trees
  horror: (m1, m2) =>
    `<circle cx="152" cy="36" r="22" fill="${m2}" opacity=".85"/><circle cx="152" cy="36" r="34" fill="${m2}" opacity=".12"/>` +
    `<rect y="100" width="200" height="30" fill="#fff" opacity=".06"/>` +
    `<g fill="${m1}">${[[8, 120], [30, 150], [52, 104], [76, 136], [118, 128], [142, 150], [166, 112], [190, 140]].map(([x, h]) => pine(x, 172, h)).join("")}</g>` +
    `<g fill="${m2}"><ellipse cx="92" cy="138" rx="3" ry="2"/><ellipse cx="102" cy="138" rx="3" ry="2"/></g>` +
    `<rect y="150" width="200" height="20" fill="${m1}"/>`,
  // നോവൽ: a house at the end of a winding road
  novel: (m1, m2) =>
    `<path d="M0 104Q50 80 104 100T200 92V170H0Z" fill="${m2}" opacity=".28"/>` +
    `<path d="M0 128Q60 110 120 126T200 120V170H0Z" fill="${m2}" opacity=".45"/>` +
    `<path d="M96 170C86 156 120 148 112 136C106 128 118 122 112 116L116 116C124 124 112 130 120 138C130 150 104 156 118 170Z" fill="${m1}" opacity=".85"/>` +
    `<rect x="94" y="86" width="40" height="30" fill="${m1}"/><polygon points="88,88 114,64 140,88" fill="${m1}"/>` +
    `<polygon points="88,88 114,64 140,88" fill="#000" opacity=".22"/>` +
    `<rect x="100" y="94" width="10" height="9" fill="${m2}"/><rect x="118" y="98" width="9" height="18" fill="#000" opacity=".3"/>` +
    `<circle cx="160" cy="92" r="14" fill="${m1}" opacity=".7"/><rect x="158" y="100" width="4" height="18" fill="${m1}" opacity=".7"/>` +
    `<circle cx="40" cy="30" r="12" fill="${m2}" opacity=".7"/>`,
  // കുട്ടികൾ: stars and a cloud
  kids: (m1, m2) =>
    `<g fill="${m1}">${star5(124, 70, 40)}${star5(40, 40, 14)}${star5(176, 140, 11)}</g>` +
    `<g fill="${m2}" opacity=".9">${sparkle(70, 100, 8)}${sparkle(170, 30, 7)}${sparkle(22, 110, 6)}${sparkle(96, 18, 5)}</g>` +
    `<path d="M160 22A12 12 0 1 0 160 46A9 9 0 1 1 160 22Z" fill="${m2}" opacity=".8"/>` +
    `<g fill="${m2}" opacity=".55"><circle cx="40" cy="150" r="16"/><circle cx="62" cy="142" r="20"/><circle cx="86" cy="152" r="14"/><rect x="24" y="150" width="76" height="16" rx="8"/></g>`,
  // ചെറുകഥ: a glass of tea by the window
  short: (m1, m2) =>
    `<g stroke="${m1}" stroke-width="3" fill="none" opacity=".6"><rect x="112" y="8" width="76" height="96" rx="3"/><path d="M150 8V104M112 56H188"/></g>` +
    `<path d="M170 22A9 9 0 1 0 170 40A7 7 0 1 1 170 22Z" fill="${m1}" opacity=".7"/>` +
    `<g stroke="${m1}" stroke-width="1" opacity=".35">${[120, 130, 140, 158, 168, 178].map((x, i) => `<path d="M${x} ${64 + (i % 2) * 8}l-3 10"/>`).join("")}</g>` +
    `<path d="M40 100H86L80 160H46Z" fill="${m1}" opacity=".28"/><path d="M42.6 118H83.4L80 160H46Z" fill="${m2}"/>` +
    `<path d="M40 100H86" stroke="${m1}" stroke-width="2.5"/>` +
    `<g stroke="${m1}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".75"><path d="M54 92c-6-8 6-12 0-22"/><path d="M66 90c-6-8 6-13 0-24"/><path d="M78 92c-6-8 6-12 0-20"/></g>` +
    `<path d="M0 162H200" stroke="${m1}" stroke-width="3" opacity=".45"/>`,
};

/** Inner SVG markup (no <svg> wrapper) for a 200 × 300 cover. `art` = background + motif + spine + sheen. */
export function coverArt(spec: CoverSpec, opts: { thumb?: boolean } = {}) {
  const { palette: [a, b, m1, m2], layout, flip, scale, id, motif } = spec;
  // where the motif sits: opposite the title (thumbnails always centre it)
  const y = opts.thumb ? 70 : layout === "top" ? 130 : layout === "bottom" ? 14 : 66;
  const s = opts.thumb ? 1.15 : layout === "band" ? scale * 1.25 : scale;
  const op = !opts.thumb && layout === "band" ? 0.6 : 1;
  const t = `translate(100 ${y + 85}) scale(${flip ? -s : s} ${s}) translate(-100 -85)`;
  return (
    `<defs><linearGradient id="${id}b" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
    `<linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".7" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>` +
    `<rect width="200" height="300" fill="url(#${id}b)"/>` +
    `<g transform="${t}" opacity="${op}">${MOTIFS[motif](m1, m2)}</g>` +
    `<rect width="200" height="300" fill="url(#${id}h)"/>` +
    `<rect width="14" height="300" fill="url(#${id}s)"/><rect x="14" width="1.2" height="300" fill="#fff" opacity=".18"/>`
  );
}

/**
 * Width of a word in em for Manjari Bold. Fitted on real Chrome measurements (21 Dec 2026): each letter ~0.95em,
 * ാ / ം / ഃ +0.41, prefix signs െ േ ൈ +0.19, a virama joins two letters into one shape (-0.43). Within ±14%.
 */
function wordEm(w: string) {
  let em = 0;
  for (const ch of w) {
    const c = ch.codePointAt(0)!;
    if (c === 0x0d4d) em -= 0.43;
    else if (c === 0x0d3e || c === 0x0d02 || c === 0x0d03 || c === 0x0d57) em += 0.41;
    else if (c >= 0x0d46 && c <= 0x0d48) em += 0.19;
    else if (c >= 0x0d4a && c <= 0x0d4c) em += 0.6;
    else if ((c >= 0x0d3f && c <= 0x0d44) || c === 0x200d || c === 0x200c) continue;
    else if (c >= 0x0d00 && c <= 0x0d7f) em += 0.95;
    else em += 0.56;
  }
  return Math.max(em, 0.5);
}

/**
 * Font size for the title, in % of cover width: by total length, and small enough that the longest word fits
 * on one line of the text box (79% of the width) with an 18% safety margin, so words are never cut in the middle.
 */
export function titleSize(title: string) {
  const t = title.trim();
  const n = Array.from(new Intl.Segmenter("ml", { granularity: "grapheme" }).segment(t)).length;
  const byLength = n <= 5 ? 17 : n <= 9 ? 14.5 : n <= 14 ? 12.5 : n <= 22 ? 10.5 : 9;
  const longest = Math.max(...t.split(/\s+/).map(wordEm));
  return Math.max(7, Math.min(byLength, 79 / (longest * 1.18)));
}

/** WCAG contrast ratio of two #rrggbb colours. */
export function contrast(c1: string, c2: string) {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [x, y] = [lum(c1), lum(c2)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export const INK = { light: "#ffffff", dark: "#1e2b4a" } as const;
