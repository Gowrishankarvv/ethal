import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Heading from "@/components/Heading";
import { getSession } from "@/lib/supabase/server";
import { getLang } from "@/lib/i18n/server";
import { GENRES } from "@/lib/genres";
import { DISTRICTS } from "@/lib/districts";
import { becomeWriter } from "./actions";

export const metadata: Metadata = { title: "Start writing · Ethaal" };

/** Self sign-up as a writer: pen name, 1–3 kinds of writing, a short bio, district, own-work promise (0014). */
export default async function StartWriting({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { user, profile } = await getSession();
  if (!user) redirect(`/login?next=${encodeURIComponent("/become-a-writer/start")}`);
  if (profile && profile.role !== "reader") redirect("/write");
  const en = (await getLang()) === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  return (
    <section className="mx-auto max-w-xl">
      <Heading as="h1" ml="എഴുത്തുകാരനായി ചേരാം" en="Join as a writer" />
      <p className="mt-2 text-mute">{p("ഇത് ഒരിക്കൽ മാത്രം. പിന്നീട് എഴുത്തുകാരന്റെ ഡെസ്കിൽ മാറ്റാം.", "Just once. You can change all of this later on your writer desk.")}</p>
      {error && <p role="alert" className="mt-4 rounded-md bg-wash p-3 font-semibold text-danger">{error}</p>}
      <form action={becomeWriter} className="mt-6 grid gap-5">
        <label><span className="lbl">{p("തൂലികാനാമം", "Pen name")}</span>
          <input name="pen_name" required minLength={2} maxLength={60} className="field ml text-lg" placeholder={p("ഉദാ: നീലക്കുറിഞ്ഞി", "e.g. Neelakurinji")} />
        </label>
        <fieldset>
          <legend className="lbl mb-2 block text-[.9rem] font-semibold text-mute">{p("എന്ത് എഴുതുന്നു? (1 മുതൽ 3 വരെ)", "What do you write? (1 to 3)")}</legend>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((g) => (
              <label key={g.value} className="chip cursor-pointer has-[:checked]:bg-ink has-[:checked]:text-on-ink has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
                <input type="checkbox" name="genres" value={g.value} className="sr-only" />
                <span className={en ? "" : "ml"}>{en ? g.value : g.ml}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label><span className="lbl">{p("നിങ്ങളെക്കുറിച്ച് (300 അക്ഷരം വരെ)", "About you (up to 300 characters)")}</span>
          <textarea name="bio" rows={3} maxLength={300} className="field ml" placeholder={p("ഉദാ: കോട്ടയംകാരി, ദിവസവും ബസിൽ എഴുതുന്നു.", "e.g. From Kottayam, I write on the bus every day.")} />
        </label>
        <label><span className="lbl">{p("ജില്ല", "District")}</span>
          <select name="district" className="field" defaultValue="">
            <option value="">{p("പറയേണ്ട", "Prefer not to say")}</option>
            {DISTRICTS.map((d) => <option key={d.value} value={d.value}>{en ? d.value : d.ml}</option>)}
          </select>
        </label>
        <label className="flex items-start gap-3 text-[.95rem]">
          <input type="checkbox" name="own_work" value="1" required className="mt-1 size-5 shrink-0 accent-[var(--color-accent)]" />
          <span>{p("ഞാൻ എന്റെ സ്വന്തം രചനകൾ മാത്രം പ്രസിദ്ധീകരിക്കും. മറ്റുള്ളവരുടേത് പകർത്തില്ല.", "I'll publish only my own writing, never someone else's.")}</span>
        </label>
        <button className="btn btn-red min-h-12 text-lg">{p("ആദ്യ കഥ തുടങ്ങാം →", "Start my first story →")}</button>
        <p className="text-sm text-mute">{p("വരുമാനം: 100 ഫോളോവർ, 5 അധ്യായം കഴിഞ്ഞാൽ ഡെസ്കിൽ നിന്ന് അപേക്ഷിക്കാം.", "Earnings: once you have 100 followers and 5 chapters, apply from your desk.")}</p>
      </form>
    </section>
  );
}
