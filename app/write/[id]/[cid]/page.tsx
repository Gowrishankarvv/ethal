import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/guard";
import { deleteChapter, saveChapter } from "../../actions";

export default async function EditChapter({ params, searchParams }: { params: Promise<{ id: string; cid: string }>; searchParams: Promise<{ n?: string; error?: string }> }) {
  const { id, cid } = await params;
  const { n, error } = await searchParams;
  const { supabase } = await requireRole(["writer", "admin"]);
  const { data: story } = await supabase.from("stories").select("id, title").eq("id", Number(id)).maybeSingle();
  if (!story) notFound();
  const c = cid === "new"
    ? { number: Number(n) || 1, title: "", body: "", is_premium: (Number(n) || 1) > 2, status: "draft" }
    : (await supabase.from("chapters").select("number, title, body, is_premium, status").eq("id", Number(cid)).eq("story_id", story.id).maybeSingle()).data;
  if (!c) notFound();
  return (
    <section className="mx-auto max-w-3xl">
      <p className="text-sm"><Link className="ml underline" href={`/write/${story.id}`}>← {story.title}</Link></p>
      {error && <p role="alert" className="mt-3 rounded-md bg-margin/10 p-3 text-sm font-semibold text-margin">{error}</p>}
      <form action={saveChapter} className="mt-4 grid gap-3">
        <input type="hidden" name="story_id" value={story.id} /><input type="hidden" name="cid" value={cid} />
        <div className="grid grid-cols-[6rem_1fr] gap-3">
          <label><span className="lbl">No.</span><input name="number" type="number" min={1} defaultValue={c.number} className="field" /></label>
          <label><span className="lbl">Chapter title</span><input name="title" defaultValue={c.title} className="field ml" required /></label>
        </div>
        <label><span className="lbl">Text (leave an empty line between paragraphs)</span>
          <textarea name="body" rows={22} defaultValue={c.body} className="field reading" /></label>
        <label className="flex items-center gap-2"><input type="checkbox" name="is_premium" defaultChecked={c.is_premium} className="size-5" /> Members only</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={c.status === "published"} className="size-5" /> Published</label>
        <button className="btn btn-ink w-fit">Save chapter</button>
      </form>
      {cid !== "new" && (
        <form action={deleteChapter} className="mt-10">
          <input type="hidden" name="story_id" value={story.id} /><input type="hidden" name="cid" value={cid} />
          <button className="text-sm text-margin underline">Delete this chapter</button>
        </form>
      )}
    </section>
  );
}
