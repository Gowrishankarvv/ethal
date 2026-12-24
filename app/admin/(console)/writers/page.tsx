import Link from "@/components/Link";
import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import Pager from "@/components/Pager";
import { Avatar, MonetizedBadge } from "@/components/WriterCard";
import { removeWriterAvatar, addWriter, setWriterActive, setWriterEarlyAccess, markWriterReviewed } from "../actions";

const PER = 25;

/** All writers (active and hidden), searchable, 25 per page. Payout details are never shown here. */
export default async function AdminWriters({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; error?: string; ok?: string }> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = (sp.q ?? "").trim().slice(0, 60);
  let query = adminClient().from("writers").select("id, slug, pen_name, avatar_url, avatar_cfg, active, followers_count, monetization_status, early_access_enabled, created_at", { count: "exact" });
  if (q) query = query.or(`pen_name.ilike.*${q.replace(/[,()*%]/g, " ")}*,slug.ilike.*${q.replace(/[^a-z0-9-]/gi, "")}*`);
  const { data: writers, count } = await query.order("created_at").range((page - 1) * PER, page * PER - 1);
  const ids = (writers ?? []).map((w) => w.id);
  const { data: st } = ids.length ? await adminClient().from("stories").select("writer_id").in("writer_id", ids).limit(5000) : { data: [] };
  const n = new Map<string, number>();
  (st ?? []).forEach((s) => n.set(s.writer_id, (n.get(s.writer_id) ?? 0) + 1));
  // self-joined writers nobody has looked at yet (0014). Publishing is not blocked; this is a review list.
  const { data: fresh } = await adminClient().from("writers").select("id, slug, pen_name, avatar_url, avatar_cfg, district, created_at")
    .eq("joined_via", "self").is("reviewed_at", null).order("created_at", { ascending: false }).limit(20);
  return (
    <section>
      <h1 className="text-3xl">Writers <span className="text-base font-normal text-mute">· {count ?? 0}</span></h1>
      {sp.error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{sp.error}</p>}
      {sp.ok && <p className="mt-4 rounded-md bg-wash p-3 text-sm">Writer added.</p>}
      {(fresh?.length ?? 0) > 0 && (
        <div className="mt-6 rounded-md bg-wash p-4">
          <h2 className="text-xl">New writers to look at <span className="text-base font-normal text-mute">· {fresh!.length}</span></h2>
          <p className="text-sm text-mute">They joined on their own and can already publish. Open their page, then mark them looked at, or hide them below.</p>
          <ul className="mt-3 grid gap-2">
            {fresh!.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center gap-3 rounded-md bg-sheet px-3 py-2 ring-1 ring-rule">
                <Avatar name={w.pen_name} url={w.avatar_url} cfg={w.avatar_cfg} size={32} still />
                <span className="ml min-w-[8rem] flex-1 font-semibold">{w.pen_name} <span className="font-normal text-mute">· {w.district ?? "—"} · joined {new Date(w.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span></span>
                <Link className="underline" href={`/admin/writers/${w.id}`}>Open desk</Link>
                <Link className="underline" href={`/w/${w.slug}`}>Public page</Link>
                <form action={markWriterReviewed}><input type="hidden" name="id" value={w.id} /><button className="btn btn-line min-h-9 px-3 text-sm">Looked at ✓</button></form>
              </li>
            ))}
          </ul>
        </div>
      )}
      <form className="mt-4 flex gap-2" role="search">
        <input name="q" type="search" defaultValue={q} placeholder="Pen name or web address" className="field min-h-11" aria-label="Search writers" />
        <button className="btn btn-ink min-h-11">Search</button>
      </form>
      <ul className="mt-4 divide-y divide-rule rounded-md bg-sheet ring-1 ring-rule">
        {(writers ?? []).map((w) => (
          <li key={w.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
            <Avatar name={w.pen_name} url={w.avatar_url} cfg={w.avatar_cfg} size={40} still />
            <div className="min-w-[10rem] flex-1">
              <p className="ml font-semibold">{w.pen_name} {w.monetization_status === "approved" && <MonetizedBadge />} {!w.active && <span className="rounded-sm bg-danger/10 px-1.5 text-xs font-bold text-danger">Hidden</span>}</p>
              <p className="text-sm text-mute">/w/{w.slug} · {n.get(w.id) ?? 0} stories · {w.followers_count} followers
                {(w.early_access_enabled || w.monetization_status === "approved") && <> · <span className="font-semibold text-ink">Early access{w.monetization_status === "approved" && !w.early_access_enabled ? " (monetized)" : ""}</span></>}</p>
            </div>
            <div className="flex flex-wrap gap-1">
              <Link href={`/admin/writers/${w.id}`} className="btn btn-line min-h-11 px-3 py-1 text-sm">View as writer</Link>
              <Link href={`/admin/users?q=${w.id}`} className="btn btn-line min-h-11 px-3 py-1 text-sm">Set phone</Link>
              <form action={setWriterActive}><input type="hidden" name="id" value={w.id} /><input type="hidden" name="active" value={w.active ? "0" : "1"} />
                <button className="btn btn-line min-h-11 px-3 py-1 text-sm">{w.active ? "Hide" : "Show again"}</button></form>
              <form action={setWriterEarlyAccess}><input type="hidden" name="id" value={w.id} /><input type="hidden" name="on" value={w.early_access_enabled ? "0" : "1"} />
                <button className="btn btn-line min-h-11 px-3 py-1 text-sm">{w.early_access_enabled ? "Early access off" : "Early access on"}</button></form>
              {w.avatar_url && <form action={removeWriterAvatar}><input type="hidden" name="id" value={w.id} />
                <button className="btn btn-line min-h-11 px-3 py-1 text-sm text-danger" title="Removes the picture and deletes the file">Remove photo</button></form>}
            </div>
          </li>
        ))}
        {!writers?.length && <li className="px-3 py-6 text-center text-mute">No writers found.</li>}
      </ul>
      <Pager page={page} pages={Math.max(1, Math.ceil((count ?? 0) / PER))} href={(p) => `/admin/writers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`} />

      <h2 className="mt-10 text-2xl">Add a writer</h2>
      <p className="text-sm text-mute">The writer logs in once with their email, then add them here. (Invite links come in Stage 2.)</p>
      <form action={addWriter} className="mt-3 grid max-w-xl gap-3">
        <label><span className="lbl">Writer&apos;s mobile number</span><input name="who" type="text" inputMode="tel" autoComplete="off" required className="field" placeholder="98765 43210 (or email of an older account)" /></label>
        <label><span className="lbl">Pen name</span><input name="pen_name" required className="field ml" /></label>
        <label><span className="lbl">Web address (English)</span><input name="slug" required className="field" placeholder="agni" /></label>
        <button className="btn btn-ink min-h-11 w-fit">Add writer</button>
      </form>
    </section>
  );
}
