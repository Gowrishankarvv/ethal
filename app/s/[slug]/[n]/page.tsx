import ReadModeChooser from "@/components/ReadModeChooser";
import Link from "@/components/Link";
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
import ChapterEnd from "@/components/ChapterEnd";
import PagedReader from "@/components/PagedReader";
import EndReveal from "@/components/EndReveal";
import NotifyCard from "@/components/NotifyCard";
import FollowButton from "@/components/FollowButton";
import { Avatar } from "@/components/WriterCard";
import { getSession } from "@/lib/supabase/server";
import { myFollows, readNext } from "@/lib/catalog";
import { StoryGrid } from "@/components/StoryCard";
import { loadComments, myInviteCode, type CommentRow } from "@/app/actions";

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
  const en = lang === "en";
  // end-of-chapter social (0016): counts, my reaction, first comments, follow state, my invite code. Best effort:
  // before 0016 is run these calls fail quietly and the page still shows the chapter and the next button.
  let social: { counts: Record<string, number>; mine: "love" | "sad" | "wow" | "laugh" | null; comments: CommentRow[]; total: number; following: boolean; invite: string | null; me: string | null } | null = null;
  if (!c.locked) {
    const { supabase, user } = await getSession();
    if (supabase) {
      const [rc, cc, mineQ, comments, follows, invite] = await Promise.all([
        supabase.rpc("chapter_reaction_counts", { p_chapter: c.chapter.id }),
        supabase.rpc("chapter_comment_count", { p_chapter: c.chapter.id }),
        user ? supabase.from("chapter_reactions").select("kind").eq("chapter_id", c.chapter.id).eq("user_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
        loadComments(c.chapter.id),
        myFollows(),
        myInviteCode(),
      ]);
      if (!rc.error) social = {
        counts: Object.fromEntries(((rc.data ?? []) as { kind: string; n: number }[]).map((r) => [r.kind, Number(r.n)])),
        mine: ((mineQ.data as { kind?: string } | null)?.kind ?? null) as "love" | "sad" | "wow" | "laugh" | null,
        comments, total: Number(cc.data ?? 0), following: follows.has(c.writer.id), invite, me: user?.id ?? null,
      };
    }
  }
  const suggestions = !c.locked && !next ? await readNext({ id: c.story.id, writer_id: c.story.writer_id, genre: c.story.genre }, 6) : [];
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
        <>
        <ReadModeChooser />
        <PagedReader key={`${slug}/${c.chapter.number}`} en={en} className="margin ruled reading bg-sheet py-[2.1rem] pr-4 sm:pr-6"
          book={{ slug, n: c.chapter.number, story: c.story.title, chapter: `${c.chapter.number}. ${c.chapter.title}`, nextHref: next ? `/s/${slug}/${next.number}` : undefined }}>
          {String(c.body ?? "").split(/\n{2,}/).map((p: string, k: number) => <p key={k} className={k === 0 && p.startsWith("(മാതൃക") ? "chapter-note" : undefined}>{p}</p>)}
        </PagedReader>
        </>
      )}

      {!c.locked && (
        <EndReveal key={`end-${slug}/${c.chapter.number}`}>
          <div id="chapter-end" className="mt-8 scroll-mt-20">
            <p className="mb-4 text-center text-sm text-mute"><L ml="— അധ്യായം തീർന്നു —" en="— End of chapter —" /></p>
            {next ? (
              <Link href={`/s/${slug}/${next.number}`} className="btn btn-ink flex min-h-14 w-full flex-col gap-0 py-3 text-center">
                <L ml="അടുത്ത ഭാഗം →" en="Next chapter →" className="text-lg" />
                <span translate="no" className="ml text-sm font-normal opacity-85">{next.number}. {next.title}</span>
              </Link>
            ) : c.completed ? (
              <div className="text-center">
                <p translate="no" className="ml text-3xl [font-family:var(--font-read)]">ശുഭം</p>
                <p className="mt-1 text-sm text-mute"><L ml="കഥ ഇവിടെ പൂർത്തിയാകുന്നു. എഴുത്തുകാരിയെ ഫോളോ ചെയ്താൽ അടുത്ത കഥ വരുമ്പോൾ അറിയാം." en="The End. Follow the writer to hear about their next story." /></p>
              </div>
            ) : (
              <p className="text-center font-semibold"><L ml="ഇതുവരെ എഴുതിയത് ഇത്രയും. അടുത്ത ഭാഗം വരുമ്പോൾ അറിയാൻ ഫോളോ ചെയ്യൂ." en="You're all caught up. Follow to hear when the next chapter is out." /></p>
            )}
            {!next && ratingsOn() && <RateStory storyId={c.story.id} loggedIn={c.loggedIn} />}
            {(() => {
              const writer = (
                <span className="flex min-w-0 items-center gap-2">
                  <Link href={`/w/${c.writer.slug}`} className="flex min-w-0 items-center gap-2" aria-label={en ? `Written by ${c.writer.pen_name}` : `എഴുതിയത് ${c.writer.pen_name}`}>
                    <Avatar name={c.writer.pen_name} url={c.writer.avatar_url} cfg={c.writer.avatar_cfg} size={32} still />
                    <span translate="no" className="ml max-w-[9rem] truncate text-sm font-semibold">{c.writer.pen_name}</span>
                  </Link>
                  <FollowButton quiet writerId={c.writer.id} following={social?.following ?? false} count={c.writer.followers_count ?? 0} loggedIn={c.loggedIn} self={social?.me === c.writer.id} />
                </span>
              );
              return social ? (
                <ChapterEnd chapterId={c.chapter.id} en={en} loggedIn={c.loggedIn} loginHref={`/login?next=/s/${slug}/${n}`}
                  counts={social.counts} mine={social.mine} comments={social.comments} commentCount={social.total} invite={social.invite}
                  shareText={en ? `${c.story.title} by ${c.writer.pen_name} on Ithaal: first chapters free` : `${c.story.title} · ${c.writer.pen_name} · ഇതളിൽ വായിക്കാം, ആദ്യ ഭാഗങ്ങൾ സൗജന്യം`}
                  sharePath={`/s/${slug}`} writer={writer} storyDone={!next} />
              ) : <div className="mt-4 flex justify-end border-y border-rule py-1.5">{writer}</div>;
            })()}
            {!next && social?.me !== c.writer.id && <NotifyCard writerId={c.writer.id} writer={c.writer.pen_name} loggedIn={c.loggedIn} loginHref={`/login?next=/s/${slug}/${n}`} en={en} finished={!!c.completed} />}
            {!next && suggestions.length > 0 && (
              <section aria-labelledby="read-next" className="mt-10 sm:[&>ul]:grid-cols-3 md:[&>ul]:grid-cols-3 lg:[&>ul]:grid-cols-3">
                <h2 id="read-next" className="mb-3 text-xl"><L ml="അടുത്ത വായന" en="Read next" /></h2>
                <StoryGrid stories={suggestions} />
              </section>
            )}
            <div aria-hidden className="h-20 sm:hidden" />
          </div>
        </EndReveal>
      )}
      {/* one "next" only: the big button above when the chapter is open; this row keeps it only on a locked page */}
      <nav className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {prev ? <Link className="btn btn-line min-w-0 text-left sm:max-w-[48%]" href={`/s/${slug}/${prev.number}`}>← {prev.number}. <span translate="no" className="ml min-w-0 [overflow-wrap:anywhere]">{prev.title}</span></Link> : <span />}
        {next && c.locked ? <Link className="btn btn-ink min-w-0 text-left sm:max-w-[48%]" href={`/s/${slug}/${next.number}`}>{next.number}. <span translate="no" className="ml min-w-0 [overflow-wrap:anywhere]">{next.title}</span> →</Link> : <span />}
      </nav>
    </article>
  );
}
