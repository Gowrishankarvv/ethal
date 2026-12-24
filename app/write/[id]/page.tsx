import Link from "@/components/Link";
import { shortDate } from "@/components/EarlyBadge";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/guard";
import { removeCover, saveStory } from "../actions";
import Cover from "@/components/Cover";
import { isDemoUser } from "@/lib/demo-login";
import CoverStudio from "./CoverStudio";
import { getLang } from "@/lib/i18n/server";

export default async function EditStory({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { id } = await params;
  const { saved, error } = await searchParams;
  const { supabase, user } = await requireRole(["writer", "admin"]);
  const { data: s } = await supabase.from("stories").select("*").eq("id", Number(id)).maybeSingle();
  if (!s) notFound();
  const { data: chapters } = await supabase.from("chapters").select("id, number, title, is_premium, status, members_until").eq("story_id", s.id).order("number");
  const nextNo = (chapters?.at(-1)?.number ?? 0) + 1;
  const [{ data: w }, lang] = await Promise.all([supabase.from("writers").select("pen_name").eq("id", s.writer_id).maybeSingle(), getLang()]);
  const en = lang === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  return (
    <section className="mx-auto max-w-3xl">
      <p className="text-sm"><Link className="underline" href="/write">← {p("എഴുത്തുമേശ", "Writer desk")}</Link></p>
      {saved && <p className="mt-3 rounded-md bg-wash p-3 text-sm">{saved === "cover" ? p("കവർ മാറ്റി. വായനക്കാർ ഇനി സ്വയം ഉണ്ടാക്കിയ കവർ കാണും.", "Cover removed. Readers now see the made-for-you cover.") : p("സേവ് ചെയ്തു.", "Saved.")}</p>}
      {error && <p role="alert" className="mt-3 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{error}</p>}
      <form action={saveStory} className="mt-4 grid gap-3">
        <input type="hidden" name="id" value={s.id} />
        <label><span className="lbl">{p("പേര്", "Title")}</span><input name="title" defaultValue={s.title} className="field ml text-2xl" required /></label>
        <label><span className="lbl">{p("ചുരുക്കം", "Summary")}</span><textarea name="summary" rows={3} defaultValue={s.summary} className="field" /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="lbl">{p("വിഭാഗം", "Type")}</span><input name="genre" defaultValue={s.genre} className="field" placeholder="Novel, Short story, Poems…" /></label>
          <label><span className="lbl">{p("വെബ് വിലാസം", "Web address")}</span><input name="slug" defaultValue={s.slug} className="field" /></label>
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={s.status === "published"} className="size-5" /> {p("പ്രസിദ്ധീകരിച്ചു (വായനക്കാർക്ക് കാണാം)", "Published (readers can see this story)")}</label>
        {"completed_at" in s && <label className="flex items-start gap-2"><input type="checkbox" name="completed" defaultChecked={!!s.completed_at} className="mt-1 size-5" />
          <span>{p("കഥ പൂർത്തിയായി", "This story is finished")}<span className="block text-sm text-mute">{p("അവസാന ഭാഗത്തിന് ശേഷം വായനക്കാർ “ശുഭം” കാണും; കാർഡിൽ “പൂർത്തിയായി” എന്ന് വരും. പൂർത്തിയായ കഥകൾ പലരും ആദ്യം തിരഞ്ഞെടുക്കും.", "Readers see “The End” after the last chapter and a Completed tag on the card. Many readers pick finished stories first.")}</span></span></label>}
        <input type="hidden" name="has_completed" value={"completed_at" in s ? "1" : ""} />
        <div className="flex gap-4"><button className="btn btn-ink">{p("കഥ സേവ് ചെയ്യുക", "Save story")}</button>{s.status === "published" && <Link className="self-center underline" href={`/s/${s.slug}`}>{p("കാണുക", "View")}</Link>}</div>
      </form>

      <h2 className="mt-12 text-2xl">{p("കവർ", "Cover")}</h2>
      <div className="mt-3 flex items-end gap-4">
        <div className="w-28 shrink-0"><Cover title={s.title} writer={w?.pen_name} genre={s.genre} url={s.cover_url} /></div>
        <div className="text-sm text-mute">
          <p>{s.cover_url ? p("നിങ്ങളുടെ സ്വന്തം കവർ.", "Your own cover.") : p("കവർ ഇല്ല: പേരും വിഭാഗവും വച്ച് ഉണ്ടാക്കിയ കവർ വായനക്കാർ കാണും.", "No cover yet: readers see one made for you from the title and type.")}</p>
          {s.cover_url && <form action={removeCover} className="mt-2"><input type="hidden" name="id" value={s.id} />
            <button className="btn btn-line min-h-11 text-sm">{p("കവർ മാറ്റുക", "Remove cover")}</button></form>}
        </div>
      </div>
      <CoverStudio storyId={s.id} folder={s.writer_id} title={s.title} writer={w?.pen_name ?? ""} genre={s.genre} demo={isDemoUser(user)} />

      <h2 className="mt-12 text-2xl">{p("ഭാഗങ്ങൾ", "Chapters")}</h2>
      <p className="text-sm text-mute">{p("പുതിയ വായനക്കാർക്ക് തുടങ്ങാൻ ആദ്യ ഭാഗങ്ങൾ സൗജന്യമാക്കുക. പിന്നീടുള്ളവ “അംഗങ്ങൾക്ക് മാത്രം” ആക്കാം; അവയുടെ അംഗ-വായന നിങ്ങളുടെ പങ്കിൽ എണ്ണും.", "Keep the first chapters free so new readers can start. Mark later chapters “Members only”; members’ reads of those count toward your share.")}</p>
      <ol className="mt-3 divide-y divide-rule border-y border-rule">
        {(chapters ?? []).map((c) => (
          <li key={c.id} className="flex items-baseline gap-3 py-3">
            <span className="w-8 text-mute">{c.number}</span>
            <Link href={`/write/${s.id}/${c.id}`} className="ml flex-1 hover:underline">{c.title}</Link>
            {c.is_premium && <span className="text-sm text-accent">{p("അംഗങ്ങൾക്ക് മാത്രം", "Members only")}</span>}
            {!c.is_premium && c.members_until && new Date(c.members_until) > new Date() && <span className="text-sm text-ok">{p(`${shortDate(c.members_until, lang)} വരെ അംഗങ്ങൾക്ക് ആദ്യം`, `Members first until ${shortDate(c.members_until, lang)}`)}</span>}
            <span className={c.status === "published" ? "text-sm text-ok" : "text-sm text-mute"}>{c.status === "published" ? p("പ്രസിദ്ധീകരിച്ചു", "Published") : p("ഡ്രാഫ്റ്റ്", "Draft")}</span>
          </li>
        ))}
      </ol>
      <Link href={`/write/${s.id}/new?n=${nextNo}`} className="btn btn-red mt-4">{p(`ഭാഗം ${nextNo} ചേർക്കുക`, `Add chapter ${nextNo}`)}</Link>
    </section>
  );
}
