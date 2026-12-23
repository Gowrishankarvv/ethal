import "server-only";
import { adminClient } from "./supabase/server";
import { sendPush, type PushSub } from "./webpush";

/** VAPID keys from the environment (scripts/gen-vapid.mjs makes them). Without them push is simply off. */
export function pushKeys() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject: process.env.VAPID_SUBJECT || "mailto:ethaladmin@gmail.com" };
}

/** Push one message to every device of these users; drops subscriptions the push service says are gone. */
export async function pushToUsers(userIds: string[], msg: { title: string; body: string; url: string; tag?: string }) {
  const keys = pushKeys();
  if (!keys || !userIds.length) return { sent: 0 };
  const sb = adminClient();
  const subs: PushSub[] = [];
  for (let i = 0; i < userIds.length; i += 200) {
    const { data } = await sb.from("push_subscriptions").select("endpoint, p256dh, auth").in("user_id", userIds.slice(i, i + 200));
    subs.push(...((data ?? []) as PushSub[]));
  }
  let sent = 0;
  const gone: string[] = [];
  for (let i = 0; i < subs.length; i += 20) {
    await Promise.all(subs.slice(i, i + 20).map(async (s) => {
      try {
        const st = await sendPush(s, msg, keys);
        if (st === 404 || st === 410) gone.push(s.endpoint); else if (st < 300) sent++;
      } catch { /* one bad endpoint never stops the rest */ }
    }));
  }
  if (gone.length) await sb.from("push_subscriptions").delete().in("endpoint", gone);
  return { sent };
}

/** A writer published a new chapter: tell their followers. */
export async function notifyNewChapter(chapterId: number) {
  const sb = adminClient();
  const { data: ch } = await sb.from("chapters").select("number, title, status, story_id").eq("id", chapterId).maybeSingle();
  if (!ch || ch.status !== "published") return;
  const { data: st } = await sb.from("stories").select("slug, title, status, writer_id").eq("id", ch.story_id).maybeSingle();
  if (!st || st.status !== "published") return;
  const [{ data: w }, { data: fol }] = await Promise.all([
    sb.from("writers").select("pen_name").eq("id", st.writer_id).maybeSingle(),
    sb.from("follows").select("follower_id").eq("writer_id", st.writer_id).limit(50_000),
  ]);
  const ids = (fol ?? []).map((f) => f.follower_id as string);
  return pushToUsers(ids, {
    title: `${w?.pen_name ?? "ഇതൾ"} · ${st.title}`,
    body: `പുതിയ അധ്യായം: ${ch.number}. ${ch.title}`,
    url: `/s/${st.slug}/${ch.number}`,
    tag: `story-${ch.story_id}`,
  });
}
