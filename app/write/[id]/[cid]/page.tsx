import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/guard";
import { settings } from "@/lib/api";
import { deleteChapter, saveChapter } from "../../actions";
import { getLang } from "@/lib/i18n/server";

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
  const en = (await getLang()) === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  const earlyOk = cfg.earlyAccess && !!w && (w.early_access_enabled || w.monetization_status === "approved");
  const earlyUntil = c.members_until && new Date(c.members_until) > new Date() ? new Date(c.members_until) : null;
  const day = (d: Date) => d.toLocaleDateString(en ? "en-IN" : "ml-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return (
    <section className="mx-auto max-w-3xl">
      <p className="text-sm"><Link className="ml underline" href={`/write/${story.id}`}>← {story.title}</Link></p>
      {error && <p role="alert" className="mt-3 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{error}</p>}
      <form action={saveChapter} className="mt-4 grid gap-3">
        <input type="hidden" name="story_id" value={story.id} /><input type="hidden" name="cid" value={cid} />
        <div className="grid grid-cols-[6rem_1fr] gap-3">
          <label><span className="lbl">{p("നമ്പർ", "No.")}</span><input name="number" type="number" min={1} defaultValue={c.number} className="field" /></label>
          <label><span className="lbl">{p("ഭാഗത്തിന്റെ പേര്", "Chapter title")}</span><input name="title" defaultValue={c.title} className="field ml" required /></label>
        </div>
        <label><span className="lbl">{p("എഴുത്ത് (ഖണ്ഡികകൾക്കിടയിൽ ഒരു വരി വിടുക)", "Text (leave an empty line between paragraphs)")}</span>
          <textarea name="body" rows={22} defaultValue={c.body} className="field reading" /></label>
        <label className="flex items-center gap-2"><input type="checkbox" name="is_premium" defaultChecked={c.is_premium} className="size-5" /> {p("അംഗങ്ങൾക്ക് മാത്രം", "Members only")}</label>
        {earlyOk && (
          <label className="block rounded-md bg-wash p-3">
            <span className="lbl">{p("അംഗങ്ങൾക്ക് ആദ്യം (സൗജന്യ ഭാഗങ്ങൾക്ക് മാത്രം)", "Members first (free chapters only)")}</span>
            <select name="early" defaultValue="keep" className="field">
              <option value="keep">{earlyUntil ? p(`${day(earlyUntil)} വരെ അംഗങ്ങൾക്ക് ആദ്യം (മാറ്റമില്ല)`, `Members first until ${day(earlyUntil)} (keep)`) : p("ഓഫ് (മാറ്റമില്ല)", "Off (keep)")}</option>
              <option value="3">{p("3 ദിവസം അംഗങ്ങൾക്ക് ആദ്യം, പിന്നെ സൗജന്യം", "Members first for 3 days, then free")}</option>
              <option value="7">{p("7 ദിവസം അംഗങ്ങൾക്ക് ആദ്യം, പിന്നെ സൗജന്യം", "Members first for 7 days, then free")}</option>
              {earlyUntil && <option value="off">{p("ഇപ്പോൾ എല്ലാവർക്കും തുറക്കുക", "Open for everyone now")}</option>}
            </select>
            <span className="mt-1 block text-sm text-mute">{p("പ്രസിദ്ധീകരിച്ചതായി സേവ് ചെയ്യുന്ന സമയം മുതൽ എണ്ണും. ആ ദിവസങ്ങളിലെ അംഗ-വായന നിങ്ങളുടെ പങ്കിൽ എണ്ണും.", "Counts from when you save this chapter as Published. Members’ reads in those days count for your share.")}</span>
          </label>
        )}
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={c.status === "published"} className="size-5" /> {p("പ്രസിദ്ധീകരിച്ചു", "Published")}</label>
        <button className="btn btn-ink w-fit">{p("ഭാഗം സേവ് ചെയ്യുക", "Save chapter")}</button>
      </form>
      {cid !== "new" && (
        <form action={deleteChapter} className="mt-10">
          <input type="hidden" name="story_id" value={story.id} /><input type="hidden" name="cid" value={cid} />
          <button className="text-sm text-danger underline">{p("ഈ ഭാഗം ഡിലീറ്റ് ചെയ്യുക", "Delete this chapter")}</button>
        </form>
      )}
    </section>
  );
}
