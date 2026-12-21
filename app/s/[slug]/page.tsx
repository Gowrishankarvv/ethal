import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { getStory, earlyNow } from "@/lib/data";
import EarlyBadge from "@/components/EarlyBadge";
import { myFollows } from "@/lib/catalog";
import { genreMl } from "@/lib/genres";
import { getSession } from "@/lib/supabase/server";
import SampleNote from "@/components/SampleNote";
import Cover from "@/components/Cover";
import Heading from "@/components/Heading";
import FollowButton from "@/components/FollowButton";
import ContinueReading from "@/components/ContinueReading";
import { Avatar, MonetizedBadge } from "@/components/WriterCard";

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await getStory(slug);
  if (!s) notFound();
  const [{ user, memberUntil }, follows] = await Promise.all([getSession(), myFollows()]);
  const first = s.chapters[0];
  const w = s.writer;
  return (
    <article className="mx-auto min-w-0 max-w-3xl">
      <SampleNote />
      <div className="grid gap-6 sm:grid-cols-[13rem_1fr] sm:items-start">
        <div className="mx-auto w-40 sm:w-full"><Cover title={s.story.title} writer={w.pen_name} genre={s.story.genre} url={s.story.cover_url} size="lg" /></div>
        <div className="min-w-0">
          <p className="ml text-sm text-mute">{genreMl(s.story.genre)} · {s.chapters.length} അധ്യായങ്ങൾ</p>
          <h1 className="ml mt-1 text-3xl sm:text-4xl">{s.story.title}</h1>
          <p className="ml mt-4 text-[1.0625rem] leading-relaxed text-ink/85">{s.story.summary}</p>
          {first && <Link href={`/s/${slug}/${first.number}`} className="btn btn-ink mt-6 min-h-11"><span className="ml">വായിച്ചു തുടങ്ങാം</span> <span className="text-sm font-normal opacity-80">Read chapter 1</span></Link>}
          <div><ContinueReading slug={slug} /></div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4 rounded-md bg-sheet p-4 ring-1 ring-rule">
        <Link href={`/w/${w.slug}`} className="flex min-w-[min(100%,14rem)] flex-1 items-center gap-3">
          <Avatar name={w.pen_name} url={w.avatar_url} size={52} />
          <span className="min-w-0">
            <span className="ml block text-lg font-bold leading-snug">{w.pen_name}</span>
            {w.monetization_status === "approved" ? <MonetizedBadge /> : <span className="ml whitespace-nowrap text-sm text-mute">എഴുത്തുകാർ</span>}
          </span>
        </Link>
        <FollowButton writerId={w.id} following={follows.has(w.id)} count={w.followers_count ?? 0} loggedIn={!!user} self={user?.id === w.id} compact />
      </div>

      <Heading ml="ഉള്ളടക്കം" en="Contents" className="mt-10" />
      <ol className="mt-3 divide-y divide-rule border-y border-rule bg-sheet">
        {s.chapters.map((c) => (
          <li key={c.id}>
            <Link href={`/s/${slug}/${c.number}`} className="flex min-h-12 items-center gap-3 px-2 py-2 hover:bg-wash">
              <span className="w-7 shrink-0 text-right text-mute">{c.number}</span>
              <span className="ml min-w-0 flex-1">{c.title}</span>
              {c.is_premium && !memberUntil && <span className="inline-flex shrink-0 items-center gap-1 text-sm text-margin"><Lock size={14} aria-hidden /><span className="ml">അംഗങ്ങൾക്ക്</span></span>}
              {earlyNow(c) && <EarlyBadge until={c.members_until!} member={!!memberUntil} />}
            </Link>
          </li>
        ))}
        {!s.chapters.length && <li className="ml p-3 text-mute">അധ്യായങ്ങൾ ഇനിയും വന്നിട്ടില്ല. No chapters yet.</li>}
      </ol>
    </article>
  );
}
