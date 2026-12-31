import type { Metadata } from "next";
import Link from "@/components/Link";
import LibraryRecent from "@/components/LibraryRecent";
import { StoryGrid } from "@/components/StoryCard";
import { attachWriters, myFollows, STORY_COLS } from "@/lib/catalog";
import { supabaseReady } from "@/lib/config";
import { getLang } from "@/lib/i18n/server";
import { adminClient, getSession } from "@/lib/supabase/server";
import type { Story } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getLang()) === "en" ? "Library · Ithaal" : "ലൈബ്രറി · ഇതൾ" };
}

/** Library tab: reading now (this phone) and new stories from writers you follow. */
export default async function Library() {
  const en = (await getLang()) === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  const { user } = await getSession();
  const follows = user ? [...(await myFollows())] : [];
  let fromFollows: Awaited<ReturnType<typeof attachWriters>> = [];
  if (follows.length && supabaseReady()) {
    const { data } = await adminClient().from("stories").select(STORY_COLS).eq("status", "published").in("writer_id", follows)
      .order("updated_at", { ascending: false }).limit(12);
    fromFollows = await attachWriters((data ?? []) as Story[]);
  }
  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="text-3xl">{p("ലൈബ്രറി", "Library")}</h1>
      <h2 className="mt-6 text-xl">{p("വായിച്ചുകൊണ്ടിരിക്കുന്നവ", "Reading now")}</h2>
      <LibraryRecent />
      <h2 className="mt-10 text-xl">{p("പിന്തുടരുന്ന എഴുത്തുകാരിൽ നിന്ന്", "From writers you follow")}</h2>
      {!user ? (
        <p className="mt-3 rounded-md bg-wash p-4 text-mute">
          <Link href="/login?next=/library" className="font-semibold text-ink underline">{p("ലോഗിൻ ചെയ്യൂ", "Log in")}</Link>{" "}
          {p("എന്നിട്ട് ഇഷ്ട എഴുത്തുകാരെ പിന്തുടരൂ: അവരുടെ പുതിയ കഥകൾ ഇവിടെ വരും.", "and follow writers you like: their new stories show up here.")}
        </p>
      ) : fromFollows.length ? (
        <div className="mt-3"><StoryGrid stories={fromFollows} /></div>
      ) : (
        <p className="mt-3 rounded-md bg-wash p-4 text-mute">
          {p("ഇഷ്ടപ്പെട്ട എഴുത്തുകാരെ പിന്തുടരൂ: അവരുടെ പുതിയ കഥകൾ ഇവിടെ വരും.", "Follow writers you like: their new stories show up here.")}{" "}
          <Link href="/writers" className="font-semibold text-ink underline">{p("എഴുത്തുകാരെ കാണാം", "See writers")}</Link>
        </p>
      )}
      <p className="mt-10 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <Link href="/writers" className="text-mute underline">{p("എല്ലാ എഴുത്തുകാരും", "All writers")}</Link>
        <Link href="/store" className="text-mute underline">{p("പുസ്തകക്കട", "Bookstore")}</Link>
        <Link href="/store/orders" className="text-mute underline">{p("എന്റെ ഓർഡറുകൾ", "My orders")}</Link>
      </p>
    </section>
  );
}
