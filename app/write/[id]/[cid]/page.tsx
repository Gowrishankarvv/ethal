import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/guard";
import { settings } from "@/lib/api";
import { deleteChapter, saveChapter } from "../../actions";

export default async function EditChapter({ params, searchParams }: { params: Promise<{ id: string; cid: string }>; searchParams: Promise<{ n?: string; error?: string }> }) {
  const { id, cid } = await params;
  const { n, error } = await searchParams;
  const { supabase } = await requireRole(["writer", "admin"]);
  const { data: story } = await supabase.from("stories").select("id, title, writer_id").eq("id", Number(id)).maybeSingle();
  if (!story) notFound();
  const c = cid === "new"
    ? { number: Number(n) || 1, title: "", body: "", is_premium: (Number(n) || 1) > 2, status: "draft", members_until: null as string | null }
    : (await supabase.from("chapters").select("number, title, body, is_premium, status, members_until").eq("id", Number(cid)).eq("story_id", story.id).maybeSingle()).data;
  if (!c) notFound();
  const [{ data: w }, cfg] = await Promise.all([
    supabase.from("writers").select("early_access_enabled, monetization_status").eq("id", story.writer_id).maybeSingle(),
    settings(),
  ]);
  const earlyOk = cfg.earlyAccess && !!w && (w.early_access_enabled || w.monetization_status === "approved");
  const earlyUntil = c.members_until && new Date(c.members_until) > new Date() ? new Date(c.members_until) : null;
  const day = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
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
        {earlyOk && (
          <label className="block rounded-md bg-wash p-3">
            <span className="lbl"><span className="ml">അംഗങ്ങൾക്ക് ആദ്യം</span> · Members first (free chapters only)</span>
            <select name="early" defaultValue="keep" className="field">
              <option value="keep">{earlyUntil ? `Members first until ${day(earlyUntil)} (keep)` : "Off (keep)"}</option>
              <option value="3">Members first for 3 days, then free</option>
              <option value="7">Members first for 7 days, then free</option>
              {earlyUntil && <option value="off">Open for everyone now</option>}
            </select>
            <span className="mt-1 block text-sm text-mute">Counts from when you save this chapter as Published. Members&apos; reads in those days count for your share.</span>
          </label>
        )}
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
