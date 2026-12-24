import Link from "@/components/Link";
import { redirect } from "next/navigation";
import { Flame } from "lucide-react";
import { featuredStories, myFollows } from "@/lib/catalog";
import { settings } from "@/lib/api";
import { supabaseReady } from "@/lib/config";
import { GENRES, genreName } from "@/lib/genres";
import { genreShelves, homeSettings, liveBanners, readerCorner, topThisWeek, trendingNow, type Banner } from "@/lib/home";
import { sceneUrl, type Scene } from "@/lib/scenes";
import { getLang } from "@/lib/i18n/server";
import Cover from "@/components/Cover";
import FollowButton from "@/components/FollowButton";
import { Avatar } from "@/components/WriterCard";
import HomeSlider, { type Slide } from "@/components/home/HomeSlider";
import Shelf from "@/components/home/Shelf";
import LocalContinue from "@/components/home/LocalContinue";
import type { StoryCardData } from "@/lib/catalog";

type SP = { tab?: string; genre?: string; page?: string };

const MOOD_BG: Record<Scene, string> = {
  rain: "linear-gradient(135deg,#26324f,#5d6f96)", bus: "linear-gradient(135deg,#8f3a1c,#c9692f)",
  moon: "linear-gradient(135deg,#1a1440,#5b2a6e)", letter: "linear-gradient(135deg,#a8455e,#e48aa0)",
  kayal: "linear-gradient(135deg,#0f2a2a,#4f9a7a)", hills: "linear-gradient(135deg,#34502a,#87a05a)",
  train: "linear-gradient(135deg,#2b2f3a,#5a6478)", vilakku: "linear-gradient(135deg,#2a0f12,#c4583a)",
};

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  // the catalogue moved to /stories: keep old shared links (/?tab=popular&genre=…&page=2) working
  if (sp.tab || sp.genre || sp.page) {
    const q = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === "string") as [string, string][]);
    redirect(`/stories?${q}`);
  }
  const [lang, now, week, shelves, home, banners, featured, me, cfg] = await Promise.all([
    getLang(), trendingNow(), topThisWeek(), genreShelves(), homeSettings(), liveBanners(), featuredStories(3), readerCorner(),
    supabaseReady() ? settings() : Promise.resolve({ price: 49, days: 30, earlyAccess: true, memberThemes: true }),
  ]);
  const en = lang === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  const g = (v: string) => genreName(v, lang);
  const follows = home.spotlight ? await myFollows() : new Set<string>();

  // ---------- slider: the admin's live banners, or (when there are none) slides made from what we have ----------
  const storySlide = (s: StoryCardData, kick: string, rain: boolean, key: string): Slide => ({
    key, kick, title: s.title, rain, tone: "night", href: `/s/${s.slug}`,
    meta: [s.writer?.pen_name, g(s.genre)].filter(Boolean).join(" · "),
    line: s.summary || undefined, cta: p("വായിച്ചു തുടങ്ങൂ", "Start reading"), note: p("ആദ്യ ഭാഗങ്ങൾ സൗജന്യം", "First chapters free"),
    cover: { title: s.title, writer: s.writer?.pen_name, genre: s.genre, url: s.cover_url },
  });
  const memberSlide: Slide = {
    key: "member", kick: p("അംഗത്വം", "Membership"), tone: "ember", image: sceneUrl("vilakku"), href: "/membership",
    title: p(`മാസം ₹${cfg.price}-ന് എല്ലാം`, `Everything for ₹${cfg.price} a month`),
    meta: p("പ്രീമിയം ഭാഗങ്ങൾ · ആദ്യ വായന · രാത്രി തീമുകൾ", "Premium chapters · read first · night themes"),
    line: p("നിങ്ങൾ വായിക്കുന്ന ഭാഗങ്ങൾ എഴുത്തുകാർക്ക് വരുമാനമാകും.", "The chapters you read become income for the writers."),
    cta: p("അംഗമാകൂ", "Become a member"), note: p(`${cfg.days} ദിവസത്തേക്ക്`, `For ${cfg.days} days`),
  };
  const writerSlide: Slide = {
    key: "write", kick: p("എഴുത്തുകാർക്ക്", "For writers"), tone: "teal", image: sceneUrl("kayal"), href: "/become-a-writer",
    title: p("നിങ്ങളുടെ കഥയും ഇവിടെ", "Your story belongs here"),
    meta: p("സൗജന്യമായി പ്രസിദ്ധീകരിക്കാം · ഫോളോവർമാരെ നേടാം", "Publish free · find followers"),
    line: p("ആദ്യ ഭാഗം ഇന്നുതന്നെ എഴുതൂ. വായനക്കാർ കൂടുമ്പോൾ വരുമാനത്തിന്റെ 70% നിങ്ങൾക്കും.", "Write your first chapter today. As readers grow, you share 70% of membership money."),
    cta: p("എഴുതി തുടങ്ങാം", "Start writing"),
  };
  const TONE = { story: "night", book: "plum", membership: "ember", custom: "teal" } as const;
  const fromBanner = (b: Banner & { story: StoryCardData | null }): Slide => {
    const base = b.story ? storySlide(b.story, "", b.effect === "rain", `b${b.id}`) : null;
    return {
      ...(base ?? { cta: "", href: "/" }),
      key: `b${b.id}`, tone: TONE[b.kind as keyof typeof TONE] ?? "teal", rain: b.effect === "rain",
      kick: p({ story: "ഇന്നത്തെ കഥ", book: "പുതിയ പുസ്തകം", membership: "അംഗത്വം", custom: "ഇതൾ" }[b.kind] ?? "ഇതൾ",
        { story: "Today's story", book: "New book", membership: "Membership", custom: "Ithaal" }[b.kind] ?? "Ithaal"),
      title: (en && b.title_en) || b.title,
      line: ((en && b.subtitle_en) || b.subtitle) ?? base?.line,
      href: b.link ?? base?.href ?? (b.kind === "membership" ? "/membership" : "/stories"),
      cta: (en && b.button_en) || b.button_label || base?.cta || p("കാണുക", "Open"),
      image: b.image_url ?? (base ? null : sceneUrl(b.kind === "membership" ? "vilakku" : "kayal")),
      cover: b.image_url ? undefined : base?.cover,
    };
  };
  const slides: Slide[] = banners.length
    ? banners.map(fromBanner).filter((s) => !(s.href === "/membership" && me.member))
    : [
        ...(now[0] ? [storySlide(now[0], p("ഇന്നത്തെ കഥ", "Today's story"), true, "today")] : []),
        ...featured.filter((s) => s.id !== now[0]?.id).slice(0, 2).map((s) => storySlide(s, p("തിരഞ്ഞെടുത്തത്", "Picked for you"), false, `f${s.id}`)),
        ...(me.member ? [] : [memberSlide]),
        writerSlide,
      ];

  const spot = home.spotlight;
  return (
    <>
      <div className="mt-2"><HomeSlider slides={slides} /></div>

      {/* continue reading + streak, and genre chips */}
      <div className="mt-5 grid gap-4 lg:gap-5 lg:has-[>a]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {me.last ? (
          <Link href={`/s/${me.last.story.slug}/${me.last.n}`} className="flex items-center gap-4 rounded-[18px] bg-sheet py-3 pl-3 pr-5 ring-1 ring-rule hover:ring-ink">
            <span className="w-[3.25rem] shrink-0"><Cover title={me.last.story.title} genre={me.last.story.genre} url={me.last.story.cover_url} size="xs" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-mute">{p("തുടർന്ന് വായിക്കാം", "Continue reading")}</span>
              <span className="mb-2 mt-0.5 block truncate text-[1.05rem] font-bold"><span translate="no" className="ml">{me.last.story.title}</span> · {p(`ഭാഗം ${me.last.n}`, `Chapter ${me.last.n}`)}</span>
              <span className="block h-1.5 rounded bg-wash" role="progressbar" aria-valuemin={0} aria-valuemax={me.last.total} aria-valuenow={me.last.n} aria-label={p("വായിച്ച ഭാഗങ്ങൾ", "Chapters read")}>
                <span className="block h-1.5 rounded bg-gradient-to-r from-margin to-accent-2" style={{ width: `${Math.min(100, Math.round((me.last.n / Math.max(1, me.last.total)) * 100))}%` }} />
              </span>
            </span>
            {me.streak > 0 && (
              <span className="shrink-0 border-l border-rule pl-4 text-center">
                <span className="block text-[1.35rem] font-bold text-accent"><Flame size={20} aria-hidden className="home-flame -mt-1" /> {me.streak}</span>
                <span className="block text-[0.7rem] text-mute">{p("ദിവസം തുടർച്ച", me.streak === 1 ? "day streak" : "days in a row")}</span>
              </span>
            )}
          </Link>
        ) : <LocalContinue />}
        <nav aria-label={p("വിഭാഗങ്ങൾ", "Genres")} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:content-center lg:px-0">
          <Link href="/stories" className="inline-flex h-10 shrink-0 items-center rounded-full bg-ink px-4 text-sm text-paper">{p("എല്ലാം", "All")}</Link>
          {GENRES.map((x) => <Link key={x.slug} href={`/genre/${x.slug}`} className="inline-flex h-10 shrink-0 items-center rounded-full bg-wash px-4 text-sm hover:bg-rule">{en ? x.value : x.ml}</Link>)}
        </nav>
      </div>

      {home.moods.length > 0 && (
        <section className="mt-10 sm:mt-14">
          <h2 className="home-h">{p("ഇന്ന് എന്ത് വായിക്കണം?", "What to read today?")}</h2>
          <p className="mb-4 mt-1 text-sm text-mute">{p("മൂഡ് തിരഞ്ഞെടുക്കൂ, ഇതൾ കഥ കണ്ടെത്തും", "Pick a mood and Ithaal finds the story")}</p>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {home.moods.map((m, k) => (
              <li key={m.href + m.ml}>
                <Link href={m.href} className="home-mood relative flex h-28 flex-col justify-end overflow-hidden rounded-[18px] p-4 text-white sm:h-32" style={{ background: MOOD_BG[m.scene] }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sceneUrl(m.scene)} alt="" width={110} height={165} decoding="async" {...(k < 4 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} className="absolute -right-[18px] -top-2.5 h-[165px] w-[110px] rotate-12 rounded-md object-cover opacity-40" />
                  <span className="relative font-bold sm:text-lg">{en ? m.en : m.ml}</span>
                  {(en ? m.subEn : m.subMl) && <span className="relative text-[0.78rem] opacity-85">{en ? m.subEn : m.subMl}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Shelf lang={lang} stories={now} more="/stories?tab=popular" moreLabel={p("എല്ലാം കാണുക", "See all")}
        title={p("ഇപ്പോൾ ട്രെൻഡിങ്", "Trending now")} sub={p("ഇപ്പോൾ ഏറ്റവും കൂടുതൽ വായിക്കുന്നവ", "Most read right now")} />

      {(week.length > 0 || spot) && (
        <div className={`mt-10 grid gap-7 sm:mt-14 ${spot && week.length ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : ""}`}>
          {week.length > 0 && (
            <section>
              <h2 className="home-h mb-3 sm:mb-4">{p("ടോപ്പ് 10 · ഈ ആഴ്ച", "Top 10 · this week")}</h2>
              <ol className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                {week.map((s, k) => (
                  <li key={s.id} className={k >= 5 ? "max-sm:hidden" : undefined}>
                    <Link href={`/s/${s.slug}`} className="flex items-center gap-3.5 rounded-[14px] p-2 hover:bg-wash">
                      <span aria-hidden className="w-12 shrink-0 whitespace-nowrap bg-gradient-to-b from-margin to-accent-2 bg-clip-text text-center text-[2.5rem] font-semibold leading-none text-transparent [font-family:var(--font-read)]">{k + 1}</span>
                      <span className="w-[2.9rem] shrink-0"><Cover title={s.title} genre={s.genre} url={s.cover_url} size="xs" /></span>
                      <span className="min-w-0">
                        <span translate="no" className="ml block truncate text-[0.95rem] font-bold">{s.title}</span>
                        <span className="block truncate text-[0.8rem] text-mute"><span translate="no">{s.writer?.pen_name}</span>{s.reads > 0 && ` · ${p(`${s.reads} പേർ`, `${s.reads} ${s.reads === 1 ? "reader" : "readers"}`)}`}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
              {week.length > 5 && <Link href="/stories?tab=popular" className="mt-1 inline-flex min-h-11 items-center text-sm font-bold hover:text-accent sm:hidden">{p("എല്ലാം കാണുക", "See all")} →</Link>}
            </section>
          )}
          {spot && (
            <section className="rounded-[22px] bg-sheet p-6 ring-1 ring-rule">
              <p className="text-[0.8rem] font-bold text-accent">{p("എഴുത്തുകാർ · ഈ ആഴ്ച", "Writer of the week")}</p>
              <div className="my-4 flex items-center gap-4">
                <span className="rounded-full bg-[conic-gradient(var(--color-margin),var(--color-accent-2),var(--color-margin))] p-[3px]">
                  <span className="block rounded-full bg-sheet p-0.5"><Avatar name={spot.writer.pen_name} url={spot.writer.avatar_url} cfg={spot.writer.avatar_cfg} size={64} /></span>
                </span>
                <span className="min-w-0">
                  <span translate="no" className="ml block truncate text-xl font-bold">{spot.writer.pen_name}</span>
                  <span className="block text-[0.8rem] text-mute">{p(`${spot.storiesCount} കഥകൾ`, `${spot.storiesCount} stor${spot.storiesCount === 1 ? "y" : "ies"}`)}</span>
                </span>
              </div>
              {(en ? spot.noteEn : spot.noteMl) && <p className="mb-4 line-clamp-4 text-[0.95rem] leading-[1.75] text-ink/85 [font-family:var(--font-read)]">{en ? spot.noteEn : spot.noteMl}</p>}
              <div className="flex flex-wrap items-center gap-2.5">
                <FollowButton writerId={spot.writer.id} following={follows.has(spot.writer.id)} count={spot.writer.followers_count ?? 0} loggedIn={me.loggedIn} />
                <Link href={`/w/${spot.writer.slug}`} className="btn btn-line min-h-11 text-sm">{p("കഥകൾ കാണുക", "See stories")}</Link>
              </div>
            </section>
          )}
        </div>
      )}

      {shelves.map(({ genre, stories }) => (
        <Shelf key={genre.slug} lang={lang} stories={stories} more={`/genre/${genre.slug}`} moreLabel={p("എല്ലാം കാണുക", "See all")} title={en ? genre.value : genre.ml} />
      ))}

      {!me.member && (
        <section className="relative mt-12 flex flex-col gap-5 overflow-hidden rounded-[20px] p-6 text-white sm:mt-16 sm:flex-row sm:items-center sm:gap-10 sm:rounded-[26px] sm:px-14 sm:py-11"
          style={{ background: "linear-gradient(120deg, var(--color-margin) 0%, #c2577a 50%, #5b2a6e 100%)" }}>
          <div className="relative flex-1">
            <h2 className="text-[1.4rem] font-semibold [font-family:var(--font-read)] sm:text-[2rem]">{p(`മാസം ₹${cfg.price}-ന് എല്ലാ കഥകളും`, `Every story for ₹${cfg.price} a month`)}</h2>
            <ul className="mt-2.5 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem] opacity-95">
              <li>✓ {p("പ്രീമിയം ഭാഗങ്ങൾ", "Premium chapters")}</li>
              {cfg.earlyAccess && <li>✓ {p("പുതിയ ഭാഗങ്ങൾ ആദ്യം", "New chapters first")}</li>}
              {cfg.memberThemes && <li>✓ {p("രാത്രി തീമുകൾ, ഗായത്രി ഫോണ്ട്", "Night themes, Gayathri font")}</li>}
              <li>✓ {p("എഴുത്തുകാർക്ക് നേരിട്ട് വരുമാനം", "Income straight to writers")}</li>
            </ul>
          </div>
          <Link href="/membership" className="relative inline-flex min-h-[3.25rem] w-fit items-center rounded-[14px] bg-white px-7 font-bold text-[#a8362d] shadow-[0_12px_24px_-10px_rgba(0,0,0,.4)] hover:bg-white/90">{p("അംഗമാകൂ", "Become a member")}</Link>
        </section>
      )}
    </>
  );
}

