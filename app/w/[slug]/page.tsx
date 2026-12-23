import { notFound } from "next/navigation";
import { getWriter } from "@/lib/data";
import { myFollows } from "@/lib/catalog";
import { getSession } from "@/lib/supabase/server";
import Heading from "@/components/Heading";
import FollowButton from "@/components/FollowButton";
import { Avatar, MonetizedBadge } from "@/components/WriterCard";
import { StoryGrid } from "@/components/StoryCard";
import ShareButton from "@/components/ShareButton";
import { genreName } from "@/lib/genres";
import { districtName } from "@/lib/districts";
import { getLang } from "@/lib/i18n/server";

export default async function WriterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { writer, stories } = await getWriter(slug);
  if (!writer) notFound();
  const [{ user }, follows, lang] = await Promise.all([getSession(), myFollows(), getLang()]);
  const en = lang === "en";
  const place = districtName(writer.district, lang);
  const meta = [place, writer.writing_since ? (en ? `writing since ${writer.writing_since}` : `${writer.writing_since} മുതൽ എഴുതുന്നു`) : ""].filter(Boolean).join(" · ");
  const cards = stories.map((s) => ({ ...s, writer: { slug: writer.slug, pen_name: writer.pen_name } }));
  return (
    <section className="mx-auto max-w-5xl">
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
        <Avatar name={writer.pen_name} url={writer.avatar_url} cfg={writer.avatar_cfg} size={112} />
        <div className="min-w-0 flex-1">
          <h1 translate="no" className="ml text-3xl sm:text-4xl">{writer.pen_name}</h1>
          {writer.monetization_status === "approved" && <div className="mt-1"><MonetizedBadge /></div>}
          {meta && <p className="mt-1 text-sm text-mute">{meta}</p>}
          {writer.bio && <p className="ml mt-3 max-w-2xl text-[1.0625rem] leading-relaxed text-ink/85">{writer.bio}</p>}
          {(writer.genres?.length ?? 0) > 0 && (
            <ul className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              {writer.genres!.map((g) => <li key={g} className={`rounded-full bg-wash px-3 py-1 text-sm ${en ? "" : "ml"}`}>{genreName(g, lang)}</li>)}
            </ul>
          )}
          {(writer.instagram || writer.youtube) && (
            <p className="mt-2 flex flex-wrap justify-center gap-4 sm:justify-start">
              {writer.instagram && <a className="underline" href={`https://instagram.com/${writer.instagram}`} rel="noopener" target="_blank">Instagram @{writer.instagram}</a>}
              {writer.youtube && <a className="underline" href={`https://youtube.com/@${writer.youtube}`} rel="noopener" target="_blank">YouTube @{writer.youtube}</a>}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <FollowButton writerId={writer.id} following={follows.has(writer.id)} count={writer.followers_count ?? 0} loggedIn={!!user} self={user?.id === writer.id} />
            <ShareButton path={`/w/${writer.slug}`} text={en ? `${writer.pen_name} on Ethaal: Malayalam stories` : `${writer.pen_name} · ഇതളിലെ കഥകൾ`} label={en ? "Share" : "ഷെയർ"} copied={en ? "Link copied" : "ലിങ്ക് കോപ്പി ആയി"} whatsapp="WhatsApp" />
          </div>
        </div>
      </div>
      <Heading ml={`കഥകൾ · ${stories.length}`} en={`Stories · ${stories.length}`} className="mt-10" />
      <div className="mt-4"><StoryGrid stories={cards} /></div>
    </section>
  );
}
