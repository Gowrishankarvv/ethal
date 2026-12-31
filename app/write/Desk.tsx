import Link from "@/components/Link";
import { BookOpen, IndianRupee, Plus, Users, FileText, ExternalLink } from "lucide-react";
import { rupees } from "@/lib/guard";
import { genreName, GENRES } from "@/lib/genres";
import { DISTRICTS } from "@/lib/districts";
import { getLang } from "@/lib/i18n/server";
import Heading from "@/components/Heading";
import Cover from "@/components/Cover";
import FollowersLabel from "@/components/FollowersLabel";
import { Avatar, MonetizedBadge } from "@/components/WriterCard";
import { createStory, saveProfile } from "./actions";
import AvatarStudio from "./AvatarStudio";
import AvatarBuilder from "./AvatarBuilder";

type Me = { pen_name: string; bio: string; instagram: string | null; payout_upi: string | null; slug: string; avatar_url: string | null; followers_count: number; monetization_status: string; created_at: string;
  district?: string | null; genres?: string[] | null; youtube?: string | null; writing_since?: number | null; avatar_cfg?: unknown };
type StoryRow = { id: number; title: string; status: string; slug: string; genre: string; cover_url: string | null };

export default async function Desk({ me, userId, stories, report, chapters, storyReads = [], cfg, month, error, readOnly, demo = false, welcome = false }: {
  me: Me; userId: string; stories: StoryRow[]; report: { writer_id: string; premium_reads: number; share_paise: number }[];
  chapters: { story_id: number; status: string }[]; storyReads?: { story_id: number; reads: number }[]; cfg: { minFollowers: number; minChapters: number; minDays: number }; month: string; error?: string; readOnly: boolean; demo?: boolean; welcome?: boolean;
}) {
  const lang = await getLang();
  const en = lang === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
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
    { ml: "ദിവസങ്ങൾ", en: "Days on Ithaal", have: days, need: cfg.minDays },
  ];
  const status = me.monetization_status ?? "none";
  return (
    <section className="mx-auto max-w-5xl">
      <p className="mb-3 text-sm text-mute">{p("എഴുത്തുമേശ", "Writer desk")} · {month}</p>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={me.pen_name} url={me.avatar_url} cfg={me.avatar_cfg} size={64} />
        <div className="min-w-0 flex-1">
          <h1 translate="no" className="ml text-3xl">{me.pen_name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-mute">
            <span><FollowersLabel n={me.followers_count ?? 0} /></span>
            {status === "approved" && <MonetizedBadge />}
          </p>
        </div>
        <Link href={`/w/${me.slug}`} className="btn btn-line min-h-11 px-3 text-sm"><ExternalLink size={16} aria-hidden /> {p("പൊതു പേജ്", "Public page")}</Link>
        <Link href="/write/books" className="btn btn-line min-h-11 px-3 text-sm">{p("അച്ചടി പുസ്തകങ്ങൾ", "Printed books")}</Link>
      </div>
      {error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{error}</p>}
      {welcome && (
        <div role="status" className="mt-4 rounded-md bg-wash p-4">
          <p className="font-bold">{p("സ്വാഗതം! നിങ്ങൾ ഇപ്പോൾ ഇതളിലെ എഴുത്തുകാരനാണ്.", "Welcome! You're now a writer on Ithaal.")}</p>
          <p className="mt-1 text-[.95rem] text-mute">{p("താഴെ ആദ്യ കഥയുടെ പേര് നൽകി തുടങ്ങൂ. പ്രൊഫൈൽ ചിത്രവും ചേർക്കാം.", "Give your first story a title below to begin. You can add a profile photo too.")}</p>
          <a href="#new-story" className="btn btn-red mt-3 min-h-11">{p("ആദ്യ കഥ തുടങ്ങാം", "Start my first story")}</a>
        </div>
      )}

      <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ icon: Icon, ml, en: enL, v }) => (
          <li key={enL} className="rounded-md bg-sheet p-4 ring-1 ring-rule">
            <Icon size={18} aria-hidden className="text-mute" />
            <p className="mt-2 text-3xl font-bold tabular-nums">{v}</p>
            <p className="text-[0.95rem]">{en ? enL : ml}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-mute">{status === "approved" ? p("മാസം തീരുന്നതുവരെ പങ്ക് മാറിക്കൊണ്ടിരിക്കും, കൂടുതൽ അംഗങ്ങൾ ചേരുകയും വായിക്കുകയും ചെയ്യുമ്പോൾ.", "The share changes until the month ends, as more members join and read.") : p("അംഗങ്ങളുടെ വായന ഇവിടെ എണ്ണും. വരുമാന പദ്ധതി അംഗീകരിച്ചാൽ അംഗത്വ തുകയിൽ നിന്ന് പങ്ക് തുടങ്ങും.", "Reads by members count here. A share of membership money starts once your monetization is approved.")}</p>

      {status !== "approved" && (
        <div className="mt-8 rounded-md bg-sheet p-4 ring-1 ring-rule">
          <Heading as="h2" ml={status === "pending" ? "വരുമാന പദ്ധതി · അപേക്ഷ പരിശോധനയിൽ" : status === "paused" ? "വരുമാന പദ്ധതി · നിർത്തിവച്ചു" : "വരുമാന പദ്ധതി · പുരോഗതി"} en={status === "pending" ? "Monetization · application under review" : status === "paused" ? "Monetization · paused" : "Monetization · progress"} />
          <p className="mt-1 text-sm text-mute">{p("മൂന്നും എത്തുമ്പോൾ അംഗങ്ങളുടെ വായനയിൽ നിന്ന് വരുമാനം തുടങ്ങാം. അപേക്ഷ ഉടൻ വരും.", "Earning from members’ reads opens when you reach all three. Applying comes soon.")}</p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {goals.map((g) => {
              const pct = Math.min(100, Math.round((g.have / Math.max(1, g.need)) * 100));
              return (
                <li key={g.en}>
                  <p className="flex justify-between gap-2 text-sm"><span>{en ? g.en : g.ml}</span><span className="tabular-nums">{Math.min(g.have, g.need)}/{g.need}</span></p>
                  <div className="mt-1 h-2 rounded-full bg-wash" role="progressbar" aria-valuemin={0} aria-valuemax={g.need} aria-valuenow={Math.min(g.have, g.need)} aria-label={en ? g.en : g.ml}>
                    <div className={`h-2 rounded-full ${pct >= 100 ? "bg-ok" : "bg-ink"}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <Heading as="h2" ml={`എന്റെ കഥകൾ · ${stories.length}`} en={`Your stories · ${stories.length}`} className="mt-10">
        {!readOnly && <a href="#new-story" className="btn btn-ink min-h-11"><Plus size={18} aria-hidden /> {p("പുതിയ കഥ", "New story")}</a>}
      </Heading>
      <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {stories.map((s) => {
          const ch = chapters.filter((c) => c.story_id === s.id);
          const body = (
            <>
              <Cover title={s.title} writer={me.pen_name} genre={s.genre} url={s.cover_url} />
              <p className="mt-2 text-sm">
                <span className={s.status === "published" ? "font-semibold text-ok" : "font-semibold text-mute"}>{s.status === "published" ? p("പ്രസിദ്ധീകരിച്ചു", "Published") : p("ഡ്രാഫ്റ്റ്", "Draft")}</span>
                <span className="text-mute"> · {p(`${ch.length} ഭാഗം`, `${ch.length} ch`)} · {p(`${readsBy.get(s.id) ?? 0} വായന`, `${readsBy.get(s.id) ?? 0} reads`)}</span>
                <span className="block text-mute">{genreName(s.genre, lang)}</span>
              </p>
            </>
          );
          return <li key={s.id} className="min-w-0">{readOnly ? <div className="p-1">{body}</div> : <Link href={`/write/${s.id}`} className="block rounded-md p-1 hover:bg-wash">{body}</Link>}</li>;
        })}
        {!stories.length && <li className="col-span-full rounded-md bg-wash p-4 text-mute">{p("ഇനിയും കഥകളില്ല.", "No stories yet.")}</li>}
      </ul>

      {!readOnly && (
        <>
          <form id="new-story" action={createStory} className="mt-8 grid scroll-mt-4 gap-3 rounded-md border border-rule bg-sheet p-4 sm:grid-cols-[1fr_14rem_auto]">
            <label><span className="lbl">{p("പുതിയ കഥയുടെ പേര്", "New story title")}</span><input name="title" required className="field ml" placeholder={p("കഥയുടെ പേര്", "Story title")} /></label>
            <label><span className="lbl">{p("വെബ് വിലാസം (ഇംഗ്ലീഷിൽ)", "Web address (English)")}</span><input name="slug" className="field" placeholder="ameya" /></label>
            <button className="btn btn-ink min-h-11 self-end">{p("തുടങ്ങുക", "Start")}</button>
          </form>

          <Heading as="h2" ml="എന്നെക്കുറിച്ച്" en="Your profile" className="mt-12" />
          <h3 className="mt-4 text-lg font-bold">{p("നിങ്ങളുടെ അവതാർ ഉണ്ടാക്കാം", "Build your avatar")}</h3>
          <p className="text-sm text-mute">{p("ഫോട്ടോ വേണ്ടെങ്കിൽ, നിങ്ങളെപ്പോലെ ഒരു അവതാർ. നിറം, മുടി, വസ്ത്രം, എല്ലാം നിങ്ങൾ തിരഞ്ഞെടുക്കാം.", "Rather not use a photo? Build an avatar that looks like you: skin, hair, clothes, all your choice.")}</p>
          <AvatarBuilder initial={me.avatar_cfg} hasPhoto={!!me.avatar_url} en={en} demo={demo} />
          <h3 className="mt-6 text-lg font-bold">{p("അല്ലെങ്കിൽ ഫോട്ടോ", "Or a photo")}</h3>
          <AvatarStudio userId={userId} name={me.pen_name} url={me.avatar_url} demo={demo} />
          <form action={saveProfile} className="mt-3 grid gap-3">
            <label><span className="lbl">{p("തൂലികാനാമം", "Pen name")}</span><input name="pen_name" defaultValue={me.pen_name} className="field ml" /></label>
            <label><span className="lbl">{p("നിങ്ങളെക്കുറിച്ച്", "About you")}</span><textarea name="bio" rows={3} maxLength={300} defaultValue={me.bio} className="field ml" /></label>
            <fieldset>
              <legend className="lbl mb-2 block text-[.9rem] font-semibold text-mute">{p("എന്ത് എഴുതുന്നു? (3 വരെ)", "What do you write? (up to 3)")}</legend>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((g) => (
                  <label key={g.value} className="chip cursor-pointer has-[:checked]:bg-ink has-[:checked]:text-on-ink">
                    <input type="checkbox" name="genres" value={g.value} defaultChecked={(me.genres ?? []).includes(g.value)} className="sr-only" />
                    <span className={en ? "" : "ml"}>{en ? g.value : g.ml}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="lbl">{p("ജില്ല", "District")}</span>
                <select name="district" className="field" defaultValue={me.district ?? ""}>
                  <option value="">{p("പറയേണ്ട", "Prefer not to say")}</option>
                  {DISTRICTS.map((d) => <option key={d.value} value={d.value}>{en ? d.value : d.ml}</option>)}
                </select>
              </label>
              <label><span className="lbl">{p("എഴുതിത്തുടങ്ങിയ വർഷം", "Writing since (year)")}</span><input name="writing_since" type="number" inputMode="numeric" min={1950} max={new Date().getFullYear()} defaultValue={me.writing_since ?? ""} className="field" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="lbl">{p("ഇൻസ്റ്റഗ്രാം (@ ഇല്ലാതെ)", "Instagram (without @)")}</span><input name="instagram" defaultValue={me.instagram ?? ""} className="field" /></label>
              <label><span className="lbl">{p("യൂട്യൂബ് ചാനൽ (@ പേര്)", "YouTube channel (@handle)")}</span><input name="youtube" defaultValue={me.youtube ?? ""} className="field" /></label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="lbl">{p("പേയൗട്ടിനുള്ള UPI ID (സ്വകാര്യം)", "UPI ID for payouts (private)")}</span><input name="payout_upi" defaultValue={me.payout_upi ?? ""} className="field" /></label>
            </div>
            <div><button className="btn btn-ink min-h-11">{p("പ്രൊഫൈൽ സേവ് ചെയ്യുക", "Save profile")}</button></div>
          </form>
        </>
      )}
    </section>
  );
}
