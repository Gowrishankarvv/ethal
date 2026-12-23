import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { membershipPrice } from "@/lib/api";
import { signOut, saveName, saveContactEmail } from "./actions";
import { isDemoUser, DEMO_READ_ONLY, DEMO_READ_ONLY_ML } from "@/lib/demo-login";
import { getLang } from "@/lib/i18n/server";
import { ColourPicker, LangPicker } from "@/components/PrefsSwitch";
import { maskPhone } from "@/lib/phone";

export default async function Account({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const [{ supabase, user, profile, memberUntil }, price, lang] = await Promise.all([getSession(), membershipPrice(), getLang()]);
  const en = lang === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  if (!user || !profile) redirect("/login?next=/account");
  const demo = isDemoUser(user);
  const { error, saved } = await searchParams;
  // contact email (0013): receipts and notices only. Before 0013 runs the column is missing: show the field empty.
  const { data: contact } = supabase ? await supabase.from("profiles").select("contact_email").eq("id", user.id).maybeSingle<{ contact_email: string | null }>() : { data: null };
  const contactEmail = contact?.contact_email ?? "";
  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-4xl">{p("അക്കൗണ്ട്", "Account")}</h1>
      <p className="mt-2 text-mute" translate="no">{user.phone ? maskPhone(user.phone) : user.email}</p>
      {demo && <p role={error === "demo" ? "alert" : undefined} className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{error === "demo" ? (en ? DEMO_READ_ONLY : DEMO_READ_ONLY_ML) : p("ഇത് പങ്കിട്ട ഡെമോ അക്കൗണ്ടാണ്. മാറ്റങ്ങൾ സേവ് ആകില്ല.", "This is a shared demo account. Changes are not saved.")}</p>}
      {!demo && !user.phone && (
        <p className="mt-6 rounded-md bg-wash p-3 text-sm">{p("ഈ അക്കൗണ്ടിൽ ഫോൺ നമ്പർ ഇല്ല. ഇനി ലോഗിൻ ഫോൺ വഴി മാത്രം: നമ്പർ ചേർക്കാൻ ഇതൾ ടീമിനെ അറിയിക്കൂ.", "This account has no phone number. Login is by phone only now: ask the Ithaal team to add your number.")}</p>
      )}
      <div className="mt-6 rounded-md bg-wash p-4">
        {memberUntil ? <>{p("അംഗത്വം ഈ തീയതി വരെ:", "Member until")} <b>{new Date(memberUntil).toLocaleDateString(en ? "en-IN" : "ml-IN", { day: "numeric", month: "long", year: "numeric" })}</b>.</> : <>{p("അംഗമല്ല.", "Not a member.")} <Link className="underline" href="/membership">{p(`₹${price}-ന് അംഗമാകൂ`, `Join for ₹${price}`)}</Link></>}
      </div>
      <div className="mt-8">
        <h2 className="text-2xl">{p("നിറവും ഭാഷയും", "Colour and language")}</h2>
        <p className="mt-3 text-sm text-mute">{p("നിറം", "Colour")}</p>
        <div className="mt-1"><ColourPicker loggedIn={!demo} /></div>
        <p className="mt-4 text-sm text-mute">{p("ഭാഷ", "Language")}</p>
        <div className="mt-1"><LangPicker loggedIn={!demo} /></div>
      </div>
      <div className="mt-8">
        <h2 className="text-2xl">{p("ഫോണും ഇമെയിലും", "Phone and email")}</h2>
        <ul className="mt-3 divide-y divide-rule border-y border-rule text-[15px]">
          <li className="flex justify-between gap-4 py-2"><span>{p("ഫോൺ (ലോഗിൻ)", "Phone (login)")}</span><span translate="no">{user.phone ? maskPhone(user.phone) : <span className="text-mute">{p("ചേർത്തിട്ടില്ല", "not added")}</span>}</span></li>
        </ul>
        <form action={saveContactEmail} className="mt-4 flex gap-2">
          <label className="min-w-0 flex-1"><span className="lbl">{p("ഇമെയിൽ", "Email")}</span>
            <input name="email" type="email" inputMode="email" autoComplete="email" maxLength={254} defaultValue={contactEmail} placeholder="anu@gmail.com" className="field" aria-describedby="mail-help" /></label>
          <button className="btn btn-line self-end">{p("സേവ്", "Save")}</button>
        </form>
        <p id="mail-help" className="mt-1.5 text-sm text-mute">{p("രസീതുകൾക്കും അറിയിപ്പുകൾക്കും മാത്രം. ലോഗിൻ ഫോൺ വഴി.", "Only for receipts and notices. You log in with your phone.")}</p>
        {saved === "email" && <p role="status" className="mt-2 text-sm font-semibold text-ok">{p("ഇമെയിൽ സേവ് ചെയ്തു.", "Email saved.")}</p>}
        {error === "email" && <p role="alert" className="mt-2 text-sm font-semibold text-danger">{p("ശരിയായ ഇമെയിൽ വിലാസം നൽകൂ (ഉദാ: anu@gmail.com).", "Enter a valid email address (e.g. anu@gmail.com).")}</p>}
        {error === "email-save" && <p role="alert" className="mt-2 text-sm font-semibold text-danger">{p("സേവ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കൂ.", "Could not save. Please try again.")}</p>}
      </div>
      <form action={saveName} className="mt-8 flex gap-2">
        <label className="flex-1"><span className="lbl">{p("നിങ്ങളുടെ പേര്", "Your name")}</span><input name="name" defaultValue={profile.display_name} className="field" maxLength={60} /></label>
        <button className="btn btn-line self-end">{p("സേവ്", "Save")}</button>
      </form>
      <form action={signOut} className="mt-10"><button className="btn btn-line min-h-11">{p("ലോഗ് ഔട്ട്", "Log out")}</button></form>
    </section>
  );
}
