import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import { membershipPrice } from "@/lib/api";
import { signOut, saveName } from "./actions";
import LinkLogin from "./LinkLogin";

// WhatsApp can only be added once the Send SMS hook is live (same flag as the login page)
const phoneLogin = process.env.NEXT_PUBLIC_PHONE_LOGIN === "1";

export default async function Account() {
  const [{ user, profile, memberUntil }, price] = await Promise.all([getSession(), membershipPrice()]);
  if (!user || !profile) redirect("/login?next=/account");
  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-4xl">Account</h1>
      <p className="mt-2 text-mute">{user.email ?? user.phone}</p>
      <div className="mt-6 rounded-md bg-wash p-4">
        {memberUntil ? <>Member until <b>{new Date(memberUntil).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</b>.</> : <>Not a member. <Link className="underline" href="/membership">Join for ₹{price}</Link></>}
      </div>
      <div className="mt-8">
        <h2 className="text-2xl">Ways to log in</h2>
        <p className="mt-1 text-sm text-mute">Add both, so your membership opens whichever way you log in.</p>
        <ul className="mt-3 divide-y divide-rule border-y border-rule text-[15px]">
          <li className="flex justify-between py-2"><span>Email</span><span>{user.email || <span className="text-mute">not added</span>}</span></li>
          {phoneLogin && <li className="flex justify-between py-2"><span>WhatsApp</span><span>{user.phone ? `+${user.phone}` : <span className="text-mute">not added</span>}</span></li>}
        </ul>
        {!user.email && <div className="mt-4"><LinkLogin kind="email" pending={user.new_email} /></div>}
        {phoneLogin && !user.phone && <div className="mt-4"><LinkLogin kind="phone" pending={user.new_phone ? `+${user.new_phone}` : null} /></div>}
      </div>
      <form action={saveName} className="mt-8 flex gap-2">
        <label className="flex-1"><span className="lbl">Your name</span><input name="name" defaultValue={profile.display_name} className="field" maxLength={60} /></label>
        <button className="btn btn-line self-end">Save</button>
      </form>
      <form action={signOut} className="mt-10"><button className="btn btn-line min-h-11">Log out</button></form>
    </section>
  );
}
