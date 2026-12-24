import Link from "@/components/Link";
import { requireRole, istMonth } from "@/lib/guard";
import { adminClient } from "@/lib/supabase/server";
import { settings } from "@/lib/api";
import Heading from "@/components/Heading";
import Desk from "./Desk";
import { isDemoUser } from "@/lib/demo-login";
import { L } from "@/lib/i18n/client";

/** The signed-in writer's own desk. Admins see other writers only read-only from /admin/writers. */
export default async function WriteHome({ searchParams }: { searchParams: Promise<{ error?: string; welcome?: string }> }) {
  const { error, welcome } = await searchParams;
  const { supabase, user, profile } = await requireRole(["writer", "admin"]);
  const admin = adminClient();
  const { data: me } = await admin.from("writers")
    .select("pen_name, bio, instagram, payout_upi, slug, avatar_url, avatar_cfg, followers_count, monetization_status, created_at, district, genres, youtube, writing_since").eq("id", user.id).maybeSingle();
  if (!me) return (
    <section className="mx-auto max-w-xl">
      <Heading as="h1" ml="എഴുത്തുമേശ" en="Writer desk" />
      <p className="mt-3 text-mute"><L ml="നിങ്ങളുടെ അക്കൗണ്ട് ഇതുവരെ എഴുത്തുകാരുടേതായി സജ്ജമാക്കിയിട്ടില്ല." en="Your account is not set up as a writer yet." /></p>
      {profile.role === "admin" && <p className="mt-3">You are an admin: see every writer&apos;s stories in <Link className="underline" href="/admin/content">Admin → Content</Link>, or open a writer&apos;s desk read-only from <Link className="underline" href="/admin/writers">Admin → Writers</Link>.</p>}
    </section>
  );
  const month = istMonth();
  const [{ data: stories }, { data: report }, { data: chapters }, cfg, { data: storyReads }] = await Promise.all([
    supabase.from("stories").select("id, title, status, slug, genre, cover_url").eq("writer_id", user.id).order("updated_at", { ascending: false }),
    supabase.rpc("month_report", { p_month: month }),
    supabase.from("chapters").select("story_id, status, stories!inner(writer_id)").eq("stories.writer_id", user.id),
    settings(),
    adminClient().rpc("story_month_reads", { p_month: month, p_writer: user.id }), // server-only RPC, scoped to this writer
  ]);
  return <Desk me={me} userId={user.id} stories={stories ?? []} report={report ?? []} chapters={chapters ?? []} storyReads={storyReads ?? []} cfg={cfg} month={month} error={error} readOnly={false} demo={isDemoUser(user)} welcome={welcome === "1"} />;
}

