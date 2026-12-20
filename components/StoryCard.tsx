import Link from "next/link";
import Cover from "./Cover";
import { genreMl } from "@/lib/genres";
import type { StoryCardData } from "@/lib/catalog";

/** Cover card. Title and writer are on the cover itself; below it only genre and reads. */
export function StoryCard({ s }: { s: StoryCardData }) {
  return (
    <Link href={`/s/${s.slug}`} className="group block min-w-0 rounded-md p-1 focus-visible:outline-offset-2">
      <Cover title={s.title} writer={s.writer?.pen_name} genre={s.genre} url={s.cover_url} />
      <p className="ml mt-2 text-sm text-mute group-hover:text-ink">{genreMl(s.genre)}{typeof s.reads === "number" && s.reads > 0 ? ` · ${s.reads} reads` : ""}</p>
    </Link>
  );
}

export function StoryGrid({ stories, empty = "ഇവിടെ കഥകളൊന്നുമില്ല. No stories here yet." }: { stories: StoryCardData[]; empty?: string }) {
  if (!stories.length) return <p className="ml rounded-md bg-wash p-4 text-mute">{empty}</p>;
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {stories.map((s) => <li key={s.id} className="min-w-0"><StoryCard s={s} /></li>)}
    </ul>
  );
}
