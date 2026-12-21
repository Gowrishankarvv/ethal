import { titleSize } from "@/lib/cover-art";
import { sceneFor, sceneUrl } from "@/lib/scenes";

/**
 * A story cover, 2:3 like a book. The writer's uploaded image when there is one; otherwise a generated cover
 * (lib/scenes.ts): a painted scene picked from the genre and title, so every story keeps its own cover.
 * The title and writer are real HTML text on top of the art (readable, selectable, read out by screen readers)
 * and scale with the cover's width, so the same cover works in a grid, a strip or the story page.
 * size "xs" (56px thumbnails next to a written title): art only, no text.
 */
export default function Cover({ title, writer, genre, url, size = "md" }: {
  title: string; writer?: string | null; genre?: string | null; url?: string | null; size?: "xs" | "sm" | "md" | "lg";
}) {
  const radius = size === "xs" ? "rounded-[2px_5px_5px_2px]" : "rounded-[3px_8px_8px_3px]";
  const shadow = "shadow-[0_1px_2px_rgba(20,25,40,.3),0_6px_14px_-6px_rgba(20,25,40,.45)]";
  if (url) {
    return (
      <span className="relative block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" loading="lazy" className={`aspect-[2/3] w-full object-cover ${shadow} ${radius}`} />
        <span className="sr-only" translate="no">{title}{writer ? `, ${writer}` : ""}</span>
      </span>
    );
  }

  const thumb = size === "xs";
  // a painted scene (public/art) picked from the genre + title; the title stays real HTML on top
  // eslint-disable-next-line @next/next/no-img-element
  const art = <img src={sceneUrl(sceneFor(title, genre))} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />;
  const box = `relative block aspect-[2/3] w-full overflow-hidden bg-[#26324f] ${shadow} ${radius}`;
  if (thumb) return <span aria-hidden className={box}>{art}</span>;
  return (
    <span className={`${box} [container-type:inline-size]`}>
      {art}
      <span className="absolute inset-x-0 bottom-0 block bg-gradient-to-t from-black/75 via-black/40 to-transparent pb-[9%] pl-[10%] pr-[8%] pt-[30%] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.5)]">
        <span translate="no" className="line-clamp-4 block font-semibold leading-[1.28] [font-family:var(--font-read)] [overflow-wrap:break-word] [text-wrap:balance]"
          style={{ fontSize: `${titleSize(title)}cqw` }}>{title}</span>
        {writer && <span translate="no" className="ml mt-[4%] line-clamp-2 block leading-snug opacity-90 [overflow-wrap:break-word]" style={{ fontSize: "7.5cqw" }}>{writer}</span>}
      </span>
    </span>
  );
}
