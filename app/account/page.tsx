import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { membershipPrice } from "@/lib/api";
import { signOut, saveName } from "./actions";
import LinkLogin from "./LinkLogin";
import { isDemoUser, DEMO_READ_ONLY, DEMO_READ_ONLY_ML } from "@/lib/demo-login";
import { getLang } from "@/lib/i18n/server";
import { ColourPicker, LangPicker } from "@/components/PrefsSwitch";
import { maskPhone } from "@/lib/phone";

export default async function Account({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ user, profile, memberUntil }, price, lang] = await Promise.all([getSession(), membershipPrice(), getLang()]);
  const en = lang === "en";
  const p = (ml: string, e: string) => (en ? e : ml);
  if (!user || !profile) redirect("/login?next=/account");
  const demo = isDemoUser(user);
  const { error } = await searchParams;
  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-4xl">{p("അക്കൗണ്ട്", "Account")}</h1>
      <p className="mt-2 text-mute" translate="no">{user.phone ? maskPhone(user.phone) : user.email}</p>
      {demo && <p role={error ? "alert" : undefined} className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{error ? (en ? DEMO_READ_ONLY : DEMO_READ_ONLY_ML) : p("ഇത് പങ്കിട്ട ഡെമോ അക്കൗണ്ടാണ്. മാറ്റങ്ങൾ സേവ് ആകില്ല.", "This is a shared demo account. Changes are not saved.")}</p>}
      {!demo && !user.phone && (
        <div className="mt-6 rounded-lg p-4 ring-2 ring-margin">
          <h2 className="text-xl">{p("ഫോൺ നമ്പർ ചേർക്കുക", "Add your phone number")}</h2>
          <p className="mt-1 text-sm text-mute">{p("ഇനി ലോഗിൻ ഫോൺ നമ്പർ വഴിയാണ്. ഇവിടെ ചേർത്താൽ അംഗത്വവും കഥകളും ഇതേ അക്കൗണ്ടിൽ തന്നെ ഇരിക്കും.", "Logging in is by phone number now. Add it here so your membership and stories stay on this same account.")}</p>
          <div className="mt-3"><LinkLogin pending={user.new_phone ? `+${user.new_phone}` : null} /></div>
        </div>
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
        <h2 className="text-2xl">{p("ലോഗിൻ", "Login")}</h2>
        <ul className="mt-3 divide-y divide-rule border-y border-rule text-[15px]">
          <li className="flex justify-between gap-4 py-2"><span>{p("ഫോൺ", "Phone")}</span><span translate="no">{user.phone ? maskPhone(user.phone) : <span className="text-mute">{p("ചേർത്തിട്ടില്ല", "not added")}</span>}</span></li>
          {user.email && <li className="flex justify-between gap-4 py-2"><span>{p("ഇമെയിൽ (പഴയത്)", "Email (older login)")}</span><span className="min-w-0 truncate">{user.email}</span></li>}
        </ul>
      </div>
      <form action={saveName} className="mt-8 flex gap-2">
        <label className="flex-1"><span className="lbl">{p("നിങ്ങളുടെ പേര്", "Your name")}</span><input name="name" defaultValue={profile.display_name} className="field" maxLength={60} /></label>
        <button className="btn btn-line self-end">{p("സേവ്", "Save")}</button>
      </form>
      <form action={signOut} className="mt-10"><button className="btn btn-line min-h-11">{p("ലോഗ് ഔട്ട്", "Log out")}</button></form>
    </section>
  );
}
