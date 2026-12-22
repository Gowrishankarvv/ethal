import { cache } from "react";
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cookieOptions, supabaseReady } from "../config";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch { /* server component */ }
      },
    },
  });
}

/** Service-role client. Bypasses RLS: check the user first. */
export function adminClient() {
  return createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type Profile = { id: string; display_name: string; role: "reader" | "writer" | "admin"; reader_prefs?: { accent?: string; lang?: string; theme?: string } | null };

/** Once per request (React cache): header, page and language lookups share one auth check + profile query. */
export const getSession = cache(async function getSession() {
  if (!supabaseReady()) return { supabase: null, user: null, profile: null as Profile | null, memberUntil: null as string | null };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null as Profile | null, memberUntil: null as string | null };
  const [{ data: profile }, { data: m }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, role, reader_prefs").eq("id", user.id).single<Profile>(),
    supabase.from("memberships").select("ends_at").eq("user_id", user.id).maybeSingle(),
  ]);
  const memberUntil = m && new Date(m.ends_at) > new Date() ? (m.ends_at as string) : null;
  return { supabase, user, profile, memberUntil };
});
