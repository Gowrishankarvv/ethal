/**
 * Uploaded covers are 800 × 1200. Since Phase 6 the cover maker also uploads a 300 × 450 copy next to it:
 *   <story>-<time>-t.webp   (full)   and   <story>-<time>-t.sm.webp   (small)
 * Only names ending in "-t.<ext>" have the small copy, so older covers keep working with the one file.
 */
export const THUMB_W = 300, THUMB_H = 450;
const MARK = /-t\.(webp|png|jpe?g)$/;

/** The small copy's URL (or storage path) for a cover that has one, else null. */
export const thumbOf = (url: string | null | undefined) => (url && MARK.test(url) ? url.replace(MARK, "-t.sm.$1") : null);
