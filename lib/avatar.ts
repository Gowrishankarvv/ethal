/**
 * Ithaal writer avatars (0015 writers.avatar_cfg): a small config, drawn as a 2.5D SVG on every page.
 * No images are stored. The config is validated before it is saved and before it is drawn, so only
 * our own shapes and colours ever reach the SVG string.
 */
export const SKIN = ["#f5d6bd", "#e9bd99", "#d4a074", "#b98257", "#93623d", "#6f482c"] as const;
export const HAIR_COLOURS = ["#1d1714", "#43301f", "#6b4a2b", "#8a8580", "#7a2e24"] as const;
export const HIJAB_COLOURS = ["#2f3b55", "#7a3d6e", "#3f7d5c", "#8a4b3a", "#c2872f"] as const;
export const CLOTH_COLOURS = ["#3b5bdb", "#3f7d5c", "#7a3d6e", "#2a7f78", "#c2872f", "#8a4b3a", "#b2362d", "#f1ede4"] as const;
export const BACKGROUNDS = ["#b9a7e8", "#8fd3c8", "#9fc0f5", "#f3c98b", "#f2a8a0", "#c7d9b5"] as const;
export const HAIRS = ["crop", "side", "wave", "curly", "recede", "long", "bun", "braid", "bob", "afro", "hijab"] as const;
export const FACE_HAIR = ["none", "mous", "stub", "beard"] as const;
export const EARRINGS = ["none", "stud", "jhumka"] as const;
export const CLOTHES = ["collar", "tee", "kurta", "saree", "dupatta"] as const;

export type AvatarCfg = {
  v: 1; skin: number; hair: (typeof HAIRS)[number]; hc: number; face: (typeof FACE_HAIR)[number];
  glasses: boolean; bindi: boolean; ear: (typeof EARRINGS)[number]; cloth: (typeof CLOTHES)[number]; cc: number; bg: number;
};

export const DEFAULT_AVATAR: AvatarCfg = { v: 1, skin: 2, hair: "side", hc: 0, face: "mous", glasses: false, bindi: false, ear: "none", cloth: "collar", cc: 3, bg: 1 };

const int = (x: unknown, n: number) => (Number.isInteger(x) && (x as number) >= 0 && (x as number) < n ? (x as number) : null);
const one = <T extends readonly string[]>(x: unknown, list: T) => (typeof x === "string" && (list as readonly string[]).includes(x) ? (x as T[number]) : null);

/** A safe AvatarCfg from anything (form JSON, database), or null. */
export function parseAvatar(raw: unknown): AvatarCfg | null {
  let o: Record<string, unknown> | null = null;
  try { o = typeof raw === "string" ? JSON.parse(raw) : (raw as Record<string, unknown>); } catch { return null; }
  if (!o || typeof o !== "object") return null;
  const c = {
    v: 1 as const, skin: int(o.skin, SKIN.length), hair: one(o.hair, HAIRS), hc: int(o.hc, HAIR_COLOURS.length), face: one(o.face, FACE_HAIR),
    glasses: o.glasses === true, bindi: o.bindi === true, ear: one(o.ear, EARRINGS), cloth: one(o.cloth, CLOTHES),
    cc: int(o.cc, CLOTH_COLOURS.length), bg: int(o.bg, BACKGROUNDS.length),
  };
  if (c.skin === null || !c.hair || c.hc === null || !c.face || !c.ear || !c.cloth || c.cc === null || c.bg === null) return null;
  return c as AvatarCfg;
}

/** A pleasant random start (the builder's dice). */
export function randomAvatar(rnd: () => number = Math.random): AvatarCfg {
  const p = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  const hair = p(HAIRS);
  const longish = ["long", "bun", "braid", "bob", "afro", "hijab"].includes(hair);
  return {
    v: 1, skin: Math.floor(rnd() * SKIN.length), hair, hc: rnd() < 0.12 ? 3 : Math.floor(rnd() * 3), face: longish ? "none" : p(["none", "mous", "stub", "beard", "mous"] as const),
    glasses: rnd() < 0.25, bindi: hair !== "hijab" && longish && rnd() < 0.35, ear: longish && hair !== "hijab" ? p(EARRINGS) : "none",
    cloth: longish ? p(["tee", "saree", "dupatta", "collar"] as const) : p(["collar", "tee", "kurta"] as const),
    cc: Math.floor(rnd() * CLOTH_COLOURS.length), bg: Math.floor(rnd() * BACKGROUNDS.length),
  };
}

function mix(h: string, t: string, a: number) {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const d = [1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16));
  return "#" + c.map((v, i) => Math.round(v + (d[i] - v) * a).toString(16).padStart(2, "0")).join("");
}
const L = (c: string, a: number) => mix(c, "#ffffff", a);
const D = (c: string, a: number) => mix(c, "#000000", a);

