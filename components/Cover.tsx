import { coverArt, pickCover, titleSize, INK } from "@/lib/cover-art";

/**
 * A story cover, 2:3 like a book. The writer's uploaded image when there is one; otherwise a generated cover
 * (lib/cover-art.ts): genre motif + palette + layout picked from the title, so every story keeps its own cover.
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

  const spec = pickCover(title, writer, genre);
  const thumb = size === "xs";
  // the art string is built only from our own constants (never user text), so inner HTML is safe here
  const art = <svg viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full"
    dangerouslySetInnerHTML={{ __html: coverArt(spec, { thumb }) }} />;
  const box = `relative block aspect-[2/3] w-full overflow-hidden ${shadow} ${radius}`;
  if (thumb) return <span aria-hidden className={box}>{art}<span className="cover-grain absolute inset-0" /></span>;

  const light = spec.palette[4] === "light";
  const scrim = light ? "rgba(0,0,0,.38)" : "rgba(255,255,255,.5)";
  const textBox = {
    top: "top-0 pt-[11%] pb-[22%]",
    bottom: "bottom-0 pt-[22%] pb-[10%]",
    band: "top-1/2 -translate-y-1/2 py-[16%]",
  }[spec.layout];
  const bg = {
    top: `linear-gradient(to bottom, ${scrim}, transparent)`,
    bottom: `linear-gradient(to top, ${scrim}, transparent)`,
    band: `linear-gradient(to bottom, transparent, ${light ? "rgba(0,0,0,.4)" : "rgba(255,255,255,.62)"} 22% 78%, transparent)`,
  }[spec.layout];
  return (
    <span className={`${box} [container-type:inline-size]`}>
      {art}
      <span className="cover-grain absolute inset-0" aria-hidden />
      <span className={`absolute inset-x-0 block pl-[13%] pr-[8%] ${textBox}`}
        style={{ background: bg, color: INK[spec.palette[4]], textShadow: light ? "0 1px 3px rgba(0,0,0,.45)" : "none" }}>
        <span translate="no" className="ml line-clamp-4 block font-bold leading-[1.28] [overflow-wrap:break-word] [text-wrap:balance]"
          style={{ fontSize: `${titleSize(title)}cqw` }}>{title}</span>
        {writer && <span translate="no" className="ml mt-[4%] line-clamp-2 block leading-snug opacity-90 [overflow-wrap:break-word]" style={{ fontSize: "7.5cqw" }}>{writer}</span>}
      </span>
    </span>
  );
}
