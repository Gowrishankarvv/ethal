/**
 * Painted cover scenes (docs/design/final/cover-*.svg, served from /public/art). A story without its own cover
 * gets one of these, chosen from its genre and title so it always keeps the same picture.
 * Bump .v1 in the file names when a picture changes (they are cached as immutable).
 */
import { genreOf } from "./genres";

export const SCENES = ["kayal", "rain", "vilakku", "bus", "train", "letter", "moon", "hills"] as const;
export type Scene = (typeof SCENES)[number];

const BY_GENRE: Record<string, readonly Scene[]> = {
  Romance: ["rain", "letter", "moon"],
  Thriller: ["vilakku", "train", "moon"],
  Horror: ["moon", "vilakku"],
  Poems: ["letter", "hills", "moon"],
  Kids: ["hills", "kayal", "bus"],
  "Short story": ["bus", "train", "rain"],
  Novel: ["kayal", "hills", "train", "letter"],
};

function hash(s: string) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return h >>> 0;
}

export const sceneUrl = (s: Scene) => `/art/${s}.v1.svg`;

export function sceneFor(title: string, genre?: string | null): Scene {
  const list = BY_GENRE[genreOf(genre)?.value ?? ""] ?? SCENES;
  return list[hash(title) % list.length];
}

export const isScene = (v: unknown): v is Scene => typeof v === "string" && (SCENES as readonly string[]).includes(v);
