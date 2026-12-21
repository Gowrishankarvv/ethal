import "server-only";
import { NextResponse } from "next/server";
import { adminClient, getSession } from "./supabase/server";
import { supabaseReady } from "./config";

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function requireUser() {
  const s = await getSession();
  if (!s.user || !s.profile || !s.supabase) return { error: fail(401, "Please log in") } as const;
  return { ...s, user: s.user, profile: s.profile, supabase: s.supabase, admin: adminClient() } as const;
}

export async function settings() {
  const { data } = await adminClient().from("settings").select("key, value");
  const m = Object.fromEntries((data ?? []).map((r) => [r.key, Number(r.value)]));
  return {
    price: m.membership_price_inr || 49, days: m.membership_days || 30, platform: m.platform_percent ?? 30,
    // monetization eligibility (admin can add these keys in settings; defaults from CLAUDE.md)
    minFollowers: m.monetize_min_followers ?? 100, minChapters: m.monetize_min_chapters ?? 5, minDays: m.monetize_min_days ?? 30,
    // premium features (Section 5): on unless the admin switches them off
    earlyAccess: m.pf_early_access !== 0, memberThemes: m.pf_member_themes !== 0,
  };
}

/** Membership price in rupees for display. Sample-mode default until the database is connected. */
export async function membershipPrice() {
  return supabaseReady() ? (await settings()).price : 49;
}
