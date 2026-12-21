import { requireRole } from "@/lib/guard";
import { settings } from "@/lib/api";
import { adminClient } from "@/lib/supabase/server";
import { GENRES } from "@/lib/genres";
import { SCENES } from "@/lib/scenes";
import { saveHomeSettings, saveSettings } from "../actions";

type MoodRow = { ml?: string; en?: string; sub_ml?: string; sub_en?: string; genre?: string; href?: string; scene?: string };
const json = <T,>(v: string | undefined, d: T): T => { try { return v ? (JSON.parse(v) as T) : d; } catch { return d; } };

export default async function AdminSettings({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireRole(["admin"]);
  const { ok, error } = await searchParams;
  const a = adminClient();
  const [cfg, { data: raw }, { data: ws }] = await Promise.all([
    settings(),
    a.from("settings").select("key, value").in("key", ["home_moods", "home_spotlight"]),
    a.from("writers").select("id, pen_name").eq("active", true).order("pen_name").limit(500),
  ]);
  const by = new Map((raw ?? []).map((r) => [r.key as string, r.value as string]));
  const moods = json<MoodRow[]>(by.get("home_moods"), []);
  const spot = json<{ writer_id?: string; note_ml?: string; note_en?: string }>(by.get("home_spotlight"), {});
  return (
    <section className="max-w-xl">
      <h1 className="text-3xl">Settings</h1>
      {ok && <p className="mt-4 rounded-md bg-wash p-3 text-sm">Saved.</p>}
      {error && <p role="alert" className="mt-4 rounded-md bg-wash p-3 text-sm text-danger">{error}</p>}
      <form action={saveSettings} className="mt-4 grid gap-3">
        <label><span className="lbl">Membership price (₹)</span><input name="price" type="number" min={1} defaultValue={cfg.price} className="field" /></label>
        <label><span className="lbl">Days per payment</span><input name="days" type="number" min={1} defaultValue={cfg.days} className="field" /></label>
        <label><span className="lbl">Platform share (%)</span><input name="platform" type="number" min={0} max={100} defaultValue={cfg.platform} className="field" /></label>
        <fieldset className="mt-3 grid gap-3 border-t border-rule pt-4">
          <legend className="pr-2 text-lg font-bold">Monetization goals</legend>
          <p className="-mt-1 text-sm text-mute">A writer can apply to earn after reaching all three. The writer desk shows progress against these.</p>
          <label><span className="lbl">Followers</span><input name="minFollowers" type="number" min={0} defaultValue={cfg.minFollowers} className="field" /></label>
          <label><span className="lbl">Published chapters</span><input name="minChapters" type="number" min={0} defaultValue={cfg.minChapters} className="field" /></label>
          <label><span className="lbl">Account age (days)</span><input name="minDays" type="number" min={0} defaultValue={cfg.minDays} className="field" /></label>
        </fieldset>
        <fieldset className="mt-3 grid gap-3 border-t border-rule pt-4">
          <legend className="pr-2 text-lg font-bold">Premium features</legend>
          <label className="flex min-h-11 items-start gap-3"><input type="checkbox" name="earlyAccess" defaultChecked={cfg.earlyAccess} className="mt-1 size-5" />
            <span><b>Early access</b><br /><span className="text-sm text-mute">Writers with early access can make a free chapter members-only for 3 or 7 days. Turn on per writer in Writers.</span></span></label>
          <label className="flex min-h-11 items-start gap-3"><input type="checkbox" name="memberThemes" defaultChecked={cfg.memberThemes} className="mt-1 size-5" />
            <span><b>Member reading themes</b><br /><span className="text-sm text-mute">Two extra colours and one extra font in the reader&apos;s Aa panel, for members.</span></span></label>
        </fieldset>
        <button className="btn btn-ink min-h-11 w-fit">Save settings</button>
      </form>
      <form action={saveHomeSettings} className="mt-10 grid gap-3 border-t-2 border-rule pt-6">
        <h2 className="text-2xl">Home page</h2>
        <p className="text-sm text-mute">Changes show on home at once. Slider banners are in <a href="/admin/banners" className="underline">Banners</a>.</p>
        <fieldset className="grid gap-3">
          <legend className="pr-2 text-lg font-bold">Mood cards</legend>
          <p className="-mt-1 text-sm text-mute">Up to 8. Empty Malayalam name = not shown. Each card opens a genre, or a link (starting with /) if you give one.</p>
          {Array.from({ length: 8 }, (_, i) => {
            const m = moods[i] ?? {};
            return (
              <details key={i} open={i < moods.length && i < 2} className="rounded-lg border border-rule p-3">
                <summary className="min-h-11 cursor-pointer content-center font-bold">Mood {i + 1}{m.ml ? `: ${m.ml}` : " (empty)"}</summary>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <label><span className="lbl">Name (Malayalam)</span><input name={`m${i}_ml`} maxLength={40} defaultValue={m.ml ?? ""} className="field" /></label>
                  <label><span className="lbl">Name (English)</span><input name={`m${i}_en`} maxLength={40} defaultValue={m.en ?? ""} className="field" /></label>
                  <label><span className="lbl">Small line (Malayalam)</span><input name={`m${i}_sub_ml`} maxLength={60} defaultValue={m.sub_ml ?? ""} className="field" /></label>
                  <label><span className="lbl">Small line (English)</span><input name={`m${i}_sub_en`} maxLength={60} defaultValue={m.sub_en ?? ""} className="field" /></label>
                  <label><span className="lbl">Genre</span>
                    <select name={`m${i}_genre`} defaultValue={m.genre ?? ""} className="field"><option value="">None</option>
                      {GENRES.map((g) => <option key={g.value} value={g.value}>{g.value}</option>)}</select></label>
                  <label><span className="lbl">Or link</span><input name={`m${i}_href`} maxLength={200} placeholder="/search?q=…" defaultValue={m.href ?? ""} className="field" /></label>
                  <label><span className="lbl">Picture</span>
                    <select name={`m${i}_scene`} defaultValue={m.scene ?? ""} className="field"><option value="">Automatic</option>
                      {SCENES.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
                </div>
              </details>
            );
          })}
        </fieldset>
        <fieldset className="mt-3 grid gap-3 border-t border-rule pt-4">
          <legend className="pr-2 text-lg font-bold">Writer of the week</legend>
          <label><span className="lbl">Writer (None = hidden on home)</span>
            <select name="spot_writer" defaultValue={spot.writer_id ?? ""} className="field"><option value="">None</option>
              {(ws ?? []).map((w) => <option key={w.id} value={w.id}>{w.pen_name}</option>)}</select></label>
          <label><span className="lbl">Note (Malayalam, empty = writer&apos;s bio)</span><textarea name="spot_note_ml" maxLength={240} rows={2} defaultValue={spot.note_ml ?? ""} className="field" /></label>
          <label><span className="lbl">Note (English)</span><textarea name="spot_note_en" maxLength={240} rows={2} defaultValue={spot.note_en ?? ""} className="field" /></label>
        </fieldset>
        <button className="btn btn-ink min-h-11 w-fit">Save home page</button>
      </form>
    </section>
  );
}
