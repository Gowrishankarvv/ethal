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
import { L } from "@/lib/i18n/client";
import { getLang } from "@/lib/i18n/server";
import { preload } from "react-dom";

export default async function ChapterPage({ params }: { params: Promise<{ slug: string; n: string }> }) {
  // the reading font paints the chapter text: fetch it alongside the page, not after the CSS
  preload("/fonts/nsm-ml-400.v1.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  const { slug, n } = await params;
  const [c, price, cfg, lang] = await Promise.all([getChapter(slug, Number(n)), membershipPrice(), settings(), getLang()]);
  if (!c) notFound();
  const i = c.chapters.findIndex((x) => x.id === c.chapter.id);
  const prev = c.chapters[i - 1];
  const next = c.chapters[i + 1];
  const until = c.chapter.members_until ? shortDate(c.chapter.members_until, lang) : "";
  return (
    <article className="mx-auto min-w-0 max-w-2xl">
      {!c.locked && <ReadingProgress targetId="chapter-text" recent={{ slug, n: c.chapter.number, title: c.chapter.title, story: c.story.title, writer: c.writer.pen_name }} />}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-mute"><Link href={`/s/${slug}`} className="ml inline-block py-2 underline" translate="no">{c.story.title}</Link> · <span className="ml" translate="no">{c.writer.pen_name}</span></p>
          <h1 translate="no" className="mt-1 text-2xl sm:text-3xl">{c.chapter.number}. {c.chapter.title}</h1>
          <p className="mb-6 mt-1 text-sm text-mute">{c.locked ? (earlyNow(c.chapter) ? <L ml="അംഗങ്ങൾക്ക് ആദ്യം" en="Members first" /> : <L ml="അംഗങ്ങൾക്ക്" en="Members" />) : <L ml={`${readingMinutes(String(c.body ?? ""))} മിനിറ്റ് വായന`} en={`${readingMinutes(String(c.body ?? ""))} min read`} />}</p>
        </div>
        {!c.locked && <ReaderSettings member={c.member} memberThemes={cfg.memberThemes} loggedIn={c.loggedIn} />}
      </div>

      {c.locked ? (
        <div className="margin ruled bg-sheet py-[2.1rem] pr-4 sm:pr-6">
          {earlyNow(c.chapter) ? <>
            <p className="text-xl font-bold"><L ml="അംഗങ്ങൾക്ക് ആദ്യം" en="Members first" /></p>
            <p><L ml={`${until}-ന് എല്ലാവർക്കും തുറക്കും.`} en={`Opens for everyone on ${until}.`} /></p>
            <p className="text-mute"><L ml={`മാസം ₹${price}-ന് ${SITE.nameMl}-ലെ എല്ലാ കഥകളും ഇപ്പോൾ തന്നെ വായിക്കാം. നിങ്ങളുടെ വായന എഴുത്തുകാർക്ക് വരുമാനമാകും.`} en={`₹${price} a month opens every story on ${SITE.name} now, and your reading pays the writer.`} /></p>
          </> : <>
            <p className="text-xl font-bold"><L ml="ഈ അധ്യായം അംഗങ്ങൾക്ക് മാത്രം" en="This chapter is for members" /></p>
            <p className="text-mute"><L ml={`മാസം ₹${price}-ന് ${SITE.nameMl}-ലെ എല്ലാ കഥകളും വായിക്കാം. നിങ്ങളുടെ വായന എഴുത്തുകാർക്ക് വരുമാനമാകും.`} en={`₹${price} a month opens every story on ${SITE.name}, and your reading pays the writer.`} /></p>
          </>}
          <div className="mt-[2.1rem] flex flex-wrap gap-3">
            <Link href={`/membership?next=/s/${slug}/${n}`} className="btn btn-red"><L ml={`₹${price}-ന് അംഗമാകൂ`} en={`Join for ₹${price}`} /></Link>
            {!c.loggedIn && <Link href={`/login?next=/s/${slug}/${n}`} className="btn btn-line"><L ml="അംഗമാണോ? ലോഗിൻ ചെയ്യൂ" en="Already a member? Log in" /></Link>}
          </div>
        </div>
      ) : (
        <div id="chapter-text" translate="no" className="margin ruled reading bg-sheet py-[2.1rem] pr-4 sm:pr-6">
          {String(c.body ?? "").split(/\n{2,}/).map((p: string, k: number) => <p key={k}>{p}</p>)}
        </div>
      )}

      {!c.locked && !next && ratingsOn() && <RateStory storyId={c.story.id} loggedIn={c.loggedIn} />}
      {!c.locked && next && (
        <Link href={`/s/${slug}/${next.number}`} className="btn btn-ink mt-8 flex min-h-14 w-full flex-col gap-0 py-3 text-center">
          <L ml="അടുത്ത ഭാഗം →" en="Next chapter →" className="text-lg" />
          <span translate="no" className="ml text-sm font-normal opacity-85">{next.number}. {next.title}</span>
        </Link>
      )}
      {/* one "next" only: the big button above when the chapter is open; this row keeps it only on a locked page */}
      <nav className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {prev ? <Link className="btn btn-line min-w-0 text-left sm:max-w-[48%]" href={`/s/${slug}/${prev.number}`}>← {prev.number}. <span translate="no" className="ml min-w-0 [overflow-wrap:anywhere]">{prev.title}</span></Link> : <span />}
        {next && c.locked ? <Link className="btn btn-ink min-w-0 text-left sm:max-w-[48%]" href={`/s/${slug}/${next.number}`}>{next.number}. <span translate="no" className="ml min-w-0 [overflow-wrap:anywhere]">{next.title}</span> →</Link> : <span />}
      </nav>
    </article>
  );
}
