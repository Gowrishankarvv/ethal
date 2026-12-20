import Link from "next/link";
import type { Story, Writer } from "@/lib/types";

/** Stories as a table of contents: title, writer, genre. No cards. */
export default function StoryList({ stories, writers }: { stories: Story[]; writers: Writer[] }) {
  const by = new Map(writers.map((w) => [w.id, w]));
  if (!stories.length) return <p className="text-mute">No stories published yet.</p>;
  return (
    <ol className="divide-y divide-rule border-y border-rule">
      {stories.map((s) => {
        const w = by.get(s.writer_id);
        return (
          <li key={s.id}>
            <Link href={`/s/${s.slug}`} className="group grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 py-4 sm:grid-cols-[1fr_12rem_7rem]">
              <span>
                <span className="ml text-2xl font-bold group-hover:underline group-hover:decoration-margin group-hover:decoration-2 group-hover:underline-offset-4">{s.title}</span>
                <span className="mt-1 block text-[15px] text-mute line-clamp-2">{s.summary}</span>
              </span>
              <span className="ml text-[15px] sm:text-base">{w?.pen_name}</span>
              <span className="hidden text-sm text-mute sm:block">{s.genre}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
