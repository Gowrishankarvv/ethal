import { requireRole } from "@/lib/guard";
import { settings } from "@/lib/api";
import { saveSettings } from "../actions";

export default async function AdminSettings({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireRole(["admin"]);
  const { ok } = await searchParams;
  const cfg = await settings();
  return (
    <section className="max-w-xl">
      <h1 className="text-3xl">Settings</h1>
      {ok && <p className="mt-4 rounded-md bg-wash p-3 text-sm">Saved.</p>}
      <form action={saveSettings} className="mt-4 grid gap-3">
        <label><span className="lbl">Membership price (₹)</span><input name="price" type="number" min={1} defaultValue={cfg.price} className="field" /></label>
        <label><span className="lbl">Days per payment</span><input name="days" type="number" min={1} defaultValue={cfg.days} className="field" /></label>
        <label><span className="lbl">Platform share (%)</span><input name="platform" type="number" min={0} max={100} defaultValue={cfg.platform} className="field" /></label>
        <button className="btn btn-ink min-h-11 w-fit">Save settings</button>
      </form>
      <p className="mt-6 text-sm text-mute">Monetization goals now: {cfg.minFollowers} followers, {cfg.minChapters} published chapters, {cfg.minDays} days. Editing them here comes with Stage 2b.</p>
    </section>
  );
}
