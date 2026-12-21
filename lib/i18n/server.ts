import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { getSession } from "../supabase/server";
import { LANG_COOKIE, langOf, translate, type Lang, type T } from "./index";

/** Interface language for this request: the cookie set by the language switch; Malayalam for first-time visitors. */
export const getLang = cache(async (): Promise<Lang> => {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  if (c) return langOf(c);
  // new device, logged in: the choice saved on the account (PrefsSync then sets the cookie)
  const { profile } = await getSession();
  return langOf(profile?.reader_prefs?.lang);
});

export async function getT(): Promise<T> {
  const lang = await getLang();
  return (key, vars) => translate(lang, key, vars);
}

/** For server-side messages (actions, redirects): pick(ml, en) in this request's language. */
export async function getPick() {
  const en = (await getLang()) === "en";
  return (ml: string, enText: string) => (en ? enText : ml);
}
