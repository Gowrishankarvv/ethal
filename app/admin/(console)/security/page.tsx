import { requireRole } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";

type Row = { id: number; at: string; email: string; ip: string | null; step: string; ok: boolean; reason: string | null };

/** Admin login log (0007): every try at /admin/login, newest first. Locks after 5 failures in 15 minutes. */
export default async function Security() {
  await requireRole(["admin"]);
  const { data, error } = await adminClient().from("admin_login_attempts").select("id, at, email, ip, step, ok, reason").order("at", { ascending: false }).limit(100);
  const rows = (data ?? []) as Row[];
  const since = Date.now() - 15 * 60_000;
  const recentFails = rows.filter((r) => !r.ok && new Date(r.at).getTime() > since).length;
  return (
    <section>
      <h1 className="text-3xl">Security</h1>
      <p className="mt-1 text-mute">Admin logins: password, then a 2-step code. 5 wrong tries in 15 minutes locks the login for 15 minutes.</p>
      {error && <p role="alert" className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">Login log not available. Run 0007_admin_auth.sql in the SQL Editor.</p>}
      <p className="mt-4 text-[15px]">Failed tries in the last 15 minutes: <b className={recentFails ? "text-danger" : ""}>{recentFails}</b></p>
      <div className="relative mt-4 overflow-x-auto">
        <table className="w-full min-w-[38rem] text-left text-[15px]">
          <thead className="border-b border-rule text-sm text-mute"><tr><th className="py-2 pr-4">Time (IST)</th><th className="pr-4">Email</th><th className="pr-4">IP</th><th className="pr-4">Step</th><th className="pr-4">Result</th></tr></thead>
          <tbody className="divide-y divide-rule">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap py-2 pr-4">{new Date(r.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="pr-4">{r.email}</td>
                <td className="whitespace-nowrap pr-4 font-mono text-sm">{r.ip ?? "?"}</td>
                <td className="pr-4">{r.step}</td>
                <td className={`whitespace-nowrap pr-4 font-semibold ${r.ok ? "" : "text-danger"}`}>{r.ok ? "OK" : `Failed${r.reason ? ` · ${r.reason}` : ""}`}</td>
              </tr>
            ))}
            {!rows.length && !error && <tr><td colSpan={5} className="py-6 text-mute">No admin logins yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
