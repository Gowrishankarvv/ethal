import Link from "@/components/Link";
import { Flag } from "lucide-react";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import EmptyState from "../EmptyState";

/** Hide a reported comment (0016 remove_comment: admins hide). Runs as the admin's own session (2FA). */
async function hideComment(fd: FormData) {
  "use server";
  const { supabase } = await requireRole(["admin"]);
  await supabase.rpc("remove_comment", { p_id: Number(fd.get("id")) });
  revalidatePath("/admin/reports");
}

/** Comments readers reported (0016), newest first, with how many people flagged each. */
export default async function Reports() {
  await requireRole(["admin"]);
  const a = adminClient();
  const { data: reps, error } = await a.from("comment_reports").select("comment_id, created_at").order("created_at", { ascending: false }).limit(500);
  const ids = [...new Set((reps ?? []).map((r) => r.comment_id as number))].slice(0, 50);
  const { data: comments } = ids.length ? await a.from("comments").select("id, body, hidden, created_at, chapter_id, chapters(number, stories(slug, title))").in("id", ids) : { data: [] };
  const count = new Map<number, number>();
  (reps ?? []).forEach((r) => count.set(r.comment_id as number, (count.get(r.comment_id as number) ?? 0) + 1));
  type Row = { id: number; body: string; hidden: boolean; chapters: { number: number; stories: { slug: string; title: string } | null } | null };
  const rows = ((comments ?? []) as unknown as Row[]).filter((c) => !c.hidden);
  return (
    <section>
      <h1 className="text-3xl">Reports</h1>
      {error || rows.length === 0 ? (
        <EmptyState icon={Flag} title="No reports" text={error ? "Run 0016_chapter_social.sql to turn on comments and reports." : "When a reader reports a comment, it shows here with the chapter and how many reported it."} />
      ) : (
        <ul className="mt-4 divide-y divide-rule rounded-md bg-sheet ring-1 ring-rule">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-wrap items-start gap-3 px-3 py-3">
              <div className="min-w-[12rem] flex-1">
                <p className="ml whitespace-pre-line [overflow-wrap:anywhere]">{c.body}</p>
                <p className="mt-1 text-sm text-mute">{count.get(c.id)} report(s) · {c.chapters?.stories ? <Link className="underline" href={`/s/${c.chapters.stories.slug}/${c.chapters.number}`}>{c.chapters.stories.title} · ch {c.chapters.number}</Link> : "chapter"}</p>
              </div>
              <form action={hideComment}><input type="hidden" name="id" value={c.id} /><button className="btn btn-line min-h-9 px-3 text-sm">Hide comment</button></form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
