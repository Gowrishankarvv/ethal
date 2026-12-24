import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { requireRole, istMonth } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import Desk from "@/app/write/Desk";

/** "View as writer": the writer's desk exactly as they see it, read-only. UPI is never sent to this page. */
export default async function ViewAsWriter({ params }: { params: Promise<{ id: string }> }) {
  const { supabase } = await requireRole(["admin"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const a = adminClient();
  const { data: me } = await a.from("writers")
    .select("pen_name, bio, instagram, slug, avatar_url, avatar_cfg, followers_count, monetization_status, created_at").eq("id", id).maybeSingle();
  if (!me) notFound();
  const month = istMonth();
  const [{ data: stories }, { data: report }, { data: chapters }, cfg, { data: storyReads }] = await Promise.all([
    a.from("stories").select("id, title, status, slug, genre, cover_url").eq("writer_id", id).order("updated_at", { ascending: false }),
    supabase.rpc("month_report", { p_month: month }), // needs the admin session (is_admin() inside)
    a.from("chapters").select("story_id, status, stories!inner(writer_id)").eq("stories.writer_id", id),
    settings(),
    adminClient().rpc("story_month_reads", { p_month: month, p_writer: id }), // server-only RPC, scoped to this writer
  ]);
  return (
    <>
      <p className="mb-4 flex flex-wrap items-center gap-2 rounded-md bg-wash p-3 text-sm">
        <Eye size={16} aria-hidden /> Viewing <b className="ml">{me.pen_name}</b>&apos;s desk read-only.
        <Link href="/admin/writers" className="ml-auto underline">← Writers</Link>
      </p>
      <Desk me={{ ...me, payout_upi: null }} userId={id} stories={stories ?? []} report={report ?? []} chapters={chapters ?? []} storyReads={storyReads ?? []} cfg={cfg} month={month} readOnly />
    </>
  );
}
