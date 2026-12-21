import Link from "next/link";
import { BookOpen, IndianRupee, Plus, Users, FileText, ExternalLink } from "lucide-react";
import { rupees } from "@/lib/guard";
import { genreMl } from "@/lib/genres";
import Heading from "@/components/Heading";
import Cover from "@/components/Cover";
import FollowersLabel from "@/components/FollowersLabel";
import { Avatar, MonetizedBadge } from "@/components/WriterCard";
import { createStory, saveProfile } from "./actions";

type Me = { pen_name: string; bio: string; instagram: string | null; payout_upi: string | null; slug: string; avatar_url: string | null; followers_count: number; monetization_status: string; created_at: string };
type StoryRow = { id: number; title: string; status: string; slug: string; genre: string; cover_url: string | null };

export default function Desk({ me, userId, stories, report, chapters, storyReads = [], cfg, month, error, readOnly }: {
  me: Me; userId: string; stories: StoryRow[]; report: { writer_id: string; premium_reads: number; share_paise: number }[];
  chapters: { story_id: number; status: string }[]; storyReads?: { story_id: number; reads: number }[]; cfg: { minFollowers: number; minChapters: number; minDays: number }; month: string; error?: string; readOnly: boolean;
}) {
  const mine = report.find((r) => r.writer_id === userId);
  const readsBy = new Map(storyReads.map((r) => [Number(r.story_id), Number(r.reads)]));
  const published = chapters.filter((c) => c.status === "published").length;
  const days = Math.floor((Date.now() - new Date(me.created_at).getTime()) / 86_400_000);
  const stats = [
    { icon: BookOpen, ml: "ഈ മാസത്തെ വായന", en: "Premium reads", v: String(mine?.premium_reads ?? 0) },
    { icon: IndianRupee, ml: "ഈ മാസത്തെ പങ്ക്", en: "Your share so far", v: rupees(mine?.share_paise ?? 0) },
    { icon: Users, ml: "പിന്തുടരുന്നവർ", en: "Followers", v: String(me.followers_count ?? 0) },
    { icon: FileText, ml: "പ്രസിദ്ധീകരിച്ച അധ്യായങ്ങൾ", en: "Published chapters", v: String(published) },
  ];
  const goals = [
    { ml: "പിന്തുടരുന്നവർ", en: "Followers", have: me.followers_count ?? 0, need: cfg.minFollowers },
    { ml: "അധ്യായങ്ങൾ", en: "Published chapters", have: published, need: cfg.minChapters },
    { ml: "ദിവസങ്ങൾ", en: "Days on Ithal", have: days, need: cfg.minDays },
  ];
  const status = me.monetization_status ?? "none";
  return (
    <section className="mx-auto max-w-5xl">
      <p className="ml mb-3 text-sm text-mute">എഴുത്തുമേശ <span className="[font-family:var(--font-sans)]">· Writer desk · {month}</span></p>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={me.pen_name} url={me.avatar_url} size={64} />
        <div className="min-w-0 flex-1">
          <h1 className="ml text-3xl">{me.pen_name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-mute">
            <span><FollowersLabel n={me.followers_count ?? 0} /></span>
            {status === "approved" && <MonetizedBadge />}
          </p>
        </div>
        <Link href={`/w/${me.slug}`} className="btn btn-line min-h-11 px-3 text-sm"><ExternalLink size={16} aria-hidden /> Public page</Link>
      </div>
      {error && <p role="alert" className="mt-4 rounded-md bg-margin/10 p-3 text-sm font-semibold text-margin">{error}</p>}

      <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ icon: Icon, ml, en, v }) => (
          <li key={en} className="rounded-md bg-sheet p-4 ring-1 ring-rule">
            <Icon size={18} aria-hidden className="text-mute" />
            <p className="mt-2 text-3xl font-bold tabular-nums">{v}</p>
            <p className="ml text-[0.95rem]">{ml}</p>
            <p className="text-xs text-mute">{en}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-mute">{status === "approved" ? "The share changes until the month ends, as more members join and read." : "Reads by members count here. A share of membership money starts once your monetization is approved."}</p>

      {status !== "approved" && (
        <div className="mt-8 rounded-md bg-sheet p-4 ring-1 ring-rule">
          <Heading as="h2" ml="വരുമാന പദ്ധതി" en={status === "pending" ? "Monetization · application under review" : status === "paused" ? "Monetization · paused" : "Monetization · progress"} />
          <p className="mt-1 text-sm text-mute">Earning from members&apos; reads opens when you reach all three. Applying comes soon.</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {goals.map((g) => {
              const pct = Math.min(100, Math.round((g.have / Math.max(1, g.need)) * 100));
              return (
                <li key={g.en}>
                  <p className="flex justify-between gap-2 text-sm"><span><span className="ml">{g.ml}</span> · {g.en}</span><span className="tabular-nums">{Math.min(g.have, g.need)}/{g.need}</span></p>
                  <div className="mt-1 h-2 rounded-full bg-wash" role="progressbar" aria-valuemin={0} aria-valuemax={g.need} aria-valuenow={Math.min(g.have, g.need)} aria-label={g.en}>
                    <div className={`h-2 rounded-full ${pct >= 100 ? "bg-ok" : "bg-ink"}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <Heading as="h2" ml="എന്റെ കഥകൾ" en={`Your stories · ${stories.length}`} className="mt-10">
        {!readOnly && <a href="#new-story" className="btn btn-ink min-h-11"><Plus size={18} aria-hidden /> <span className="ml">പുതിയ കഥ</span> New story</a>}
      </Heading>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {stories.map((s) => {
          const ch = chapters.filter((c) => c.story_id === s.id);
          const body = (
            <>
              <Cover title={s.title} writer={me.pen_name} genre={s.genre} url={s.cover_url} />
              <p className="mt-2 text-sm">
                <span className={s.status === "published" ? "font-semibold text-ok" : "font-semibold text-mute"}>{s.status === "published" ? "Published" : "Draft"}</span>
                <span className="text-mute"> · {ch.length} ch · {readsBy.get(s.id) ?? 0} reads</span>
                <span className="ml block text-mute">{genreMl(s.genre)}</span>
              </p>
            </>
          );
          return <li key={s.id} className="min-w-0">{readOnly ? <div className="p-1">{body}</div> : <Link href={`/write/${s.id}`} className="block rounded-md p-1 hover:bg-wash">{body}</Link>}</li>;
        })}
        {!stories.length && <li className="ml col-span-full rounded-md bg-wash p-4 text-mute">ഇനിയും കഥകളില്ല. No stories yet.</li>}
      </ul>

      {!readOnly && (
        <>
          <form id="new-story" action={createStory} className="mt-8 grid scroll-mt-4 gap-3 rounded-md border border-rule bg-sheet p-4 sm:grid-cols-[1fr_14rem_auto]">
            <label><span className="lbl">New story title</span><input name="title" required className="field ml" placeholder="കഥയുടെ പേര്" /></label>
            <label><span className="lbl">Web address (English)</span><input name="slug" className="field" placeholder="ameya" /></label>
            <button className="btn btn-ink min-h-11 self-end">Start</button>
          </form>

          <Heading as="h2" ml="എന്നെക്കുറിച്ച്" en="Your profile" className="mt-12" />
          <form action={saveProfile} className="mt-3 grid gap-3">
            <label><span className="lbl">Pen name</span><input name="pen_name" defaultValue={me.pen_name} className="field ml" /></label>
            <label><span className="lbl">About you</span><textarea name="bio" rows={3} defaultValue={me.bio} className="field ml" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="lbl">Instagram (without @)</span><input name="instagram" defaultValue={me.instagram ?? ""} className="field" /></label>
              <label><span className="lbl">UPI ID for payouts (private)</span><input name="payout_upi" defaultValue={me.payout_upi ?? ""} className="field" /></label>
            </div>
            <div><button className="btn btn-ink min-h-11">Save profile</button></div>
          </form>
        </>
      )}
    </section>
  );
}
