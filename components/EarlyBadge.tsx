import { Lock, Sparkles } from "lucide-react";

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Early access mark in a table of contents: members read it now, everyone else from the date. */
export default function EarlyBadge({ until, member }: { until: string; member: boolean }) {
  return member ? (
    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-ok" title={`Members first, free for everyone from ${shortDate(until)}`}>
      <Sparkles size={14} aria-hidden /><span className="ml">അംഗങ്ങൾക്ക് ആദ്യം</span>
    </span>
  ) : (
    <span className="inline-flex shrink-0 flex-col items-end text-sm leading-tight text-margin">
      <span className="inline-flex items-center gap-1"><Lock size={14} aria-hidden /><span className="ml">അംഗങ്ങൾക്ക് ആദ്യം</span></span>
      <span className="text-xs text-mute">free from {shortDate(until)}</span>
    </span>
  );
}
