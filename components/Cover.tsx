import { genreOf } from "@/lib/genres";

type Layout = "label" | "stripes" | "page" | "grid" | "band";
/** Each genre gets one notebook-style layout so the shelf is easy to scan. */
const LAYOUT: Record<string, Layout> = {
  Novel: "label", "Short story": "label", Thriller: "stripes", Romance: "page", Poems: "page", Horror: "band", Kids: "grid",
};

/**
 * A story cover. Uploaded image when there is one; otherwise a generated school-notebook cover with the title
 * and writer written on it (both wrap, never cut mid-word). Text is real text, so the link reads it out.
 */
export default function Cover({ title, writer, genre, url, size = "md" }: {
  title: string; writer?: string | null; genre?: string | null; url?: string | null; size?: "xs" | "sm" | "md" | "lg";
}) {
  // thumbnails next to a written title: pattern only, no text squeezed into 56px
  if (size === "xs" && !url) {
    const g0 = genreOf(genre);
    return <span aria-hidden className="block aspect-[3/4] w-full rounded-[3px_6px_6px_3px] shadow-[0_1px_2px_rgba(30,43,74,.25)]"
      style={{ background: `linear-gradient(90deg, rgba(0,0,0,.2) 0 8%, transparent 8%), linear-gradient(transparent 30%, rgba(255,255,255,.85) 30% 52%, transparent 52%) 50% 0 / 70% 100% no-repeat, ${g0?.tint ?? "#3d5a8a"}` }} />;
  }
  const radius = "rounded-[4px_8px_8px_4px]";
  const shadow = "shadow-[0_1px_2px_rgba(30,43,74,.25),0_4px_12px_-6px_rgba(30,43,74,.3)]";
  if (url) {
    return (
      <span className="relative block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" loading="lazy" className={`aspect-[3/4] w-full object-cover ${shadow} ${radius}`} />
        <span className="sr-only">{title}{writer ? `, ${writer}` : ""}</span>
      </span>
    );
  }
  const g = genreOf(genre);
  const tint = g?.tint ?? "#3d5a8a";
  const layout = LAYOUT[g?.value ?? ""] ?? "label";
  const t = size === "lg" ? "text-[1.2rem]" : size === "sm" ? "text-[0.9rem]" : "text-[1.02rem]";
  const spine = "linear-gradient(90deg, rgba(0,0,0,.2) 0 5%, rgba(255,255,255,.08) 5% 6%, transparent 6%)";
  const Title = ({ className = "" }: { className?: string }) => (
    <span className={`ml line-clamp-4 block font-bold leading-[1.35] [overflow-wrap:break-word] [word-break:normal] ${t} ${className}`}>{title}</span>
  );
  const Writer = ({ className = "" }: { className?: string }) =>
    writer ? <span className={`ml mt-1 line-clamp-2 block text-[0.75rem] leading-snug [overflow-wrap:break-word] ${className}`}>{writer}</span> : null;
  const box = `relative flex aspect-[3/4] w-full flex-col overflow-hidden ${shadow} ${radius}`;

  if (layout === "page") {
    // a written page: ruled lines, red margin, title in ink
    return (
      <span className={`${box} justify-between bg-sheet py-[12%] pl-[22%] pr-[8%] text-ink`}
        style={{ backgroundImage: `linear-gradient(90deg, transparent calc(16% - 1px), var(--color-margin) calc(16% - 1px) calc(16% + 1px), transparent calc(16% + 1px)), linear-gradient(to bottom, transparent calc(1.35em - 1px), var(--color-rule) calc(1.35em - 1px))`, backgroundSize: "100% 100%, 100% 1.35em" }}>
        <Title />
        <span className="block border-t-2 pt-1" style={{ borderColor: tint }}><Writer className="text-mute" /></span>
      </span>
    );
  }
  if (layout === "stripes") {
    return (
      <span className={`${box} justify-end p-[10%] text-white`}
        style={{ background: `${spine}, repeating-linear-gradient(135deg, rgba(255,255,255,.07) 0 10px, transparent 10px 22px), ${tint}` }}>
        <span className="mb-3 block h-1 w-10 bg-margin" />
        <Title />
        <Writer className="text-white/80" />
      </span>
    );
  }
  if (layout === "band") {
    return (
      <span className={`${box} justify-center text-white`} style={{ background: `${spine}, radial-gradient(circle at 70% 20%, rgba(255,255,255,.12), transparent 55%), ${tint}` }}>
        <span className="block bg-black/35 px-[10%] py-[8%]"><Title /><Writer className="text-white/75" /></span>
      </span>
    );
  }
  if (layout === "grid") {
    // maths notebook: squared paper, bright tint
    return (
      <span className={`${box} justify-between p-[10%] text-ink`}
        style={{ background: `linear-gradient(rgba(255,255,255,.55) 1px, transparent 1px) 0 0 / 14px 14px, linear-gradient(90deg, rgba(255,255,255,.55) 1px, transparent 1px) 0 0 / 14px 14px, ${tint}` }}>
        <span className="block rounded-md bg-sheet p-[8%] shadow-sm"><Title /></span>
        <span className="block self-start rounded-sm bg-sheet/90 px-2 py-0.5"><Writer className="mt-0 text-ink/80" /></span>
      </span>
    );
  }
  // label: the classic notebook – coloured board, white name label with lines
  return (
    <span className={`${box} justify-center p-[9%]`} style={{ background: `${spine}, ${tint}` }}>
      <span className="block rounded-sm bg-sheet px-[8%] pb-[7%] pt-[5%] text-ink shadow-[0_0_0_2px_rgba(255,255,255,.35)]"
        style={{ backgroundImage: "linear-gradient(to bottom, transparent calc(1.35em - 1px), var(--color-rule) calc(1.35em - 1px))", backgroundSize: "100% 1.35em" }}>
        <Title />
        <Writer className="text-mute" />
      </span>
    </span>
  );
}
