import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import type { Banner } from "@/lib/home";
import BannerImage from "./BannerImage";
import { deleteBanner, moveBanner, saveBanner, toggleBanner } from "./actions";

type Row = Banner & { active: boolean; starts_at: string | null; ends_at: string | null };
const TONE: Record<string, string> = {
  story: "linear-gradient(120deg,#121a33,#263459 55%,#4a3a6b)", book: "linear-gradient(120deg,#1a0f30,#4a2463 55%,#9b3f6e)",
  membership: "linear-gradient(120deg,#2a0f12,#7a2a22 55%,#d1663b)", custom: "linear-gradient(120deg,#0f2a2a,#1f5a55 55%,#4f9a7a)",
};
/** ISO → value for <input type="datetime-local"> in India time */
const local = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 16) : "");
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "");

function status(b: Row) {
  const now = Date.now();
  if (!b.active) return { t: "Off", c: "bg-wash text-mute" };
  if (b.starts_at && new Date(b.starts_at).getTime() > now) return { t: `Starts ${when(b.starts_at)}`, c: "bg-wash text-ink" };
  if (b.ends_at && new Date(b.ends_at).getTime() <= now) return { t: "Ended", c: "bg-wash text-mute" };
  return { t: "Live", c: "bg-ink text-on-ink" };
}

