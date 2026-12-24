// Reading mode for chapters ("page" = book, "scroll" = long page), per device. The Aa panel changes it and the
// chapter text listens, so both stay in step without a shared React tree.
export type ReadMode = "page" | "scroll";
// v2: the book is the default everywhere; an old "scroll" saved by the first switch no longer sticks
const KEY = "ith_read_mode2";
export const READ_MODE_EVENT = "ith-read-mode";
/** Fired by the chapter text: detail true once the reader has reached the last page (or the text fits one screen). */
export const CHAPTER_DONE_EVENT = "ith-chapter-done";

export function readMode(): ReadMode {
  let m: string | null = null;
  try { m = localStorage.getItem(KEY); } catch { /* private mode */ }
  if (m === "page" || m === "scroll") return m;
  return "page";
}
export function setReadMode(m: ReadMode) {
  try { localStorage.setItem(KEY, m); } catch { /* ok */ }
  window.dispatchEvent(new CustomEvent(READ_MODE_EVENT, { detail: m }));
}
/** True once this device has picked a mode (in the first-chapter chooser or the Aa panel). */
export function hasChosenReadMode(): boolean {
  try { const m = localStorage.getItem(KEY); return m === "page" || m === "scroll"; } catch { return true; }
}
