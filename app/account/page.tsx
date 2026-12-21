import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { membershipPrice } from "@/lib/api";
import { signOut, saveName } from "./actions";
import LinkLogin from "./LinkLogin";
import { isDemoUser, DEMO_READ_ONLY, DEMO_READ_ONLY_ML } from "@/lib/demo-login";
import { getLang } from "@/lib/i18n/server";
import { ColourPicker, LangPicker } from "@/components/PrefsSwitch";

// WhatsApp can only be added once the Send SMS hook is live (same flag as the login page)
const phoneLogin = process.env.NEXT_PUBLIC_PHONE_LOGIN === "1";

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
      <p className="mt-2 text-mute">{user.email ?? user.phone}</p>
      {demo && <p role={error ? "alert" : undefined} className="mt-4 rounded-md bg-danger/10 p-3 text-sm font-semibold text-danger">{error ? (en ? DEMO_READ_ONLY : DEMO_READ_ONLY_ML) : p("ഇത് പങ്കിട്ട ഡെമോ അക്കൗണ്ടാണ്. മാറ്റങ്ങൾ സേവ് ആകില്ല.", "This is a shared demo account. Changes are not saved.")}</p>}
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
        <h2 className="text-2xl">{p("ലോഗിൻ വഴികൾ", "Ways to log in")}</h2>
        <p className="mt-1 text-sm text-mute">{p("രണ്ടും ചേർക്കൂ, ഏതു വഴി ലോഗിൻ ചെയ്താലും അംഗത്വം കിട്ടും.", "Add both, so your membership opens whichever way you log in.")}</p>
        <ul className="mt-3 divide-y divide-rule border-y border-rule text-[15px]">
          <li className="flex justify-between py-2"><span>{p("ഇമെയിൽ", "Email")}</span><span>{user.email || <span className="text-mute">{p("ചേർത്തിട്ടില്ല", "not added")}</span>}</span></li>
          {phoneLogin && <li className="flex justify-between py-2"><span>{p("വാട്സ്ആപ്പ്", "WhatsApp")}</span><span>{user.phone ? `+${user.phone}` : <span className="text-mute">{p("ചേർത്തിട്ടില്ല", "not added")}</span>}</span></li>}
        </ul>
        {!demo && !user.email && <div className="mt-4"><LinkLogin kind="email" pending={user.new_email} /></div>}
        {!demo && phoneLogin && !user.phone && <div className="mt-4"><LinkLogin kind="phone" pending={user.new_phone ? `+${user.new_phone}` : null} /></div>}
      </div>
      <form action={saveName} className="mt-8 flex gap-2">
        <label className="flex-1"><span className="lbl">{p("നിങ്ങളുടെ പേര്", "Your name")}</span><input name="name" defaultValue={profile.display_name} className="field" maxLength={60} /></label>
        <button className="btn btn-line self-end">{p("സേവ്", "Save")}</button>
      </form>
      <form action={signOut} className="mt-10"><button className="btn btn-line min-h-11">{p("ലോഗ് ഔട്ട്", "Log out")}</button></form>
    </section>
  );
}