function Form({ b, stories }: { b?: Row; stories: { id: number; title: string }[] }) {
  return (
    <form action={saveBanner} className="grid gap-3 sm:grid-cols-2">
      {b && <input type="hidden" name="id" value={b.id} />}
      <label><span className="lbl">Type</span>
        <select name="kind" defaultValue={b?.kind ?? "story"} className="field">
          <option value="story">Story</option><option value="membership">Membership</option>
          <option value="book">Book</option><option value="custom">Custom</option>
        </select></label>
      <label><span className="lbl">Story (for a story banner)</span>
        <select name="story_id" defaultValue={b?.story_id ?? ""} className="field">
          <option value="">None</option>
          {stories.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select></label>
      <label><span className="lbl">Title (Malayalam) *</span><input name="title" required maxLength={120} defaultValue={b?.title} className="field" /></label>
      <label><span className="lbl">Title (English)</span><input name="title_en" maxLength={120} defaultValue={b?.title_en ?? ""} className="field" /></label>
      <label><span className="lbl">Line (Malayalam)</span><textarea name="subtitle" maxLength={240} rows={2} defaultValue={b?.subtitle ?? ""} className="field" /></label>
      <label><span className="lbl">Line (English)</span><textarea name="subtitle_en" maxLength={240} rows={2} defaultValue={b?.subtitle_en ?? ""} className="field" /></label>
      <label><span className="lbl">Button (Malayalam)</span><input name="button_label" maxLength={40} defaultValue={b?.button_label ?? ""} className="field" /></label>
      <label><span className="lbl">Button (English)</span><input name="button_en" maxLength={40} defaultValue={b?.button_en ?? ""} className="field" /></label>
      <label className="sm:col-span-2"><span className="lbl">Link (empty = the story, or /membership)</span>
        <input name="link" maxLength={300} placeholder="/membership or https://…" defaultValue={b?.link ?? ""} className="field" /></label>
      <label><span className="lbl">Starts (India time, empty = now)</span><input type="datetime-local" name="starts_at" defaultValue={local(b?.starts_at ?? null)} className="field" /></label>
      <label><span className="lbl">Ends (empty = never)</span><input type="datetime-local" name="ends_at" defaultValue={local(b?.ends_at ?? null)} className="field" /></label>
      <label><span className="lbl">Effect</span>
        <select name="effect" defaultValue={b?.effect ?? "none"} className="field"><option value="none">None</option><option value="rain">Rain</option></select></label>
      <label><span className="lbl">Order (small first)</span><input type="number" name="sort" min={-1000} max={1000} defaultValue={b?.sort ?? 100} className="field" /></label>
      <div className="sm:col-span-2"><span className="lbl">Picture</span><BannerImage initial={b?.image_url ?? null} /></div>
      <label className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" name="active" defaultChecked={b?.active ?? false} className="size-5" /> Show on home</label>
      <button className="btn btn-ink min-h-11 w-fit">{b ? "Save banner" : "Add banner"}</button>
    </form>
  );
}

/** Small static picture of how the slide will look (Malayalam). */
function Preview({ b }: { b: Row }) {
  return (
    <div className="relative flex h-28 w-full max-w-xs shrink-0 items-center gap-3 overflow-hidden rounded-xl p-3 text-white" style={{ background: TONE[b.kind] ?? TONE.custom }}>
      <span className="min-w-0 flex-1">
        <span className="ml line-clamp-2 block font-semibold leading-snug [font-family:var(--font-read)]">{b.title}</span>
        {b.subtitle && <span className="ml mt-1 line-clamp-1 block text-xs opacity-80">{b.subtitle}</span>}
        <span className="mt-2 inline-block rounded bg-white px-2 py-0.5 text-xs font-bold text-[#1e2b4a]">{b.button_label || "…"}</span>
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {b.image_url && <img src={b.image_url} alt="" className="aspect-[2/3] h-full rounded object-cover" />}
      {b.effect === "rain" && <span className="absolute right-2 top-1 text-[10px] opacity-70">rain</span>}
    </div>
  );
}

export default async function AdminBanners({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase } = await requireRole(["admin"]);
  const { ok, error } = await searchParams;
  const [{ data }, { data: st }] = await Promise.all([
    supabase.from("home_banners").select("id, kind, title, subtitle, title_en, subtitle_en, button_label, button_en, link, image_url, story_id, effect, sort, active, starts_at, ends_at").order("sort").order("id"),
    adminClient().from("stories").select("id, title").eq("status", "published").order("title").limit(500),
  ]);
  const list = (data ?? []) as Row[];
  const stories = (st ?? []) as { id: number; title: string }[];
  return (
    <section className="max-w-3xl">
      <h1 className="text-3xl">Home banners</h1>
      <p className="mt-2 text-sm text-mute">The slider at the top of the home page. With no live banner, the home shows automatic slides (today&apos;s story, membership, for writers). Changes show on home at once.</p>
      {ok && <p className="mt-4 rounded-md bg-wash p-3 text-sm">{ok === "deleted" ? "Deleted." : ok === "added" ? "Added." : "Saved."}</p>}
      {error && <p role="alert" className="mt-4 rounded-md bg-wash p-3 text-sm text-danger">{error}</p>}

      <details className="mt-6 rounded-xl border border-rule p-4" open={!list.length}>
        <summary className="min-h-11 cursor-pointer content-center text-lg font-bold">New banner</summary>
        <div className="mt-3"><Form stories={stories} /></div>
      </details>

      <ul className="mt-6 grid gap-4">
        {list.map((b, k) => {
          const s = status(b);
          return (
            <li key={b.id} className="rounded-xl border border-rule p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Preview b={b} />
                <div className="min-w-0 flex-1 text-sm">
                  <p className="flex flex-wrap items-center gap-2"><span className={`rounded px-2 py-0.5 text-xs font-bold ${s.c}`}>{s.t}</span>
                    <span className="capitalize text-mute">{b.kind}</span>{b.ends_at && <span className="text-mute">· ends {when(b.ends_at)}</span>}</p>
                  {b.title_en ? <p className="mt-1 truncate">{b.title_en}</p> : <p className="mt-1 text-mute">No English title (Malayalam is shown)</p>}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <form action={toggleBanner}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="active" value={b.active ? "0" : "1"} />
                      <button className="btn btn-line min-h-11 text-sm">{b.active ? "Turn off" : "Turn on"}</button></form>
                    <form action={moveBanner}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="dir" value="up" />
                      <button disabled={k === 0} aria-label="Move up" className="btn btn-line min-h-11 text-sm disabled:opacity-40">↑</button></form>
                    <form action={moveBanner}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="dir" value="down" />
                      <button disabled={k === list.length - 1} aria-label="Move down" className="btn btn-line min-h-11 text-sm disabled:opacity-40">↓</button></form>
                  </div>
                </div>
              </div>
              <details className="mt-3">
                <summary className="min-h-11 cursor-pointer content-center text-sm font-bold">Edit</summary>
                <div className="mt-3"><Form b={b} stories={stories} /></div>
                <form action={deleteBanner} className="mt-4 flex flex-wrap items-center gap-4 border-t border-rule pt-3"><input type="hidden" name="id" value={b.id} />
                  <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" required className="size-5" /> Yes, delete it</label>
                  <button className="min-h-11 text-sm text-danger underline">Delete this banner</button></form>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
