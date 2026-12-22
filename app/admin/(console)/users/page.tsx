import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import Pager from "@/components/Pager";
import { maskPhone } from "@/lib/phone";
import { DEMO_DOMAIN } from "@/lib/demo-login";
import { setUserPhone } from "../actions";

const PER = 25;
type Row = { id: string; email: string | null; phone: string | null; created: string; name: string; role: string };

/**
 * All accounts, newest first, searchable by email, name or account id. Phones are shown masked only.
 * "Set phone" gives an older email account its login number (login is phone OTP only now); every change is logged.
 */
export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; error?: string; ok?: string }> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 80);
  const a = adminClient();

  const all: { id: string; email?: string; phone?: string; created_at: string }[] = [];
  for (let p = 1; p <= 50; p++) {
    const { data, error } = await a.auth.admin.listUsers({ page: p, perPage: 200 });
    if (error) break;
    all.push(...data.users);
    if (data.users.length < 200) break;
  }
  const ids = all.map((u) => u.id);
  const names = new Map<string, { name: string; role: string }>();
  for (let i = 0; i < ids.length; i += 500) {
    const { data } = await a.from("profiles").select("id, display_name, role").in("id", ids.slice(i, i + 500));
    (data ?? []).forEach((r) => names.set(r.id, { name: r.display_name, role: r.role }));
  }
  let rows: Row[] = all.map((u) => ({ id: u.id, email: u.email ?? null, phone: u.phone || null, created: u.created_at, name: names.get(u.id)?.name ?? "", role: names.get(u.id)?.role ?? "reader" }))
    .sort((x, y) => y.created.localeCompare(x.created));
  if (q) rows = rows.filter((r) => r.id === q || (r.email ?? "").toLowerCase().includes(q) || r.name.toLowerCase().includes(q));
  const noPhone = rows.filter((r) => !r.phone && !(r.email ?? "").endsWith(DEMO_DOMAIN)).length;
  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const shown = rows.slice((page - 1) * PER, page * PER);
  const back = `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(page > 1 ? { page: String(page) } : {}) })}`;

  const { data: log } = await a.from("admin_actions").select("id, at, action, target_user, detail").order("at", { ascending: false }).limit(10);

  return (
    <section>
      <h1 className="text-3xl">Users <span className="text-base font-normal text-mute">· {rows.length}{q ? " found" : ""}</span></h1>
      <p className="mt-1 text-mute">Readers and writers log in with a phone code. Older email accounts need a phone set here before they can log in again. Without a phone: <b className="text-ink">{noPhone}</b>.</p>
      {sp.error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{sp.error}</p>}
      {sp.ok === "phone" && <p role="status" className="mt-4 rounded-md bg-wash p-3 text-sm">Phone set. The person can now log in with it. (Logged below.)</p>}
      <form className="mt-4 flex gap-2" role="search">
        <input name="q" type="search" defaultValue={q} placeholder="Email, name or account id" className="field min-h-11" aria-label="Search users" />
        <button className="btn btn-ink min-h-11">Search</button>
      </form>
      <ul className="mt-4 divide-y divide-rule rounded-md bg-sheet ring-1 ring-rule">
        {shown.map((r) => {
          const demo = (r.email ?? "").endsWith(DEMO_DOMAIN);
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2">
              <div className="min-w-[12rem] flex-1">
                <p className="font-semibold"><span className="ml">{r.name || "—"}</span> <span className="rounded-sm bg-wash px-1.5 text-xs font-bold text-mute">{r.role}</span></p>
                <p className="text-sm text-mute">{r.email ?? "no email"} · <span translate="no">{r.phone ? maskPhone(r.phone) : <b className="text-danger">no phone</b>}</span> · joined {new Date(r.created).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
              </div>
              {!demo && (
                <form action={setUserPhone} className="flex items-center gap-1">
                  <input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} />
                  <span className="field flex !w-auto items-center !rounded-r-none !border-r-0 bg-wash px-2 text-sm text-mute">+91</span>
                  <input name="phone" type="tel" inputMode="tel" autoComplete="off" required maxLength={16} placeholder="98765 43210" aria-label={`Phone for ${r.name || r.email || "this account"}`} className="field min-h-11 w-36 !rounded-l-none text-sm" />
                  <button className="btn btn-line min-h-11 px-3 py-1 text-sm">{r.phone ? "Change phone" : "Set phone"}</button>
                </form>
              )}
            </li>
          );
        })}
        {!shown.length && <li className="px-3 py-6 text-center text-mute">No accounts found.</li>}
      </ul>
      <Pager page={page} pages={pages} href={(p) => `/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`} />

      <h2 className="mt-10 text-2xl">Recent admin changes</h2>
      {log === null
        ? <p className="mt-2 text-mute">Admin log not available. Run 0013_contact_email.sql in the SQL Editor.</p>
        : <ul className="mt-3 divide-y divide-rule text-[15px]">
            {(log ?? []).map((l) => <li key={l.id} className="py-2"><span className="text-mute">{new Date(l.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span> · {l.action} · <span className="font-mono text-sm">{l.target_user.slice(0, 8)}</span> · <span translate="no">{l.detail}</span></li>)}
            {!log?.length && <li className="py-2 text-mute">Nothing yet.</li>}
          </ul>}
    </section>
  );
}
