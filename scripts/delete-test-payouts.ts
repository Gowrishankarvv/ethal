// One-off: remove the 3 hand-typed test payouts (refs huu / jjh / hh, Dec 2026).
// Default is a dry run. Deletes only when run with --yes AND exactly these 3 rows match by id.
import { createClient } from "@supabase/supabase-js";
const a = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const REFS = ["huu", "jjh", "hh"];
(async () => {
  const { data: rows, error } = await a.from("payouts").select("id, writer_id, month, amount_paise, reference, paid_at, writers(pen_name)").eq("month", "2026-12").in("reference", REFS).order("id");
  if (error) throw new Error(error.message);
  const { count: total } = await a.from("payouts").select("id", { count: "exact", head: true });
  for (const r of rows ?? []) console.log(`id ${r.id} | ${(r.writers as unknown as { pen_name: string }).pen_name} | ${r.month} | ₹${(r.amount_paise / 100).toFixed(2)} | ref "${r.reference}" | ${r.paid_at}`);
  console.log(`matched ${rows?.length} of ${total} payout rows in the table`);
  if (!process.argv.includes("--yes")) return console.log("DRY RUN: nothing deleted.");
  const ids = (rows ?? []).map((r) => r.id);
  if (ids.length !== 3) return console.log("Stopped: expected exactly 3 rows.");
  const { data: gone, error: e2 } = await a.from("payouts").delete().in("id", ids).select("id");
  if (e2) throw new Error(e2.message);
  console.log(`deleted ids: ${gone?.map((g) => g.id).join(", ")}`);
})();
