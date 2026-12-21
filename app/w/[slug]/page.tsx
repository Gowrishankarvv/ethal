import { notFound } from "next/navigation";
import { getWriter } from "@/lib/data";
import { myFollows } from "@/lib/catalog";
import { getSession } from "@/lib/supabase/server";
import Heading from "@/components/Heading";
import FollowButton from "@/components/FollowButton";
import { Avatar, MonetizedBadge } from "@/components/WriterCard";
import { StoryGrid } from "@/components/StoryCard";

export default async function WriterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { writer, stories } = await getWriter(slug);
  if (!writer) notFound();
  const [{ user }, follows] = await Promise.all([getSession(), myFollows()]);
  const cards = stories.map((s) => ({ ...s, writer: { slug: writer.slug, pen_name: writer.pen_name } }));
  return (
    <section className="mx-auto max-w-5xl">
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
        <Avatar name={writer.pen_name} url={writer.avatar_url} size={96} />
        <div className="min-w-0 flex-1">
          <h1 translate="no" className="ml text-3xl sm:text-4xl">{writer.pen_name}</h1>
          {writer.monetization_status === "approved" && <div className="mt-1"><MonetizedBadge /></div>}
          {writer.bio && <p className="ml mt-3 max-w-2xl text-[1.0625rem] leading-relaxed text-ink/85">{writer.bio}</p>}
          {writer.instagram && <p className="mt-2"><a className="underline" href={`https://instagram.com/${writer.instagram}`} rel="noopener" target="_blank">@{writer.instagram}</a></p>}
          <div className="mt-4"><FollowButton writerId={writer.id} following={follows.has(writer.id)} count={writer.followers_count ?? 0} loggedIn={!!user} self={user?.id === writer.id} /></div>
        </div>
      </div>
      <Heading ml={`കഥകൾ · ${stories.length}`} en={`Stories · ${stories.length}`} className="mt-10" />
      <div className="mt-4"><StoryGrid stories={cards} /></div>
    </section>
  );
}
