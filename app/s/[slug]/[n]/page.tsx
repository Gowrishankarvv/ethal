import Link from "next/link";
import { notFound } from "next/navigation";
import { getChapter, earlyNow } from "@/lib/data";
import { shortDate } from "@/components/EarlyBadge";
import { SITE } from "@/lib/config";
import { membershipPrice, settings } from "@/lib/api";
import ReaderSettings from "@/components/ReaderSettings";
import ReadingProgress from "@/components/ReadingProgress";
import RateStory from "@/components/RateStory";
import { ratingsOn, readingMinutes } from "@/lib/catalog";

export default async function ChapterPage({ params }: { params: Promise<{ slug: string; n: string }> }) {
  const { slug, n } = await params;
  const [c, price, cfg] = await Promise.all([getChapter(slug, Number(n)), membershipPrice(), settings()]);
  if (!c) notFound();
  const i = c.chapters.findIndex((x) => x.id === c.chapter.id);
  const prev = c.chapters[i - 1];
  const next = c.chapters[i + 1];
  return (
    <article className="mx-auto min-w-0 max-w-2xl">
      {!c.locked && <ReadingProgress targetId="chapter-text" recent={{ slug, n: c.chapter.number, title: c.chapter.title, story: c.story.title, writer: c.writer.pen_name }} />}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-mute"><Link href={`/s/${slug}`} className="ml inline-block py-2 underline">{c.story.title}</Link> · <span className="ml">{c.writer.pen_name}</span></p>
          <h1 className="mt-1 text-2xl sm:text-3xl">{c.chapter.number}. {c.chapter.title}</h1>
          <p className="mb-6 mt-1 text-sm text-mute">{c.locked ? <span className="ml">{earlyNow(c.chapter) ? "അംഗങ്ങൾക്ക് ആദ്യം" : "അംഗങ്ങൾക്ക്"}</span> : <>{readingMinutes(String(c.body ?? ""))} min <span className="ml">വായന</span></>}</p>
        </div>
        {!c.locked && <ReaderSettings member={c.member} memberThemes={cfg.memberThemes} />}
      </div>

      {c.locked ? (
        <div className="margin ruled bg-sheet py-[2.1rem] pr-4 sm:pr-6">
          {earlyNow(c.chapter) ? <>
            <p className="ml text-xl font-bold">അംഗങ്ങൾക്ക് ആദ്യം</p>
            <p className="ml">{shortDate(c.chapter.members_until!)}-ന് എല്ലാവർക്കും തുറക്കും.</p>
            <p className="text-mute">Members read this chapter first. It opens for everyone on {shortDate(c.chapter.members_until!)}. ₹{price} a month opens every story on {SITE.name} now, and your reading pays the writer.</p>
          </> : <>
            <p className="ml text-xl font-bold">ഈ അധ്യായം അംഗങ്ങൾക്ക് മാത്രം</p>
            <p className="text-mute">This chapter is for members. ₹{price} a month opens every story on {SITE.name}, and your reading pays the writer.</p>
          </>}
          <div className="mt-[2.1rem] flex flex-wrap gap-3">
            <Link href={`/membership?next=/s/${slug}/${n}`} className="btn btn-red">Join for ₹{price}</Link>
            {!c.loggedIn && <Link href={`/login?next=/s/${slug}/${n}`} className="btn btn-line">Already a member? Log in</Link>}
          </div>
        </div>
      ) : (
        <div id="chapter-text" className="margin ruled reading bg-sheet py-[2.1rem] pr-4 sm:pr-6">
          {String(c.body ?? "").split(/\n{2,}/).map((p: string, k: number) => <p key={k}>{p}</p>)}
        </div>
      )}

      {!c.locked && !next && ratingsOn() && <RateStory storyId={c.story.id} loggedIn={c.loggedIn} />}
      {!c.locked && next && (
        <Link href={`/s/${slug}/${next.number}`} className="btn btn-ink mt-8 flex min-h-14 w-full flex-col gap-0 py-3 text-center">
          <span className="ml text-lg">അടുത്ത ഭാഗം →</span>
          <span className="ml text-sm font-normal opacity-85">{next.number}. {next.title}</span>
        </Link>
      )}
      <nav className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {prev ? <Link className="btn btn-line min-w-0 text-left sm:max-w-[48%]" href={`/s/${slug}/${prev.number}`}>← {prev.number}. <span className="ml min-w-0 [overflow-wrap:anywhere]">{prev.title}</span></Link> : <span />}
        {next ? <Link className="btn btn-ink min-w-0 text-left sm:max-w-[48%]" href={`/s/${slug}/${next.number}`}>{next.number}. <span className="ml min-w-0 [overflow-wrap:anywhere]">{next.title}</span> →</Link> : <span />}
      </nav>
    </article>
  );
}
