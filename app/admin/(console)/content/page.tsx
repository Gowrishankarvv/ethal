import Link from "@/components/Link";
import { Eye, Pencil, Star } from "lucide-react";
import { requireRole, istMonth } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { GENRES, genreMl } from "@/lib/genres";
import Pager from "@/components/Pager";
import { MonetizedBadge } from "@/components/WriterCard";
import { setStoryFlag } from "../actions";

const PER = 25;
type Row = { id: number; slug: string; title: string; genre: string; status: string; featured_at: string | null; updated_at: string; writer_id: string; pen_name: string; writer_slug: string; monetization_status: string; chapters: number; reads: number; total: number };
type SP = { q?: string; genre?: string; status?: string; monetized?: string; sort?: string; page?: string };

/** Every story on the platform, searched and paged in the database (admin_content RPC), 25 per page. */
export default async function AdminContent({ searchParams }: { searchParams: Promise<SP> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const sort = ["newest", "reads", "title"].includes(sp.sort ?? "") ? sp.sort! : "newest";
  const month = istMonth();
  const t0 = Date.now();
  const { data, error } = await adminClient().rpc("admin_content", {
    p_q: sp.q?.trim().slice(0, 60) || null, p_genre: sp.genre || null, p_status: sp.status || null, p_monetized: sp.monetized || null,
    p_sort: sort, p_month: month, p_limit: PER, p_offset: (page - 1) * PER,
  });
  const ms = Date.now() - t0;
  const rows = (data ?? []) as Row[];
  const total = rows[0]?.total ?? 0;
  const qs = (n: number) => `/admin/content?${new URLSearchParams(Object.entries({ ...sp, page: String(n) }).filter(([, v]) => v) as [string, string][])}`;
  const sel = "field min-h-11 w-auto py-2";
  return (
    <section>
      <h1 className="text-3xl">Content <span className="text-base font-normal text-mute">· {total} stories · {ms} ms</span></h1>
      <form className="mt-4 flex flex-wrap items-end gap-2" role="search">
        <label className="min-w-[12rem] flex-1"><span className="lbl">Title or writer</span><input name="q" type="search" defaultValue={sp.q} className="field min-h-11" /></label>
        <label><span className="lbl">Genre</span><select name="genre" defaultValue={sp.genre ?? ""} className={sel}><option value="">All</option>{GENRES.map((g) => <option key={g.value} value={g.value}>{g.ml} · {g.value}</option>)}</select></label>
        <label><span className="lbl">Status</span><select name="status" defaultValue={sp.status ?? ""} className={sel}><option value="">All</option><option value="published">Published</option><option value="draft">Draft</option><option value="featured">Featured</option></select></label>
        <label><span className="lbl">Writer</span><select name="monetized" defaultValue={sp.monetized ?? ""} className={sel}><option value="">All</option><option value="yes">Monetized</option><option value="no">Not monetized</option></select></label>
        <label><span className="lbl">Sort</span><select name="sort" defaultValue={sort} className={sel}><option value="newest">Newest</option><option value="reads">Most reads ({month})</option><option value="title">Title</option></select></label>
        <button className="btn btn-ink min-h-11">Apply</button>
        {Object.values(sp).some(Boolean) && <Link href="/admin/content" className="btn btn-line min-h-11">Clear</Link>}
      </form>
      {error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm text-danger">Could not load: {error.message}</p>}

      <div className="relative mt-4 overflow-x-auto rounded-md ring-1 ring-rule">
        <table className="w-full min-w-[50rem] bg-sheet text-left text-[15px]">
          <thead className="border-b border-rule bg-wash text-sm text-mute">
            <tr><th className="px-3 py-2">Story</th><th>Writer</th><th>Genre</th><th>Ch</th><th>Reads</th><th>Status</th><th className="px-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.map((r) => (
              <tr key={r.id} className="align-middle">
                <td className="max-w-[16rem] px-3 py-2"><span className="ml font-semibold">{r.title}</span>{r.featured_at && <Star size={14} aria-label="Featured" className="ml-1 inline fill-amber-400 text-amber-500" />}</td>
                <td className="max-w-[12rem]"><Link href={`/admin/writers/${r.writer_id}`} className="ml inline-block py-3 underline-offset-2 hover:underline">{r.pen_name}</Link> {r.monetization_status === "approved" && <MonetizedBadge />}</td>
                <td className="ml whitespace-nowrap text-sm">{genreMl(r.genre)}</td>
                <td className="tabular-nums">{r.chapters}</td>
                <td className="tabular-nums">{r.reads}</td>
                <td className={`text-sm font-semibold ${r.status === "published" ? "text-ok" : "text-mute"}`}>{r.status === "published" ? "Published" : "Draft"}</td>
                <td className="px-3">
                  <div className="flex justify-end gap-1">
                    {r.status === "published" && <Link href={`/s/${r.slug}`} className="btn btn-line min-h-11 px-2 py-1" title="View"><Eye size={16} aria-hidden /><span className="sr-only">View</span></Link>}
                    <Link href={`/write/${r.id}`} className="btn btn-line min-h-11 px-2 py-1" title="Edit"><Pencil size={16} aria-hidden /><span className="sr-only">Edit</span></Link>
                    <form action={setStoryFlag}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="what" value={r.status === "published" ? "unpublish" : "publish"} />
                      <button className="btn btn-line min-h-11 whitespace-nowrap px-2 py-1 text-sm">{r.status === "published" ? "Unpublish" : "Publish"}</button></form>
                    <form action={setStoryFlag}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="what" value={r.featured_at ? "unfeature" : "feature"} />
                      <button className="btn btn-line min-h-11 whitespace-nowrap px-2 py-1 text-sm">{r.featured_at ? "Unfeature" : "Feature"}</button></form>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-mute">No stories match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={Math.max(1, Math.ceil(total / PER))} href={qs} />
    </section>
  );
}