/** The SVG for a config. `uid` keeps gradient ids unique when many avatars share a page (letters/digits only). */
export function avatarSvg(cfg: AvatarCfg, uid: string): string {
  const id = uid.replace(/[^a-zA-Z0-9]/g, "");
  const g = (n: string) => `${n}${id}`;
  const sk = SKIN[cfg.skin], hc = HAIR_COLOURS[cfg.hc], cc = CLOTH_COLOURS[cfg.cc], bg = BACKGROUNDS[cfg.bg];
  const HR = `url(#${g("hr")})`, SK = `url(#${g("sk")})`, CL = `url(#${g("cl")})`;
  const edge = (c: string) => `stroke="${D(c, 0.35)}" stroke-width=".7"`;
  const shine = (d: string) => `<path d="${d}" stroke="#fff" stroke-opacity=".38" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  const F = (d: string) => `<path d="${d}" fill="${HR}" ${edge(hc)}/>`;
  let back = "", front = "";
  switch (cfg.hair) {
    case "crop": front = F("M34.5 41 Q33 25 50 24.5 Q67 25 65.5 41 Q62 32 50 31.5 Q38 32 34.5 41Z") + shine("M42 27 Q50 25 58 27"); break;
    case "side": front = F("M33.5 43 Q30 22 51 22 Q70 23 66.5 43 Q63 29 54 28.5 Q46 32.5 40 33 Q36 35 33.5 43Z") + shine("M44 25.5 Q53 23 61 26"); break;
    case "wave": front = F("M34 41 Q31 27 39 24 Q45 19 52 22 Q60 19 64 25 Q69 30 66 41 Q64 33 57 31 Q51 34 45 31 Q38 33 34 41Z") + shine("M41 25 Q46 22 51 24"); break;
    case "curly": front = F("M33.5 43 Q28 37 32 31 Q30 23 37.5 22 Q41 16 48 19 Q53 15 58.5 19 Q67 17 67 24.5 Q73 30 67.5 36 Q68.5 40 66.5 43 Q63 33 56 32 Q50 34 44 32 Q37 33 33.5 43Z")
      + `<circle cx="44" cy="22" r="1.6" fill="#fff" fill-opacity=".28"/><circle cx="54" cy="20" r="1.6" fill="#fff" fill-opacity=".28"/>`; break;
    case "recede": front = F("M34 46 Q33 36 36 33 Q37 38 38 42Z") + F("M66 46 Q67 36 64 33 Q63 38 62 42Z"); break;
    case "long": back = `<g class="av-bh">${F("M30 44 Q28 20 50 19.5 Q72 20 70 44 L73 86 Q61 93 50 92 Q39 93 27 86Z")}</g>`;
      front = F("M33.5 45 Q32 24 50 24 Q68 24 66.5 45 Q63 30 50 30.5 Q40 30 35 37Z") + shine("M38 28 Q48 24 58 27"); break;
    case "bun": back = `<circle cx="50" cy="18" r="9" fill="${HR}" ${edge(hc)}/>` + shine("M45 13 Q50 10.5 55 13");
      front = F("M33.5 46 Q31 23 50 23 Q69 23 66.5 46 Q63 30 50 29.5 Q37 30 33.5 46Z") + shine("M39 27 Q48 24 58 26"); break;
    case "braid": back = F("M32 46 Q30 23 50 22.5 Q70 23 68 46 L66 56 L34 56Z");
      front = F("M34 44 Q33 26 50 26 Q67 26 66 44 Q60 30 47 31 Q38 33 34 44Z") + shine("M40 28 Q48 25 56 27")
        + `<g class="av-bh">${F("M63 52 Q71 56 70 66 Q69 78 67 88 Q66 92 64 88 Q64 78 64 66 Q64 58 61 55Z")}`
        + [0, 1, 2, 3].map((k) => `<path d="M${64.2 + 0.2 * k} ${60 + k * 7} Q66.6 ${62.5 + k * 7} ${69.2 - 0.3 * k} ${60.5 + k * 7}" fill="none" ${edge(hc)}/>`).join("") + `</g>`; break;
    case "bob": back = F("M31 46 Q29 22 50 22 Q71 22 69 46 L69 60 Q66 63 62 61 L38 61 Q34 63 31 60Z");
      front = F("M34 43 Q34 26 50 26 Q66 26 66 43 L64 38 Q57 34 52 31 Q44 35 36 38Z") + shine("M40 29 Q48 26 57 28"); break;
    case "afro": back = F("M28 50 Q22 42 27 35 Q25 25 33 22 Q38 14 47 17 Q53 12 60 17 Q70 16 72 25 Q79 31 74 39 Q79 47 72 54 Q74 62 66 64 L34 64 Q26 62 28 54Z");
      front = F("M34 43 Q32 29 40 27 Q46 23 52 27 Q60 24 64 29 Q68 34 66 43 Q63 34 57 33 Q50 36 44 33 Q37 34 34 43Z"); break;
    case "hijab": {
      const h = HIJAB_COLOURS[cfg.hc % HIJAB_COLOURS.length];
      back = `<path d="M26 56 Q23 22 50 20 Q77 22 74 56 Q76 74 66 80 L34 80 Q24 74 26 56Z" fill="${h}" stroke="${D(h, 0.35)}" stroke-width=".8"/>` + `<path d="M34 24 Q50 17 66 24" stroke="#fff" stroke-opacity=".3" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
      front = `<path d="M34.5 46 Q33.5 28 50 27.5 Q66.5 28 65.5 46" fill="none" stroke="${D(h, 0.25)}" stroke-width="1"/>`;
    }
  }
  let body = `<path d="M12 102 Q14 77 38 71 Q50 78 62 71 Q86 77 88 102Z" fill="${CL}"/>`;
  const seam = (d: string, w = 1.1) => `<path d="${d}" stroke="${D(cc, 0.35)}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  if (cfg.cloth === "collar") body += `<path d="M41 71 L50 81 L46 72Z M59 71 L50 81 L54 72Z" fill="${L(cc, 0.15)}" stroke="${D(cc, 0.3)}" stroke-width=".7"/>` + seam("M50 81 L50 102", 0.9);
  if (cfg.cloth === "tee") body += seam("M42 71.5 Q50 77.5 58 71.5");
  if (cfg.cloth === "kurta") body += seam("M44 72 Q50 76 56 72") + seam("M50 75 L50 92", 1) + `<circle cx="50" cy="81" r=".9" fill="${D(cc, 0.4)}"/><circle cx="50" cy="86" r=".9" fill="${D(cc, 0.4)}"/>`;
  if (cfg.cloth === "saree") body += seam("M42 71.5 Q50 76.5 58 71.5") + `<path d="M58 71 Q75 75 81 102 L68 102 Q64 85 54 77Z" fill="#d4573f"/><path d="M60 73 Q73 78 77 100" stroke="#f0c75e" stroke-width="1.4" fill="none"/>`;
  if (cfg.cloth === "dupatta") body += `<path d="M30 74 Q38 71 42 71 Q50 84 58 71 Q62 71 70 74 Q60 79 54 88 Q50 92 46 88 Q40 79 30 74Z" fill="#f3e6b8"/><path d="M70 74 Q76 86 76 102 L70 102 Q70 88 64 80Z" fill="#efdca0"/>`;
  const face =
    `<ellipse cx="50" cy="71" rx="9" ry="3" fill="${D(sk, 0.45)}" fill-opacity=".35"/>` +
    `<path d="M44.5 57 L44.5 71 Q50 74 55.5 71 L55.5 57" fill="${D(sk, 0.12)}"/>` +
    `<ellipse cx="33" cy="48" rx="3.4" ry="4.8" fill="${SK}"/><ellipse cx="67" cy="48" rx="3.4" ry="4.8" fill="${SK}"/>` +
    `<path d="M33.5 44 Q33.5 26 50 26 Q66.5 26 66.5 44 Q66.5 61 50 65 Q33.5 61 33.5 44Z" fill="${SK}"/>` +
    `<path d="M37 56 Q50 66 63 56 Q58 64 50 65 Q42 64 37 56Z" fill="${D(sk, 0.3)}" fill-opacity=".25"/>` +
    `<ellipse cx="39.5" cy="53" rx="4.5" ry="3" fill="url(#${g("ck")})"/><ellipse cx="60.5" cy="53" rx="4.5" ry="3" fill="url(#${g("ck")})"/>`;
  const brow = cfg.hair === "hijab" ? HAIR_COLOURS[0] : hc;
  const eye = (x: number) => `<ellipse cx="${x}" cy="46.5" rx="2.6" ry="2.9" fill="#fff"/><circle cx="${x + 0.2}" cy="46.9" r="1.9" fill="#3b2a20"/><circle cx="${x + 0.2}" cy="46.9" r="1" fill="#120c09"/><circle cx="${x + 0.9}" cy="46" r=".65" fill="#fff"/>`;
  let feats =
    `<g class="av-brows"><path d="M40 42 Q43.5 40.2 47 41.6" stroke="${D(brow, 0.1)}" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M53 41.6 Q56.5 40.2 60 42" stroke="${D(brow, 0.1)}" stroke-width="1.5" fill="none" stroke-linecap="round"/></g>` +
    `<g class="av-eyes">${eye(43.3)}${eye(56.7)}</g>` +
    `<path d="M50 48.5 Q48.3 53 50.8 53.5" stroke="${D(sk, 0.3)}" stroke-width="1.1" fill="none" stroke-linecap="round"/>` +
    `<path class="av-mouth" d="M45.5 57 Q50 60.6 54.5 57 Q50 58.4 45.5 57Z" fill="#9c3b34" stroke="#7d2c27" stroke-width=".8" stroke-linejoin="round"/>`;
  const mous = `<path d="M44.5 55 Q47.5 53 50 54.3 Q52.5 53 55.5 55 Q52 56.6 50 55.7 Q48 56.6 44.5 55Z" fill="${HR}"/>`;
  if (cfg.face === "mous") feats += mous;
  if (cfg.face === "stub") feats += `<path d="M36 50 Q37 61 50 64 Q63 61 64 50 Q63 58 50 60.5 Q37 58 36 50Z" fill="${hc}" fill-opacity=".3"/>` + mous;
  if (cfg.face === "beard") feats += `<path d="M34.5 47 Q34.5 66.5 50 69.5 Q65.5 66.5 65.5 47 Q62 58.5 56 59.5 Q50 58 44 59.5 Q38 58.5 34.5 47Z" fill="${HR}"/>` + mous;
  if (cfg.bindi) feats += `<circle cx="50" cy="38.4" r="1.3" fill="#c0392b"/><circle cx="49.6" cy="38" r=".4" fill="#fff" fill-opacity=".7"/>`;
  if (cfg.hair !== "hijab" && cfg.ear === "stud") feats += [33, 67].map((x) => `<circle cx="${x}" cy="53.5" r="1.4" fill="#e0b24a" stroke="#a87b22" stroke-width=".5"/>`).join("");
  if (cfg.hair !== "hijab" && cfg.ear === "jhumka") feats += [33, 67].map((x) => `<path d="M${x} 52.5 L${x} 55 M${x - 2.4} 58 Q${x} 53.8 ${x + 2.4} 58Z" fill="#e0b24a" stroke="#a87b22" stroke-width=".6"/>`).join("");
  if (cfg.glasses) feats += `<g fill="#fff" fill-opacity=".18" stroke="#2b2b33" stroke-width="1.2"><rect x="38" y="42.5" width="10.6" height="8" rx="3.4"/><rect x="51.4" y="42.5" width="10.6" height="8" rx="3.4"/></g><path d="M48.6 45.5 Q50 44.5 51.4 45.5" stroke="#2b2b33" stroke-width="1.2" fill="none"/><path d="M39.5 44.5 L42 43.5" stroke="#fff" stroke-opacity=".7" stroke-width=".8"/>`;
  const defs =
    `<defs><radialGradient id="${g("bg")}" cx="30%" cy="25%" r="90%"><stop offset="0" stop-color="${L(bg, 0.55)}"/><stop offset=".6" stop-color="${bg}"/><stop offset="1" stop-color="${D(bg, 0.25)}"/></radialGradient>` +
    `<radialGradient id="${g("sk")}" cx="40%" cy="32%" r="75%"><stop offset="0" stop-color="${L(sk, 0.28)}"/><stop offset=".55" stop-color="${sk}"/><stop offset="1" stop-color="${D(sk, 0.22)}"/></radialGradient>` +
    `<linearGradient id="${g("hr")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L(hc, 0.22)}"/><stop offset=".5" stop-color="${hc}"/><stop offset="1" stop-color="${D(hc, 0.35)}"/></linearGradient>` +
    `<linearGradient id="${g("cl")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L(cc, 0.3)}"/><stop offset=".6" stop-color="${cc}"/><stop offset="1" stop-color="${D(cc, 0.3)}"/></linearGradient>` +
    `<radialGradient id="${g("ck")}"><stop offset="0" stop-color="#ff7d6e" stop-opacity=".35"/><stop offset="1" stop-color="#ff7d6e" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${g("gl")}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<clipPath id="${g("c")}"><circle cx="50" cy="50" r="48"/></clipPath></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true" focusable="false">${defs}` +
    `<circle cx="50" cy="50" r="48" fill="url(#${g("bg")})"/>` +
    `<g clip-path="url(#${g("c")})"><g transform="translate(-12 -2) scale(1.24)"><g class="av-fig">${back}${body}${face}${feats}${front}</g></g>` +
    `<ellipse cx="50" cy="12" rx="34" ry="13" fill="url(#${g("gl")})"/></g>` +
    `<circle cx="50" cy="50" r="47.4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.2"/>` +
    `<circle cx="50" cy="50" r="48.6" fill="none" stroke="#000" stroke-opacity=".12" stroke-width=".8"/></svg>`;
}
