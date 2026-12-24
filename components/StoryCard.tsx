import Link from "@/components/Link";
import Cover from "./Cover";
import { genreName } from "@/lib/genres";
import { getLang, getT } from "@/lib/i18n/server";
import type { StoryCardData } from "@/lib/catalog";

/** Cover card. Title and writer are on the cover itself; below it only genre and reads. */
export async function StoryCard({ s }: { s: StoryCardData }) {
  const [lang, t] = await Promise.all([getLang(), getT()]);
  return (
    <Link href={`/s/${s.slug}`} className="group block min-w-0 rounded-md p-1 focus-visible:outline-offset-2">
      <Cover title={s.title} writer={s.writer?.pen_name} genre={s.genre} url={s.cover_url} />
      <p className="mt-2 text-sm text-mute group-hover:text-ink">{genreName(s.genre, lang)}{typeof s.reads === "number" && s.reads > 0 ? ` · ${t("reads.n", { n: s.reads })}` : ""}{s.completed && <span className="text-ok"> · {lang === "en" ? "Completed" : "പൂർത്തിയായി"}</span>}</p>
    </Link>
  );
}

export async function StoryGrid({ stories, empty }: { stories: StoryCardData[]; empty?: string }) {
  if (!stories.length) return <p className="rounded-md bg-wash p-4 text-mute">{empty ?? (await getT())("stories.empty")}</p>;
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {stories.map((s) => <li key={s.id} className="min-w-0"><StoryCard s={s} /></li>)}
    </ul>
  );
}
