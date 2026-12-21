import Link from "next/link";
import { shortDate } from "@/components/EarlyBadge";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/guard";
import { removeCover, saveStory } from "../actions";
import Cover from "@/components/Cover";
import { isDemoUser } from "@/lib/demo-login";
import CoverStudio from "./CoverStudio";

export default async function EditStory({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { id } = await params;
  const { saved, error } = await searchParams;
  const { supabase, user } = await requireRole(["writer", "admin"]);
  const { data: s } = await supabase.from("stories").select("*").eq("id", Number(id)).maybeSingle();
  if (!s) notFound();
  const { data: chapters } = await supabase.from("chapters").select("id, number, title, is_premium, status, members_until").eq("story_id", s.id).order("number");
  const nextNo = (chapters?.at(-1)?.number ?? 0) + 1;
  const { data: w } = await supabase.from("writers").select("pen_name").eq("id", s.writer_id).maybeSingle();
  return (
    <section className="mx-auto max-w-3xl">
      <p className="text-sm"><Link className="underline" href="/write">← Writer desk</Link></p>
      {saved && <p className="mt-3 rounded-md bg-wash p-3 text-sm">{saved === "cover" ? "Cover removed. Readers now see the made-for-you cover." : "Saved."}</p>}
      {error && <p role="alert" className="mt-3 rounded-md bg-margin/10 p-3 text-sm font-semibold text-margin">{error}</p>}
      <form action={saveStory} className="mt-4 grid gap-3">
        <input type="hidden" name="id" value={s.id} />
        <label><span className="lbl">Title</span><input name="title" defaultValue={s.title} className="field ml text-2xl" required /></label>
        <label><span className="lbl">Summary</span><textarea name="summary" rows={3} defaultValue={s.summary} className="field" /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="lbl">Type</span><input name="genre" defaultValue={s.genre} className="field" placeholder="Novel, Stories, Poems…" /></label>
          <label><span className="lbl">Web address</span><input name="slug" defaultValue={s.slug} className="field" /></label>
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={s.status === "published"} className="size-5" /> Published (readers can see this story)</label>
        <div className="flex gap-4"><button className="btn btn-ink">Save story</button>{s.status === "published" && <Link className="self-center underline" href={`/s/${s.slug}`}>View</Link>}</div>
      </form>

      <h2 className="mt-12 text-2xl">Cover</h2>
      <div className="mt-3 flex items-end gap-4">
        <div className="w-28 shrink-0"><Cover title={s.title} writer={w?.pen_name} genre={s.genre} url={s.cover_url} /></div>
        <div className="text-sm text-mute">
          <p>{s.cover_url ? "Your own cover." : "No cover yet: readers see one made for you from the title and type."}</p>
          {s.cover_url && <form action={removeCover} className="mt-2"><input type="hidden" name="id" value={s.id} />
            <button className="btn btn-line min-h-11 text-sm">Remove cover</button></form>}
        </div>
      </div>
      <CoverStudio storyId={s.id} folder={s.writer_id} title={s.title} writer={w?.pen_name ?? ""} genre={s.genre} demo={isDemoUser(user)} />

      <h2 className="mt-12 text-2xl">Chapters</h2>
      <p className="text-sm text-mute">Keep the first chapters free so new readers can start. Mark later chapters “Members only”; members' reads of those count toward your share.</p>
      <ol className="mt-3 divide-y divide-rule border-y border-rule">
        {(chapters ?? []).map((c) => (
          <li key={c.id} className="flex items-baseline gap-3 py-3">
            <span className="w-8 text-mute">{c.number}</span>
            <Link href={`/write/${s.id}/${c.id}`} className="ml flex-1 hover:underline">{c.title}</Link>
            {c.is_premium && <span className="text-sm text-margin">Members only</span>}
            {!c.is_premium && c.members_until && new Date(c.members_until) > new Date() && <span className="text-sm text-ok">Members first until {shortDate(c.members_until)}</span>}
            <span className={c.status === "published" ? "text-sm text-ok" : "text-sm text-mute"}>{c.status === "published" ? "Published" : "Draft"}</span>
          </li>
        ))}
      </ol>
      <Link href={`/write/${s.id}/new?n=${nextNo}`} className="btn btn-red mt-4">Add chapter {nextNo}</Link>
    </section>
  );
}
