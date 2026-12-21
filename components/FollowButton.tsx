"use client";
import { useOptimistic, useTransition, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { setFollow } from "@/app/actions";
import FollowersLabel from "./FollowersLabel";

/** Follow a writer. Logged-out readers go to login and come back. Optimistic, rolls back on error. */
export default function FollowButton({ writerId, following, count, loggedIn, self = false, compact = false }: {
  writerId: string; following: boolean; count: number; loggedIn: boolean; self?: boolean; compact?: boolean;
}) {
  const [state, setState] = useOptimistic({ following, count });
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const router = useRouter();
  const path = usePathname();
  const countLabel = <FollowersLabel n={state.count} />;
  if (self) return <span className="text-sm text-mute">{countLabel}</span>;

  function toggle() {
    if (!loggedIn) return router.push(`/login?next=${encodeURIComponent(path)}`);
    const next = !state.following;
    setErr("");
    start(async () => {
      setState({ following: next, count: state.count + (next ? 1 : -1) });
      const r = await setFollow(writerId, next);
      if (r.login) router.push(`/login?next=${encodeURIComponent(path)}`);
      else if (!r.ok) setErr(r.error ?? "Could not save.");
    });
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      <button onClick={toggle} disabled={pending} aria-pressed={state.following}
        className={`btn min-h-11 ${compact ? "px-3 py-1.5 text-sm" : ""} ${state.following ? "btn-line" : "btn-ink"}`}>
        {state.following ? <Check size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
        <span className="ml">{state.following ? "പിന്തുടരുന്നു" : "പിന്തുടരുക"}</span>
        <span className="sr-only">{state.following ? "Following" : "Follow"}</span>
      </button>
      <span className="text-sm text-mute">{countLabel}</span>
      {err && <span role="alert" className="text-sm font-semibold text-margin">{err}</span>}
    </span>
  );
}
